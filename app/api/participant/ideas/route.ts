import { APP_CONFIG, AppError, sanitizeText } from '@/lib/security';
import {
  getExerciseControl,
  getIdeaResultsForBatch,
  okResponse,
  requireAuth,
  withApiHandler,
} from '@/lib/server-api';
import { bumpBatchLiveRev, getSupabaseAdmin } from '@/lib/supabase';

export async function GET(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['participant']);
    const data = await getIdeaResultsForBatch(auth.batchId!, auth.participantId!, false);
    return okResponse(data);
  });
}

export async function POST(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['participant']);
    const control = await getExerciseControl(auth.batchId!, 'ORGANISATIONAL_IDEA_WALL');
    if (control.accessStatus !== 'open') {
      throw new AppError('EXERCISE_CLOSED', 'Pengiriman gagasan belum dibuka atau sudah ditutup fasilitator.', 403);
    }

    const body = await req.json().catch(() => ({}));
    const category = sanitizeText(body.category || '', 100);
    const ideaText = sanitizeText(body.ideaText || '', 800);

    if (!APP_CONFIG.IDEA_CATEGORIES.includes(category)) {
      throw new AppError('VALIDATION_ERROR', 'Pilih kategori gagasan yang tersedia.', 400);
    }
    if (ideaText.length < 10) {
      throw new AppError('VALIDATION_ERROR', 'Tuliskan gagasan minimal 10 karakter agar jelas dan dapat didiskusikan.', 400);
    }

    const sb = getSupabaseAdmin();
    const { count } = await sb
      .from('ideas')
      .select('idea_id', { count: 'exact', head: true })
      .eq('batch_id', auth.batchId!)
      .eq('participant_id', auth.participantId!);
    if ((count || 0) >= APP_CONFIG.MAX_IDEAS_PER_PARTICIPANT) {
      throw new AppError('LIMIT_REACHED', `Batas maksimal ${APP_CONFIG.MAX_IDEAS_PER_PARTICIPANT} gagasan per peserta telah tercapai.`, 400);
    }

    const { error } = await sb.from('ideas').insert({
      batch_id: auth.batchId!,
      participant_id: auth.participantId!,
      category,
      idea_text: ideaText,
      moderation_status: 'pending',
    });

    if (error) throw new AppError('DB_ERROR', 'Gagal mengirim gagasan.', 500);

    await bumpBatchLiveRev(auth.batchId!);
    const updated = await getIdeaResultsForBatch(auth.batchId!, auth.participantId!, false);
    return okResponse(updated, 'Gagasan Anda terkirim dan menunggu moderasi fasilitator sebelum tampil di layar bersama.');
  });
}

export async function PUT(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['participant']);
    const control = await getExerciseControl(auth.batchId!, 'ORGANISATIONAL_IDEA_WALL');
    if (!control.extraConfig?.votingOpen) {
      throw new AppError('VOTING_CLOSED', 'Pemilihan gagasan saat ini belum dibuka atau sudah ditutup oleh fasilitator.', 403);
    }

    const body = await req.json().catch(() => ({}));
    const ideaId = sanitizeText(body.ideaId || '', 80);
    if (!ideaId) throw new AppError('INVALID_INPUT', 'ID gagasan diperlukan.', 400);

    const sb = getSupabaseAdmin();
    const { data: idea } = await sb
      .from('ideas')
      .select('idea_id, moderation_status')
      .eq('batch_id', auth.batchId!)
      .eq('idea_id', ideaId)
      .maybeSingle();

    if (!idea || idea.moderation_status !== 'approved') {
      throw new AppError('INVALID_IDEA', 'Hanya gagasan yang telah disetujui fasilitator yang dapat dipilih.', 400);
    }

    const { data: existing } = await sb
      .from('votes')
      .select('vote_id, vote_status')
      .eq('batch_id', auth.batchId!)
      .eq('idea_id', ideaId)
      .eq('participant_id', auth.participantId!)
      .maybeSingle();

    const now = new Date().toISOString();
    if (existing && existing.vote_status === 'active') {
      // Cabut suara
      await sb.from('votes').update({ vote_status: 'withdrawn', updated_at: now }).eq('vote_id', existing.vote_id);
    } else {
      // Cek batas 3 suara aktif
      const { count: activeVotes } = await sb
        .from('votes')
        .select('vote_id', { count: 'exact', head: true })
        .eq('batch_id', auth.batchId!)
        .eq('participant_id', auth.participantId!)
        .eq('vote_status', 'active');

      if ((activeVotes || 0) >= APP_CONFIG.MAX_VOTES_PER_PARTICIPANT) {
        throw new AppError(
          'MAX_VOTES_REACHED',
          `Setiap peserta dapat memberikan maksimal ${APP_CONFIG.MAX_VOTES_PER_PARTICIPANT} suara. Batalkan salah satu pilihan terlebih dahulu untuk mengganti suara.`,
          400
        );
      }

      if (existing) {
        await sb.from('votes').update({ vote_status: 'active', updated_at: now }).eq('vote_id', existing.vote_id);
      } else {
        await sb.from('votes').insert({
          batch_id: auth.batchId!,
          idea_id: ideaId,
          participant_id: auth.participantId!,
          vote_status: 'active',
        });
      }
    }

    await bumpBatchLiveRev(auth.batchId!);
    const updated = await getIdeaResultsForBatch(auth.batchId!, auth.participantId!, false);
    return okResponse(updated, 'Pilihan suara diperbarui.');
  });
}

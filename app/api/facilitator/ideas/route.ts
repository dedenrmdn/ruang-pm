import { AppError, sanitizeText } from '@/lib/security';
import { getIdeaResultsForBatch, logAudit, okResponse, requireAuth, withApiHandler } from '@/lib/server-api';
import { bumpBatchLiveRev, getSupabaseAdmin } from '@/lib/supabase';

export async function GET(req: Request) {
  return withApiHandler(async () => {
    requireAuth(req, ['facilitator']);
    const url = new URL(req.url);
    const batchId = sanitizeText(url.searchParams.get('batchId') || '', 80);
    if (!batchId) throw new AppError('INVALID_INPUT', 'batchId diperlukan.', 400);
    const data = await getIdeaResultsForBatch(batchId, null, true);
    return okResponse(data);
  });
}

export async function PATCH(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['facilitator']);
    const body = await req.json().catch(() => ({}));
    const batchId = sanitizeText(body.batchId || '', 80);
    const action = sanitizeText(body.action || '', 40);
    const sb = getSupabaseAdmin();
    const now = new Date().toISOString();

    if (!batchId) throw new AppError('INVALID_INPUT', 'batchId diperlukan.', 400);

    if (action === 'approve' || action === 'reject') {
      const ideaId = sanitizeText(body.ideaId || '', 80);
      if (!ideaId) throw new AppError('INVALID_INPUT', 'ideaId diperlukan.', 400);
      const status = action === 'approve' ? 'approved' : 'rejected';
      await sb
        .from('ideas')
        .update({ moderation_status: status, updated_at: now })
        .eq('batch_id', batchId)
        .eq('idea_id', ideaId);

      await bumpBatchLiveRev(batchId);
      await logAudit(batchId, 'facilitator', auth.actorId || 'facilitator', `IDEA_${status.toUpperCase()}`, 'idea', ideaId);
      const updated = await getIdeaResultsForBatch(batchId, null, true);
      return okResponse(updated, status === 'approved' ? 'Gagasan disetujui dan tampil anonim.' : 'Gagasan disembunyikan.');
    }

    if (action === 'approve_all_pending') {
      await sb
        .from('ideas')
        .update({ moderation_status: 'approved', updated_at: now })
        .eq('batch_id', batchId)
        .eq('moderation_status', 'pending');
      await bumpBatchLiveRev(batchId);
      await logAudit(batchId, 'facilitator', auth.actorId || 'facilitator', 'IDEA_APPROVE_ALL_PENDING', 'batch', batchId);
      const updated = await getIdeaResultsForBatch(batchId, null, true);
      return okResponse(updated, 'Seluruh gagasan menunggu moderasi telah disetujui.');
    }

    if (action === 'merge') {
      const sourceIdeaId = sanitizeText(body.sourceIdeaId || '', 80);
      const targetIdeaId = sanitizeText(body.targetIdeaId || '', 80);
      const mergedText = sanitizeText(body.mergedText || '', 800);

      if (!sourceIdeaId || !targetIdeaId || sourceIdeaId === targetIdeaId) {
        throw new AppError('VALIDATION_ERROR', 'Pilih dua gagasan berbeda untuk digabungkan.', 400);
      }

      if (mergedText.length >= 10) {
        await sb
          .from('ideas')
          .update({ idea_text: mergedText, moderation_status: 'approved', updated_at: now })
          .eq('batch_id', batchId)
          .eq('idea_id', targetIdeaId);
      }
      await sb
        .from('ideas')
        .update({ moderation_status: 'merged', merged_into_idea_id: targetIdeaId, updated_at: now })
        .eq('batch_id', batchId)
        .eq('idea_id', sourceIdeaId);

      // Pindahkan suara aktif dari sourceIdea ke targetIdea jika pemilih belum memilih targetIdea
      const { data: sourceVotes } = await sb
        .from('votes')
        .select('vote_id, participant_id')
        .eq('batch_id', batchId)
        .eq('idea_id', sourceIdeaId)
        .eq('vote_status', 'active');

      for (const sv of sourceVotes || []) {
        const { data: targetVote } = await sb
          .from('votes')
          .select('vote_id')
          .eq('batch_id', batchId)
          .eq('idea_id', targetIdeaId)
          .eq('participant_id', sv.participant_id)
          .maybeSingle();

        if (!targetVote) {
          await sb.from('votes').insert({
            batch_id: batchId,
            idea_id: targetIdeaId,
            participant_id: sv.participant_id,
            vote_status: 'active',
          });
        }
        await sb.from('votes').update({ vote_status: 'withdrawn', updated_at: now }).eq('vote_id', sv.vote_id);
      }

      await bumpBatchLiveRev(batchId);
      await logAudit(batchId, 'facilitator', auth.actorId || 'facilitator', 'IDEA_MERGED', 'idea', targetIdeaId, {
        sourceIdeaId,
        targetIdeaId,
      });
      const updated = await getIdeaResultsForBatch(batchId, null, true);
      return okResponse(updated, 'Gagasan berhasil digabungkan beserta jejak auditnya.');
    }

    throw new AppError('INVALID_ACTION', 'Aksi moderasi tidak dikenali.', 400);
  });
}

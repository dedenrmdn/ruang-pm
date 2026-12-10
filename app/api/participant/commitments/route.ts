import { AppError, sanitizeText } from '@/lib/security';
import { okResponse, requireAuth, withApiHandler } from '@/lib/server-api';
import { getSupabaseAdmin } from '@/lib/supabase';

const VALID_STATUSES = ['belum_dimulai', 'sedang_dilakukan', 'selesai', 'tertunda', 'tidak_lagi_relevan'];

export async function GET(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['participant']);
    const sb = getSupabaseAdmin();
    const { data } = await sb
      .from('commitments')
      .select('*')
      .eq('batch_id', auth.batchId!)
      .eq('participant_id', auth.participantId!)
      .order('updated_at', { ascending: true });

    return okResponse({ commitments: data || [] });
  });
}

export async function PATCH(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['participant']);
    const body = await req.json().catch(() => ({}));
    const commitmentId = sanitizeText(body.commitmentId || '', 80);
    const status = sanitizeText(body.implementationStatus || '', 40);
    const followUpNote = sanitizeText(body.followUpNote || '', 1500);

    if (!commitmentId || !VALID_STATUSES.includes(status)) {
      throw new AppError('VALIDATION_ERROR', 'Status tindak lanjut komitmen tidak valid.', 400);
    }

    const sb = getSupabaseAdmin();
    const { data: updated, error } = await sb
      .from('commitments')
      .update({
        implementation_status: status,
        follow_up_note: followUpNote,
        updated_at: new Date().toISOString(),
      })
      .eq('commitment_id', commitmentId)
      .eq('batch_id', auth.batchId!)
      .eq('participant_id', auth.participantId!)
      .select()
      .single();

    if (error || !updated) {
      throw new AppError('NOT_FOUND', 'Komitmen tidak ditemukan atau bukan milik Anda.', 404);
    }

    return okResponse({ commitment: updated }, 'Status tindak lanjut komitmen diperbarui.');
  });
}

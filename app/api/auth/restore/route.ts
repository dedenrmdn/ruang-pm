import { AppError, hashWithSecret, sanitizeText, signSessionToken } from '@/lib/security';
import { findBatchByCode, okResponse, withApiHandler } from '@/lib/server-api';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(req: Request) {
  return withApiHandler(async () => {
    const body = await req.json().catch(() => ({}));
    const batchCode = sanitizeText(body.batchCode || '', 60).trim();
    const participantCode = sanitizeText(body.participantCode || '', 40).trim().toUpperCase();
    const recoveryPin = sanitizeText(body.recoveryPin || '', 20).trim().toUpperCase();

    if (!batchCode || !participantCode || !recoveryPin) {
      throw new AppError('INVALID_INPUT', 'Lengkapi kode pelatihan, kode peserta, dan PIN pemulihan.', 400);
    }

    const batch = await findBatchByCode(batchCode);
    if (!batch) {
      throw new AppError('BATCH_NOT_FOUND', `Kode pelatihan "${batchCode}" tidak ditemukan.`, 404);
    }

    const sb = getSupabaseAdmin();
    const { data: participant } = await sb
      .from('participants')
      .select('*')
      .eq('batch_id', batch.batch_id)
      .eq('participant_code', participantCode)
      .maybeSingle();

    if (!participant || participant.participant_status === 'removed') {
      throw new AppError('NOT_FOUND', 'Kode peserta tidak ditemukan pada angkatan tersebut.', 404);
    }

    const expectedHash = hashWithSecret('recovery', recoveryPin);
    if (participant.recovery_hash !== expectedHash) {
      throw new AppError('INVALID_PIN', 'PIN pemulihan tidak cocok. Periksa kembali catatan kode Anda.', 401);
    }

    await sb
      .from('participants')
      .update({ last_active_at: new Date().toISOString() })
      .eq('participant_id', participant.participant_id);

    const { token, expiresAt } = signSessionToken(
      {
        role: 'participant',
        batchId: batch.batch_id,
        batchCode: batch.batch_code,
        participantId: participant.participant_id,
        participantCode: participant.participant_code,
      },
      60 * 60 * 24 * 3
    );

    return okResponse(
      {
        token,
        expiresAt,
        participant: {
          participantId: participant.participant_id,
          participantCode: participant.participant_code,
          displayName: participant.display_name_optional || '',
          groupId: participant.group_id,
        },
        batch: {
          batchId: batch.batch_id,
          batchCode: batch.batch_code,
          batchName: batch.batch_name,
          mode: batch.mode,
        },
      },
      'Sesi peserta berhasil dipulihkan.'
    );
  });
}

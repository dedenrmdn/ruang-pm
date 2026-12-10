import { AppError, generateShortCode, hashWithSecret, sanitizeText, signSessionToken } from '@/lib/security';
import { findBatchByCode, logAudit, okResponse, withApiHandler } from '@/lib/server-api';
import { bumpBatchLiveRev, getSupabaseAdmin } from '@/lib/supabase';

export async function POST(req: Request) {
  return withApiHandler(async () => {
    const body = await req.json().catch(() => ({}));
    const rawCode = sanitizeText(body.batchCode || '', 60).trim();
    const displayName = sanitizeText(body.displayName || '', 80);
    const privacyAccepted = Boolean(body.privacyAccepted);

    if (!rawCode) {
      throw new AppError('INVALID_INPUT', 'Masukkan kode pelatihan dari fasilitator (contoh: batch_1).', 400);
    }
    if (!privacyAccepted) {
      throw new AppError('PRIVACY_REQUIRED', 'Mohon centang persetujuan pemberitahuan privasi pembelajaran sebelum bergabung.', 400);
    }

    const batch = await findBatchByCode(rawCode);
    if (!batch) {
      throw new AppError('BATCH_NOT_FOUND', `Kode pelatihan "${rawCode}" tidak ditemukan. Periksa kembali kode dari fasilitator.`, 404);
    }
    if (batch.status === 'archived') {
      throw new AppError('BATCH_ARCHIVED', 'Angkatan pelatihan ini telah diarsipkan dan tidak lagi menerima peserta baru.', 400);
    }

    const sb = getSupabaseAdmin();
    const participantCode = generateShortCode('PM', 4);
    const recoveryPin = generateShortCode('', 6);
    const recoveryHash = hashWithSecret('recovery', recoveryPin);

    const { data: participant, error } = await sb
      .from('participants')
      .insert({
        batch_id: batch.batch_id,
        participant_code: participantCode,
        display_name_optional: displayName,
        participant_status: 'active',
        recovery_hash: recoveryHash,
      })
      .select()
      .single();

    if (error || !participant) {
      throw new AppError('DB_ERROR', 'Gagal mendaftarkan peserta. Silakan coba kembali.', 500);
    }

    const { token, expiresAt } = signSessionToken(
      {
        role: 'participant',
        batchId: batch.batch_id,
        batchCode: batch.batch_code,
        participantId: participant.participant_id,
        participantCode: participant.participant_code,
      },
      60 * 60 * 24 * 3 // 3 hari
    );

    await bumpBatchLiveRev(batch.batch_id);
    await logAudit(batch.batch_id, 'participant', participant.participant_id, 'PARTICIPANT_JOINED', 'participant', participant.participant_id, {
      participantCode,
    });

    return okResponse(
      {
        token,
        expiresAt,
        recoveryPin,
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
      'Berhasil bergabung ke ruang pelatihan RUANG PM.'
    );
  });
}

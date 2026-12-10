import { AppError, sanitizeText, signSessionToken } from '@/lib/security';
import { findBatchByCode, logAudit, okResponse, withApiHandler } from '@/lib/server-api';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(req: Request) {
  return withApiHandler(async () => {
    const body = await req.json().catch(() => ({}));
    const rawPasscode = sanitizeText(body.passcode || '', 120).trim();
    if (!rawPasscode) {
      throw new AppError('INVALID_INPUT', 'Masukkan kode akses fasilitator (contoh: batch_1_fasilitator).', 400);
    }

    const envPasscode = (process.env.FACILITATOR_PASSCODE || '').trim();
    let authorized = false;
    let preferredBatchId: string | null = null;
    let actorId = 'facilitator';

    // 1. Cek pola <batch_code>_fasilitator (case-insensitive)
    if (rawPasscode.toLowerCase().endsWith('_fasilitator')) {
      const targetBatchCode = rawPasscode.slice(0, -'_fasilitator'.length).trim();
      const batch = await findBatchByCode(targetBatchCode);
      if (batch) {
        authorized = true;
        preferredBatchId = batch.batch_id;
        actorId = `fasilitator:${batch.batch_code}`;
      }
    }

    // 2. Cek FACILITATOR_PASSCODE master dari environment variable
    if (!authorized && envPasscode && rawPasscode === envPasscode) {
      authorized = true;
      actorId = 'fasilitator:master';
    }

    if (!authorized) {
      throw new AppError(
        'INVALID_CREDENTIALS',
        'Kode fasilitator tidak dikenali. Gunakan format <kode_angkatan>_fasilitator (contoh: batch_1_fasilitator) atau kode akses master.',
        401
      );
    }

    // Jika belum ada preferredBatchId, pilih angkatan aktif terbaru
    if (!preferredBatchId) {
      const sb = getSupabaseAdmin();
      const { data: batches } = await sb
        .from('training_batches')
        .select('batch_id, status')
        .order('created_at', { ascending: false });
      const active = (batches || []).find((b) => b.status === 'active') || batches?.[0];
      preferredBatchId = active?.batch_id || null;
    }

    const { token, expiresAt } = signSessionToken(
      {
        role: 'facilitator',
        actorId,
      },
      60 * 60 * 16 // 16 jam
    );

    await logAudit(preferredBatchId, 'facilitator', actorId, 'FACILITATOR_LOGIN', 'session', actorId);

    return okResponse(
      {
        token,
        expiresAt,
        actorId,
        preferredBatchId,
      },
      'Berhasil masuk sebagai Fasilitator RUANG PM.'
    );
  });
}

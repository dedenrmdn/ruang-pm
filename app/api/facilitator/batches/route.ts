import { AppError, generateShortCode, sanitizeText } from '@/lib/security';
import {
  createDemoBatchWithSampleData,
  getLiveState,
  logAudit,
  okResponse,
  requireAuth,
  resetBatchData,
  withApiHandler,
} from '@/lib/server-api';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['facilitator']);
    const body = await req.json().catch(() => ({}));
    const mode = body.mode === 'demo' ? 'demo' : 'production';

    if (mode === 'demo') {
      const demo = await createDemoBatchWithSampleData(auth.actorId || 'facilitator');
      return okResponse(
        {
          batchId: demo.batch_id,
          batchCode: demo.batch_code,
          batchName: demo.batch_name,
          mode: demo.mode,
        },
        `Angkatan DEMO "${demo.batch_code}" siap dicoba.`
      );
    }

    const batchName = sanitizeText(body.batchName || '', 120);
    const customCode = sanitizeText(body.batchCode || '', 40).replace(/\s+/g, '_');
    const trainingDate = sanitizeText(body.trainingDate || '', 20) || new Date().toISOString().slice(0, 10);

    if (!batchName) {
      throw new AppError('VALIDATION_ERROR', 'Nama angkatan pelatihan wajib diisi.', 400);
    }

    const batchCode = customCode || generateShortCode('PM', 4).toLowerCase();
    const sb = getSupabaseAdmin();

    const { data: created, error } = await sb
      .from('training_batches')
      .insert({
        batch_code: batchCode,
        batch_name: batchName,
        training_date: trainingDate,
        status: 'active',
        mode: 'production',
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new AppError('DUPLICATE_CODE', `Kode angkatan "${batchCode}" sudah dipakai. Gunakan kode lain.`, 400);
      }
      throw new AppError('DB_ERROR', 'Gagal membuat angkatan pelatihan baru.', 500);
    }

    await getLiveState(created.batch_id);
    await logAudit(created.batch_id, 'facilitator', auth.actorId || 'facilitator', 'CREATE_BATCH', 'batch', created.batch_id, {
      batchCode,
      mode: 'production',
    });

    return okResponse(
      {
        batchId: created.batch_id,
        batchCode: created.batch_code,
        batchName: created.batch_name,
        mode: created.mode,
      },
      `Angkatan baru "${created.batch_code}" berhasil dibuat (kosong, siap produksi).`
    );
  });
}

export async function PATCH(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['facilitator']);
    const body = await req.json().catch(() => ({}));
    const action = sanitizeText(body.action || '', 40);
    const batchId = sanitizeText(body.batchId || '', 80);

    if (!batchId) throw new AppError('INVALID_INPUT', 'ID angkatan diperlukan.', 400);

    if (action === 'reset') {
      const confirmBatchCode = sanitizeText(body.confirmBatchCode || '', 60);
      const res = await resetBatchData(batchId, confirmBatchCode, auth.actorId || 'facilitator');
      return okResponse(res, `Seluruh data uji coba angkatan "${res.batchCode}" telah dibersihkan dan kembali ke kondisi kosong.`);
    }

    if (action === 'archive') {
      const sb = getSupabaseAdmin();
      const now = new Date().toISOString();
      const { error } = await sb
        .from('training_batches')
        .update({ status: 'archived', archived_at: now, updated_at: now })
        .eq('batch_id', batchId);
      if (error) throw new AppError('DB_ERROR', 'Gagal mengarsipkan angkatan.', 500);
      await logAudit(batchId, 'facilitator', auth.actorId || 'facilitator', 'ARCHIVE_BATCH', 'batch', batchId);
      return okResponse({ batchId, status: 'archived' }, 'Angkatan berhasil diarsipkan.');
    }

    throw new AppError('INVALID_ACTION', 'Aksi angkatan tidak dikenali.', 400);
  });
}

export async function DELETE(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['facilitator']);
    const body = await req.json().catch(() => ({}));
    const batchId = sanitizeText(body.batchId || '', 80);
    const confirmBatchCode = sanitizeText(body.confirmBatchCode || '', 60);

    const sb = getSupabaseAdmin();
    const { data: batch } = await sb.from('training_batches').select('*').eq('batch_id', batchId).maybeSingle();
    if (!batch) throw new AppError('NOT_FOUND', 'Angkatan tidak ditemukan.', 404);

    if (String(confirmBatchCode).trim().toLowerCase() !== String(batch.batch_code).trim().toLowerCase()) {
      throw new AppError('CONFIRMATION_MISMATCH', `Konfirmasi kode angkatan "${batch.batch_code}" tidak cocok.`, 400);
    }

    await sb.from('training_batches').delete().eq('batch_id', batchId);
    await logAudit(null, 'facilitator', auth.actorId || 'facilitator', 'PURGE_BATCH', 'batch', batchId, {
      batchCode: batch.batch_code,
    });
    return okResponse({ batchId }, `Angkatan "${batch.batch_code}" dan seluruh datanya telah dihapus permanen.`);
  });
}

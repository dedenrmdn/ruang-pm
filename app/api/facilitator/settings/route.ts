import { AppError, sanitizeText } from '@/lib/security';
import { getDynamicSettings, logAudit, okResponse, requireAuth, withApiHandler } from '@/lib/server-api';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(req: Request) {
  return withApiHandler(async () => {
    requireAuth(req, ['facilitator']);
    const settings = await getDynamicSettings();
    return okResponse(settings);
  });
}

export async function PATCH(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['facilitator']);
    const body = await req.json().catch(() => ({}));
    const sb = getSupabaseAdmin();
    const now = new Date().toISOString();

    if (body.minAggregateResponses !== undefined) {
      const n = Math.floor(Number(body.minAggregateResponses));
      if (Number.isNaN(n) || n < 1 || n > 50) {
        throw new AppError('VALIDATION_ERROR', 'Batas minimal respons agregat harus antara 1 dan 50.', 400);
      }
      await sb.from('settings').upsert(
        { key: 'min_aggregate_responses', value: n, updated_at: now },
        { onConflict: 'key' }
      );
    }

    if (body.riskThresholds && typeof body.riskThresholds === 'object') {
      const lowMax = Math.floor(Number(body.riskThresholds.lowMax));
      const mediumMax = Math.floor(Number(body.riskThresholds.mediumMax));
      if (Number.isNaN(lowMax) || Number.isNaN(mediumMax) || lowMax < 1 || mediumMax <= lowMax || mediumMax >= 25) {
        throw new AppError('VALIDATION_ERROR', 'Ambang risiko tidak valid (contoh: Rendah <= 4, Sedang <= 14, Tinggi >= 15).', 400);
      }
      await sb.from('settings').upsert(
        {
          key: 'risk_thresholds_json',
          value: {
            lowMax,
            mediumMax,
            highMin: mediumMax + 1,
            note: sanitizeText(
              body.riskThresholds.note ||
                'Ambang kategori risiko ini merupakan ambang simulasi pembelajaran, bukan kebijakan risiko resmi Yayasan Penabulu.',
              400
            ),
          },
          updated_at: now,
        },
        { onConflict: 'key' }
      );
    }

    if (Array.isArray(body.orgParties)) {
      const clean = body.orgParties.map((p: any) => sanitizeText(p, 80)).filter(Boolean);
      if (clean.length < 3) {
        throw new AppError('VALIDATION_ERROR', 'Minimal 3 pihak organisasi diperlukan pada daftar Sesi 5.', 400);
      }
      await sb.from('settings').upsert(
        { key: 'org_parties_json', value: clean, updated_at: now },
        { onConflict: 'key' }
      );
    }

    await logAudit(null, 'facilitator', auth.actorId || 'facilitator', 'UPDATE_SETTINGS', 'settings', 'global');
    const updated = await getDynamicSettings();
    return okResponse(updated, 'Pengaturan aplikasi berhasil diperbarui.');
  });
}

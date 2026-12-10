import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppError } from './security';

let adminClient: SupabaseClient | null = null;
let browserClient: SupabaseClient | null = null;

/**
 * Klien server-only dengan SERVICE_ROLE_KEY untuk semua API Route Next.js.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (adminClient) return adminClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new AppError(
      'DB_NOT_CONFIGURED',
      'Environment variables NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diisi pada Vercel / .env.local.',
      500
    );
  }
  adminClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return adminClient;
}

/**
 * Klien browser hanya untuk mendengarkan Supabase Realtime WebSocket pada tabel publik sinyal `batch_live_state`.
 */
export function getSupabaseBrowser(): SupabaseClient | null {
  if (typeof window === 'undefined') return null;
  if (browserClient) return browserClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  browserClient = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return browserClient;
}

/**
 * Memicu sinyal Realtime WebSocket ke seluruh klien (peserta & fasilitator) pada angkatan terkait.
 */
export async function bumpBatchLiveRev(batchId: string, extraFields?: Record<string, any>): Promise<void> {
  const sb = getSupabaseAdmin();
  const rev = crypto.randomUUID().slice(0, 12);
  await sb.from('batch_live_state').upsert(
    {
      batch_id: batchId,
      rev,
      updated_at: new Date().toISOString(),
      ...(extraFields || {}),
    },
    { onConflict: 'batch_id' }
  );
}

-- =============================================================================
-- RUANG PM (Yayasan Penabulu) — Skema PostgreSQL & Supabase Realtime
-- Jalankan SEKALI di Supabase Dashboard -> SQL Editor -> New Query -> Run.
-- Bersifat idempotent (IF NOT EXISTS) sehingga aman dijalankan ulang.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Pengaturan aplikasi non-rahasia
CREATE TABLE IF NOT EXISTS public.settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Angkatan pelatihan (Produksi & Demo terpisah)
CREATE TABLE IF NOT EXISTS public.training_batches (
  batch_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_code TEXT NOT NULL UNIQUE,
  batch_name TEXT NOT NULL,
  training_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'completed', 'archived')),
  mode TEXT NOT NULL DEFAULT 'production' CHECK (mode IN ('production', 'demo')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  archived_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_batches_code_lower ON public.training_batches (LOWER(batch_code));

-- 3. Kelompok diskusi per angkatan
CREATE TABLE IF NOT EXISTS public.groups (
  group_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES public.training_batches(batch_id) ON DELETE CASCADE,
  group_name TEXT NOT NULL,
  recorder_participant_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_groups_batch ON public.groups (batch_id);

-- 4. Peserta pelatihan
CREATE TABLE IF NOT EXISTS public.participants (
  participant_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES public.training_batches(batch_id) ON DELETE CASCADE,
  participant_code TEXT NOT NULL,
  display_name_optional TEXT DEFAULT '',
  group_id UUID REFERENCES public.groups(group_id) ON DELETE SET NULL,
  participant_status TEXT NOT NULL DEFAULT 'active' CHECK (participant_status IN ('active', 'inactive', 'removed')),
  recovery_hash TEXT NOT NULL,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (batch_id, participant_code)
);

CREATE INDEX IF NOT EXISTS idx_participants_batch ON public.participants (batch_id);

-- 5. Kendali sesi & latihan per angkatan
CREATE TABLE IF NOT EXISTS public.session_control (
  batch_id UUID NOT NULL REFERENCES public.training_batches(batch_id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL DEFAULT '',
  access_status TEXT NOT NULL DEFAULT 'locked' CHECK (access_status IN ('locked', 'open', 'closed')),
  discussion_visible BOOLEAN NOT NULL DEFAULT FALSE,
  aggregate_visible BOOLEAN NOT NULL DEFAULT FALSE,
  timer_end_at TIMESTAMPTZ,
  extra_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT DEFAULT 'system',
  PRIMARY KEY (batch_id, session_id, exercise_id)
);

-- 6. State Presentasi Live & WebSocket Broadcast per angkatan (dipantau real-time oleh peserta & fasilitator)
CREATE TABLE IF NOT EXISTS public.batch_live_state (
  batch_id UUID PRIMARY KEY REFERENCES public.training_batches(batch_id) ON DELETE CASCADE,
  active_slide_id TEXT NOT NULL DEFAULT 'welcome',
  active_session_id TEXT NOT NULL DEFAULT 'SES_00',
  active_exercise_id TEXT NOT NULL DEFAULT '',
  access_status TEXT NOT NULL DEFAULT 'locked',
  aggregate_visible BOOLEAN NOT NULL DEFAULT FALSE,
  discussion_visible BOOLEAN NOT NULL DEFAULT FALSE,
  timer_end_at TIMESTAMPTZ,
  extra_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  rev TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Jawaban peserta & kelompok (Upsert atomik berbasis response_key)
CREATE TABLE IF NOT EXISTS public.responses (
  response_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES public.training_batches(batch_id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  participant_id UUID NOT NULL REFERENCES public.participants(participant_id) ON DELETE CASCADE,
  group_id UUID REFERENCES public.groups(group_id) ON DELETE SET NULL,
  response_scope TEXT NOT NULL CHECK (response_scope IN ('individual', 'group')),
  response_key TEXT NOT NULL UNIQUE,
  response_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  computed_result_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  response_status TEXT NOT NULL DEFAULT 'draft' CHECK (response_status IN ('draft', 'submitted')),
  content_version TEXT NOT NULL DEFAULT '3.0.0',
  revision_number INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_responses_batch_ex ON public.responses (batch_id, exercise_id, response_status);

-- 8. Dinding Gagasan (Sesi 5)
CREATE TABLE IF NOT EXISTS public.ideas (
  idea_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES public.training_batches(batch_id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.participants(participant_id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  idea_text TEXT NOT NULL,
  moderation_status TEXT NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'merged')),
  merged_into_idea_id UUID REFERENCES public.ideas(idea_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ideas_batch ON public.ideas (batch_id, moderation_status);

-- 9. Pemungutan Suara Gagasan (unik per batch_id + idea_id + participant_id)
CREATE TABLE IF NOT EXISTS public.votes (
  vote_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES public.training_batches(batch_id) ON DELETE CASCADE,
  idea_id UUID NOT NULL REFERENCES public.ideas(idea_id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.participants(participant_id) ON DELETE CASCADE,
  vote_status TEXT NOT NULL DEFAULT 'active' CHECK (vote_status IN ('active', 'withdrawn')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (batch_id, idea_id, participant_id)
);

-- 10. Komitmen Perbaikan 30 Hari & Tindak Lanjut (Sesi 6)
CREATE TABLE IF NOT EXISTS public.commitments (
  commitment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES public.training_batches(batch_id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.participants(participant_id) ON DELETE CASCADE,
  commitment_type TEXT NOT NULL CHECK (commitment_type IN ('HENTIKAN', 'PERBAIKI', 'MULAI', 'DUKUNGAN')),
  action_description TEXT NOT NULL,
  deadline TEXT DEFAULT '',
  success_indicator TEXT DEFAULT '',
  support_required TEXT DEFAULT '',
  implementation_status TEXT NOT NULL DEFAULT 'belum_dimulai'
    CHECK (implementation_status IN ('belum_dimulai', 'sedang_dilakukan', 'selesai', 'tertunda', 'tidak_lagi_relevan')),
  follow_up_note TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_commitments_batch_ptk ON public.commitments (batch_id, participant_id);

-- 11. Audit Log Administratif (bebas token, kata sandi, dan refleksi pribadi)
CREATE TABLE IF NOT EXISTS public.audit_log (
  log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID,
  actor_type TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  action_type TEXT NOT NULL,
  target_type TEXT DEFAULT '',
  target_id TEXT DEFAULT '',
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) & REALTIME SUBSCRIPTION
-- Semua akses data dikontrol melalui Next.js Server API (service_role).
-- Klien anon hanya diizinkan mendengarkan sinyal perubahan publik non-sensitif pada batch_live_state.
-- =============================================================================

ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_control ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_live_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commitments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public realtime signal on batch_live_state" ON public.batch_live_state;
CREATE POLICY "Public realtime signal on batch_live_state"
  ON public.batch_live_state
  FOR SELECT
  TO anon
  USING (true);

-- Aktifkan Supabase Realtime WebSocket untuk batch_live_state
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'batch_live_state'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.batch_live_state;
  END IF;
END $$;

-- Pengaturan bawaan (idempotent)
INSERT INTO public.settings (key, value, description)
VALUES
  ('min_aggregate_responses', '1'::jsonb, 'Jumlah minimal respons valid sebelum statistik agregat ditampilkan.'),
  ('risk_thresholds_json', '{"lowMax":4,"mediumMax":14,"highMin":15,"note":"Ambang kategori risiko ini merupakan ambang simulasi pembelajaran, bukan kebijakan risiko resmi Yayasan Penabulu."}'::jsonb, 'Ambang kategori risiko simulasi pembelajaran.'),
  ('org_parties_json', '["Manajer Proyek","Direktur Program","Direktur Eksekutif","Direktur Operasional","Unit Keuangan","Unit SDM","Unit Pendukung Bisnis atau Operasional","Unit MEAL & KM","Focal Point Safeguarding","Tim Proyek","Mitra Pelaksana","Donor","Pihak lain","Belum jelas"]'::jsonb, 'Daftar pihak organisasi Sesi 5.')
ON CONFLICT (key) DO NOTHING;

-- Angkatan produksi default kosong 'batch_1' (idempotent, 0 data dummy)
INSERT INTO public.training_batches (batch_code, batch_name, status, mode)
VALUES ('batch_1', 'Pelatihan Manajer Proyek Penabulu — Batch 1', 'active', 'production')
ON CONFLICT (batch_code) DO NOTHING;

INSERT INTO public.batch_live_state (batch_id)
SELECT batch_id FROM public.training_batches WHERE batch_code = 'batch_1'
ON CONFLICT (batch_id) DO NOTHING;

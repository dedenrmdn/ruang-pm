# ARCHITECTURE.md — Arsitektur Sistem RUANG PM (v3.0.0)

## 1. Ringkasan Arsitektur

RUANG PM v3.0.0 menggunakan arsitektur modern **Next.js 15 App Router (Vercel Serverless)** + **Supabase PostgreSQL & Realtime WebSocket**:

- **Frontend (`app/`, `components/`)**: React 19 + TypeScript, zero-dependency accessible SVG Charts (`components/Charts.tsx`), reusable 14-type Exercise Engine (`components/ExerciseForm.tsx`), Participant Live Workspace (`app/page.tsx`), dan Unified Facilitator Presenter-Projector Deck (`app/fasilitator/page.tsx`).
- **Backend API (`app/api/**`, `lib/server-api.ts`)**: Route Handlers Next.js yang memverifikasi token sesi HMAC-SHA256 pada setiap permintaan, menjalankan validasi sisi server (`lib/validation.ts`), perhitungan deterministik (`lib/analytics.ts`), dan penulisan atomik ke PostgreSQL via `SUPABASE_SERVICE_ROLE_KEY`.
- **Database & Realtime (`supabase/schema.sql`, `lib/supabase.ts`)**:
  - 11 tabel PostgreSQL relasional dengan Row Level Security (RLS) aktif pada seluruh tabel.
  - Tabel sinyal publik non-sensitif `batch_live_state` (hanya menyimpan `batch_id`, `active_slide_id`, `active_exercise_id`, `access_status`, `timer_end_at`, dan `rev` — **0 data PII/jawaban**) dibuka untuk `SELECT` oleh peran `anon` dan diaktifkan pada `supabase_realtime`.
  - Setiap aksi fasilitator atau kiriman peserta memanggil `bumpBatchLiveRev(batchId)`, mengirim sinyal WebSocket (<100ms) ke seluruh perangkat di angkatan tersebut agar langsung mengambil data terotorisasi melalui API server. Disertai fallback heartbeat 15 detik bila firewall memblokir WebSocket.

## 2. Keamanan & Privasi

- **Otorisasi Sisi Server**: Parameter URL tidak pernah menentukan hak akses. Setiap API memeriksa `Authorization: Bearer <token>` dengan HMAC-SHA256 (`AUTH_SECRET`) dan memisahkan peran `participant` vs `facilitator`.
- **Isolasi Rahasia**: `SUPABASE_SERVICE_ROLE_KEY`, `AUTH_SECRET`, dan `FACILITATOR_PASSCODE` hanya dibaca di server (Vercel Environment Variables) dan tidak pernah dikirim ke browser.
- **Kunci Pencatat Kelompok**: Jawaban `response_scope = 'group'` hanya dapat disimpan/dikirim apabila `participant_id === groups.recorder_participant_id`.
- **Upsert Atomik & Konkurensi**: `responses.response_key` unik (`batch_id::exercise_id::owner_id`) memastikan pengiriman ulang atau bersamaan oleh 10–50+ peserta tidak pernah menghasilkan duplikasi.
- **Anti-XSS & Anti-CSV Injection**: Seluruh teks dibersihkan oleh `sanitizeText()` / `sanitizeDeep()` dan ekspor CSV menggunakan `sanitizeForCsv()` untuk menetralkan prefiks formula (`=`, `+`, `-`, `@`).

## 3. Arsip Legacy

Versi awal Google Apps Script (v2.0.3) disimpan utuh di direktori `gas-legacy/` sebagai arsip historis.

# CHANGELOG.md — Riwayat Perubahan RUANG PM

## v3.0.0 — Migrasi Penuh ke Next.js 15 + Supabase Realtime + Vercel Auto-Deploy
- **Arsitektur Baru**: Membangun ulang RUANG PM pada **Next.js 15 (App Router + TypeScript) + Supabase PostgreSQL + Supabase Realtime WebSocket** dengan alur deploy otomatis **GitHub → Vercel**.
- **Arsip Legacy**: Mengarsipkan seluruh versi Google Apps Script (`v2.0.3`, 47/47 lulus uji) secara utuh di `gas-legacy/`.
- **Sinkronisasi Real-Time (<100ms)**: Mengganti polling lambat GAS dengan Supabase Realtime WebSocket pada tabel sinyal non-PII `batch_live_state` (plus fallback heartbeat 15 detik).
- **2-Tautan Live Interactive Deck**:
  - `/` — Ruang Peserta (fokus otomatis ke `● Latihan Aktif` saat fasilitator membuka latihan, plus tab Materi/Latihan, Kelompok Saya, dan Komitmen & Ringkasan Pribadi PDF).
  - `/fasilitator` — Layar Presentasi & Proyektor Terpadu (navigasi 0ms + panah keyboard, urutan slide Sesi 0 presisi, tombol 1-klik **▶ Buka Pengisian Peserta** + timer otomatis, dan **■ Tutup Pengisian & Tampilkan Hasil** yang langsung membuka grafik agregat + pokok pembahasan, serta **Panel Internal & Rekap** overlay).
- **Skema PostgreSQL + RLS**: Menambahkan `supabase/schema.sql` idempotent (11 tabel, RLS, Realtime, default `min_aggregate_responses = 1`, dan angkatan produksi kosong `batch_1`).
- **Pengujian**: 13/13 acceptance & security tests lulus (`npm test`) dan `npm run build` lulus 21/21 route.

## v2.0.3 (Arsip `gas-legacy/`)
- Perbaikan urutan slide Sesi 0, penyederhanaan 2-link GAS presenter/participant, default `aggregateVisible: false`, tombol 1-klik tutup+tampilkan hasil, dan reset data uji coba.

## v1.0.0 (Arsip `gas-legacy/`)
- Rilis perdana RUANG PM berbasis Google Apps Script + Google Sheets dengan 7 sesi (Sesi 0–6) dan 15 latihan interaktif.

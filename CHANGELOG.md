# CHANGELOG.md — Riwayat Perubahan RUANG PM

## v3.1.0 — Redesign Fokus Kerja Individu, Materi & Latihan RACI, QUILL & TILIK, serta Coffee Break 10 Menit tiap 2 Jam
- **Fokus Kerja Individu (100% Tanpa Kerja Kelompok)**: Mengubah seluruh 15 latihan menjadi `responseScope: 'individual'` (`MINIMUM_PROJECT_STANDARD`, `PROJECT_HEALTH_SIMULATOR`, `CORRECTIVE_ACTION_PLAN`, dan `ORGANISATIONAL_ROLE_MATRIX`), menghapus tab `Kelompok Saya` di sisi peserta, serta menyederhanakan panel fasilitator ke `Daftar Peserta` bersih.
- **Materi & Latihan Matriks RACI (Sesi 5)**: Menambahkan materi kerangka **RACI** (Responsible, Accountable, Consulted, Informed + aturan emas tepat 1 `A`), tabel contoh penerapan RACI proyek nonprofit (`MAT_S5_01`, `MAT_S5_02`), serta memperbarui latihan Sesi 5 menjadi **Latihan Matriks RACI: Praktik Saat Ini vs Harapan**.
- **Materi Platform QUILL & TILIK (Sesi 3)**: Menambahkan slide `MAT_S3_03` yang menjelaskan peran dan sinergi **QUILL** (eksekusi & pelaporan operasional harian) dan **TILIK** (pemantauan kesehatan proyek & pengambilan keputusan) bagi Manajer Proyek Penabulu.
- **Coffee Break 10 Menit Tiap 2 Jam (120 Menit)**: Menyelaraskan durasi 7 sesi menjadi tepat 3 blok × 120 menit (tetap 144 menit materi + 216 menit praktik = 360 menit efektif) dengan 2 slide khusus **`☕ Coffee Break — Istirahat 10 Menit`** (`break_1` setelah Sesi 2, `break_2` setelah Sesi 4) lengkap dengan timer hitung mundur 10 menit yang tersinkronisasi ke layar proyektor dan peserta.
- **Tampilan Hasil Agregat Mulai 1 Jawaban**: Memastikan seluruh 15 latihan langsung menampilkan grafik, tabel, dan ringkasan agregat walaupun baru ada 1 jawaban peserta (`min_aggregate_responses = 1`), termasuk ringkasan agregat Sesi 6 Komitmen 30 Hari.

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

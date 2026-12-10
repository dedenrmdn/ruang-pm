# TEST_REPORT.md — Laporan Pengujian RUANG PM (v3.0.0)

## 1. Pengujian Otomatis Lokal (`npm test` & `npm run build`)

Dijalankan menggunakan Node.js v24 + TypeScript Compiler + Next.js 15 Production Build pada mesin lokal.

| # | Nama Pengujian | Metode | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| 1 | Struktur kurikulum 7 sesi (144m + 216m = 360m) | Unit test `tests/core.test.ts` | 7 sesi, total tepat 360 menit | 7 sesi, 144 + 216 = 360 menit | **LULUS** |
| 2 | Kelengkapan 15 latihan inti Sesi 0–6 | Unit test `tests/core.test.ts` | Seluruh 15 `exerciseId` terdaftar | 15 latihan lengkap | **LULUS** |
| 3 | Urutan slide Sesi 0 (`Welcome → Mengapa RUANG PM → Pemantik → Alokasi Waktu`) | Unit test `tests/core.test.ts` | Indeks 0..3 tepat sesuai urutan | `welcome`, `mat_MAT_S0_01`, `intro_SES_00`, `ex_TIME_ALLOCATION` | **LULUS** |
| 4 | Validasi alokasi waktu 95%, 105%, 100% | Unit test `lib/validation.ts` | 95% & 105% ditolak, 100% diterima | Ditolak dengan pesan kurang/lebih 5%, 100% valid | **LULUS** |
| 5 | Validasi skala kapasitas 1–5 | Unit test `lib/validation.ts` | Skor di luar 1–5 ditolak | Skor 6 ditolak | **LULUS** |
| 6 | Acceptance Test Sesi 0 (Peserta A + B + draf diabaikan) | Unit test `lib/analytics.ts` | Gabungan A=45%, B=12,5%, C=42,5%, draf diabaikan | `validCount=2`, A=45, B=12.5, C=42.5 | **LULUS** |
| 7 | Acceptance Test Sesi 2 (N/A dikeluarkan dari penyebut) | Unit test `lib/analytics.ts` | 4 relevan (skor 6/8 = 75%), 20 N/A | `totalRelevant=4`, `totalNotApplicable=20`, `overallPercentage=75` | **LULUS** |
| 8 | Acceptance Test Sesi 3 (Deviasi target periode berjalan) | Unit test `lib/curriculum.ts` | Deviasi +Rp680.000.000 & +17 poin % | +680.000.000 & +17 poin | **LULUS** |
| 9 | Acceptance Test Sesi 4 (Matriks Risiko 4×4=16 → 2×4=8) | Unit test `lib/analytics.ts` | Tinggi (16) → Sedang (8), turun 8 | `scoreBefore=16`, `scoreAfter=8`, `delta=-8` | **LULUS** |
| 10 | Acceptance Test Sesi 5 (Deteksi seri Matriks Peran) | Unit test `lib/analytics.ts` | Seri tidak memaksa pemenang tunggal | `hasTie=true`, `dominantParty=null` | **LULUS** |
| 11 | Keamanan Token HMAC (role & expiry) | Unit test `lib/security.ts` | Role salah & token kadaluwarsa ditolak | `FORBIDDEN` & `TOKEN_EXPIRED` | **LULUS** |
| 12 | Sanitasi XSS (`<script>`, `onerror=`) | Unit test `lib/security.ts` | Tag berbahaya dihapus | Bersih dari script & event handler | **LULUS** |
| 13 | Sanitasi CSV Formula Injection (`=,+,-,@`) | Unit test `lib/security.ts` | Diprefiks kutip tunggal & RFC 4180 | Semua prefiks berbahaya dinetralkan | **LULUS** |
| 14 | Seluruh 15 latihan berfokus individu (`responseScope: 'individual'`) | Unit test `tests/core.test.ts` | 0 latihan kelompok | 15/15 `individual` | **LULUS** |
| 15 | Jadwal tepat 3 blok × 120 menit + 2 Coffee Break 10 menit | Unit test `tests/core.test.ts` | Blok 1–3 = 120m, `break_1` & `break_2` 10m | 120 / 120 / 120m + 2 slide break | **LULUS** |
| 16 | Materi QUILL & TILIK (`MAT_S3_03`) + Materi & Latihan RACI (`MAT_S5_01`, `MAT_S5_02`) | Unit test `tests/core.test.ts` | Seluruh slide & latihan tersedia | Tersedia lengkap | **LULUS** |
| 17 | Tampilan agregat mulai 1 jawaban (`minAggregateResponses = 1`) | Unit test `lib/analytics.ts` | Grafik & matriks tampil untuk n=1 | `validCount=1`, `hasEnoughData=true` | **LULUS** |
| 18 | TypeScript Strict Check + Next.js Production Build | `npm run build` | 0 error, seluruh 21 halaman & API Route terbentuk | Exit code 0, 21/21 route sukses | **LULUS** |

## 2. Pengujian Lingkungan Produksi (Supabase + Vercel)

| # | Skenario Verifikasi | Status | Instruksi Verifikasi Manual Setelah Deploy |
|---|---|---|---|
| 15 | Eksekusi `supabase/schema.sql` & RLS + Realtime | **BELUM DIUJI DI PRODUKSI** | Jalankan `supabase/schema.sql` di Supabase SQL Editor dan verifikasi `batch_1` terbentuk. |
| 16 | Sinkronisasi WebSocket Realtime 10+ peserta bersamaan | **BELUM DIUJI DI PRODUKSI** | Buka `/fasilitator` (`batch_1_fasilitator`) di laptop dan `/` (`batch_1`) di 2+ perangkat; uji klik **▶ Buka Pengisian Peserta** dan **■ Tutup Pengisian & Tampilkan Hasil**. |
| 17 | Mode DEMO terpisah, Reset Bersih Batch, & Ekspor CSV | **BELUM DIUJI DI PRODUKSI** | Uji melalui **Panel Internal & Rekap** di `/fasilitator`. |

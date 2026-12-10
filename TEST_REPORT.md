# TEST_REPORT.md — Laporan Pengujian RUANG PM (v3.4.0)

## 1. Pengujian Otomatis Lokal (`npm test` & `npm run build`)

Dijalankan menggunakan Node.js v24 + TypeScript Compiler + Next.js 15 Production Build pada mesin lokal.

| # | Nama Pengujian | Metode | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| 1 | Struktur kurikulum 7 sesi (144m + 216m = 360m) | Unit test `tests/core.test.ts` | 7 sesi, total tepat 360 menit | 7 sesi, 144 + 216 = 360 menit | **LULUS** |
| 2 | Kelengkapan 16 latihan inti Sesi 0–6 (termasuk Rantai Perubahan) | Unit test `tests/core.test.ts` | Seluruh 16 `exerciseId` terdaftar | 16 latihan lengkap | **LULUS** |
| 3 | Urutan slide Sesi 0 (`Welcome → Mengapa RUANG PM → Pemantik → Alokasi Waktu`) | Unit test `tests/core.test.ts` | Indeks 0..3 tepat sesuai urutan | `welcome`, `mat_MAT_S0_01`, `intro_SES_00`, `ex_TIME_ALLOCATION` | **LULUS** |
| 4 | Validasi alokasi waktu 95%, 105%, 100% | Unit test `lib/validation.ts` | 95% & 105% ditolak, 100% diterima | Ditolak dengan pesan kurang/lebih 5%, 100% valid | **LULUS** |
| 5 | Validasi skala kapasitas 1–5 | Unit test `lib/validation.ts` | Skor di luar 1–5 ditolak | Skor 6 ditolak | **LULUS** |
| 6 | Acceptance Test Sesi 0 (Peserta A + B + draf diabaikan) | Unit test `lib/analytics.ts` | Gabungan A=45%, B=12,5%, C=42,5%, draf diabaikan | `validCount=2`, A=45, B=12.5, C=42.5 | **LULUS** |
| 7 | Acceptance Test Sesi 2 (N/A dikeluarkan dari penyebut) | Unit test `lib/analytics.ts` | 4 relevan (skor 6/8 = 75%), 20 N/A | `totalRelevant=4`, `totalNotApplicable=20`, `overallPercentage=75` | **LULUS** |
| 8 | Acceptance Test Sesi 3 (Studi Kasus WE for JET Rp11M, 6 mitra, 3 kab, 5 staf) | Unit test `lib/curriculum.ts` | Deviasi +Rp1.870.000.000 & +17 poin % | +1.870.000.000 & +17 poin | **LULUS** |
| 9 | Acceptance Test Sesi 4 (Matriks Risiko 4×4=16 → 2×4=8) | Unit test `lib/analytics.ts` | Tinggi (16) → Sedang (8), turun 8 | `scoreBefore=16`, `scoreAfter=8`, `delta=-8` | **LULUS** |
| 10 | Acceptance Test Sesi 5 (Deteksi seri Matriks RACI tunggal) | Unit test `lib/analytics.ts` | Seri tidak memaksa pemenang tunggal | `hasTie=true`, `dominantParty=null` | **LULUS** |
| 11 | Keamanan Token HMAC (role & expiry) | Unit test `lib/security.ts` | Role salah & token kedaluwarsa ditolak | `FORBIDDEN` & `TOKEN_EXPIRED` | **LULUS** |
| 12 | Sanitasi XSS (`<script>`, `onerror=`) | Unit test `lib/security.ts` | Tag berbahaya dihapus | Bersih dari script & event handler | **LULUS** |
| 13 | Sanitasi CSV Formula Injection (`=,+,-,@`) | Unit test `lib/security.ts` | Diprefiks kutip tunggal & RFC 4180 | Semua prefiks berbahaya dinetralkan | **LULUS** |
| 14 | Seluruh 16 latihan berfokus individu (`responseScope: 'individual'`) | Unit test `tests/core.test.ts` | 0 latihan kelompok | 16/16 `individual` | **LULUS** |
| 15 | Jadwal tepat 3 blok × 120 menit + 2 Coffee Break 10 menit | Unit test `tests/core.test.ts` | Blok 1–3 = 120m, `break_1` & `break_2` 10m | 120 / 120 / 120m + 2 slide break | **LULUS** |
| 16 | Materi terpisah QUILL (`MAT_S3_03`) & TILIK (`MAT_S3_04`) + RACI (`MAT_S5_01`, `MAT_S5_02`) | Unit test `tests/core.test.ts` | Seluruh slide & latihan tersedia | Tersedia lengkap | **LULUS** |
| 17 | Tampilan agregat mulai 1 jawaban (`minAggregateResponses = 1`) | Unit test `lib/analytics.ts` | Grafik & matriks tampil untuk n=1 | `validCount=1`, `hasEnoughData=true` | **LULUS** |
| 18 | Rekap terstruktur seluruh isian peserta (`lib/report-formatter.ts`) & CSV aman | Unit test `tests/core.test.ts` | 16 seksi laporan terstruktur + sanitasi formula CSV | 16 seksi terbentuk, `=SUM(A1)` dinetralkan | **LULUS** |
| 19 | Laporan Komprehensif Manajemen 11 Bab (`lib/management-report.ts`) | Unit test `tests/core.test.ts` | 11 bab eksekutif, deteksi miskonsepsi peran, radar, dukungan 30 hari, evaluasi | Seluruh 11 bab & metrik pola terverifikasi | **LULUS** |
| 20 | TypeScript Strict Check + Next.js Production Build | `npm run build` | 0 error, seluruh halaman & API Route terbentuk | Exit code 0, build sukses | **LULUS** |

## 2. Pengujian Lingkungan Produksi (Supabase + Vercel)

| # | Skenario Verifikasi | Status | Catatan / Verifikasi |
|---|---|---|---|
| 20 | Eksekusi `supabase/schema.sql`, RLS + Realtime, & produksi Batch 1 | **TERVERIFIKASI** | Aplikasi berjalan live di `https://ruang-pm.vercel.app` (Supabase `ruang-pm-db` terpisah dari TILIK/CERNA AI). |
| 21 | Ekspor CSV lengkap seluruh isian peserta (`format=csv&type=responses`) & PDF Laporan Lengkap | **DIUJI SETELAH DEPLOY** | Diverifikasi melalui **Panel Internal & Rekap → Laporan & Ekspor** pada `/fasilitator`. |

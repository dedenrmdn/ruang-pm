# TASKS.md — Daftar Pekerjaan RUANG PM

## Selesai (v3.0.0 — Next.js + Supabase + Vercel)
- [x] Arsipkan versi Google Apps Script lama ke `gas-legacy/`.
- [x] Desain & buat skema PostgreSQL + RLS + Supabase Realtime idempotent (`supabase/schema.sql`).
- [x] Implementasi inti kurikulum 7 sesi (360 menit) & 15 latihan (`lib/curriculum.ts`, `lib/scenarios.ts`).
- [x] Implementasi validasi server 14 tipe latihan (`lib/validation.ts`), analisis deterministik (`lib/analytics.ts`), dan keamanan HMAC/XSS/CSV (`lib/security.ts`).
- [x] Implementasi seluruh 16 Next.js API Route Handlers (`app/api/**`).
- [x] Implementasi grafik SVG aksesibel (`components/Charts.tsx`), mesin latihan 14 tipe (`components/ExerciseForm.tsx`), tampilan analisis & laporan (`components/AnalysisView.tsx`).
- [x] Implementasi Ruang Peserta Live WebSocket (`app/page.tsx`, `components/ParticipantWorkspace.tsx`).
- [x] Implementasi Layar Presentasi Fasilitator & Proyektor Terpadu + Panel Internal & Rekap (`app/fasilitator/page.tsx`, `components/FacilitatorDeck.tsx`).
- [x] Pengujian otomatis `npm test` (13/13 lulus) dan `npm run build` (21/21 route lulus).
- [x] Pembaruan dokumentasi & inisialisasi Git lokal siap push ke GitHub → Vercel.

## Menunggu Eksekusi Pemilik Akun (Deploy Produksi)
- [ ] Jalankan `supabase/schema.sql` di SQL Editor project Supabase Anda.
- [ ] Push repository Git ini ke GitHub (`git remote add origin ... && git push -u origin main`).
- [ ] Import repository GitHub di Vercel dan isi 5 *Environment Variables* (`.env.example`).
- [ ] Uji coba langsung 10+ peserta secara bersamaan pada URL produksi Vercel.

# AGENTS.md — Panduan Agen Pengembang RUANG PM (v3.0.0)

Dokumen ini menjadi pedoman bagi pengembang atau agen AI berikutnya yang memelihara atau mengembangkan **RUANG PM**.

## 1. Prinsip Arsitektur yang Wajib Dipertahankan

1. **Stack Produksi (Next.js 15 + Supabase + Vercel)**:
   - Seluruh kode produksi berada di `app/`, `components/`, `lib/`, dan `supabase/schema.sql`.
   - Deploy otomatis berjalan melalui **GitHub → Vercel** (`git push` ke `main`).
   - Direktori `gas-legacy/` hanya merupakan arsip historis versi Google Apps Script — jangan ubah kecuali diminta secara eksplisit.
2. **Keamanan & Verifikasi Hak Akses pada Backend**:
   - Jangan pernah memercayai parameter URL atau state frontend untuk otorisasi.
   - Setiap API fasilitator wajib memanggil `requireAuth(req, ['facilitator'])`.
   - Setiap API peserta wajib memanggil `requireAuth(req, ['participant'])` dan selalu mengikat query ke `auth.batchId` & `auth.participantId`.
   - Jawaban latihan kelompok (`responseScope === 'group'`) hanya boleh ditulis oleh `recorder_participant_id`.
   - Rahasia (`SUPABASE_SERVICE_ROLE_KEY`, `AUTH_SECRET`, `FACILITATOR_PASSCODE`) tidak boleh pernah diprefiks `NEXT_PUBLIC_` ataupun di-commit ke Git.
3. **Integritas Data & Realtime**:
   - Seluruh tabel di Supabase mengaktifkan RLS; hanya `batch_live_state` (non-PII) yang boleh dibaca `anon` untuk sinyal WebSocket Realtime.
   - Gunakan `response_key` unik (`ON CONFLICT (response_key)`) agar tidak terjadi duplikasi respons.
   - Jangan pernah menghitung respons berstatus `draft` dalam statistik agregat.
   - Setiap perubahan status presentasi/pengiriman wajib memanggil `bumpBatchLiveRev(batchId)`.
4. **Pengalaman Presentasi 2-Tautan & 1-Klik**:
   - `/` untuk peserta (fokus otomatis pada latihan aktif saat dibuka fasilitator), `/fasilitator` untuk presentasi + proyektor terpadu.
   - Semua latihan pada angkatan baru mulai `locked` dengan hasil & pembahasan tersembunyi; klik **▶ Buka Pengisian Peserta** menyalakan form + timer, dan klik **■ Tutup Pengisian & Tampilkan Hasil** otomatis membuka grafik agregat + pokok pembahasan sekaligus.
   - Pertahankan urutan slide Sesi 0: Welcome → `mat_MAT_S0_01` → `intro_SES_00` → `ex_TIME_ALLOCATION`.
5. **Bahasa, Pedagogi, & Mode Produksi vs DEMO**:
   - Seluruh antarmuka, materi, analisis, dan dokumentasi menggunakan **Bahasa Indonesia** yang hangat, profesional, reflektif, dan tidak menyalahkan.
   - Hindari peringkat individu, predikat "PM gagal/buruk", atau "kelompok terbaik".
   - Jangan mengarang kebijakan resmi Penabulu, persyaratan afiliasi Oxfam, atau hasil ORIA.
   - Jangan pernah mencampur data `demo` dan `production`; angkatan produksi kosong wajib menampilkan keadaan kosong (*empty state*), 0 angka dummy.

## 2. Alur Pengujian Wajib Sebelum Push ke GitHub

```bash
npm test
npm run build
```

Setiap perubahan pada `lib/analytics.ts`, `lib/validation.ts`, `lib/security.ts`, atau `lib/curriculum.ts` wajib memperbarui kasus uji di `tests/core.test.ts`, `TEST_REPORT.md`, dan `CHANGELOG.md`.

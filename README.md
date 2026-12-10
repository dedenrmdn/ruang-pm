# RUANG PM — Platform Pembelajaran Interaktif Manajer Proyek Yayasan Penabulu

> **Dari Menjalankan Kegiatan Menuju Mengelola Proyek.**

**RUANG PM (v3.0.0)** adalah platform pembelajaran interaktif, simulasi, refleksi, dan penguatan kapasitas Manajer Proyek **Yayasan Penabulu** (pelatihan efektif 6 jam / 360 menit: 40% materi = 144 menit, 60% praktik & diskusi = 216 menit, terbagi dalam 7 sesi / Sesi 0–6 dan 15 latihan interaktif).

Aplikasi ini dibangun dengan arsitektur **Next.js 15 (App Router + TypeScript) + Supabase (PostgreSQL + Realtime WebSocket)** dan dideploy otomatis melalui **GitHub → Vercel**. *(Versi arsip Google Apps Script lama tetap tersimpan aman di folder `gas-legacy/`.)*

---

## Dua Tautan Utama (Live Interactive Deck)

1. **`/` — Ruang Peserta (HP / Tablet / Laptop)**
   - Bergabung dengan kode pelatihan (default: `batch_1`), nama opsional, dan pemberitahuan privasi pembelajaran.
   - Mendapatkan **Kode Peserta unik** (`PM-XXXX`) + **PIN Pemulihan** untuk melanjutkan progres di perangkat lain.
   - Mode fokus **`● Latihan Aktif`**: saat fasilitator memaparkan materi di proyektor, layar peserta tenang; begitu fasilitator klik **`▶ Buka Pengisian Peserta`**, formulir muncul **seketika (WebSocket Realtime)** di layar seluruh peserta.
   - Analisis individu deterministik muncul otomatis sesudah kirim jawaban, plus tab **Semua Latihan & Materi**, **Kelompok Saya**, serta **Komitmen 30 Hari & Ringkasan Pribadi (Cetak/PDF)**.

2. **`/fasilitator` — Layar Presentasi Fasilitator & Proyektor (1 Layar Terpadu)**
   - Masuk dengan kode `<kode_angkatan>_fasilitator` (contoh: `batch_1_fasilitator`) atau `FACILITATOR_PASSCODE`.
   - Navigasi slide instan 0ms (`←` / `→` keyboard & dropdown lompat slide), layar penuh, catatan fasilitator tersembunyi di modal.
   - **Alur Latihan 1-Klik**:
     - Default: semua latihan terkunci & hasil agregat disembunyikan.
     - Klik **`▶ Buka Pengisian Peserta`** → membuka form peserta + menyalakan **Timer Hitung Mundur Besar & Counter Pengiriman Live**.
     - Klik **`■ Tutup Pengisian & Tampilkan Hasil`** → menutup form, mematikan timer, dan **otomatis menampilkan Grafik Agregat + Pokok Pembahasan sekaligus**.
   - **Panel Internal & Rekap** (overlay tersembunyi saat presentasi): Laporan Organisasi (PDF + Ekspor CSV), Pengelolaan Peserta & Kelompok + Pencatat, Moderasi & Penggabungan Gagasan Sesi 5, Pembuatan Angkatan Produksi / DEMO / Reset Bersih Data Uji Coba, serta Pengaturan.

---

## Menjalankan Secara Lokal

```bash
npm install
cp .env.example .env.local
# Isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, AUTH_SECRET, FACILITATOR_PASSCODE
npm run dev
```

Pengujian & build produksi:

```bash
npm test
npm run build
```

---

## Panduan Deployment (Supabase + GitHub → Vercel)

Lihat panduan lengkap langkah demi langkah pada [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md).

Ringkasan 3 langkah:
1. **Supabase**: Buat project baru → buka **SQL Editor** → tempel & jalankan seluruh isi [supabase/schema.sql](supabase/schema.sql) (cukup 1×, idempotent).
2. **GitHub**: Push repository ini ke GitHub.
3. **Vercel**: **Add New Project** → impor repository GitHub → isi 5 *Environment Variables* sesuai [.env.example](.env.example) → klik **Deploy**. Setiap `git push` ke `main` otomatis memperbarui aplikasi produksi!

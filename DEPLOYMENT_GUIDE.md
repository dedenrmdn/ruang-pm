# DEPLOYMENT_GUIDE.md — Panduan Deploy RUANG PM (Supabase + GitHub → Vercel)

Panduan ini menjelaskan langkah demi langkah menghubungkan **Supabase**, **GitHub**, dan **Vercel** sehingga setiap pembaruan kode (`git push`) otomatis ter-deploy ke produksi.

---

## Langkah 1 — Siapkan Basis Data di Supabase (Gratis, ±2 menit)

1. Buka [supabase.com](https://supabase.com) dan buat **New Project** (pilih region terdekat, misalnya **Singapore / `ap-southeast-1`**).
2. Setelah database selesai dibuat, buka menu **SQL Editor → New Query**.
3. Salin seluruh isi file [supabase/schema.sql](supabase/schema.sql), tempel ke SQL Editor, lalu klik **Run**.
   - Skrip bersifat **idempotent** (aman dijalankan lebih dari satu kali tanpa menghapus data).
   - Otomatis membuat 11 tabel, Row Level Security (RLS), mengaktifkan **Supabase Realtime** pada tabel sinyal `batch_live_state`, pengaturan awal (`min_aggregate_responses = 1`), dan 1 angkatan produksi kosong bernama **`batch_1`**.
4. Buka menu **Project Settings → API** dan catat 3 nilai berikut:
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **anon / public key** (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - **service_role / secret key** (`SUPABASE_SERVICE_ROLE_KEY`) — *rahasia, hanya disimpan di Vercel Server Env, jangan pernah di-commit ke Git!*

---

## Langkah 2 — Hubungkan & Push ke GitHub

1. Buat repository baru di akun GitHub Anda (boleh **Private** maupun **Public**), misalnya `ruang-pm-penabulu` (tanpa mencentang README/gitignore karena sudah ada di folder ini).
2. Jalankan perintah berikut di terminal folder proyek ini:

```bash
git remote add origin https://github.com/<USERNAME_GITHUB_ANDA>/ruang-pm-penabulu.git
git push -u origin main
```

---

## Langkah 3 — Hubungkan GitHub ke Vercel (Auto-Deploy)

1. Buka [vercel.com/new](https://vercel.com/new) dan pilih **Import** pada repository `ruang-pm-penabulu`.
2. Framework Preset otomatis terdeteksi sebagai **Next.js**. Biarkan Build Command (`next build`) dan Output Directory default.
3. Buka bagian **Environment Variables** dan tambahkan 5 variabel berikut (centang Production & Preview):

| Nama Variabel | Nilai | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` | Dari Supabase Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhbGci...` | Anon key untuk WebSocket Realtime |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJhbGci...` | **Rahasia server** (akses penuh via API Routes) |
| `AUTH_SECRET` | *(string acak minimal 32 karakter)* | Penandatangan token sesi HMAC-SHA256 |
| `FACILITATOR_PASSCODE` | *(mis. `PenabuluPM2026!`)* | Kode master cadangan fasilitator |

4. Klik **Deploy** dan tunggu ±45 detik hingga muncul URL produksi (misalnya `https://ruang-pm-penabulu.vercel.app`).

---

## Cara Menggunakan Setelah Deploy

- **Tautan Peserta** (dibagikan ke HP/laptop peserta):
  `https://<domain-vercel-anda>/`
  Kode pelatihan default: **`batch_1`**
- **Tautan Fasilitator + Layar Proyektor** (dibuka di laptop yang terhubung ke proyektor):
  `https://<domain-vercel-anda>/fasilitator`
  Kode masuk default: **`batch_1_fasilitator`** (atau `FACILITATOR_PASSCODE`).

---

## Cara Update Aplikasi Berikutnya

Cukup revisi kode lokal, jalankan `npm test && npm run build`, lalu:

```bash
git add -A
git commit -m "chore: deskripsi revisi"
git push
```

Vercel akan otomatis membangun dan memublikasikan versi terbaru dalam ±30–60 detik tanpa mengubah URL produksi maupun menghapus data di Supabase.

---

## Pencadangan & Reset Uji Coba

- **Reset uji coba per angkatan**: Buka `/fasilitator` → **Panel Internal & Rekap** → **Angkatan, DEMO & Reset** → ketik kode angkatan (mis. `batch_1`) untuk menghapus peserta & jawaban uji coba pada angkatan tersebut saja.
- **Pencadangan (Backup)**: Gunakan tombol **Ekspor CSV** pada Panel Internal & Rekap, serta fitur *Database Backups* otomatis dari Supabase Dashboard.

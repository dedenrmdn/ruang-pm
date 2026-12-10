# PROJECT_SPEC.md — Spesifikasi Produk RUANG PM

## 1. Identitas Produk

- **Nama Aplikasi**: RUANG PM
- **Nama Lengkap**: Ruang Belajar dan Penguatan Kapasitas Manajer Proyek Penabulu
- **Tagline**: *Dari Menjalankan Kegiatan Menuju Mengelola Proyek.*
- **Subjudul**: Ruang pembelajaran, refleksi, simulasi, dan penguatan praktik manajemen proyek Yayasan Penabulu.
- **Organisasi**: Yayasan Penabulu
- **Bahasa**: Bahasa Indonesia (antarmuka, materi, analisis, laporan, dan panduan fasilitator)
- **Zona Waktu**: `Asia/Jakarta` (WIB)
- **Format Tanggal**: `DD MMMM YYYY`
- **Format Mata Uang**: Rupiah Indonesia (`Rp4.000.000.000`)

## 2. Konteks dan Tujuan Pembelajaran

RUANG PM dirancang sebagai laboratorium pembelajaran manajemen proyek selama **6 jam efektif (360 menit)** dalam rangka penguatan kapasitas Manajer Proyek Yayasan Penabulu menuju afiliasi Oxfam, sambil tetap relevan bagi seluruh proyek nonprofit dengan beragam sumber pendanaan dan donor.

Komposisi pembelajaran:
- **40% Penyampaian Materi**: 144 menit
- **60% Praktik, Refleksi, Diskusi, dan Simulasi**: 216 menit

### Tujuh Persoalan Utama yang Dijawab
1. Kecenderungan Manajer Proyek berperan sebagai pelaksana kegiatan daripada pengelola proyek.
2. Kemampuan membaca dan menganalisis kesehatan proyek secara berbasis bukti.
3. Kesiapan mengantisipasi risiko dan persoalan sebelum membesar menjadi krisis.
4. Kejelasan sistem organisasi, pembagian tanggung jawab, dan batas kewenangan.
5. Keberagaman tingkat kapasitas Manajer Proyek (pemula hingga berpengalaman).
6. Orientasi pengelolaan proyek dari sekadar kegiatan menuju keluaran, hasil, dan perubahan.
7. Pemanfaatan informasi proyek untuk pengambilan keputusan.

## 3. Struktur Kurikulum (7 Sesi — 360 Menit)

| Sesi | Judul | Materi | Praktik & Diskusi | Total | Latihan Inti |
|---|---|---:|---:|---:|---|
| 0 | Sebelum Kita Mulai | 5 mnt | 25 mnt | 30 mnt | `TIME_ALLOCATION`, `CAPACITY_SELF_ASSESSMENT`, `LEARNING_EXPECTATIONS` |
| 1 | Dari Pelaksana Menjadi Manajer | 20 mnt | 25 mnt | 45 mnt | `PM_ROLE_CLASSIFICATION`, `PM_DEPENDENCY_REFLECTION` |
| 2 | Apa yang Harus Kita Kelola? | 30 mnt | 30 mnt | 60 mnt | `PROJECT_READINESS_CHECK`, `MINIMUM_PROJECT_STANDARD` |
| 3 | Apakah Proyek Saya Sehat? | 35 mnt | 55 mnt | 90 mnt | `PROJECT_HEALTH_SIMULATOR`, `CORRECTIVE_ACTION_PLAN` |
| 4 | Sebelum Masalah Membesar | 25 mnt | 35 mnt | 60 mnt | `DECISION_SIMULATOR`, `RISK_MATRIX` |
| 5 | Kita Tidak Bekerja Sendiri | 24 mnt | 36 mnt | 60 mnt | `ORGANISATIONAL_ROLE_MATRIX`, `ORGANISATIONAL_IDEA_WALL` |
| 6 | Apa yang Akan Saya Ubah? | 5 mnt | 10 mnt | 15 mnt | `TRAINING_EVALUATION`, `ACTION_COMMITMENT` |
| **Total** | | **144 mnt** | **216 mnt** | **360 mnt** | **15 Latihan Interaktif** |

## 4. Peran dan Tampilan Utama

1. **Peserta (`view=participant`)**: Bergabung dengan kode angkatan, menerima kode peserta unik dan kode pemulihan sesi, membaca materi bertahap, mengisi refleksi/latihan/simulasi, menerima analisis pribadi otomatis, berkolaborasi dalam kelompok (pencatat mengirim hasil resmi), berpartisipasi di dinding gagasan dan pemungutan suara, menyusun dan menindaklanjuti komitmen 30 hari, serta mencetak laporan pembelajaran pribadi.
2. **Fasilitator (`view=facilitator`)**: Autentikasi terverifikasi backend (akun Google terotorisasi dan/atau kode akses fasilitator dari Script Properties), mengelola angkatan produksi dan demo, mengendalikan status sesi/latihan/pembahasan/agregat/penghitung waktu, mengelola kelompok dan pencatat, memoderasi dan menggabungkan gagasan, mengendalikan layar proyektor, membaca panduan fasilitasi khusus, serta mengekspor laporan organisasi dan CSV agregat.
3. **Layar Proyektor (`view=projector`)**: Tampilan layar penuh bebas tombol administrasi dan bebas data identitas pribadi, mengikuti kendali fasilitator secara otomatis melalui polling adaptif 5 detik, menghormati ambang minimum respons (default 3 peserta) dan menyembunyikan data sensitif.

## 5. Prinsip Pedagogis dan Batasan Konten

- **Non-evaluatif**: Penilaian mandiri bukan evaluasi kinerja formal; tidak ada peringkat individu atau predikat kelompok terbaik.
- **Berbasis bukti dan reflektif**: Analisis deterministik yang dapat dijelaskan tanpa AI dan tanpa bahasa menyalahkan.
- **Tidak menetapkan kebijakan sepihak**: Ambang risiko, standar minimum, dan pemetaan kewenangan ditandai sebagai alat belajar/pemetaan persepsi hingga divalidasi manajemen Penabulu.
- **Safeguarding & Privasi**: Skenario safeguarding menggunakan kasus fiktif, mengutamakan keselamatan, kerahasiaan, dan mekanisme pelaporan resmi tanpa meminta data kasus nyata.
- **Mode Demo vs Produksi**: Terpisah penuh di level angkatan (`mode: 'demo' | 'production'`). Mode produksi tidak pernah menampilkan angka simulasi.

## 6. Keputusan Teknis Versi 1

- **Platform**: 100% Google Apps Script (V8) + Google Sheets + HtmlService tanpa server eksternal atau layanan berbayar.
- **Visualisasi**: Mesin grafik SVG murni (`Charts.html`) tanpa ketergantungan CDN wajib, sehingga tetap bekerja stabil pada lingkungan sandbox `HtmlService`, jaringan terbatas, perangkat seluler, proyektor beresolusi tinggi, dan mode cetak PDF. Setiap grafik dilengkapi alternatif tabel/ringkasan teks untuk aksesibilitas.
- **Sinkronisasi**: Polling adaptif (5 detik untuk proyektor & fasilitator, 10 detik untuk peserta), diperlambat/dijeda saat tab tidak aktif (`visibilitychange`), dengan deduplikasi request agar tidak bertumpuk dan cache agregasi di `CacheService`.
- **Integrasi Eksternal**: Tidak ada integrasi langsung dengan TILIK, Lumbung Nalar, atau CERNA AI pada versi 1, namun struktur ID dan skema data disiapkan untuk pengembangan modular berikutnya.

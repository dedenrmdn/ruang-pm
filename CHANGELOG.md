# CHANGELOG.md — Riwayat Perubahan RUANG PM

## v3.4.1 — Tombol Unduh Modul Materi Lengkap (PDF Slide PPT) di Halaman Fasilitator
- **Akses Langsung Fasilitator (`components/FacilitatorDeck.tsx`)**: Menambahkan tombol **`⬇ Unduh Modul Materi Lengkap (PDF Slide PPT)`** langsung pada kartu *1. Unduh Modul Materi Lengkap* di Slide Penutup Kelulusan dan di **Panel Internal & Rekap → Laporan & Ekspor**, sehingga fasilitator dapat langsung menyimpan dan membagikan modul materi lengkap ke peserta apabila ada peserta yang mengalami kendala di perangkatnya.

## v3.4.0 — Laporan Komprehensif Pelatihan Khusus untuk Manajemen (11 Bab Eksekutif + Grafik SVG)
- **Model Laporan Manajemen (`lib/management-report.ts`)**: Menyusun laporan eksekutif khusus untuk dikirimkan ke manajemen Yayasan Penabulu dengan struktur terkurasi: (1) Peserta Aktif, (2) Total Isian Latihan Terkirim, (3) Gagasan Perbaikan Masuk, lalu langsung masuk ke **11 bab rekap strategis** (tanpa tabel agregat mentah, tanpa daftar nama/kode individu, serta melewati Pemeriksaan Instrumen, Simulator Kesehatan Proyek, & Simulasi Keputusan/Risiko).
- **Kedalaman Analisis & Visualisasi per Bab (`lib/pdf-report.ts` & `components/ManagementReportView.tsx`)**:
  - **Bab 1 (Alokasi Waktu)**: Objektif + Grafik Donat 3 Kategori & Batang 7 Aktivitas + highlight & implikasi (tanpa per orang).
  - **Bab 2 (Peta Kapasitas)**: Grafik Radar 8 Dimensi + area paling membutuhkan penguatan & area terkuat.
  - **Bab 3 (Tantangan & Harapan)**: Grafik kategori + tabel rincian lengkap anonim.
  - **Bab 4 (Haruskah Saya Mengerjakan Ini?)**: Analisis pola keseluruhan, letak kekeliruan utama per situasi, & refleksi manajemen.
  - **Bab 5 (Dua Minggu Tanpa Kehadiran PM)**: Distribusi jawaban, sorotan mayoritas & proporsi kerentanan, serta pola penyebab anonim.
  - **Bab 6 (Latihan Rantai Perubahan)**: Rata-rata ketepatan kelas, grafik ketepatan per 5 tingkatan, & pernyataan yang paling sering tertukar.
  - **Bab 7 (Standar Minimum Instrumen Proyek)**: 4 grafik batang konsensus peserta & dukungan unit (tanpa username).
  - **Bab 8 (Matriks RACI)**: Highlight keselarasan & area yang paling perlu diklarifikasi manajemen.
  - **Bab 9 (Dinding Gagasan Perbaikan)**: Grafik tren kategori, Top 5 prioritas suara, & peta gagasan anonim dikelompokkan per tema.
  - **Bab 10 (Komitmen Perbaikan 30 Hari)**: Rekap 4 kuadran (Hentikan–Perbaiki–Mulai–Dukungan) + sorotan khusus kebutuhan dukungan organisasi untuk manajemen.
  - **Bab 11 (Evaluasi Pembelajaran)**: Grafik skor 4 aspek evaluasi + pola & rangkuman umpan balik kualitatif.

## v3.3.0 — Ekspor Laporan Lengkap & Rekap Terstruktur Seluruh Isian Peserta (PDF + CSV)
- **Formatter Rekap Terstruktur (`lib/report-formatter.ts`)**: Mengurai seluruh jawaban peserta dari ke-16 latihan (Alokasi Waktu, Peta Kapasitas, Tantangan, MECE, Refleksi 2 Minggu, Rantai Perubahan 2 Kasus, 24 Instrumen, Standar Minimum, WE for JET, Tindakan Korektif, 6 Skenario Keputusan, Matriks Risiko 5×5, RACI, Dinding Gagasan, Komitmen 30 Hari, dan Evaluasi) menjadi tabel berbahasa Indonesia yang bersih & rapi tanpa raw JSON.
- **Simpan PDF Laporan Lengkap Anti-Terpotong (`lib/pdf-report.ts`)**: Menggunakan *hidden iframe* A4 Landscape sehingga seluruh halaman (Sampul + KPI + Ringkasan Agregat + Daftar Peserta + Tabel Rincian Seluruh Isian Peserta Sesi 0–6) tersimpan utuh ke PDF tanpa terpotong scroll modal.
- **Ekspor CSV Lengkap Seluruh Isian Peserta (`format=csv&type=responses`)**: Satu file CSV UTF-8 BOM terstruktur siap buka di Microsoft Excel / Google Sheets, terlindungi dari *CSV formula injection*, serta pratinjau tabel rincian yang dapat dibuka langsung di **Panel Internal & Rekap Fasilitator**.

## v3.2.1 — Latihan Tebak Rantai Perubahan (2 Kasus) & Pilihan Tertutup + Lainnya pada Standar Minimum Proyek
- **Latihan Baru Sesi 2 (`RESULTS_CHAIN_CLASSIFICATION`)**: Ditempatkan tepat sebelum `Pemeriksaan Instrumen Proyek`. Berisi **2 kasus proyek nonprofit** (5 pernyataan acak per kasus = 10 pernyataan) untuk menebak tahapan `Kegiatan (Activity)`, `Keluaran (Output)`, `Pemanfaatan Keluaran (Use of Output)`, `Hasil (Outcome)`, dan `Dampak (Impact)`.
- **Umpan Balik Benar/Salah Langsung & Rekap Proyektor**: Setelah mengirim jawaban, peserta langsung melihat skor ketepatan pribadi, tanda `✓ Tepat` / `✗ Perlu Ditinjau`, jawaban tepat, dan penjelasannya; di layar proyektor tampil rata-rata ketepatan kelas dan tabel perbandingan per kasus.
- **Pertanyaan Tertutup Multi-Pilih + Kolom Lainnya (`MINIMUM_PROJECT_STANDARD`)**: Mengubah 4 isian panjang menjadi daftar opsi terstruktur yang dapat dicentang banyak sekaligus ditambah kolom opsional **Lainnya**; di layar proyektor tetap disajikan dalam **tabel perbandingan lengkap** (pilihan terpilih + isian Lainnya langsung tampil di dalam tabel) serta ringkasan opsi terbanyak.
- **Studi Kasus Simulator Kesehatan Proyek WE for JET**: Mengadaptasi profil studi kasus Sesi 3 menjadi **WE for JET** (anggaran Rp11 miliar, 6 organisasi mitra di 3 kabupaten, 5 orang staf proyek, rencana Rp6,05 miliar vs realisasi Rp7,92 miliar / deviasi +Rp1,87 miliar, sisa Rp3,08 miliar) dengan tetap menandai angka progres & kendala sebagai skenario simulasi pembelajaran.
- **Penyederhanaan Latihan Matriks RACI (Sesi 5)**: Menghapus Tab A/Tab B serta kolom teks tambahan (dasar kewenangan, persoalan, usulan perubahan) sehingga peserta cukup menilai pemetaan murni **R / A / C / I** sesuai tugas & fungsi organisasi, dengan pengecekan struktur RACI otomatis di hasil pribadi dan tabel rekap R & A terbanyak di layar proyektor.
- **Alur Akhir Sesi 6 Ringkas + Tabel Komitmen Anonim**: Menghapus slide pembuka (`intro_SES_06`) & kesimpulan (`sum_SES_06`) sehingga alur langsung mengalir: `Menjembatani Pelatihan ke Perubahan 30 Hari` (ajakan mengisi komitmen) → `Komitmen Perbaikan 30 Hari` (hasil tampil sebagai **tabel anonim HENTIKAN/PERBAIKI/MULAI/DUKUNGAN** di proyektor) → `Evaluasi Pembelajaran` → langsung slide **`🎓 Selamat! Anda Telah Lulus Project Management Training`**.

## v3.2.0 — Penyempurnaan Alur Fasilitasi Sesi 1–6, Opsi MECE, Slide Terpisah QUILL & TILIK, & Ruang Aman Anonim
- **Urutan Slide Sesi 1**: Memindahkan latihan `Haruskah Saya Mengerjakan Ini?` (`ex_PM_ROLE_CLASSIFICATION`) tepat setelah Slide 8 (`intro_SES_01`) sebelum materi Sesi 1 agar bersifat induktif.
- **4 Opsi MECE (`PM_ROLE_CLASSIFICATION`)**: Mengganti 5 opsi lama menjadi 4 batas kewenangan yang saling lepas dan menyeluruh (*MECE*): `Kerjakan sendiri (PM)`, `Delegasikan ke tim (PM awasi mutu)`, `Koordinasikan lintas pihak`, dan `Eskalasi / minta persetujuan`.
- **Perbaikan Grafik Refleksi 2 Minggu Tanpa PM**: Memperbaiki pencocokan ID `PM_DEPENDENCY_REFLECTION` pada `AnalysisView.tsx` agar grafik distribusi langsung muncul mulai dari 1 jawaban.
- **2 Slide Terpisah QUILL & TILIK (Sesi 3)**: Memisahkan `MAT_S3_03` khusus **QUILL** (serapan anggaran BVA + panduan *live walkthrough* fasilitator) dan `MAT_S3_04` khusus **TILIK** (capaian keluaran & hasil, *tracking budget*, & analisis + panduan *live walkthrough* fasilitator).
- **Narasi Cerita & UX Status Hijau pada Simulator Sesi 3**: Menambahkan narasi cerita berbahasa awam di setiap tab studi kasus fiktif, serta menyesuaikan label isian saat peserta memilih status `Hijau — Sesuai jalur` menjadi catatan keberlanjutan/pemeliharaan opsional.
- **Simulasi Keputusan Bertahap Sesi 4 (Visual Stepper + Navigator Kasus Proyektor)**: Menambahkan *visual stepper* 3 langkah yang jelas di layar peserta serta navigator rekap per kasus (`Kasus 1` s.d. `Kasus 6`) lengkap dengan konteks cerita, pertanyaan tahap 1, grafik pilihan kelas, dan bahan diskusi di layar proyektor.
- **Dinding Gagasan Ruang Aman Anonim Langsung Tampil**: Menghilangkan keharusan persetujuan moderasi pada `POST /api/participant/ideas` sehingga gagasan langsung tampil apa adanya secara anonim.
- **Pintasan Form Sesi 6**: Menambahkan tombol pintas langsung pada slide pembuka `intro_SES_06` menuju slide formulir `Evaluasi Pembelajaran` & `Komitmen Perbaikan 30 Hari`.
- **Slide Penjelasan Matriks Risiko 5×5 (`MAT_S4_03`)**: Menambahkan slide penjelasan khusus sumbu vertikal `K1–K5` (Kemungkinan), sumbu horizontal `D1–D5` (Dampak), rumus `K × D`, zona warna, dan cara membaca pergeseran titik `● Awal → ★ Setelah Mitigasi` sebelum latihan Peta Risiko.
- **Tab `Unduh Materi` di Halaman Peserta (Terbuka Setelah Selesai 100%)**: Menambahkan tab khusus berisi seluruh penjelasan materi non-latihan dari layar proyektor dengan tombol 1-klik unduh file materi offline (`.html`) & cetak/simpan PDF yang hanya muncul & dikirim oleh server setelah peserta menyelesaikan seluruh sesi (progres 100%).
- **Ringkasan Pribadi Fokus Grafik + Rencana Perubahan**: Menyaring halaman `Komitmen & Ringkasan` peserta agar hanya menampilkan analisis pribadi bergrafik (`Alokasi Waktu`, `Peta Kapasitas`, `Kelengkapan Instrumen`, `Peta Risiko 5×5`) ditambah tabel **Rencana Apa yang Akan Saya Ubah (Komitmen 30 Hari)**.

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

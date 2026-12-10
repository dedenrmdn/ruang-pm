# CONTENT_GUIDE.md — Panduan Kurikulum dan Pengembangan Konten RUANG PM

RUANG PM dirancang secara **data-driven** sehingga penambahan sesi baru, materi baru, latihan baru, atau topik pelatihan baru (seperti Pengelolaan Hibah, Safeguarding Lanjutan, MEAL & KM, Pengelolaan Keuangan Proyek, atau Kepemimpinan Nonprofit) dapat dilakukan tanpa membangun ulang inti aplikasi.

---

## 1. Struktur Konfigurasi Konten

Konten disimpan pada tiga worksheet yang diinisialisasi melalui `src/SeedContent.gs` dan `src/SeedScenarios.gs`:

1. **`SESSIONS`**: Metadata sesi (urutan, judul, deskripsi, durasi materi/praktik/total, tujuan pembelajaran, pertanyaan pemantik, kesimpulan, dan catatan fasilitator).
2. **`MATERIALS`**: Potongan materi pendek yang dapat dibaca bertahap (tombol Sebelumnya / Berikutnya). Jenis tampilan (`content_type`): `concept`, `comparison`, `framework`, `example`, `takeaway`.
3. **`EXERCISES`**: Konfigurasi latihan berdasarkan `exercise_type`, `response_scope` (`individual` atau `group`), `privacy_level`, `configuration_json`, dan `analysis_rule_id`.

---

## 2. Daftar 14 Jenis Komponen Latihan Reusable

`src/ExerciseComponents.html` dan `src/ValidationService.gs` mendukung 14 komponen berikut secara otomatis:

| `exercise_type` | Fungsi Utama | Contoh di Versi 1 |
|---|---|---|
| `percentage_allocation` | Slider & angka persentase total tepat 100% | `TIME_ALLOCATION` |
| `rating_scale` | Skala 1–5 + opsional prioritas & pertanyaan terbuka | `CAPACITY_SELF_ASSESSMENT`, `TRAINING_EVALUATION` |
| `single_choice` | Pilihan tunggal + alasan | `PM_DEPENDENCY_REFLECTION` |
| `multiple_choice` | Pilihan ganda beberapa opsi | Siap pakai untuk modul V2 |
| `text_reflection` | Isian teks multi-pertanyaan + kategori opsional | `LEARNING_EXPECTATIONS`, `MINIMUM_PROJECT_STANDARD` |
| `classification` | Klasifikasi beberapa situasi + pembahasan tersembunyi | `PM_ROLE_CLASSIFICATION` |
| `readiness_checklist` | Daftar periksa 0/1/2/N/A per dimensi | `PROJECT_READINESS_CHECK` |
| `case_simulation` | Studi kasus multi-tab, grafik target vs realisasi, pengungkapan bertahap, penilaian status | `PROJECT_HEALTH_SIMULATOR` |
| `dynamic_table` | Tabel dinamis tambah/hapus baris + tanda prioritas | `CORRECTIVE_ACTION_PLAN` |
| `branching_scenario` | Mesin simulasi keputusan bercabang multi-tahap | `DECISION_SIMULATOR` |
| `risk_matrix` | Matriks risiko 5×5 sebelum & sesudah mitigasi | `RISK_MATRIX` |
| `role_matrix` | Matriks peran 2 tab (Praktik Saat Ini vs Kondisi Diharapkan) | `ORGANISATIONAL_ROLE_MATRIX` |
| `idea_wall` | Papan gagasan anonim, moderasi, penggabungan, voting | `ORGANISATIONAL_IDEA_WALL` |
| `commitment_form` | Komitmen Hentikan/Perbaiki/Mulai/Dukungan + tindak lanjut | `ACTION_COMMITMENT` |

---

## 3. Cara Mengubah Materi yang Sudah Ada

### Cara A — Melalui `src/SeedContent.gs` (Direkomendasikan agar terversi)
1. Edit teks pada `_buildSessions_()`, `_buildMaterials_()`, `_buildExercises_()` di `src/SeedContent.gs` atau skenario di `src/SeedScenarios.gs`.
2. Naikkan `Config_.CONTENT_VERSION` (mis. dari `'1.0.0'` menjadi `'1.1.0'`) agar jawaban peserta sebelumnya tetap menyimpan referensi versi lama.
3. Unggah kode dan jalankan `seedTrainingContent(true)` di editor GAS.

### Cara B — Langsung di Google Sheets
- Edit baris yang diinginkan pada sheet `SESSIONS`, `MATERIALS`, atau `EXERCISES` (perhatikan validitas format JSON pada kolom `*_json`).
- Perubahan langsung dibaca oleh aplikasi untuk angkatan aktif.

---

## 4. Cara Menambah Sesi, Latihan, Studi Kasus, atau Aturan Analisis Baru

1. **Menambah Sesi Baru**: Tambahkan entri baru pada `_buildSessions_()` dengan `session_id` unik (mis. `SES_07`) dan `session_order: 7`.
2. **Menambah Materi Baru**: Tambahkan entri pada `_buildMaterials_()` dengan `session_id` merujuk ke sesi terkait. Struktur `content_json` mendukung properti: `lead`, `paragraphs[]`, `highlights[]`, `steps[{title, text}]`, `table{headers[], rows[][]}`, dan `callout{tone, title, text}`.
3. **Menambah Latihan Baru**: Tambahkan entri pada `_buildExercises_()` menggunakan salah satu dari 14 `exercise_type` yang sudah tersedia.
4. **Menambah Skenario Bercabang Baru**: Tambahkan objek skenario pada `SeedScenarios_.getDecisionScenarios_()` dengan array `stages` dan `nextStageId` sesuai percabangan pilihan (tandai tahap akhir dengan `isTerminal: true`).
5. **Menambah Aturan Analisis Baru**: Jika memerlukan formula khusus, daftarkan `analysis_rule_id` baru pada `switch (rule)` di `AnalyticsService_.computeIndividualAnalysis_()` dan `AnalyticsService_.getAggregateResults_()`.

---

## 5. Rambu-Rambu Editorial Konten Penabulu

- Gunakan Bahasa Indonesia yang jernih, praktis, reflektif, dan relevan bagi proyek nonprofit lintas donor.
- Jangan mengarang kebijakan resmi Penabulu, standar resmi afiliasi Oxfam, atau hasil penilaian ORIA.
- Seluruh studi kasus dan skenario wajib diberi penanda **Kasus Fiktif Pembelajaran**.
- Tandai setiap ambang batas (mis. skor risiko) dan daftar peran sebagai **contoh/alat pembelajaran yang dapat dikonfigurasi**.
- Hindari bahasa yang menilai atau menyalahkan Manajer Proyek secara personal.

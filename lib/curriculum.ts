import { APP_CONFIG } from './security';
import {
  DECISION_SCENARIOS,
  RESULTS_CHAIN_OPTIONS,
  RESULTS_CHAIN_SITUATIONS,
  ROLE_CLASSIFICATION_SITUATIONS,
  ROLE_MATRIX_SITUATIONS,
} from './scenarios';
import type { DeckSlide, ExerciseControlState, ExerciseDef, MaterialDef, RiskThresholds, SessionDef } from './types';

export const SESSIONS: SessionDef[] = [
  {
    sessionId: 'SES_00',
    sessionOrder: 0,
    sessionTitle: 'Sebelum Kita Mulai',
    description: 'Refleksi awal penggunaan waktu kerja, pemetaan persepsi kapasitas, serta tantangan dan harapan belajar Manajer Proyek.',
    materialDuration: 5,
    practiceDuration: 25,
    totalDuration: 30,
    sparkQuestion: 'Jika seluruh waktu kerja Anda dalam satu bulan terakhir adalah 100%, ke mana sebagian besar waktu itu benar-benar pergi?',
    objectives: [
      'Merefleksikan praktik pengelolaan proyek yang dijalani saat ini.',
      'Memetakan proporsi penggunaan waktu Manajer Proyek secara jujur.',
      'Mengenali persepsi kapasitas pribadi serta area yang ingin diperkuat.',
      'Mengidentifikasi tantangan utama dan kebutuhan dukungan sistem organisasi.',
    ],
    discussionQuestions: [
      'Pola apa yang langsung terlihat dari rata-rata alokasi waktu kita hari ini?',
      'Mengapa pekerjaan pelaksanaan dan administrasi sering mengambil porsi waktu terbesar?',
      'Kapasitas apa yang paling beragam di ruangan ini dan bagaimana kita bisa saling belajar?',
    ],
    keyTakeaways: [
      'RUANG PM adalah ruang refleksi dan pembelajaran bersama, bukan penilaian kinerja formal.',
      'Perbedaan pengalaman antara PM pemula dan berpengalaman menjadi kekuatan belajar antarpeserta.',
      'Mengenali pola penggunaan waktu saat ini adalah titik awal perubahan peran manajerial.',
    ],
    workplaceApplication: 'Simpan profil waktu dan peta kapasitas awal Anda sebagai cermin refleksi saat menyusun komitmen 30 hari di Sesi 6.',
    facilitatorNotes: {
      tujuan: 'Membangun rasa aman psikologis, memetakan kondisi awal kelas secara objektif, dan menyepakati tujuan belajar 6 jam ke depan.',
      durasi: '30 menit (5 menit pengantar, 25 menit refleksi & diskusi hasil gabungan).',
      alurFasilitasi: [
        '00–05 mnt: Sapaan, konteks penguatan kapasitas Penabulu menuju afiliasi Oxfam (relevan lintas donor), dan kontrak belajar non-evaluatif.',
        '05–15 mnt: Buka latihan Alokasi Waktu dan Peta Kapasitas Saya.',
        '15–22 mnt: Buka Survei Tantangan & Harapan; tampilkan grafik donat dan radar gabungan.',
        '22–30 mnt: Diskusi singkat membaca pola kelas tanpa menghakimi individu.',
      ],
      instruksiLatihan: 'Pastikan peserta memahami bahwa total alokasi waktu harus tepat 100%, dan seluruh skor kapasitas adalah persepsi mandiri tanpa peringkat.',
      pertanyaanDiskusi: [
        'Apakah proporsi pelaksanaan dan administrasi yang tinggi disebabkan pilihan pribadi, beban tim, atau proses organisasi?',
        'Apa satu harapan paling konkret yang ingin Anda bawa pulang hari ini?',
      ],
      halDiperhatikan: 'Tekankan bahwa koordinasi eksternal juga bagian dari fungsi manajemen. Jangan pernah menyebut PM yang banyak mengerjakan teknis sebagai PM gagal.',
      pokokPembahasan: 'Kaitan langsung antara penggunaan waktu PM, keberagaman kapasitas, dan kesiapan kualitas pengelolaan proyek nonprofit.',
      pesanUtama: 'Kita tidak memulai dari nol; kita memulai dari pengalaman nyata yang ingin diperkuat bersama.',
      kaitanPenabulu: 'Proyek Penabulu beragam donor dan skalanya; ruang belajar ini membantu menemukan benang merah standar praktik pengelolaan proyek lintas donor.',
    },
  },
  {
    sessionId: 'SES_01',
    sessionOrder: 1,
    sessionTitle: 'Dari Pelaksana Menjadi Manajer',
    description: 'Membedakan peran pelaksana kegiatan dan Manajer Proyek, memahami lima fungsi manajemen, delegasi bertanggung jawab, dan kepemilikan atas hasil.',
    materialDuration: 20,
    practiceDuration: 25,
    totalDuration: 45,
    sparkQuestion: 'Jika Anda tidak berada di kantor selama dua minggu, apakah proyek Anda tetap berjalan dengan baik atau justru terhenti?',
    objectives: [
      'Membedakan peran pelaksana kegiatan dan pengelola proyek.',
      'Memahami lima fungsi dasar manajemen proyek.',
      'Mengidentifikasi pekerjaan yang perlu didelegasikan, diawasi, dikoordinasikan, atau diputuskan.',
      'Memahami tanggung jawab menyeluruh terhadap hasil proyek dan batas kewenangan.',
    ],
    discussionQuestions: [
      'Pekerjaan apa yang paling sulit Anda lepaskan atau delegasikan, dan mengapa?',
      'Apa bedanya mendelegasikan tugas dengan melepas tanggung jawab?',
      'Ketika sebuah pekerjaan sangat bergantung pada PM, risiko apa yang muncul bagi proyek?',
    ],
    keyTakeaways: [
      'Manajer Proyek bertanggung jawab atas keterkaitan kegiatan, keluaran, hasil, anggaran, kualitas, dan risiko — bukan sekadar terlaksananya acara.',
      'Delegasi bukan melepaskan tanggung jawab; PM tetap menjaga standar mutu dan hasil akhirnya.',
      'Kewenangan mengambil keputusan tetap mengacu pada sistem dan kebijakan organisasi.',
    ],
    workplaceApplication: 'Tinjau daftar tugas mingguan Anda dan identifikasi minimal dua pekerjaan teknis rutin yang dapat didelegasikan atau diperjelas alurnya bersama tim.',
    facilitatorNotes: {
      tujuan: 'Menggeser cara pandang peserta dari "penanggung jawab jalannya acara" menjadi "pengelola proyek dan hasil".',
      durasi: '45 menit (20 menit materi bertahap, 25 menit klasifikasi peran, refleksi 2 minggu, dan diskusi).',
      alurFasilitasi: [
        '00–20 mnt: Bahas materi 4 langkah (Pengertian MP, Pelaksana vs Manajer, 5 Fungsi, Delegasi & Kepemilikan Hasil).',
        '20–32 mnt: Buka latihan Haruskah Saya Mengerjakan Ini? (12 situasi).',
        '32–38 mnt: Tutup pengisian & tampilkan hasil + pembahasan; soroti situasi dengan perbedaan pandangan terbesar.',
        '38–45 mnt: Jalankan refleksi "2 Minggu Tanpa PM" dan bahas ketergantungan sistem vs individu.',
      ],
      instruksiLatihan: 'Ingatkan peserta untuk menjawab berdasarkan praktik realistis; beberapa situasi memiliki alternatif sah tergantung konteks proyek.',
      pertanyaanDiskusi: [
        'Mengapa beberapa situasi teknis masih banyak dipilih untuk dikerjakan langsung oleh PM?',
        'Bagaimana cara mendelegasikan ketika staf proyek terbatas?',
      ],
      halDiperhatikan: 'Jangan memaksakan satu jawaban kaku pada situasi yang bergantung pada kebijakan organisasi. Catat isu kewenangan untuk Sesi 5.',
      pokokPembahasan: 'Lima fungsi manajemen, prinsip delegasi dengan pengawasan mutu, dan akuntabilitas hasil.',
      pesanUtama: 'Menjadi sibuk melaksanakan kegiatan tidak otomatis berarti proyek sedang dikelola dengan baik.',
      kaitanPenabulu: 'Dalam proyek skala kecil maupun besar di Penabulu, kejelasan peran antara PM, tim proyek, dan unit pendukung menentukan efektivitas kerja.',
    },
  },
  {
    sessionId: 'SES_02',
    sessionOrder: 2,
    sessionTitle: 'Apa yang Harus Kita Kelola?',
    description: 'Memahami siklus proyek, delapan dimensi pengelolaan proyek nonprofit, rantai perubahan dari kegiatan ke dampak, serta pemeriksaan kesiapan instrumen proyek secara mandiri.',
    materialDuration: 20,
    practiceDuration: 25,
    totalDuration: 45,
    sparkQuestion: 'Instrumen apa yang hari ini benar-benar membantu Anda mengendalikan proyek — dan mana yang hanya ada sebagai dokumen pelengkap?',
    objectives: [
      'Memahami lima tahap siklus proyek serta peran pemantauan di sepanjang siklus.',
      'Menjelaskan keterkaitan ruang lingkup, waktu, biaya, kualitas, dan hasil.',
      'Membedakan kegiatan, keluaran, pemanfaatan keluaran, hasil, dan dampak.',
      'Mengidentifikasi kesenjangan ketersediaan dan pemanfaatan instrumen pengelolaan proyek.',
    ],
    discussionQuestions: [
      'Mengapa banyak instrumen sudah tersedia di proyek tetapi belum digunakan secara konsisten?',
      'Apa risiko ketika proyek hanya memantau kegiatan dan serapan tanpa memantau keluaran dan hasil?',
      'Instrumen apa yang realistis dijadikan standar minimum untuk semua skala proyek Penabulu?',
    ],
    keyTakeaways: [
      'Pemantauan dan pengendalian tidak menunggu akhir proyek, melainkan berlangsung sepanjang siklus.',
      'Kelengkapan instrumen tidak otomatis berarti proyek sehat; instrumen hanya bermakna jika mutakhir dan dipakai mengambil keputusan.',
      'Standar minimum proyek perlu proporsional terhadap skala dan karakteristik donor.',
    ],
    workplaceApplication: 'Pilih dua instrumen yang saat ini berstatus "belum tersedia" atau "belum konsisten" pada proyek Anda untuk mulai ditertibkan dalam 30 hari.',
    facilitatorNotes: {
      tujuan: 'Memberikan peta menyeluruh mengenai delapan dimensi yang harus dikelola PM dan memetakan kesenjangan instrumen proyek secara jujur.',
      durasi: '45 menit (20 menit materi, 15 menit pemeriksaan 24 indikator individu, 10 menit refleksi standar minimum individu). Setelah sesi ini masuk Coffee Break 1 (10 menit).',
      alurFasilitasi: [
        '00–20 mnt: Sajikan materi siklus proyek, 8 dimensi, dan rantai perubahan nonprofit.',
        '20–35 mnt: Buka Pemeriksaan Instrumen Proyek (24 indikator, skala 0/1/2/N/A).',
        '35–45 mnt: Buka Refleksi Standar Minimum Proyek (individu) lalu bahas pola jawaban kelas.',
      ],
      instruksiLatihan: 'Jelaskan fungsi opsi N/A agar proyek tanpa mitra atau skala tertentu tidak dirugikan. Skor kelengkapan bukan skor kesehatan proyek.',
      pertanyaanDiskusi: [
        'Instrumen mana yang paling sering "ada tapi tidak dipakai" dan apa penyebab utamanya?',
        'Dukungan konkret apa yang dibutuhkan PM dari unit keuangan, MEAL, SDM, dan operasional?',
      ],
      halDiperhatikan: 'Seluruh latihan dikerjakan mandiri oleh masing-masing PM; soroti pola kesenjangan bersama tanpa membandingkan performa individu.',
      pokokPembahasan: '8 dimensi proyek, perbedaan kegiatan–hasil–dampak, dan proporsionalitas standar minimum.',
      pesanUtama: 'Instrumen proyek bukan beban birokrasi; instrumen adalah alat navigasi bagi Manajer Proyek.',
      kaitanPenabulu: 'Peta kesenjangan instrumen kelas ini menjadi masukan konkret penguatan sistem dukungan proyek Penabulu lintas unit.',
    },
  },
  {
    sessionId: 'SES_03',
    sessionOrder: 3,
    sessionTitle: 'Apakah Proyek Saya Sehat?',
    description: 'Sesi inti: membaca data dan informasi proyek secara kritis, mengenal peran platform QUILL & TILIK, menilai kesehatan proyek berbasis bukti secara mandiri, dan menyusun rencana tindakan korektif.',
    materialDuration: 35,
    practiceDuration: 40,
    totalDuration: 75,
    sparkQuestion: 'Jika sebuah proyek sudah menjalankan 80% kegiatan dan menyerap 72% anggaran di pertengahan masa proyek, apakah proyek itu sehat?',
    objectives: [
      'Membedakan data, informasi, analisis, dan keputusan secara tajam.',
      'Memahami bagaimana platform QUILL dan TILIK saling melengkapi dalam pengelolaan proyek Penabulu.',
      'Membaca deviasi realisasi terhadap target periode berjalan (bukan sekadar proporsi waktu).',
      'Menilai kesehatan proyek pada tujuh dimensi secara mandiri berbasis bukti.',
      'Menyusun rencana tindakan korektif yang terhubung ke akar persoalan dan kewenangan.',
    ],
    discussionQuestions: [
      'Mengapa pelaksanaan kegiatan 80% namun pencapaian keluaran hanya 45% merupakan sinyal peringatan penting?',
      'Bagaimana memanfaatkan QUILL untuk kedisiplinan kerja harian dan TILIK untuk membaca kesehatan proyek secara utuh?',
      'Bagaimana memastikan rencana tindakan korektif benar-benar menyasar akar persoalan, bukan sekadar gejalanya?',
    ],
    keyTakeaways: [
      'Banyak kegiatan terlaksana dan serapan tinggi belum tentu menunjukkan proyek sehat.',
      'Analisis keuangan dan program wajib mengacu pada target periode berjalan serta memperhatikan pola pengeluaran non-linear.',
      'QUILL membantu keteraturan pelaksanaan & dokumentasi tim; TILIK membantu pemantauan kesehatan proyek & pengambilan keputusan korektif.',
    ],
    workplaceApplication: 'Terapkan empat tahap (Data → Informasi → Analisis → Keputusan) saat meninjau pembaruan kerja di QUILL dan indikator kesehatan proyek di TILIK bulan depan.',
    facilitatorNotes: {
      tujuan: 'Melatih ketajaman analitis PM dalam mendiagnosis kesehatan proyek berbasis bukti, memahami sinergi QUILL & TILIK, dan merumuskan tindakan korektif secara mandiri.',
      durasi: '75 menit (35 menit materi termasuk QUILL & TILIK, 25 menit simulator kesehatan proyek individu bertahap, 15 menit rencana tindakan korektif & bedah hasil kelas).',
      alurFasilitasi: [
        '00–35 mnt: Sampaikan materi Data–Informasi–Analisis–Keputusan, pola non-linear, serta peran platform QUILL dan TILIK dalam membantu kerja PM.',
        '35–60 mnt: Buka Simulator Kesehatan Proyek secara individu (Tahap 1 -> +Tahap 2 -> +Tahap 3 bertahap).',
        '60–75 mnt: Peserta menyusun Rencana Tindakan Korektif mandiri (1–3 prioritas), lalu bedah distribusi penilaian kelas.',
      ],
      instruksiLatihan: 'Status Merah wajib menyertakan tindakan prioritas; status Abu-abu (Belum cukup data) wajib menyebutkan data tambahan yang dibutuhkan.',
      pertanyaanDiskusi: [
        'Apa yang berubah dalam penilaian Anda setelah informasi kualitatif dibuka bertahap?',
        'Tindakan prioritas mana yang berada dalam kewenangan PM dan mana yang wajib dieskalasi?',
      ],
      halDiperhatikan: 'Gunakan distribusi penilaian anonim seluruh peserta untuk membedah ketajaman bukti tanpa membuat peringkat individu.',
      pokokPembahasan: 'Deviasi anggaran WE for JET +Rp1,87 miliar (+17 poin %, sisa Rp3,08 miliar), rasio 5 staf untuk 6 mitra di 3 kabupaten, ketimpangan kegiatan vs keluaran, keterlambatan mitra, keluhan warga, serta sinergi QUILL & TILIK.',
      pesanUtama: 'Kesehatan proyek tidak ditentukan oleh banyaknya kegiatan yang selesai, melainkan keseimbangan kualitas, hasil, sumber daya, dan risiko.',
      kaitanPenabulu: 'Hubungkan prinsip membaca indikator ini dengan pemanfaatan harian QUILL dan pemantauan strategis di TILIK Dashboard.',
    },
  },
  {
    sessionId: 'SES_04',
    sessionOrder: 4,
    sessionTitle: 'Sebelum Masalah Membesar',
    description: 'Mengenali sinyal peringatan dini, membedakan risiko–masalah–krisis, melatih pengambilan keputusan bertahap pada enam skenario fiktif, dan memetakan mitigasi pada matriks risiko 5×5.',
    materialDuration: 20,
    practiceDuration: 25,
    totalDuration: 45,
    sparkQuestion: 'Persoalan besar apa dalam proyek yang sebenarnya pernah menunjukkan tanda-tanda kecil jauh hari sebelumnya?',
    objectives: [
      'Membedakan risiko, masalah, dan krisis dalam pengelolaan proyek.',
      'Mengenali sinyal peringatan dini sebelum persoalan membesar.',
      'Melatih pengambilan keputusan bertahap dengan mempertimbangkan konsekuensi dan batas kewenangan.',
      'Menyusun pemetaan risiko dan rencana mitigasi menggunakan matriks 5×5.',
    ],
    discussionQuestions: [
      'Sinyal peringatan dini apa yang paling sering terlewat di lapangan?',
      'Mengapa keputusan yang terlalu lambat maupun terlalu ekstrem sama-sama menimbulkan risiko lanjutan?',
      'Mengapa risiko safeguarding dan dugaan fraud wajib dieskalasi terlepas dari skor matriks?',
    ],
    keyTakeaways: [
      'Tidak semua risiko berkembang menjadi masalah atau krisis bila sinyal peringatan dini ditindaklanjuti lebih awal.',
      'Keputusan awal menentukan ruang gerak di tahap berikutnya.',
      'Risiko keselamatan, safeguarding, dan dugaan fraud wajib mengikuti mekanisme eskalasi resmi organisasi terlepas dari skor matriks.',
    ],
    workplaceApplication: 'Identifikasi minimal satu risiko aktif pada proyek Anda beserta sinyal peringatan dininya dan tinjau ulang rencana mitigasinya bersama tim.',
    facilitatorNotes: {
      tujuan: 'Menguatkan kemampuan antisipasi risiko, analisis konsekuensi keputusan, dan kepatuhan eskalasi termasuk safeguarding.',
      durasi: '45 menit (20 menit materi, 15 menit simulasi keputusan bercabang, 10 menit peta risiko 5×5 & diskusi). Setelah sesi ini masuk Coffee Break 2 (10 menit).',
      alurFasilitasi: [
        '00–20 mnt: Bahas risiko–masalah–krisis, sinyal dini, dan prinsip khusus safeguarding.',
        '20–35 mnt: Buka Simulasi Keputusan Bertahap (6 skenario fiktif).',
        '35–45 mnt: Buka Peta Risiko 5×5 dan diskusikan perubahan skor sebelum vs sesudah mitigasi.',
      ],
      instruksiLatihan: 'Tegaskan skenario safeguarding adalah FIKTIF, jangan menuliskan nama atau kasus nyata.',
      pertanyaanDiskusi: [
        'Pada skenario mitra dan perubahan ruang lingkup donor, mengapa verifikasi awal lebih kuat daripada keputusan tergesa-gesa?',
        'Apakah mitigasi selalu menurunkan dampak, atau lebih sering menurunkan kemungkinan?',
      ],
      halDiperhatikan: 'Ambang 1–4 / 5–14 / 15–25 adalah ambang pembelajaran, bukan kebijakan risiko resmi Penabulu.',
      pokokPembahasan: 'Sinyal peringatan dini, konsekuensi keputusan bercabang, mitigasi terukur, dan mekanisme eskalasi wajib.',
      pesanUtama: 'Antisipasi dini selalu jauh lebih murah, lebih aman, dan lebih efektif dibandingkan pemadaman krisis.',
      kaitanPenabulu: 'Penguatan pengelolaan risiko dan akuntabilitas safeguarding merupakan pilar kesiapan tata kelola Penabulu.',
    },
  },
  {
    sessionId: 'SES_05',
    sessionOrder: 5,
    sessionTitle: 'Kita Tidak Bekerja Sendiri: Kewenangan & Matriks RACI',
    description: 'Memahami kerangka RACI (Responsible, Accountable, Consulted, Informed), memetakan pembagian peran dan kewenangan secara mandiri, serta merumuskan gagasan perbaikan sistem organisasi.',
    materialDuration: 34,
    practiceDuration: 51,
    totalDuration: 85,
    sparkQuestion: 'Seberapa sering pekerjaan proyek melambat bukan karena ketidakmampuan tim, melainkan karena ketidakjelasan siapa yang A (Accountable) dan siapa yang R (Responsible)?',
    objectives: [
      'Memahami dan menerapkan kerangka RACI (Responsible, Accountable, Consulted, Informed) dalam proyek nonprofit.',
      'Memahami bahwa kewenangan PM bersumber dari kebijakan organisasi, kontrak, dan delegasi formal — bukan sekadar jabatan.',
      'Memetakan kesenjangan RACI antara praktik saat ini dan kondisi yang diharapkan secara mandiri.',
      'Merumuskan dan memprioritaskan gagasan perbaikan sistem organisasi secara konstruktif.',
    ],
    discussionQuestions: [
      'Mengapa dalam aturan RACI hanya boleh ada satu pihak A (Accountable) pada setiap keputusan atau keluaran?',
      'Pada situasi mana persentase "Belum jelas" paling tinggi, dan apa dampaknya di lapangan?',
      'Dari gagasan dengan suara terbanyak, langkah realistis apa yang dapat diusulkan kepada manajemen?',
    ],
    keyTakeaways: [
      'Matriks RACI mencegah tumpang tindih peran: tepat satu A (Accountable) menjaga kejelasan akuntabilitas dan kecepatan keputusan.',
      'Kewenangan harus jelas batasnya dan merujuk pada kebijakan resmi serta kontrak.',
      'Hasil pemetaan RACI kelas adalah masukan konstruktif untuk dialog dengan manajemen, bukan penetapan kebijakan sepihak.',
    ],
    workplaceApplication: 'Susun kesepakatan RACI ringkas untuk 5–8 proses kunci proyek Anda (keuangan, pengadaan, SDM, laporan donor, mitra) bersama unit terkait di awal pelaksanaan.',
    facilitatorNotes: {
      tujuan: 'Membekali PM dengan alat praktis Matriks RACI dan membuka dialog jujur namun konstruktif mengenai batas kewenangan serta perbaikan sistem organisasi.',
      durasi: '85 menit (34 menit materi RACI + contoh tabel + sumber kewenangan, 31 menit Latihan Matriks RACI individu, 20 menit Dinding Gagasan & voting).',
      alurFasilitasi: [
        '00–34 mnt: Sajikan materi RACI (R, A, C, I + aturan emas 1 Accountable), bedah contoh tabel RACI nonprofit, dan bahas sumber kewenangan.',
        '34–65 mnt: Peserta mengisi Latihan Matriks RACI secara individu (Tab A Praktik Saat Ini vs Tab B RACI Diharapkan), lalu bedah hasil agregat kelas.',
        '65–85 mnt: Buka Dinding Gagasan, moderasi/gabungkan gagasan serupa, buka Voting (maks 3 suara), tampilkan Top 5.',
      ],
      instruksiLatihan: 'Ingatkan peserta bahwa pada tiap situasi hanya ada satu A (Accountable / Pemegang Keputusan), sedangkan C dan I boleh lebih dari satu. Pilihan mayoritas kelas BUKAN kebijakan resmi.',
      pertanyaanDiskusi: [
        'Bagaimana membedakan pihak yang benar-benar perlu C (Consulted) vs cukup I (Informed) agar alur kerja tidak terlalu birokratis?',
        'Apa satu perbaikan proses yang dampaknya paling cepat dirasakan PM?',
      ],
      halDiperhatikan: 'Moderasi gagasan di Panel Internal agar bebas serangan personal dan fokus pada sistem.',
      pokokPembahasan: 'Konsep & aturan emas RACI, kejelasan peran lintas unit, dasar kewenangan, dan prioritas penguatan sistem organisasi.',
      pesanUtama: 'Manajer Proyek yang kuat membutuhkan kejelasan RACI dan sistem organisasi, sementara sistem yang jelas membutuhkan umpan balik konstruktif dari lapangan.',
      kaitanPenabulu: 'Peta kesenjangan RACI dan lima gagasan prioritas dirangkum dalam Laporan Organisasi untuk manajemen Penabulu.',
    },
  },
  {
    sessionId: 'SES_06',
    sessionOrder: 6,
    sessionTitle: 'Apa yang Akan Saya Ubah?',
    description: 'Menutup rangkaian 6 jam pembelajaran dengan evaluasi singkat, penyusunan komitmen perbaikan 30 hari (Hentikan–Perbaiki–Mulai–Dukungan), serta pengunduhan ringkasan pembelajaran pribadi.',
    materialDuration: 10,
    practiceDuration: 25,
    totalDuration: 35,
    sparkQuestion: 'Mulai minggu depan, satu kebiasaan apa yang akan Anda hentikan dan satu praktik manajerial apa yang akan Anda mulai?',
    objectives: [
      'Merefleksikan pembelajaran terpenting dari keseluruhan enam sesi.',
      'Menyusun komitmen perbaikan 30 hari yang konkret, terukur, dan realistis.',
      'Menyimpan ringkasan pembelajaran pribadi dan memahami cara memperbarui status tindak lanjut.',
    ],
    discussionQuestions: [
      'Apa satu perubahan kecil berdaya ungkit besar yang paling siap Anda mulai minggu depan?',
      'Bagaimana kita saling menjaga agar komitmen 30 hari tidak berhenti sebagai catatan pelatihan?',
    ],
    keyTakeaways: [
      'Perubahan dari menjalankan kegiatan menuju mengelola proyek dibangun melalui kebiasaan kecil yang konsisten.',
      'Komitmen 30 hari dapat dibuka dan diperbarui kembali status pelaksanaannya pada halaman Tindak Lanjut.',
      'Unduh atau cetak ringkasan pembelajaran pribadi Anda sebagai pengingat praktik kerja.',
    ],
    workplaceApplication: 'Jadwalkan peninjauan mandiri pada hari ke-15 dan hari ke-30 untuk memperbarui status komitmen Anda di RUANG PM.',
    facilitatorNotes: {
      tujuan: 'Mengikat hasil pembelajaran ke dalam komitmen tindakan 30 hari yang konkret dan mengumpulkan umpan balik pelatihan.',
      durasi: '35 menit (10 menit sintesis perjalanan & pengingat QUILL/TILIK/RACI, 25 menit evaluasi, komitmen 30 hari, dan cetak ringkasan pribadi).',
      alurFasilitasi: [
        '00–10 mnt: Rangkum perjalanan Sesi 0–5 (waktu PM, 8 dimensi, QUILL & TILIK, risiko, RACI).',
        '10–25 mnt: Buka Evaluasi Pembelajaran dan Komitmen 30 Hari.',
        '25–35 mnt: Arahkan peserta mencetak Ringkasan Pribadi dan menyimpan kode pemulihan.',
      ],
      instruksiLatihan: 'Pastikan peserta menyimpan kode peserta & kode pemulihan untuk tindak lanjut hari ke-30.',
      pertanyaanDiskusi: ['Apa dukungan paling praktis yang dibutuhkan agar komitmen 30 hari ini terlaksana?'],
      halDiperhatikan: 'Evaluasi pelatihan dan penilaian mandiri tidak menjadi bukti tunggal peningkatan kompetensi objektif.',
      pokokPembahasan: 'Sintesis 6 jam pelatihan dan rencana aksi pascapelatihan.',
      pesanUtama: 'Mengelola proyek dengan lebih baik bukan soal bekerja lebih keras sendirian, melainkan memimpin tujuan, informasi, risiko, dan tim secara lebih sadar.',
      kaitanPenabulu: 'Komitmen individu dan gagasan sistemik menjadi pijakan nyata penguatan tata kelola proyek Yayasan Penabulu.',
    },
  },
];

export const MATERIALS: MaterialDef[] = [
  {
    materialId: 'MAT_S0_01',
    sessionId: 'SES_00',
    materialOrder: 1,
    title: 'Mengapa RUANG PM Hadir Hari Ini?',
    contentType: 'concept',
    isRequired: true,
    content: {
      lead: 'Yayasan Penabulu mengelola beragam proyek pembangunan bersama masyarakat, mitra, dan berbagai sumber pendanaan donor.',
      paragraphs: [
        'Seiring langkah Penabulu mempersiapkan penguatan kualitas organisasi menuju afiliasi Oxfam, peran Manajer Proyek menjadi semakin strategis: bukan hanya memastikan kegiatan selesai sesuai jadwal, melainkan memimpin pencapaian hasil, menjaga akuntabilitas, mengelola risiko, dan mengambil keputusan berbasis bukti.',
        'Penting diingat: tidak semua proyek Penabulu didanai oleh Oxfam. Karena itu, seluruh konsep dan latihan hari ini dirancang relevan untuk berbagai jenis proyek nonprofit dan beragam donor.',
      ],
      highlights: [
        '40% penyampaian materi (144 menit) dan 60% refleksi, latihan, simulasi, serta diskusi (216 menit).',
        'Tidak ada sistem peringkat individu; perbedaan pengalaman menjadi ruang belajar bersama.',
        'Penilaian mandiri bukan evaluasi kinerja formal.',
      ],
    },
  },
  {
    materialId: 'MAT_S1_01',
    sessionId: 'SES_01',
    materialOrder: 1,
    title: 'Apa Itu Manajemen Proyek?',
    contentType: 'concept',
    isRequired: true,
    content: {
      lead: 'Manajemen proyek adalah proses merencanakan, mengorganisasi, memimpin, mengendalikan, dan mengevaluasi sumber daya serta pekerjaan untuk mencapai hasil yang telah disepakati.',
      paragraphs: [
        'Dalam organisasi nonprofit, sumber daya selalu terbatas sementara persoalan sosial, lingkungan, maupun kelembagaan bersifat dinamis. Mengelola proyek berarti menjaga agar energi tim, anggaran, dan kemitraan benar-benar menghasilkan perubahan bagi masyarakat — bukan berhenti pada daftar acara.',
      ],
      callout: {
        tone: 'info',
        title: 'Prinsip Dasar',
        text: 'Kegiatan adalah sarana, bukan tujuan akhir. Tujuan utama pengelolaan proyek adalah tercapainya keluaran dan hasil secara berkualitas, akuntabel, dan tepat waktu.',
      },
    },
  },
  {
    materialId: 'MAT_S1_02',
    sessionId: 'SES_01',
    materialOrder: 2,
    title: 'Perbedaan Pelaksana Kegiatan dan Manajer Proyek',
    contentType: 'comparison',
    isRequired: true,
    content: {
      lead: 'Pergeseran dari pelaksana menuju manajer terlihat dari fokus perhatian sehari-hari.',
      table: {
        headers: ['Pelaksana Kegiatan', 'Manajer Proyek'],
        rows: [
          ['Memastikan kegiatan terlaksana', 'Memastikan kegiatan berkontribusi pada hasil'],
          ['Menyiapkan kebutuhan kegiatan', 'Memastikan sumber daya digunakan secara efektif'],
          ['Menyusun laporan', 'Menganalisis informasi dan kualitas'],
          ['Mengikuti rencana', 'Mengendalikan dan menyesuaikan rencana'],
          ['Menyelesaikan persoalan teknis', 'Mengantisipasi risiko dan menangani akar persoalan'],
          ['Mengerjakan tugas', 'Memastikan tim mampu menjalankan tugas'],
        ],
      },
    },
  },
  {
    materialId: 'MAT_S1_03',
    sessionId: 'SES_01',
    materialOrder: 3,
    title: 'Lima Fungsi Manajemen',
    contentType: 'framework',
    isRequired: true,
    content: {
      lead: 'Manajer Proyek menggerakkan lima fungsi saling terhubung sepanjang umur proyek.',
      steps: [
        { title: '1. Merencanakan', text: 'Menetapkan target keluaran/hasil, rencana kerja, jadwal, anggaran, peran, dan mitigasi risiko.' },
        { title: '2. Mengorganisasi', text: 'Membagi tanggung jawab, menyusun alur koordinasi tim, mitra, dan unit pendukung organisasi.' },
        { title: '3. Memimpin', text: 'Mengarahkan tim, menjaga motivasi dan keselamatan kerja, memfasilitasi pemecahan masalah, serta mengembangkan kapasitas anggota tim.' },
        { title: '4. Mengendalikan', text: 'Memantau kemajuan terhadap rencana, membaca deviasi lebih dini, dan mengambil tindakan korektif sesuai kewenangan.' },
        { title: '5. Mengevaluasi', text: 'Menilai capaian hasil, kualitas, akuntabilitas, serta memetik pembelajaran untuk perbaikan berkelanjutan.' },
      ],
    },
  },
  {
    materialId: 'MAT_S1_04',
    sessionId: 'SES_01',
    materialOrder: 4,
    title: 'Delegasi dan Kepemilikan Terhadap Hasil',
    contentType: 'concept',
    isRequired: true,
    content: {
      lead: 'Delegasi bukan melepaskan tanggung jawab — delegasi adalah cara memastikan pekerjaan berjalan efektif sambil mengembangkan tim.',
      paragraphs: [
        'Ketika Manajer Proyek mendelegasikan tugas teknis kepada staf atau unit pendukung, PM tetap memiliki tanggung jawab memastikan pekerjaan tersebut sesuai tujuan, standar kualitas, tenggat, dan anggaran.',
        'Kepemilikan terhadap hasil proyek berarti PM melihat proyek secara utuh: keterkaitan antara kegiatan, keluaran, hasil, penggunaan anggaran, kualitas, kepatuhan, dan risiko.',
      ],
      highlights: [
        'Delegasikan tugas teknis dengan kejelasan hasil yang diharapkan, tenggat, dan ruang dukungan.',
        'Tetap pegang fungsi pengawasan mutu, analisis kemajuan, dan pengambilan keputusan dalam batas kewenangan.',
        'Kenali kapan keputusan memerlukan koordinasi atau persetujuan pimpinan dan unit lain.',
      ],
    },
  },
  {
    materialId: 'MAT_S2_01',
    sessionId: 'SES_02',
    materialOrder: 1,
    title: 'Siklus Proyek dan Lima Pilar Keseimbangan',
    contentType: 'framework',
    isRequired: true,
    content: {
      lead: 'Pemantauan dan pengendalian tidak terjadi hanya di akhir proyek — keduanya berjalan sepanjang siklus proyek.',
      steps: [
        { title: '1. Inisiasi dan Persiapan', text: 'Memahami kontrak, kerangka hasil, kebutuhan masyarakat, pembagian peran, dan kesiapan awal.' },
        { title: '2. Perencanaan', text: 'Menyusun rencana kerja rinci, jadwal, proyeksi anggaran, mekanisme monitoring, dan daftar risiko.' },
        { title: '3. Pelaksanaan', text: 'Menggerakkan tim dan mitra menjalankan intervensi sesuai standar kualitas dan akuntabilitas.' },
        { title: '4. Pemantauan dan Pengendalian (Sepanjang Siklus)', text: 'Mengukur kemajuan terhadap target periode berjalan, membaca penyimpangan, dan melakukan penyesuaian.' },
        { title: '5. Penutupan dan Keberlanjutan', text: 'Menyelesaikan pelaporan, audit/kepatuhan, serah terima hasil, dan pembelajaran organisasi.' },
      ],
      callout: {
        tone: 'info',
        title: 'Keterkaitan 5 Pilar Proyek',
        text: 'Ruang lingkup, Waktu, Biaya, Kualitas, dan Hasil saling memengaruhi. Menambah ruang lingkup tanpa menyesuaikan biaya atau waktu hampir pasti menekan kualitas dan hasil.',
      },
    },
  },
  {
    materialId: 'MAT_S2_02',
    sessionId: 'SES_02',
    materialOrder: 2,
    title: 'Delapan Dimensi Pengelolaan Proyek',
    contentType: 'framework',
    isRequired: true,
    content: {
      lead: 'Seorang Manajer Proyek menjaga keseimbangan delapan dimensi secara bersamaan.',
      highlights: [
        '1. Hasil dan Perubahan — kerangka hasil, indikator, data dasar, dan pengukuran perubahan.',
        '2. Ruang Lingkup dan Kegiatan — kontrak, rencana kerja, dan daftar kewajiban proyek.',
        '3. Keuangan — anggaran, perbandingan anggaran vs realisasi, serta proyeksi pengeluaran.',
        '4. Waktu — jadwal pelaksanaan, target per periode, dan jadwal pelaporan.',
        '5. Tim — pembagian tanggung jawab, target kinerja staf, dan koordinasi rutin.',
        '6. Kemitraan — perjanjian kemitraan, target & kewajiban mitra, dan peninjauan kinerja.',
        '7. Risiko dan Kepatuhan — daftar risiko, rencana mitigasi, dan kewajiban kepatuhan.',
        '8. Kualitas dan Akuntabilitas — standar mutu, mekanisme pengaduan & umpan balik, serta perlindungan & inklusi.',
      ],
    },
  },
  {
    materialId: 'MAT_S2_03',
    sessionId: 'SES_02',
    materialOrder: 3,
    title: 'Dari Kegiatan Menuju Dampak (Contoh Proyek Nonprofit)',
    contentType: 'example',
    isRequired: true,
    content: {
      lead: 'Memahami rantai perubahan membantu PM tidak terjebak hanya menghitung jumlah acara atau daftar hadir.',
      table: {
        headers: ['Tahap Rantai Perubahan', 'Penjelasan Singkat', 'Contoh Proyek Nonprofit'],
        rows: [
          ['Kegiatan', 'Aktivitas yang dijalankan tim/mitra', 'Pelatihan pengelolaan keuangan usaha kelompok perempuan di 3 kabupaten; lokakarya tata kelola OMS.'],
          ['Keluaran (Output)', 'Produk atau layanan langsung', '120 pengurus kelompok usaha terlatih; 15 OMS memiliki modul SOP keuangan dasar.'],
          ['Pemanfaatan Keluaran', 'Keluaran mulai dipakai sasaran', 'Kelompok usaha mulai menggunakan pembukuan rutin; desa mengadopsi jadwal patroli konservasi.'],
          ['Hasil (Outcome)', 'Perubahan praktik, kapasitas, layanan', 'Ketahanan pendapatan usaha meningkat; layanan kesehatan ibu-anak lebih diakses; energi bersih lokal stabil.'],
          ['Dampak (Impact)', 'Perubahan jangka panjang lebih luas', 'Kesejahteraan dan ketahanan ekonomi masyarakat meningkat secara inklusif dan berkelanjutan.'],
        ],
      },
    },
  },
  {
    materialId: 'MAT_S3_01',
    sessionId: 'SES_03',
    materialOrder: 1,
    title: 'Data, Informasi, Analisis, dan Keputusan',
    contentType: 'framework',
    isRequired: true,
    content: {
      lead: 'Angka mentah tidak otomatis memberi jawaban. Manajer Proyek mengolah data menjadi keputusan.',
      steps: [
        { title: '1. Data (Fakta Mentah)', text: 'Penyerapan anggaran mencapai 72%.' },
        { title: '2. Informasi (Data + Konteks & Target)', text: 'Penyerapan anggaran mencapai 72%, sementara waktu proyek telah berjalan 50% dan target penyerapan periode berjalan adalah 55%.' },
        { title: '3. Analisis (Memahami Sebab & Keterkaitan)', text: 'Terdapat deviasi +17 poin persentase terhadap rencana pengeluaran. Perlu diperiksa kemajuan keluaran, komitmen biaya, pola pengeluaran, efisiensi, dan proyeksi hingga akhir proyek.' },
        { title: '4. Keputusan (Tindakan Terukur Sesuai Kewenangan)', text: 'Melakukan peninjauan bersama tim keuangan, memeriksa proyeksi biaya hingga akhir proyek, dan menentukan penyesuaian yang diperlukan sesuai kewenangan organisasi.' },
      ],
    },
  },
  {
    materialId: 'MAT_S3_02',
    sessionId: 'SES_03',
    materialOrder: 2,
    title: 'Mengapa Persentase Waktu Bukan Satu-Satunya Patokan?',
    contentType: 'concept',
    isRequired: true,
    content: {
      lead: 'Gunakan target periode berjalan sebagai dasar analisis, bukan asumsi linear.',
      paragraphs: [
        'Penyerapan anggaran tidak dapat dinilai hanya dengan membandingkannya terhadap persentase waktu proyek. Banyak proyek memiliki pola pengeluaran tidak merata — misalnya pengadaan peralatan besar di awal atau pencairan hibah mitra pada triwulan tertentu.',
        'Demikian pula keluaran dan hasil: pada bulan-bulan awal, fokus sering berada pada persiapan dan pembangunan kepercayaan masyarakat sehingga capaian hasil baru terlihat meningkat pada paruh kedua proyek.',
      ],
      callout: {
        tone: 'warning',
        title: 'Kunci Pembacaan Indikator',
        text: 'Selalu bandingkan realisasi terhadap target periode berjalan (bukan sekadar persentase waktu berlalu), lalu hubungkan antara kegiatan, keluaran, hasil, kualitas, dan serapan anggaran.',
      },
    },
  },
  {
    materialId: 'MAT_S3_03',
    sessionId: 'SES_03',
    materialOrder: 3,
    title: 'Mengenal Platform QUILL: Memantau Serapan Anggaran (BVA)',
    contentType: 'concept',
    isRequired: true,
    content: {
      lead: 'QUILL membantu Manajer Proyek memantau posisi serapan anggaran melalui BVA (Budget vs Actual) secara cepat dan terukur.',
      steps: [
        {
          title: 'Fokus Utama QUILL: Serapan BVA',
          text: 'Menampilkan perbandingan pagu anggaran (Budget) versus realisasi pengeluaran (Actual) serta sisa dana per pos dan periode.',
        },
        {
          title: 'Pertanyaan Kunci yang Dijawab QUILL',
          text: '“Pos anggaran mana yang serapannya terlalu cepat (over-spending), mana yang terlalu lambat (under-spending), dan berapa sisa dana tersedia saat ini?”',
        },
        {
          title: 'Manfaat bagi Manajer Proyek',
          text: 'PM tidak perlu menunggu akhir triwulan atau akhir proyek untuk menyadari kebocoran/penumpukan serapan, sehingga bisa segera berkoordinasi dengan Unit Keuangan.',
        },
        {
          title: 'Batas Cakupan QUILL',
          text: 'QUILL berfokus pada sisi serapan BVA anggaran. Untuk membaca apakah serapan tersebut sebanding dengan capaian keluaran dan hasil program, PM melanjutkannya di TILIK.',
        },
      ],
      callout: {
        tone: 'info',
        title: 'Demo Langsung oleh Fasilitator (Live Walkthrough QUILL)',
        text: 'Pada bagian ini, fasilitator akan membuka aplikasi web QUILL secara langsung di layar proyektor untuk memperlihatkan tampilan BVA, cara membaca persentase serapan per pos anggaran, dan mengenali sinyal deviasi belanja.',
      },
    },
  },
  {
    materialId: 'MAT_S3_04',
    sessionId: 'SES_03',
    materialOrder: 4,
    title: 'Mengenal Platform TILIK: Capaian Keluaran & Hasil, Tracking Budget, dan Analisis',
    contentType: 'comparison',
    isRequired: true,
    content: {
      lead: 'TILIK membantu Manajer Proyek melihat kesehatan proyek secara utuh — menggabungkan capaian keluaran & hasil, tracking budget, serta analisis proyek dalam satu dashboard.',
      steps: [
        {
          title: '1. Capaian Keluaran (Output) & Hasil (Outcome)',
          text: 'Menampilkan sejauh mana kegiatan benar-benar menghasilkan keluaran dan perubahan (hasil) sesuai target periode berjalan, bukan sekadar jumlah acara terlaksana.',
        },
        {
          title: '2. Tracking Budget Terhubung Program',
          text: 'Memantau perkembangan anggaran secara berdampingan dengan progres program agar PM langsung melihat apakah dana yang terpakai sebanding dengan capaian di lapangan.',
        },
        {
          title: '3. Analisis Kesehatan & Sinyal Dini',
          text: 'Menyajikan ringkasan analisis lintas dimensi proyek untuk membantu PM mendeteksi deviasi lebih awal dan menentukan prioritas tindakan korektif.',
        },
        {
          title: '4. Perbandingan Ringkas QUILL vs TILIK',
          text: 'QUILL → fokus memantau serapan anggaran (BVA). TILIK → melihat capaian keluaran & hasil, tracking budget, sekaligus analisis kesehatan proyek secara menyeluruh.',
        },
      ],
      callout: {
        tone: 'warning',
        title: 'Demo Langsung oleh Fasilitator (Live Walkthrough TILIK)',
        text: 'Pada bagian ini, fasilitator akan membuka aplikasi web TILIK secara langsung di layar proyektor untuk memperlihatkan tampilan capaian keluaran & hasil, tracking budget, dan cara memanfaatkan analisisnya untuk mengambil keputusan proyek.',
      },
    },
  },
  {
    materialId: 'MAT_S4_01',
    sessionId: 'SES_04',
    materialOrder: 1,
    title: 'Membedakan Risiko, Masalah, dan Krisis',
    contentType: 'comparison',
    isRequired: true,
    content: {
      lead: 'Tidak seluruh risiko akan berkembang menjadi masalah atau krisis — kunci utamanya adalah deteksi sinyal peringatan dini.',
      table: {
        headers: ['Konsep', 'Ciri Utama', 'Fokus Respons PM'],
        rows: [
          ['Risiko', 'Peristiwa yang belum terjadi tetapi memiliki kemungkinan terjadi dan berdampak pada tujuan proyek.', 'Identifikasi sinyal peringatan dini dan siapkan mitigasi proaktif.'],
          ['Masalah (Issue)', 'Persoalan yang sudah terjadi dan mulai mengganggu pelaksanaan, biaya, kualitas, atau hubungan kerja.', 'Analisis akar persoalan, jalankan tindakan korektif, dan koordinasikan dampaknya.'],
          ['Krisis', 'Masalah besar atau mendadak yang mengancam keselamatan, keberlangsungan proyek, hukum, kepatuhan, atau reputasi organisasi.', 'Aktifkan mekanisme eskalasi resmi organisasi segera dan prioritaskan keselamatan.'],
        ],
      },
    },
  },
  {
    materialId: 'MAT_S4_02',
    sessionId: 'SES_04',
    materialOrder: 2,
    title: 'Sinyal Peringatan Dini, Mitigasi, dan Eskalasi',
    contentType: 'concept',
    isRequired: true,
    content: {
      lead: 'Mengelola risiko berarti bertindak sebelum biaya perbaikan menjadi terlalu mahal.',
      paragraphs: [
        'Sinyal peringatan dini sering muncul dalam bentuk kecil: komunikasi mitra melambat, kehadiran warga menurun dua kali berturut-turut, lembur staf meningkat tajam, atau laporan keuangan terlambat disiapkan.',
        'Setiap rencana mitigasi memerlukan penanggung jawab yang jelas dan sinyal pemicu. Pengambilan keputusan selalu memperhatikan batas kewenangan organisasi.',
      ],
      callout: {
        tone: 'danger',
        title: 'Prinsip Wajib Risiko Berat & Safeguarding',
        text: 'Risiko keselamatan, safeguarding, dugaan fraud, atau risiko berat lainnya WAJIB mengikuti mekanisme pelaporan dan eskalasi resmi organisasi terlepas dari skor matriks risiko. Utamakan keselamatan dan kerahasiaan; PM tidak melakukan investigasi sendiri di luar mandat.',
      },
    },
  },
  {
    materialId: 'MAT_S4_03',
    sessionId: 'SES_04',
    materialOrder: 3,
    title: 'Cara Membaca & Menggunakan Matriks Risiko 5×5',
    contentType: 'framework',
    isRequired: true,
    content: {
      lead: 'Matriks Risiko 5×5 membantu Manajer Proyek memetakan seberapa besar tingkat ancaman sebuah risiko sebelum dan sesudah mitigasi.',
      visual: 'risk_matrix_example',
      steps: [
        {
          title: 'Sumbu Vertikal (K1–K5) = Kemungkinan',
          text: 'Seberapa besar peluang risiko tersebut terjadi: K1 Sangat rendah · K2 Rendah · K3 Sedang · K4 Tinggi · K5 Sangat tinggi.',
        },
        {
          title: 'Sumbu Horizontal (D1–D5) = Dampak',
          text: 'Seberapa besar kerugian/gangguan jika risiko terjadi: D1 Sangat rendah · D2 Rendah · D3 Sedang · D4 Tinggi · D5 Sangat tinggi.',
        },
        {
          title: 'Rumus Skor = Kemungkinan (K) × Dampak (D)',
          text: 'Contoh: Kemungkinan Tinggi (K4) × Dampak Tinggi (D4) = Skor 16 (Zona Tinggi). Setelah mitigasi menjadi K2 × D4 = Skor 8 (turun 8 poin ke Zona Sedang).',
        },
        {
          title: 'Membaca Posisi Titik (● Awal → ★ Setelah Mitigasi)',
          text: 'Titik ● menunjukkan posisi risiko sebelum mitigasi; tanda ★ menunjukkan posisi risiko setelah mitigasi diterapkan. Mitigasi yang baik menggeser titik ke kiri atau ke bawah.',
        },
      ],
      table: {
        headers: ['Rentang Skor (K × D)', 'Zona Simulasi', 'Makna & Respons PM'],
        rows: [
          ['1 – 4', 'Rendah (Hijau)', 'Risiko terkendali; cukup dipantau berkala dalam tinjauan proyek rutin.'],
          ['5 – 14', 'Sedang (Kuning)', 'Perlu rencana mitigasi konkret, penanggung jawab jelas, dan pemantauan sinyal peringatan dini.'],
          ['15 – 25', 'Tinggi (Merah)', 'Prioritas mitigasi segera, rencana cadangan aktif, serta komunikasi/eskalasi ke manajemen sesuai kewenangan.'],
        ],
      },
      callout: {
        tone: 'warning',
        title: 'Catatan Ambang Simulasi & Pengecualian Wajib',
        text: 'Rentang 1–4 / 5–14 / 15–25 adalah ambang pembelajaran (bukan kebijakan risiko resmi Penabulu). Risiko keselamatan, safeguarding, atau dugaan fraud tetap wajib mengikuti eskalasi resmi terlepas dari skor matriks.',
      },
    },
  },
  {
    materialId: 'MAT_S5_01',
    sessionId: 'SES_05',
    materialOrder: 1,
    title: 'Memahami Matriks RACI dalam Manajemen Proyek Nonprofit',
    contentType: 'framework',
    isRequired: true,
    content: {
      lead: 'RACI adalah alat praktis untuk memperjelas siapa melakukan apa dan siapa memegang keputusan akhir — sehingga koordinasi lintas unit tidak lagi abu-abu.',
      steps: [
        {
          title: 'R — Responsible (Pelaksana)',
          text: 'Pihak yang mengerjakan tugas atau menyiapkan bahan/keluaran secara langsung. Boleh lebih dari satu orang/unit, asalkan pembagian tugasnya tegas.',
        },
        {
          title: 'A — Accountable (Penanggung Jawab Akhir & Pemegang Keputusan)',
          text: 'Pihak tunggal yang memegang otoritas persetujuan dan bertanggung jawab penuh atas hasil akhir. ATURAN EMAS RACI: wajib tepat SATU pihak “A” untuk setiap keputusan atau keluaran!',
        },
        {
          title: 'C — Consulted (Dikonsultasikan)',
          text: 'Pihak yang memiliki keahlian teknis, kepatuhan, atau terdampak langsung dan WAJIB dimintai masukan sebelum keputusan ditetapkan (komunikasi dua arah).',
        },
        {
          title: 'I — Informed (Diinformasikan)',
          text: 'Pihak yang perlu menerima pembaruan perkembangan atau keputusan akhir agar pekerjaannya tetap selaras, tanpa harus masuk dalam proses persetujuan (komunikasi satu arah).',
        },
      ],
      callout: {
        tone: 'warning',
        title: 'Mengapa Aturan “Tepat Satu A (Accountable)” Sangat Penting?',
        text: 'Jika ada 0 pihak A, tidak ada yang merasa bertanggung jawab saat masalah muncul. Jika ada lebih dari 1 pihak A, keputusan rawan saling lempar atau bentrok kewenangan. Bedakan pula mana yang benar-benar perlu C vs cukup I agar proses tidak terlalu birokratis.',
      },
    },
  },
  {
    materialId: 'MAT_S5_02',
    sessionId: 'SES_05',
    materialOrder: 2,
    title: 'Contoh Penerapan Matriks RACI pada Proyek Nonprofit',
    contentType: 'example',
    isRequired: true,
    content: {
      lead: 'Contoh simulasi berikut menggambarkan bagaimana RACI memetakan peran lintas unit secara jernih (contoh pembelajaran, bukan kebijakan resmi Penabulu):',
      table: {
        headers: ['Aktivitas / Keputusan Proyek', 'R (Pelaksana)', 'A (Keputusan Akhir)', 'C (Dikonsultasikan)', 'I (Diinformasikan)'],
        rows: [
          [
            'Menyusun usulan realokasi anggaran > ambang batas',
            'Manajer Proyek & Staf Keuangan Proyek',
            'Direktur Program / Eksekutif (sesuai SOP & donor)',
            'Unit Keuangan, Donor (bila kontrak mensyaratkan)',
            'Tim Proyek, Mitra Pelaksana',
          ],
          [
            'Menyiapkan & mengirim laporan naratif-keuangan donor',
            'Tim Proyek, Mitra, Staf Keuangan',
            'Manajer Proyek / Direktur Program (sesuai otoritas)',
            'Unit MEAL & KM, Unit Keuangan',
            'Direktur Eksekutif',
          ],
          [
            'Menangani keterlambatan laporan & kinerja mitra',
            'Manajer Proyek & Koordinator Lapangan',
            'Manajer Proyek (atau Direktur Program bila eskalasi)',
            'Unit Keuangan, Unit MEAL & KM',
            'Tim Proyek',
          ],
          [
            'Menangani dugaan pelanggaran safeguarding',
            'Focal Point Safeguarding (sesuai mekanisme resmi)',
            'Pimpinan / Komite sesuai SOP Safeguarding',
            'Unit SDM / Legal (bila relevan, jaga kerahasiaan)',
            'Hanya pihak berwenang (terbatas & rahasia)',
          ],
        ],
      },
    },
  },
  {
    materialId: 'MAT_S5_03',
    sessionId: 'SES_05',
    materialOrder: 3,
    title: 'Dari Mana Kewenangan Manajer Proyek Berasal?',
    contentType: 'concept',
    isRequired: true,
    content: {
      lead: 'Kewenangan PM tidak ditentukan semata-mata oleh nama jabatan.',
      paragraphs: [
        'Dalam organisasi nonprofit yang akuntabel, batas kewenangan Manajer Proyek mengacu pada kebijakan organisasi (keuangan, pengadaan, SDM, safeguarding), isi perjanjian hibah/kontrak donor, delegasi kewenangan tertulis, serta alur persetujuan yang berlaku.',
        'Ketika terjadi ketidakjelasan kewenangan, langkah profesional bukan mengambil keputusan sepihak maupun membiarkan proyek macet, melainkan memetakan kesenjangan RACI tersebut dan membahasnya secara terstruktur bersama manajemen.',
      ],
      callout: {
        tone: 'warning',
        title: 'Catatan Penting Sesi 5',
        text: 'Latihan Matriks RACI pada sesi ini bertujuan memetakan persepsi praktik saat ini dan usulan perbaikan dari masing-masing PM. Penetapan kewenangan resmi organisasi memerlukan validasi manajemen dan kebijakan Yayasan Penabulu.',
      },
    },
  },
  {
    materialId: 'MAT_S6_01',
    sessionId: 'SES_06',
    materialOrder: 1,
    title: 'Menjembatani Pelatihan ke Perubahan 30 Hari',
    contentType: 'takeaway',
    isRequired: true,
    content: {
      lead: 'Pelatihan enam jam hari ini baru menjadi langkah awal. Perubahan nyata terjadi saat kebiasaan kerja kita di proyek ikut bergeser — mari wujudkan melalui Komitmen Perbaikan 30 Hari Anda pada slide berikutnya!',
      highlights: [
        'HENTIKAN — satu kebiasaan operasional/teknis yang tidak lagi perlu Anda pegang sendiri.',
        'PERBAIKI — satu praktik pengelolaan yang sudah ada agar lebih konsisten dan berbasis bukti.',
        'MULAI — satu praktik baru (tinjauan deviasi QUILL/TILIK, sinyal dini risiko, atau kejelasan RACI).',
        'DUKUNGAN — dukungan spesifik yang Anda butuhkan dari tim atau organisasi agar perubahan berjalan.',
      ],
      callout: {
        tone: 'info',
        title: 'Siap Menulis Komitmen 30 Hari Anda?',
        text: 'Pada slide berikutnya, silakan isi Komitmen Perbaikan 30 Hari secara jujur dan realistis. Ringkasan rencana perbaikan kelas akan ditampilkan secara anonim di layar bersama sebagai inspirasi, lalu Anda dapat mencetak Ringkasan Pribadi & mengunduh modul materi lengkap.',
      },
    },
  },
];

export const EXERCISES: ExerciseDef[] = [
  {
    exerciseId: 'TIME_ALLOCATION',
    sessionId: 'SES_00',
    exerciseOrder: 1,
    exerciseTitle: 'Ke Mana Waktu Saya Pergi?',
    exerciseType: 'percentage_allocation',
    responseScope: 'individual',
    instructions: 'Jika seluruh waktu kerja Anda sebagai Manajer Proyek dalam satu bulan terakhir adalah 100%, bagaimana Anda membagi waktu tersebut ke tujuh kategori berikut? Total harus tepat 100%.',
    analysisRuleId: 'TIME_ALLOCATION_RULE',
    privacyLevel: 'aggregate',
    isRequired: true,
    defaultTimerMinutes: 5,
    configuration: {
      min: 0,
      max: 100,
      step: 5,
      categories: [
        { id: 'cat_1', label: 'Menyiapkan dan melaksanakan kegiatan', group: 'A' },
        { id: 'cat_2', label: 'Mengurus administrasi dan laporan', group: 'A' },
        { id: 'cat_3', label: 'Berkoordinasi dengan donor dan mitra', group: 'B' },
        { id: 'cat_4', label: 'Mengelola dan mengembangkan tim', group: 'C' },
        { id: 'cat_5', label: 'Menganalisis kemajuan proyek', group: 'C' },
        { id: 'cat_6', label: 'Mengantisipasi risiko dan persoalan', group: 'C' },
        { id: 'cat_7', label: 'Merencanakan dan mengambil keputusan', group: 'C' },
      ],
    },
  },
  {
    exerciseId: 'CAPACITY_SELF_ASSESSMENT',
    sessionId: 'SES_00',
    exerciseOrder: 2,
    exerciseTitle: 'Peta Kapasitas Saya',
    exerciseType: 'rating_scale',
    responseScope: 'individual',
    instructions: 'Nilai persepsi kapasitas Anda saat ini pada delapan dimensi berikut (skala 1–5). Hasil ini bersifat refleksi pribadi untuk pembelajaran, bukan penilaian kinerja formal.',
    analysisRuleId: 'CAPACITY_RADAR_RULE',
    privacyLevel: 'aggregate',
    isRequired: true,
    defaultTimerMinutes: 5,
    configuration: {
      min: 1,
      max: 5,
      allowPrioritySelection: true,
      scaleLabels: {
        1: 'Belum memahami dan membutuhkan pendampingan intensif',
        2: 'Memahami dasar, tetapi masih membutuhkan bantuan',
        3: 'Mampu menjalankan dengan dukungan terbatas',
        4: 'Mampu menjalankan secara mandiri',
        5: 'Mampu menjalankan secara mandiri dan mendampingi orang lain',
      },
      dimensions: [
        { id: 'cap_1', label: 'Perencanaan proyek' },
        { id: 'cap_2', label: 'Pengelolaan keuangan' },
        { id: 'cap_3', label: 'Kepemimpinan dan pengelolaan tim' },
        { id: 'cap_4', label: 'Pengelolaan kemitraan' },
        { id: 'cap_5', label: 'Pemantauan dan analisis kemajuan proyek' },
        { id: 'cap_6', label: 'Pengelolaan risiko' },
        { id: 'cap_7', label: 'Pengambilan keputusan' },
        { id: 'cap_8', label: 'Kepatuhan dan akuntabilitas' },
      ],
    },
  },
  {
    exerciseId: 'LEARNING_EXPECTATIONS',
    sessionId: 'SES_00',
    exerciseOrder: 3,
    exerciseTitle: 'Survei Tantangan dan Harapan',
    exerciseType: 'text_reflection',
    responseScope: 'individual',
    instructions: 'Bagikan tantangan nyata dan harapan belajar Anda. Kategori tantangan digunakan untuk pemetaan agregat kelas.',
    analysisRuleId: 'LEARNING_EXPECTATIONS_RULE',
    privacyLevel: 'moderated_public',
    isRequired: true,
    defaultTimerMinutes: 5,
    configuration: {
      categoryRequired: true,
      categoryLabel: 'Kategori tantangan utama Anda',
      categoryOptions: APP_CONFIG.CHALLENGE_CATEGORIES,
      fields: [
        { id: 'biggest_challenge', label: 'Apa tantangan terbesar Anda sebagai Manajer Proyek saat ini?', required: true, placeholder: 'Tuliskan secara ringkas berdasarkan pengalaman proyek Anda...' },
        { id: 'skill_to_strengthen', label: 'Apa satu kemampuan yang ingin Anda perkuat melalui pelatihan ini?', required: true, placeholder: 'Contoh: membaca deviasi keuangan vs keluaran, mengelola kinerja mitra...' },
        { id: 'org_system_issue', label: 'Apa persoalan sistem organisasi yang paling memengaruhi pekerjaan Anda?', required: false, placeholder: 'Opsional: proses administrasi, kejelasan kewenangan, koordinasi antarunit...' },
      ],
    },
  },
  {
    exerciseId: 'PM_ROLE_CLASSIFICATION',
    sessionId: 'SES_01',
    exerciseOrder: 1,
    exerciseTitle: 'Haruskah Saya Mengerjakan Ini?',
    exerciseType: 'classification',
    responseScope: 'individual',
    instructions: 'Untuk setiap situasi di bawah ini, pilih 1 dari 4 batas tindakan yang paling tepat bagi Manajer Proyek (MECE — tidak tumpang tindih): (1) Kerjakan sendiri, (2) Delegasikan ke tim sambil awasi mutu, (3) Koordinasikan lintas pihak, atau (4) Eskalasi / minta persetujuan pimpinan & donor.',
    analysisRuleId: 'ROLE_CLASSIFICATION_RULE',
    privacyLevel: 'aggregate',
    isRequired: true,
    defaultTimerMinutes: 10,
    configuration: {
      options: [
        'Kerjakan sendiri (PM)',
        'Delegasikan ke tim (PM awasi mutu)',
        'Koordinasikan lintas pihak',
        'Eskalasi / minta persetujuan',
      ],
      situations: ROLE_CLASSIFICATION_SITUATIONS,
    },
  },
  {
    exerciseId: 'PM_DEPENDENCY_REFLECTION',
    sessionId: 'SES_01',
    exerciseOrder: 2,
    exerciseTitle: 'Refleksi: Dua Minggu Tanpa Kehadiran PM',
    exerciseType: 'single_choice',
    responseScope: 'individual',
    instructions: 'Jika Anda tidak berada di kantor selama dua minggu, apakah proyek Anda tetap dapat berjalan dengan baik?',
    analysisRuleId: 'DEPENDENCY_REFLECTION_RULE',
    privacyLevel: 'aggregate',
    isRequired: true,
    defaultTimerMinutes: 5,
    configuration: {
      requireReason: true,
      reasonLabel: 'Jelaskan alasan jawaban Anda (faktor tim, delegasi, atau sistem kerja)',
      options: [
        { id: 'yes_mostly', label: 'Ya, sebagian besar.' },
        { id: 'yes_with_obstacles', label: 'Ya, tetapi terdapat beberapa hambatan.' },
        { id: 'no_delayed', label: 'Tidak, banyak pekerjaan akan tertunda.' },
        { id: 'unsure', label: 'Belum dapat memastikan.' },
      ],
    },
  },
  {
    exerciseId: 'RESULTS_CHAIN_CLASSIFICATION',
    sessionId: 'SES_02',
    exerciseOrder: 1,
    exerciseTitle: 'Latihan Rantai Perubahan: Dari Kegiatan Menuju Dampak (2 Kasus)',
    exerciseType: 'classification',
    responseScope: 'individual',
    instructions: 'Tebak posisi setiap pernyataan pada dua kasus proyek nonprofit berikut: apakah termasuk Kegiatan (Activity), Keluaran (Output), Pemanfaatan Keluaran (Use of Output), Hasil (Outcome), atau Dampak (Impact)? Setelah kirim jawaban, Anda langsung melihat mana yang tepat dan pembahasannya.',
    analysisRuleId: 'RESULTS_CHAIN_RULE',
    privacyLevel: 'aggregate',
    isRequired: true,
    defaultTimerMinutes: 8,
    configuration: {
      options: RESULTS_CHAIN_OPTIONS,
      situations: RESULTS_CHAIN_SITUATIONS,
      facilitatorDiscussion: [
        'Titik yang paling sering tertukar adalah antara Keluaran (Output), Pemanfaatan Keluaran (Use of Output), dan Hasil (Outcome).',
        'Keluaran selesai begitu acara/dokumen jadi; Pemanfaatan Keluaran terjadi saat sasaran mulai memakainya; Hasil adalah perubahan nyata yang muncul setelah pemanfaatan berlangsung.',
        'Manajer Proyek tidak boleh berhenti mengukur di Kegiatan & Keluaran saja—melainkan memastikan keluaran benar-benar dimanfaatkan menuju Hasil.',
      ],
    },
  },
  {
    exerciseId: 'PROJECT_READINESS_CHECK',
    sessionId: 'SES_02',
    exerciseOrder: 2,
    exerciseTitle: 'Pemeriksaan Instrumen Proyek',
    exerciseType: 'readiness_checklist',
    responseScope: 'individual',
    instructions: 'Periksa ketersediaan dan pemanfaatan 24 instrumen pada proyek yang sedang atau terakhir Anda kelola. Pilih N/A apabila instrumen tidak relevan dengan karakteristik proyek Anda.',
    analysisRuleId: 'READINESS_CHECK_RULE',
    privacyLevel: 'aggregate',
    isRequired: true,
    defaultTimerMinutes: 10,
    configuration: {
      scaleOptions: [
        { value: 0, label: '0 — Belum tersedia' },
        { value: 1, label: '1 — Belum konsisten' },
        { value: 2, label: '2 — Mutakhir & dipakai' },
        { value: 'NA', label: 'N/A — Tidak relevan' },
      ],
      dimensions: [
        { id: 'dim_1', label: 'Hasil dan perubahan', indicators: [{ id: 'ind_1_1', label: 'Kerangka hasil proyek' }, { id: 'ind_1_2', label: 'Indikator dan target' }, { id: 'ind_1_3', label: 'Data dasar dan mekanisme pengukuran' }] },
        { id: 'dim_2', label: 'Ruang lingkup dan kegiatan', indicators: [{ id: 'ind_2_1', label: 'Dokumen kontrak' }, { id: 'ind_2_2', label: 'Rencana kerja' }, { id: 'ind_2_3', label: 'Daftar kewajiban proyek' }] },
        { id: 'dim_3', label: 'Keuangan', indicators: [{ id: 'ind_3_1', label: 'Anggaran proyek' }, { id: 'ind_3_2', label: 'Perbandingan anggaran dan realisasi' }, { id: 'ind_3_3', label: 'Proyeksi pengeluaran' }] },
        { id: 'dim_4', label: 'Waktu', indicators: [{ id: 'ind_4_1', label: 'Jadwal pelaksanaan' }, { id: 'ind_4_2', label: 'Target setiap periode' }, { id: 'ind_4_3', label: 'Jadwal pelaporan' }] },
        { id: 'dim_5', label: 'Tim', indicators: [{ id: 'ind_5_1', label: 'Pembagian tanggung jawab' }, { id: 'ind_5_2', label: 'Target kinerja staf' }, { id: 'ind_5_3', label: 'Mekanisme koordinasi rutin' }] },
        { id: 'dim_6', label: 'Kemitraan', indicators: [{ id: 'ind_6_1', label: 'Perjanjian kemitraan' }, { id: 'ind_6_2', label: 'Target dan kewajiban mitra' }, { id: 'ind_6_3', label: 'Mekanisme peninjauan kinerja mitra' }] },
        { id: 'dim_7', label: 'Risiko dan kepatuhan', indicators: [{ id: 'ind_7_1', label: 'Daftar risiko' }, { id: 'ind_7_2', label: 'Rencana mitigasi' }, { id: 'ind_7_3', label: 'Daftar kewajiban kepatuhan' }] },
        { id: 'dim_8', label: 'Kualitas dan akuntabilitas', indicators: [{ id: 'ind_8_1', label: 'Standar kualitas pekerjaan' }, { id: 'ind_8_2', label: 'Mekanisme pengaduan dan umpan balik' }, { id: 'ind_8_3', label: 'Rencana perlindungan dan inklusi' }] },
      ],
    },
  },
  {
    exerciseId: 'MINIMUM_PROJECT_STANDARD',
    sessionId: 'SES_02',
    exerciseOrder: 3,
    exerciseTitle: 'Refleksi Standar Minimum Instrumen Proyek',
    exerciseType: 'text_reflection',
    responseScope: 'individual',
    instructions: 'Pilih satu atau lebih opsi yang paling sesuai dengan pengalaman Anda pada tiap pertanyaan berikut. Bila ada gagasan di luar daftar, silakan tambahkan pada kolom "Lainnya".',
    analysisRuleId: 'MINIMUM_STANDARD_RULE',
    privacyLevel: 'aggregate',
    isRequired: true,
    defaultTimerMinutes: 8,
    configuration: {
      fields: [
        {
          id: 'minimum_standard',
          label: 'Instrumen apa yang seharusnya menjadi standar minimum setiap proyek?',
          required: true,
          allowOther: true,
          options: [
            'Kerangka hasil, indikator & target proyek',
            'Dokumen kontrak & daftar kewajiban donor',
            'Rencana kerja & jadwal pelaksanaan',
            'Anggaran, BVA (realisasi vs anggaran) & proyeksi pengeluaran',
            'Pembagian peran (RACI) & koordinasi tim rutin',
            'Daftar risiko & rencana mitigasi dasar',
            'Jadwal pelaporan & mekanisme umpan balik/safeguarding',
          ],
        },
        {
          id: 'scalable_instruments',
          label: 'Instrumen apa yang dapat disesuaikan dengan skala proyek?',
          required: true,
          allowOther: true,
          options: [
            'Perjanjian & tinjauan kinerja kemitraan (khusus proyek bermitra)',
            'Survei data dasar (baseline) & evaluasi eksternal',
            'Prosedur pengadaan bertingkat & audit khusus',
            'Rencana inklusi, gender & safeguarding rinci',
            'Sistem pelaporan berlapis lintas kabupaten/wilayah',
          ],
        },
        {
          id: 'org_to_develop',
          label: 'Instrumen apa yang perlu dikembangkan oleh organisasi?',
          required: true,
          allowOther: true,
          options: [
            'Template standar minimum proyek (ringkas untuk proyek kecil & besar)',
            'Matriks delegasi kewenangan (RACI) lintas unit tertulis',
            'Template proyeksi pengeluaran (forecast) selaras BVA QUILL',
            'Panduan pemantauan kesehatan proyek terintegrasi TILIK',
            'Template daftar risiko & alur eskalasi standar Penabulu',
            'SOP manajemen kinerja & verifikasi mitra',
          ],
        },
        {
          id: 'unit_support_needed',
          label: 'Dukungan apa yang dibutuhkan dari unit lain (Keuangan, MEAL, SDM, Operasional)?',
          required: true,
          allowOther: true,
          options: [
            'Unit Keuangan: BVA & proyeksi kas tepat waktu dan mudah dibaca',
            'Unit MEAL & KM: pendampingan indikator, verifikasi mutu & TILIK',
            'Unit SDM: dukungan rekrutmen, orientasi & beban kerja staf',
            'Unit Operasional/Pengadaan: alur logistik & pengadaan yang cepat dan jelas',
            'Manajemen/Pimpinan: kejelasan batas kewenangan & eskalasi keputusan',
          ],
        },
      ],
    },
  },
  {
    exerciseId: 'PROJECT_HEALTH_SIMULATOR',
    sessionId: 'SES_03',
    exerciseOrder: 1,
    exerciseTitle: 'Simulator Kesehatan Proyek (Studi Kasus Fiktif)',
    exerciseType: 'case_simulation',
    responseScope: 'individual',
    instructions: 'Pelajari seluruh tab data kasus fiktif di bawah ini secara mandiri. Nilai status kesehatan tujuh dimensi proyek berdasarkan bukti (status Merah wajib menyertakan tindakan prioritas; Abu-abu wajib menyebutkan informasi tambahan yang dibutuhkan).',
    analysisRuleId: 'HEALTH_SIMULATOR_RULE',
    privacyLevel: 'aggregate',
    isRequired: true,
    defaultTimerMinutes: 20,
    configuration: {
      caseData: {
        isFictionalNotice: 'STUDI KASUS SIMULASI PEMBELAJARAN (WE for JET) — Profil proyek mengadaptasi skala WE for JET (Rp11 miliar, 6 mitra, 3 kabupaten, 5 staf), sedangkan angka capaian & kendala di bawah ini adalah skenario fiktif untuk latihan analisis kesehatan proyek, bukan laporan kondisi aktual proyek.',
        projectName: 'WE for JET — Proyek Pemberdayaan Perempuan untuk Transisi Energi Berkeadilan (Simulasi)',
        overview: {
          duration: '24 bulan',
          elapsed: '12 bulan (50%)',
          totalBudget: 11000000000,
          partnersCount: '6 organisasi mitra',
          interventionAreas: '3 kabupaten',
          staffCount: '5 orang staf proyek',
        },
        performanceMetrics: [
          { id: 'budget', label: 'Penyerapan anggaran', targetPct: 55, actualPct: 72 },
          { id: 'activities', label: 'Pelaksanaan kegiatan', targetPct: 65, actualPct: 80 },
          { id: 'outputs', label: 'Pencapaian keluaran', targetPct: 60, actualPct: 45 },
          { id: 'outcomes', label: 'Pencapaian hasil', targetPct: 30, actualPct: 20 },
          { id: 'reach', label: 'Jangkauan masyarakat', targetPct: 50, actualPct: 35 },
        ],
        financial: {
          totalBudget: 11000000000,
          plannedSpend: 6050000000,
          actualSpend: 7920000000,
          remainingBudget: 3080000000,
          plannedPct: 55,
          actualPct: 72,
        },
        tabs: {
          overviewNarrative:
            'Bayangkan Anda memimpin proyek simulasi “WE for JET” berdurasi 24 bulan dengan anggaran total Rp11 miliar, dijalankan bersama 5 orang staf proyek dan 6 organisasi mitra di 3 kabupaten. Saat ini proyek tepat berada di tengah jalan (bulan ke-12 / 50% waktu berlalu). Baca setiap tab di bawah ini seperti membaca laporan nyata proyek Anda.',
          programNarrative:
            'Di lapangan, tim dan 6 mitra terlihat sangat sibuk: 80% kegiatan sudah terlaksana (melampaui target bulan ke-12 sebesar 65%) karena digelar beberapa kegiatan tambahan untuk mengejar target. Namun saat kita melihat hasilnya, baru 45% keluaran yang tercapai (padahal targetnya 60%), pencapaian hasil baru 20% (target 30%), dan warga yang terjangkau baru 35% (target 50%). Artinya, banyak acara berlangsung, tetapi perubahan yang ditargetkan masih tertinggal cukup jauh.',
          financialNarrative:
            'Dari total anggaran Rp11 miliar, rencana pengeluaran hingga bulan ke-12 seharusnya Rp6,05 miliar (55%). Kenyataannya, uang yang sudah terpakai mencapai Rp7,92 miliar (72%) — artinya pengeluaran sudah melampaui rencana sebesar +Rp1,87 miliar (+17 poin %). Sisa dana tinggal Rp3,08 miliar untuk menopang 12 bulan ke depan bersama 6 mitra sekaligus mengejar 55% keluaran yang belum tercapai, sementara proyeksi biaya tersisa belum dibuat.',
          teamNarrative:
            'Dengan anggaran Rp11 miliar dan 6 mitra di 3 kabupaten, proyek ini dikelola oleh tim ramping sebanyak 5 orang staf proyek. Satu staf kunci baru saja mengundurkan diri bulan lalu dan penggantinya belum ada. Karena tim juga menambah berbagai kegiatan untuk mengejar target, beban kerja 4 staf tersisa semakin padat dan rawan kelelahan.',
          partnershipNarrative:
            'Dari 6 organisasi mitra pelaksana lokal di 3 kabupaten, 2 mitra terlambat menyampaikan laporan kegiatan maupun laporan keuangan pada periode terakhir. Sampai hari ini, tim proyek yang ramping belum sempat melakukan verifikasi langsung ke lapangan untuk mencari tahu apa yang sebenarnya terjadi pada kedua mitra tersebut.',
          riskNarrative:
            'Kelompok perempuan dan warga di dua kecamatan mulai mengeluhkan jadwal kegiatan yang sering bentrok dengan waktu kerja harian mereka. Selain itu, kualitas beberapa keluaran belum diverifikasi oleh tim MEAL, sementara donor sudah menjadwalkan kunjungan monitoring lapangan dalam 2 bulan lagi.',
          program: [
            'Pelaksanaan kegiatan mencapai 80% (target 65%), karena tim dan mitra menggelar sejumlah kegiatan tambahan untuk mengejar target.',
            'Pencapaian keluaran baru 45% (target 60%) dan pencapaian hasil baru 20% (target 30%).',
            'Jangkauan masyarakat baru 35% terhadap target periode berjalan 50%.',
            'Kualitas beberapa keluaran di lapangan belum diverifikasi oleh tim MEAL.',
          ],
          financial: [
            'Anggaran total Rp11.000.000.000 (24 bulan); rencana pengeluaran kumulatif bulan ke-12 sebesar Rp6.050.000.000 (55%).',
            'Realisasi pengeluaran sudah Rp7.920.000.000 (72%), atau melampaui rencana +Rp1.870.000.000 (+17 poin persentase).',
            'Sisa anggaran Rp3.080.000.000 harus menopang 12 bulan tersisa bersama 6 mitra beserta 55% keluaran yang belum tercapai.',
            'Belum tersedia rincian proyeksi biaya tersisa (forecast) per pos anggaran maupun status komitmen kontrak 6 mitra.',
          ],
          team: [
            'Total 5 orang staf proyek mengelola skala anggaran Rp11 miliar dan 6 mitra di 3 kabupaten.',
            'Satu staf kunci baru saja mengundurkan diri bulan lalu dan posisinya belum terisi.',
            'Beban pelaksanaan kegiatan tambahan meningkatkan jam kerja lembur 4 staf lapangan yang tersisa.',
          ],
          partnership: [
            'Proyek bekerja sama dengan 6 organisasi mitra pelaksana di 3 kabupaten.',
            'Dua dari enam mitra terlambat menyampaikan laporan naratif dan keuangan dalam periode terakhir.',
            'Belum dilakukan verifikasi lapangan terhadap penyebab keterlambatan laporan kedua mitra tersebut.',
          ],
          risk_accountability: [
            'Masyarakat di dua kecamatan mengeluhkan jadwal kegiatan yang tidak sesuai waktu luang warga.',
            'Donor menjadwalkan kunjungan monitoring lapangan dalam dua bulan ke depan.',
            'Sebagian kualitas keluaran belum diverifikasi sementara mekanisme tindak lanjut umpan balik warga belum tuntas.',
          ],
        },
      },
      progressiveUpdates: [
        {
          stageId: 'base',
          label: 'Tahap 1 — Informasi Dasar',
          items: [
            'Data kuantitatif program, keuangan (Rp11 miliar), dan profil umum WE for JET tersedia pada tab di atas.',
            'Perhatikan kesenjangan antara kegiatan (80%), serapan anggaran (72% / Rp7,92 miliar), dan keluaran (45%).',
          ],
        },
        {
          stageId: 'stage_2_partner_team',
          label: 'Tahap 2 — Pembaruan Mitra & Tim (Dibuka Fasilitator)',
          items: [
            'Salah satu dari dua mitra yang terlambat lapor mengalami pergantian koordinator lapangan tanpa pemberitahuan resmi.',
            'Dengan tim hanya 5 staf (1 mengundurkan diri), beban kerja 4 staf tersisa meningkat tajam dalam mendampingi 6 mitra di 3 kabupaten.',
          ],
        },
        {
          stageId: 'stage_3_community_donor',
          label: 'Tahap 3 — Pembaruan Masyarakat & Donor (Dibuka Fasilitator)',
          items: [
            'Kelompok perempuan menyampaikan lokasi pelatihan jauh dan waktunya berbenturan dengan aktivitas ekonomi harian.',
            'Donor meminta laporan proyeksi anggaran (sisa Rp3,08 miliar) dan rencana pemulihan target keluaran sebelum kunjungan monitoring 2 bulan mendatang.',
          ],
        },
      ],
      dimensions: [
        { id: 'health_program', label: 'Program dan hasil' },
        { id: 'health_finance', label: 'Keuangan' },
        { id: 'health_time', label: 'Waktu dan pelaksanaan' },
        { id: 'health_team', label: 'Tim' },
        { id: 'health_partner', label: 'Kemitraan' },
        { id: 'health_quality', label: 'Kualitas dan akuntabilitas' },
        { id: 'health_risk', label: 'Risiko dan kepatuhan' },
      ],
      facilitatorDiscussion: [
        'Banyak kegiatan terlaksana (80%) belum tentu menunjukkan keberhasilan ketika keluaran (45%), hasil (20%), dan jangkauan (35%) tertinggal.',
        'Penyerapan anggaran 72% (Rp7,92 miliar; +Rp1,87 miliar di atas rencana Rp6,05 miliar) dengan sisa Rp3,08 miliar untuk 12 bulan bersama 6 mitra memerlukan analisis proyeksi biaya segera.',
        'Rasio 5 staf proyek (1 mengundurkan diri) untuk Rp11 miliar dan 6 mitra di 3 kabupaten menunjukkan risiko kapasitas tim yang perlu ditangani secara realistis.',
        'Keterlambatan laporan dari 2 dari 6 mitra dapat menutupi persoalan pelaksanaan, kualitas, atau tata kelola keuangan mitra.',
        'Keluhan masyarakat mengenai jadwal kegiatan menunjukkan celah akuntabilitas yang wajib ditindaklanjuti.',
        'Tindakan korektif harus terhubung dengan akar persoalan, bukan sekadar menambah kegiatan baru.',
        'PM wajib mempertimbangkan batas kewenangan sebelum mengubah rencana kerja, target, atau realokasi anggaran.',
        'Informasi kesehatan proyek — termasuk melalui QUILL (BVA) & TILIK Dashboard — harus dipakai mengambil keputusan, bukan sekadar pelaporan.',
      ],
    },
  },
  {
    exerciseId: 'CORRECTIVE_ACTION_PLAN',
    sessionId: 'SES_03',
    exerciseOrder: 2,
    exerciseTitle: 'Rencana Tindakan Korektif Individu',
    exerciseType: 'dynamic_table',
    responseScope: 'individual',
    instructions: 'Susun rencana tindakan korektif berdasarkan diagnosis studi kasus Anda di atas (minimal 1 tindakan, tandai 1 hingga 3 tindakan sebagai prioritas utama).',
    analysisRuleId: 'CORRECTIVE_ACTION_RULE',
    privacyLevel: 'aggregate',
    isRequired: true,
    defaultTimerMinutes: 15,
    configuration: {
      minRows: 1,
      requirePriorities: 3,
      columns: [
        { id: 'issue', label: 'Persoalan', required: true },
        { id: 'rootCause', label: 'Akar persoalan', required: true },
        { id: 'action', label: 'Tindakan', required: true },
        { id: 'owner', label: 'Penanggung jawab', required: true },
        { id: 'stakeholders', label: 'Pihak yang perlu dilibatkan', required: false },
        { id: 'deadline', label: 'Tenggat waktu', required: true },
        { id: 'indicator', label: 'Indikator penyelesaian', required: true },
        { id: 'escalation', label: 'Kebutuhan persetujuan / eskalasi', required: true },
      ],
    },
  },
  {
    exerciseId: 'DECISION_SIMULATOR',
    sessionId: 'SES_04',
    exerciseOrder: 1,
    exerciseTitle: 'Simulasi Pengambilan Keputusan Bertahap',
    exerciseType: 'branching_scenario',
    responseScope: 'individual',
    instructions: 'Pilih skenario di bawah ini dan ambil keputusan pada setiap tahap. Tahap berikutnya akan menyesuaikan dengan konsekuensi pilihan Anda. Selesaikan minimal 1 skenario.',
    analysisRuleId: 'DECISION_SIMULATOR_RULE',
    privacyLevel: 'aggregate',
    isRequired: true,
    defaultTimerMinutes: 15,
    configuration: {
      scenarios: DECISION_SCENARIOS,
    },
  },
  {
    exerciseId: 'RISK_MATRIX',
    sessionId: 'SES_04',
    exerciseOrder: 2,
    exerciseTitle: 'Peta Risiko Interaktif 5×5',
    exerciseType: 'risk_matrix',
    responseScope: 'individual',
    instructions: 'Petakan minimal satu risiko proyek (hindari data pribadi/kasus safeguarding nyata). Nilai kemungkinan dan dampak sebelum serta sesudah mitigasi (skala 1–5).',
    analysisRuleId: 'RISK_MATRIX_RULE',
    privacyLevel: 'aggregate',
    isRequired: true,
    defaultTimerMinutes: 10,
    configuration: {
      probabilityScale: [
        { value: 1, label: '1 — Sangat rendah' },
        { value: 2, label: '2 — Rendah' },
        { value: 3, label: '3 — Sedang' },
        { value: 4, label: '4 — Tinggi' },
        { value: 5, label: '5 — Sangat tinggi' },
      ],
      impactScale: [
        { value: 1, label: '1 — Sangat rendah' },
        { value: 2, label: '2 — Rendah' },
        { value: 3, label: '3 — Sedang' },
        { value: 4, label: '4 — Tinggi' },
        { value: 5, label: '5 — Sangat tinggi' },
      ],
      thresholds: APP_CONFIG.DEFAULT_RISK_THRESHOLDS,
    },
  },
  {
    exerciseId: 'ORGANISATIONAL_ROLE_MATRIX',
    sessionId: 'SES_05',
    exerciseOrder: 1,
    exerciseTitle: 'Latihan Matriks RACI: Menilai Kesesuaian Peran di Organisasi',
    exerciseType: 'role_matrix',
    responseScope: 'individual',
    instructions: 'Petakan RACI (R = Responsible / Pelaksana, A = Accountable / Pemegang Keputusan Akhir, C = Consulted / Dikonsultasikan, I = Informed / Diinformasikan) sesuai pemahaman Anda terhadap tugas dan fungsi di organisasi saat ini. Pilih tepat satu A untuk setiap situasi yang Anda isi.',
    analysisRuleId: 'ROLE_MATRIX_RULE',
    privacyLevel: 'aggregate',
    isRequired: true,
    defaultTimerMinutes: 15,
    configuration: {
      parties: APP_CONFIG.DEFAULT_ORG_PARTIES,
      situations: ROLE_MATRIX_SITUATIONS,
    },
  },
  {
    exerciseId: 'ORGANISATIONAL_IDEA_WALL',
    sessionId: 'SES_05',
    exerciseOrder: 2,
    exerciseTitle: 'Dinding Gagasan Perbaikan Organisasi',
    exerciseType: 'idea_wall',
    responseScope: 'individual',
    instructions: 'Ruang Aman & Anonim: Apa yang perlu Penabulu perbaiki agar Manajer Proyek dapat menjalankan fungsi manajerial secara lebih efektif? Gagasan Anda langsung tampil secara anonim (tanpa nama). Saat pemilihan dibuka, pilih maksimal 3 gagasan prioritas.',
    analysisRuleId: 'IDEA_WALL_RULE',
    privacyLevel: 'moderated_public',
    isRequired: true,
    defaultTimerMinutes: 10,
    configuration: {
      promptQuestion: 'Apa yang perlu Penabulu perbaiki agar Manajer Proyek dapat menjalankan fungsi manajerial secara lebih efektif?',
      categories: APP_CONFIG.IDEA_CATEGORIES,
      maxVotes: APP_CONFIG.MAX_VOTES_PER_PARTICIPANT,
    },
  },
  {
    exerciseId: 'ACTION_COMMITMENT',
    sessionId: 'SES_06',
    exerciseOrder: 1,
    exerciseTitle: 'Komitmen Perbaikan 30 Hari',
    exerciseType: 'commitment_form',
    responseScope: 'individual',
    instructions: 'Susun komitmen perbaikan 30 hari Anda menggunakan kerangka HENTIKAN, PERBAIKI, MULAI, dan DUKUNGAN. Komitmen ini dapat dicetak dan diperbarui kembali status pelaksanaannya.',
    analysisRuleId: 'COMMITMENT_RULE',
    privacyLevel: 'private',
    isRequired: true,
    defaultTimerMinutes: 5,
    configuration: {
      types: [
        { id: 'HENTIKAN', label: 'HENTIKAN', subtitle: 'Praktik yang tidak lagi akan saya lakukan' },
        { id: 'PERBAIKI', label: 'PERBAIKI', subtitle: 'Praktik yang perlu saya tingkatkan' },
        { id: 'MULAI', label: 'MULAI', subtitle: 'Praktik baru yang akan saya terapkan' },
        { id: 'DUKUNGAN', label: 'DUKUNGAN', subtitle: 'Dukungan organisasi yang saya butuhkan' },
      ],
      followUpStatuses: [
        { id: 'belum_dimulai', label: 'Belum dimulai' },
        { id: 'sedang_dilakukan', label: 'Sedang dilakukan' },
        { id: 'selesai', label: 'Selesai' },
        { id: 'tertunda', label: 'Tertunda' },
        { id: 'tidak_lagi_relevan', label: 'Tidak lagi relevan' },
      ],
    },
  },
  {
    exerciseId: 'TRAINING_EVALUATION',
    sessionId: 'SES_06',
    exerciseOrder: 2,
    exerciseTitle: 'Evaluasi Pembelajaran',
    exerciseType: 'rating_scale',
    responseScope: 'individual',
    instructions: 'Berikan penilaian singkat Anda (skala 1–5) dan saran pengembangan untuk memperkuat pelatihan manajemen proyek Penabulu berikutnya.',
    analysisRuleId: 'TRAINING_EVALUATION_RULE',
    privacyLevel: 'aggregate',
    isRequired: true,
    defaultTimerMinutes: 5,
    configuration: {
      min: 1,
      max: 5,
      scaleLabels: { 1: 'Sangat kurang', 2: 'Kurang', 3: 'Cukup', 4: 'Baik', 5: 'Sangat baik' },
      items: [
        { id: 'eval_1', label: 'Seberapa relevan pelatihan ini dengan pekerjaan Anda?' },
        { id: 'eval_2', label: 'Seberapa membantu latihan dalam memahami fungsi Manajer Proyek?' },
        { id: 'eval_3', label: 'Seberapa membantu simulasi dalam memahami kesehatan proyek?' },
        { id: 'eval_4', label: 'Seberapa membantu diskusi dalam memahami kewenangan organisasi?' },
      ],
      openQuestions: [
        { id: 'key_learning', label: 'Pembelajaran paling penting hari ini', required: true },
        { id: 'need_strengthening', label: 'Materi yang masih membutuhkan penguatan', required: false },
        { id: 'suggestions', label: 'Saran pengembangan pelatihan berikutnya', required: false },
      ],
    },
  },
];

export function getExerciseById(exerciseId: string): ExerciseDef | undefined {
  return EXERCISES.find((e) => e.exerciseId === exerciseId);
}

export function getSessionById(sessionId: string): SessionDef | undefined {
  return SESSIONS.find((s) => s.sessionId === sessionId);
}

/**
 * Memformat konfigurasi latihan sesuai peran dan status visibilitas pembahasan & tahap kasus Sesi 3.
 */
export function formatExerciseForClient(
  exercise: ExerciseDef,
  control: ExerciseControlState,
  role: 'participant' | 'facilitator',
  dynamicSettings?: { orgParties?: string[]; riskThresholds?: RiskThresholds }
) {
  const config = JSON.parse(JSON.stringify(exercise.configuration || {}));
  if (exercise.exerciseType === 'role_matrix' && dynamicSettings?.orgParties) {
    config.parties = dynamicSettings.orgParties;
  }
  if (exercise.exerciseType === 'risk_matrix' && dynamicSettings?.riskThresholds) {
    config.thresholds = dynamicSettings.riskThresholds;
  }

  const showDiscussion = role === 'facilitator' || Boolean(control.discussionVisible);
  if (!showDiscussion) {
    if (Array.isArray(config.situations)) {
      config.situations = config.situations.map((s: any) => {
        const copy = { ...s };
        delete copy.recommendedApproach;
        delete copy.explanation;
        delete copy.acceptableAlternatives;
        delete copy.authorityNote;
        return copy;
      });
    }
    delete config.facilitatorDiscussion;
  }

  if (exercise.exerciseId === 'PROJECT_HEALTH_SIMULATOR' && Array.isArray(config.progressiveUpdates) && role !== 'facilitator') {
    const revealed: string[] = Array.isArray(control.extraConfig?.revealedStages)
      ? control.extraConfig.revealedStages
      : ['base'];
    config.progressiveUpdates = config.progressiveUpdates.filter((u: any) => revealed.includes(u.stageId));
  }

  if (exercise.exerciseType === 'branching_scenario' && Array.isArray(config.scenarios) && role !== 'facilitator' && !showDiscussion) {
    config.scenarios = config.scenarios.map((sc: any) => {
      const copy = { ...sc };
      delete copy.facilitatorNote;
      return copy;
    });
  }

  return {
    exerciseId: exercise.exerciseId,
    sessionId: exercise.sessionId,
    exerciseOrder: exercise.exerciseOrder,
    exerciseTitle: exercise.exerciseTitle,
    exerciseType: exercise.exerciseType,
    responseScope: exercise.responseScope,
    instructions: exercise.instructions,
    configuration: config,
    analysisRuleId: exercise.analysisRuleId,
    privacyLevel: exercise.privacyLevel,
    isRequired: exercise.isRequired,
    defaultTimerMinutes: exercise.defaultTimerMinutes,
    control,
  };
}

/**
 * Menyusun deck slide terurut (Sesi 0: Slide 1 Welcome -> Slide 2 Mengapa RUANG PM Hadir -> Slide 3 Pemantik Sesi 0 -> Slide 4 Latihan Alokasi Waktu).
 */
export function buildDeckSlides(includeFacilitatorNotes = true): DeckSlide[] {
  const slides: DeckSlide[] = [];

  slides.push({
    slideId: 'welcome',
    slideIndex: 0,
    slideType: 'welcome',
    sessionId: 'SES_00',
    sessionOrder: -1,
    sessionTitle: 'Selamat Datang',
    title: `${APP_CONFIG.APP_NAME} — ${APP_CONFIG.TAGLINE}`,
    subtitle: APP_CONFIG.SUBTITLE,
  });

  for (const s of SESSIONS) {
    const fNotes = includeFacilitatorNotes ? s.facilitatorNotes : null;
    const sessMats = MATERIALS.filter((m) => m.sessionId === s.sessionId).sort((a, b) => a.materialOrder - b.materialOrder);

    const pushIntro = () => {
      slides.push({
        slideId: `intro_${s.sessionId}`,
        slideIndex: slides.length,
        slideType: 'session_intro',
        sessionId: s.sessionId,
        sessionOrder: s.sessionOrder,
        sessionTitle: s.sessionTitle,
        title: `Sesi ${s.sessionOrder} — ${s.sessionTitle}`,
        description: s.description,
        materialDuration: s.materialDuration,
        practiceDuration: s.practiceDuration,
        totalDuration: s.totalDuration,
        sparkQuestion: s.sparkQuestion,
        objectives: s.objectives,
        facilitatorNotes: fNotes,
      });
    };

    const pushMaterials = () => {
      for (const mat of sessMats) {
        slides.push({
          slideId: `mat_${mat.materialId}`,
          slideIndex: slides.length,
          slideType: 'material',
          sessionId: s.sessionId,
          sessionOrder: s.sessionOrder,
          sessionTitle: s.sessionTitle,
          materialId: mat.materialId,
          materialOrder: mat.materialOrder,
          materialTotalInSession: sessMats.length,
          title: mat.title,
          content: mat.content,
          facilitatorNotes: fNotes,
        });
      }
    };

    const pushExercise = (ex: ExerciseDef) => {
      slides.push({
        slideId: `ex_${ex.exerciseId}`,
        slideIndex: slides.length,
        slideType: 'exercise',
        sessionId: s.sessionId,
        sessionOrder: s.sessionOrder,
        sessionTitle: s.sessionTitle,
        exerciseId: ex.exerciseId,
        exerciseType: ex.exerciseType,
        responseScope: ex.responseScope,
        privacyLevel: ex.privacyLevel,
        title: ex.exerciseTitle,
        instructions: ex.instructions,
        defaultTimerMinutes: ex.defaultTimerMinutes,
        facilitatorDiscussion: ex.configuration.facilitatorDiscussion || null,
        hasProgressiveCase: ex.exerciseId === 'PROJECT_HEALTH_SIMULATOR',
        isIdeaWall: ex.exerciseId === 'ORGANISATIONAL_IDEA_WALL',
        facilitatorNotes: fNotes,
      });
    };

    const sessExs = EXERCISES.filter((e) => e.sessionId === s.sessionId).sort((a, b) => a.exerciseOrder - b.exerciseOrder);

    if (s.sessionId === 'SES_00') {
      pushMaterials();
      pushIntro();
      for (const ex of sessExs) pushExercise(ex);
    } else if (s.sessionId === 'SES_01') {
      // Sesi 1 induktif: Slide 8 Intro Sesi 1 -> langsung Latihan "Haruskah Saya Mengerjakan Ini?" -> Materi -> Refleksi 2 Minggu
      pushIntro();
      const firstEx = sessExs.find((e) => e.exerciseId === 'PM_ROLE_CLASSIFICATION');
      if (firstEx) pushExercise(firstEx);
      pushMaterials();
      for (const ex of sessExs.filter((e) => e.exerciseId !== 'PM_ROLE_CLASSIFICATION')) pushExercise(ex);
    } else if (s.sessionId === 'SES_06') {
      // Sesi 6 ringkas langsung ke aksi: Menjembatani Perubahan 30 Hari -> Komitmen 30 Hari -> Evaluasi -> langsung Slide Kelulusan
      pushMaterials();
      for (const ex of sessExs) pushExercise(ex);
    } else {
      pushIntro();
      pushMaterials();
      for (const ex of sessExs) pushExercise(ex);
    }

    if (s.sessionId !== 'SES_06') {
      slides.push({
        slideId: `sum_${s.sessionId}`,
        slideIndex: slides.length,
        slideType: 'session_summary',
        sessionId: s.sessionId,
        sessionOrder: s.sessionOrder,
        sessionTitle: s.sessionTitle,
        title: `Kesimpulan Sesi ${s.sessionOrder} — ${s.sessionTitle}`,
        discussionQuestions: s.discussionQuestions,
        keyTakeaways: s.keyTakeaways,
        workplaceApplication: s.workplaceApplication,
        facilitatorNotes: fNotes,
      });
    }

    // Sisipkan Coffee Break 10 menit setiap tepat 2 jam (120 menit) efektif belajar
    if (s.sessionId === 'SES_02') {
      slides.push({
        slideId: 'break_1',
        slideIndex: slides.length,
        slideType: 'coffee_break',
        sessionId: 'SES_02',
        sessionOrder: 2,
        sessionTitle: 'Coffee Break 1',
        title: 'Coffee Break — Istirahat 10 Menit',
        subtitle: 'Anda telah menyelesaikan Blok 1 (2 jam efektif: Sesi 0, Sesi 1, dan Sesi 2).',
        description: 'Silakan menikmati kopi/teh, meregangkan badan, dan berdiskusi santai dengan rekan PM. Kita akan melanjutkan tepat dalam 10 menit menuju Sesi 3 (Kesehatan Proyek, QUILL & TILIK).',
        breakMinutes: 10,
        blockLabel: 'Selesai Blok 1 (120 menit efektif)',
        nextBlockLabel: 'Berikutnya: Blok 2 — Sesi 3 (QUILL, TILIK & Kesehatan Proyek) dan Sesi 4 (Risiko & Keputusan)',
      });
    } else if (s.sessionId === 'SES_04') {
      slides.push({
        slideId: 'break_2',
        slideIndex: slides.length,
        slideType: 'coffee_break',
        sessionId: 'SES_04',
        sessionOrder: 4,
        sessionTitle: 'Coffee Break 2',
        title: 'Coffee Break — Istirahat 10 Menit',
        subtitle: 'Anda telah menyelesaikan Blok 2 (2 jam efektif: Sesi 3 dan Sesi 4).',
        description: 'Silakan beristirahat sejenak, menikmati minuman hangat, dan menyegarkan pikiran. Kita akan kembali dalam 10 menit untuk Blok 3: Sesi 5 (Kewenangan, Matriks RACI & Dinding Gagasan) serta Sesi 6 (Komitmen 30 Hari).',
        breakMinutes: 10,
        blockLabel: 'Selesai Blok 2 (120 menit efektif)',
        nextBlockLabel: 'Berikutnya: Blok 3 — Sesi 5 (Matriks RACI & Dinding Gagasan) dan Sesi 6 (Komitmen 30 Hari)',
      });
    }
  }

  // Slide penutup kelulusan pelatihan
  slides.push({
    slideId: 'graduation',
    slideIndex: slides.length,
    slideType: 'graduation',
    sessionId: 'SES_06',
    sessionOrder: 7,
    sessionTitle: 'Penutupan & Kelulusan',
    title: 'Selamat! Anda Telah Lulus Project Management Training',
    subtitle: 'Dari Menjalankan Kegiatan Menuju Mengelola Proyek — Yayasan Penabulu.',
    description:
      'Terima kasih atas refleksi, kejujuran, dan partisipasi aktif Anda sepanjang enam jam pembelajaran RUANG PM. Mari bawa pulang komitmen 30 hari, kejelasan RACI, dan kebiasaan membaca kesehatan proyek ke praktik kerja sehari-hari.',
  });

  return slides;
}

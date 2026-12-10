/**
 * SeedContent.gs — Konten lengkap kurikulum 7 Sesi (0–6), materi bertahap,
 * 15 latihan interaktif, panduan fasilitator, serta generator Angkatan DEMO terpisah.
 */

const SeedContent_ = {
  seedAll_: function(forceUpdate) {
    const sessions = this._buildSessions_();
    const materials = this._buildMaterials_();
    const exercises = this._buildExercises_();
    const now = SecurityService_.nowIso_();

    const syncTable = function(sheetName, idField, records) {
      const existingRows = DatabaseService_.getAllRows_(sheetName);
      const existingMap = {};
      for (let i = 0; i < existingRows.length; i++) {
        existingMap[existingRows[i][idField]] = existingRows[i];
      }
      const toAppend = [];
      let updatedCount = 0;

      for (let i = 0; i < records.length; i++) {
        const rec = records[i];
        const prev = existingMap[rec[idField]];
        if (!prev) {
          toAppend.push(rec);
        } else if (forceUpdate) {
          DatabaseService_.updateRowByIndex_(sheetName, prev._rowIndex, rec);
          updatedCount++;
        }
      }
      if (toAppend.length > 0) {
        DatabaseService_.appendRows_(sheetName, toAppend);
      }
      return { inserted: toAppend.length, updated: updatedCount, total: records.length };
    };

    const sRes = syncTable('SESSIONS', 'session_id', sessions);
    const mRes = syncTable('MATERIALS', 'material_id', materials);
    const eRes = syncTable('EXERCISES', 'exercise_id', exercises);

    DatabaseService_.setSetting_('content_version', Config_.CONTENT_VERSION, 'Versi kurikulum aktif RUANG PM.');

    return {
      contentVersion: Config_.CONTENT_VERSION,
      seededAt: now,
      sessions: sRes,
      materials: mRes,
      exercises: eRes
    };
  },

  _buildSessions_: function() {
    return [
      {
        session_id: 'SES_00',
        session_order: 0,
        session_title: 'Sebelum Kita Mulai',
        description: 'Refleksi awal penggunaan waktu kerja, pemetaan persepsi kapasitas, serta tantangan dan harapan belajar Manajer Proyek.',
        material_duration: 5,
        practice_duration: 25,
        total_duration: 30,
        learning_objectives_json: JSON.stringify({
          sparkQuestion: 'Jika seluruh waktu kerja Anda dalam satu bulan terakhir adalah 100%, ke mana sebagian besar waktu itu benar-benar pergi?',
          objectives: [
            'Merefleksikan praktik pengelolaan proyek yang dijalani saat ini.',
            'Memetakan proporsi penggunaan waktu Manajer Proyek secara jujur.',
            'Mengenali persepsi kapasitas pribadi serta area yang ingin diperkuat.',
            'Mengidentifikasi tantangan utama dan kebutuhan dukungan sistem organisasi.'
          ],
          discussionQuestions: [
            'Pola apa yang langsung terlihat dari rata-rata alokasi waktu kita hari ini?',
            'Mengapa pekerjaan pelaksanaan dan administrasi sering mengambil porsi waktu terbesar?',
            'Kapasitas apa yang paling beragam di ruangan ini dan bagaimana kita bisa saling belajar?'
          ],
          keyTakeaways: [
            'RUANG PM adalah ruang refleksi dan pembelajaran bersama, bukan penilaian kinerja formal.',
            'Perbedaan pengalaman antara PM pemula dan berpengalaman menjadi kekuatan belajar antarpeserta.',
            'Mengenali pola penggunaan waktu saat ini adalah titik awal perubahan peran manajerial.'
          ],
          workplaceApplication: 'Simpan profil waktu dan peta kapasitas awal Anda sebagai cermin refleksi saat menyusun komitmen 30 hari di Sesi 6.'
        }),
        facilitator_notes_json: JSON.stringify({
          tujuan: 'Membangun rasa aman psikologis, memetakan kondisi awal kelas secara objektif, dan menyepakati tujuan belajar 6 jam ke depan.',
          durasi: '30 menit (5 menit pengantar, 25 menit refleksi & diskusi hasil gabungan).',
          alurFasilitasi: [
            '00–05 mnt: Sapaan, konteks penguatan kapasitas Penabulu menuju afiliasi Oxfam (sambil menegaskan relevansi lintas donor), dan kontrak belajar non-evaluatif.',
            '05–15 mnt: Buka latihan Alokasi Waktu dan Peta Kapasitas Saya.',
            '15–22 mnt: Buka Survei Tantangan & Harapan; tampilkan grafik donat dan radar gabungan di proyektor.',
            '22–30 mnt: Diskusi singkat membaca pola kelas tanpa menghakimi individu.'
          ],
          instruksiLatihan: 'Pastikan peserta memahami bahwa total alokasi waktu harus tepat 100%, dan seluruh skor kapasitas adalah persepsi mandiri tanpa peringkat.',
          pertanyaanDiskusi: [
            'Apakah proporsi pelaksanaan dan administrasi yang tinggi disebabkan pilihan pribadi, beban tim, atau proses organisasi?',
            'Apa satu harapan paling konkret yang ingin Anda bawa pulang hari ini?'
          ],
          halDiperhatikan: 'Tekankan bahwa koordinasi eksternal juga bagian dari fungsi manajemen. Jangan pernah menyebut PM yang banyak mengerjakan teknis sebagai PM gagal.',
          pokokPembahasan: 'Kaitan langsung antara penggunaan waktu PM, keberagaman kapasitas, dan kesiapan kualitas pengelolaan proyek nonprofit.',
          pesanUtama: 'Kita tidak memulai dari nol; kita memulai dari pengalaman nyata yang ingin diperkuat bersama.',
          kaitanPenabulu: 'Proyek Penabulu beragam donor dan skalanya; ruang belajar ini membantu menemukan benang merah standar praktik pengelolaan proyek yang relevan lintas donor.'
        }),
        content_version: Config_.CONTENT_VERSION,
        is_active: true
      },
      {
        session_id: 'SES_01',
        session_order: 1,
        session_title: 'Dari Pelaksana Menjadi Manajer',
        description: 'Membedakan peran pelaksana kegiatan dan Manajer Proyek, memahami lima fungsi manajemen, delegasi bertanggung jawab, dan kepemilikan atas hasil.',
        material_duration: 20,
        practice_duration: 25,
        total_duration: 45,
        learning_objectives_json: JSON.stringify({
          sparkQuestion: 'Jika Anda tidak berada di kantor selama dua minggu, apakah proyek Anda tetap berjalan dengan baik atau justru terhenti?',
          objectives: [
            'Membedakan peran pelaksana kegiatan dan pengelola proyek.',
            'Memahami lima fungsi dasar manajemen proyek.',
            'Mengidentifikasi pekerjaan yang perlu didelegasikan, diawasi, dikoordinasikan, atau diputuskan.',
            'Memahami tanggung jawab menyeluruh terhadap hasil proyek dan batas kewenangan.'
          ],
          discussionQuestions: [
            'Pekerjaan apa yang paling sulit Anda lepaskan atau delegasikan, dan mengapa?',
            'Apa bedanya mendelegasikan tugas dengan melepas tanggung jawab?',
            'Ketika sebuah pekerjaan sangat bergantung pada PM, risiko apa yang muncul bagi proyek?'
          ],
          keyTakeaways: [
            'Manajer Proyek bertanggung jawab atas keterkaitan kegiatan, keluaran, hasil, anggaran, kualitas, dan risiko — bukan sekadar terlaksananya acara.',
            'Delegasi bukan melepaskan tanggung jawab; PM tetap menjaga standar mutu dan hasil akhirnya.',
            'Kewenangan mengambil keputusan tetap mengacu pada sistem dan kebijakan organisasi.'
          ],
          workplaceApplication: 'Tinjau daftar tugas mingguan Anda dan identifikasi minimal dua pekerjaan teknis rutin yang dapat didelegasikan atau diperjelas alurnya bersama tim.'
        }),
        facilitator_notes_json: JSON.stringify({
          tujuan: 'Menggeser cara pandang peserta dari "penanggung jawab jalannya acara" menjadi "pengelola proyek dan hasil".',
          durasi: '45 menit (20 menit materi bertahap, 25 menit klasifikasi peran, refleksi 2 minggu, dan diskusi).',
          alurFasilitasi: [
            '00–20 mnt: Bahas materi 5 langkah (Pengertian MP, Pelaksana vs Manajer, 5 Fungsi, Delegasi, Kepemilikan Hasil).',
            '20–32 mnt: Buka latihan Haruskah Saya Mengerjakan Ini? (12 situasi). Biarkan pembahasan tersembunyi dulu.',
            '32–38 mnt: Tampilkan distribusi jawaban di proyektor, soroti situasi dengan perbedaan pandangan terbesar, lalu buka pembahasan.',
            '38–45 mnt: Jalankan refleksi "2 Minggu Tanpa PM" dan bahas ketergantungan sistem vs individu.'
          ],
          instruksiLatihan: 'Ingatkan peserta untuk menjawab berdasarkan praktik ideal yang realistis di proyek mereka, dan pahami bahwa beberapa situasi memiliki alternatif yang sah tergantung konteks proyek.',
          pertanyaanDiskusi: [
            'Mengapa beberapa situasi teknis masih banyak dipilih untuk dikerjakan langsung oleh PM?',
            'Bagaimana cara mendelegasikan ketika staf proyek terbatas?'
          ],
          halDiperhatikan: 'Jangan memaksakan satu jawaban kaku pada situasi yang bergantung pada ukuran proyek atau kebijakan organisasi. Catat isu kewenangan untuk disambungkan ke Sesi 5.',
          pokokPembahasan: 'Lima fungsi manajemen, prinsip delegasi dengan pengawasan mutu, dan akuntabilitas hasil.',
          pesanUtama: 'Menjadi sibuk melaksanakan kegiatan tidak otomatis berarti proyek sedang dikelola dengan baik.',
          kaitanPenabulu: 'Dalam proyek skala kecil maupun besar di Penabulu, kejelasan peran antara PM, tim proyek, dan unit pendukung menentukan efektivitas kerja.'
        }),
        content_version: Config_.CONTENT_VERSION,
        is_active: true
      },
      {
        session_id: 'SES_02',
        session_order: 2,
        session_title: 'Apa yang Harus Kita Kelola?',
        description: 'Memahami siklus proyek, delapan dimensi pengelolaan proyek nonprofit, rantai perubahan dari kegiatan ke dampak, serta pemeriksaan kesiapan instrumen proyek.',
        material_duration: 30,
        practice_duration: 30,
        total_duration: 60,
        learning_objectives_json: JSON.stringify({
          sparkQuestion: 'Instrumen apa yang hari ini benar-benar membantu Anda mengendalikan proyek — dan mana yang hanya ada sebagai dokumen pelengkap?',
          objectives: [
            'Memahami lima tahap siklus proyek serta peran pemantauan di sepanjang siklus.',
            'Menjelaskan keterkaitan ruang lingkup, waktu, biaya, kualitas, dan hasil.',
            'Membedakan kegiatan, keluaran, pemanfaatan keluaran, hasil, dan dampak.',
            'Mengidentifikasi kesenjangan ketersediaan dan pemanfaatan instrumen pengelolaan proyek.'
          ],
          discussionQuestions: [
            'Mengapa banyak instrumen sudah tersedia di proyek tetapi belum digunakan secara konsisten?',
            'Apa risiko ketika proyek hanya memantau kegiatan dan serapan tanpa memantau keluaran dan hasil?',
            'Instrumen apa yang realistis dijadikan standar minimum untuk semua skala proyek Penabulu?'
          ],
          keyTakeaways: [
            'Pemantauan dan pengendalian tidak menunggu akhir proyek, melainkan berlangsung sepanjang siklus.',
            'Kelengkapan instrumen tidak otomatis berarti proyek sehat; instrumen hanya bermakna jika mutakhir dan dipakai mengambil keputusan.',
            'Standar minimum proyek perlu proporsional terhadap skala dan karakteristik donor.'
          ],
          workplaceApplication: 'Pilih dua instrumen yang saat ini berstatus "belum tersedia" atau "belum konsisten" pada proyek Anda untuk mulai ditertibkan dalam 30 hari.'
        }),
        facilitator_notes_json: JSON.stringify({
          tujuan: 'Memberikan peta menyeluruh mengenai delapan dimensi yang harus dikelola PM dan memetakan kesenjangan instrumen proyek secara jujur.',
          durasi: '60 menit (30 menit materi, 15 menit pemeriksaan 24 indikator individu, 15 menit lembar kerja standar minimum kelompok).',
          alurFasilitasi: [
            '00–30 mnt: Sajikan materi siklus proyek, segitiga/lima pilar proyek, 8 dimensi, dan rantai perubahan dengan contoh nyata sektor nonprofit.',
            '30–45 mnt: Buka Pemeriksaan Instrumen Proyek (24 indikator, skala 0/1/2/N/A). Tampilkan radar & daftar kesenjangan agregat.',
            '45–60 mnt: Diskusi kelompok menyusun Lembar Kerja Standar Minimum Proyek dan tampilkan matriks bersama.'
          ],
          instruksiLatihan: 'Jelaskan fungsi opsi N/A agar proyek tanpa mitra atau skala tertentu tidak dirugikan dalam perhitungan skor. Tegaskan bahwa skor kelengkapan bukan skor kesehatan proyek.',
          pertanyaanDiskusi: [
            'Instrumen mana yang paling sering "ada tapi tidak dipakai" dan apa penyebab utamanya?',
            'Dukungan konkret apa yang dibutuhkan PM dari unit keuangan, MEAL, SDM, dan operasional?'
          ],
          halDiperhatikan: 'Pastikan kelompok telah terbentuk dan pencatat kelompok sudah ditunjuk sebelum membuka lembar kerja kelompok.',
          pokokPembahasan: '8 dimensi proyek, perbedaan kegiatan–hasil–dampak, dan proporsionalitas standar minimum.',
          pesanUtama: 'Instrumen proyek bukan beban birokrasi; instrumen adalah alat navigasi bagi Manajer Proyek.',
          kaitanPenabulu: 'Peta kesenjangan instrumen dari kelas ini dapat menjadi masukan konkret bagi pengembangan sistem dukungan proyek Penabulu lintas unit.'
        }),
        content_version: Config_.CONTENT_VERSION,
        is_active: true
      },
      {
        session_id: 'SES_03',
        session_order: 3,
        session_title: 'Apakah Proyek Saya Sehat?',
        description: 'Sesi inti: membaca data dan informasi proyek secara kritis, menilai kesehatan proyek berbasis bukti melalui studi kasus fiktif bertahap, dan menyusun rencana tindakan korektif.',
        material_duration: 35,
        practice_duration: 55,
        total_duration: 90,
        learning_objectives_json: JSON.stringify({
          sparkQuestion: 'Jika sebuah proyek sudah menjalankan 80% kegiatan dan menyerap 72% anggaran di pertengahan masa proyek, apakah proyek itu sehat?',
          objectives: [
            'Membedakan data, informasi, analisis, dan keputusan secara tajam.',
            'Membaca deviasi realisasi terhadap target periode berjalan (bukan sekadar proporsi waktu).',
            'Menilai kesehatan proyek pada tujuh dimensi secara berbasis bukti.',
            'Mengidentifikasi informasi tambahan yang dibutuhkan sebelum mengambil keputusan.',
            'Menyusun rencana tindakan korektif yang terhubung ke akar persoalan dan kewenangan.'
          ],
          discussionQuestions: [
            'Mengapa pelaksanaan kegiatan 80% namun pencapaian keluaran hanya 45% merupakan sinyal peringatan penting?',
            'Informasi tambahan apa yang paling krusial sebelum kita menyimpulkan kesehatan keuangan proyek?',
            'Bagaimana memastikan rencana tindakan korektif benar-benar menyasar akar persoalan, bukan sekadar gejalanya?'
          ],
          keyTakeaways: [
            'Banyak kegiatan terlaksana dan serapan tinggi belum tentu menunjukkan proyek sehat.',
            'Analisis keuangan dan program wajib mengacu pada target periode berjalan serta memperhatikan pola pengeluaran non-linear.',
            'Informasi kesehatan proyek — termasuk pada instrumen seperti TILIK Dashboard — bernilai ketika digunakan untuk mengambil keputusan korektif.'
          ],
          workplaceApplication: 'Terapkan empat tahap (Data → Informasi → Analisis → Keputusan) saat meninjau laporan kemajuan bulanan proyek Anda berikutnya.'
        }),
        facilitator_notes_json: JSON.stringify({
          tujuan: 'Melatih ketajaman analitis PM dalam mendiagnosis kesehatan proyek berbasis bukti dan merumuskan tindakan korektif.',
          durasi: '90 menit (35 menit materi & demonstrasi konsep, 35 menit simulator kesehatan proyek kelompok bertahap, 20 menit rencana tindakan korektif & bedah matriks perbandingan).',
          alurFasilitasi: [
            '00–25 mnt: Sampaikan materi Data–Informasi–Analisis–Keputusan, sifat non-linear anggaran & hasil, dan kaitan konsep dengan TILIK Dashboard.',
            '25–35 mnt: Perkenalkan studi kasus fiktif "Proyek Penguatan Ekonomi dan Ketahanan Masyarakat" pada tahap informasi dasar.',
            '35–55 mnt: Kelompok menganalisis; di menit ke-43 buka Tahap 2 (mitra & tim), menit ke-48 buka Tahap 3 (masyarakat & donor). Pencatat mengirim penilaian 7 dimensi.',
            '55–75 mnt: Kelompok menyusun Rencana Tindakan Korektif & memilih 3 prioritas.',
            '75–90 mnt: Tampilkan matriks perbandingan antarkelompok di proyektor. Klik sel yang berbeda untuk membedah bukti dan argumentasi.'
          ],
          instruksiLatihan: 'Ingatkan bahwa status Merah wajib menyertakan alasan & tindakan prioritas, dan status Abu-abu (Belum cukup data) adalah pilihan yang sah jika bukti memang belum memadai.',
          pertanyaanDiskusi: [
            'Apa yang berubah dalam penilaian kelompok Anda setelah informasi kualitatif dibuka bertahap?',
            'Tindakan prioritas mana yang berada dalam kewenangan PM dan mana yang wajib dieskalasi?'
          ],
          halDiperhatikan: 'Jangan mengumumkan "kelompok terbaik". Fokuskan apresiasi pada kekuatan bukti, kejujuran mengidentifikasi data yang kurang, dan ketajaman akar persoalan.',
          pokokPembahasan: 'Deviasi anggaran +Rp680 juta (+17 poin persentase), ketimpangan kegiatan vs keluaran, keterlambatan mitra, keluhan warga, dan keterkaitan dengan TILIK Dashboard.',
          pesanUtama: 'Kesehatan proyek tidak ditentukan oleh banyaknya kegiatan yang selesai, melainkan oleh keseimbangan kualitas, hasil, sumber daya, dan risiko.',
          kaitanPenabulu: 'Hubungkan prinsip membaca indikator pada simulasi ini dengan pemanfaatan TILIK Dashboard di Penabulu sebagai alat keputusan, bukan sekadar pelaporan.'
        }),
        content_version: Config_.CONTENT_VERSION,
        is_active: true
      },
      {
        session_id: 'SES_04',
        session_order: 4,
        session_title: 'Sebelum Masalah Membesar',
        description: 'Mengenali sinyal peringatan dini, membedakan risiko–masalah–krisis, melatih pengambilan keputusan bertahap pada enam skenario fiktif, dan memetakan mitigasi pada matriks risiko 5×5.',
        material_duration: 25,
        practice_duration: 35,
        total_duration: 60,
        learning_objectives_json: JSON.stringify({
          sparkQuestion: 'Persoalan besar apa dalam proyek yang sebenarnya pernah menunjukkan tanda-tanda kecil jauh hari sebelumnya?',
          objectives: [
            'Membedakan risiko, masalah, dan krisis dalam pengelolaan proyek.',
            'Mengenali sinyal peringatan dini sebelum persoalan membesar.',
            'Melatih pengambilan keputusan bertahap dengan mempertimbangkan konsekuensi dan batas kewenangan.',
            'Menyusun pemetaan risiko dan rencana mitigasi menggunakan matriks 5×5.'
          ],
          discussionQuestions: [
            'Sinyal peringatan dini apa yang paling sering terlewat di lapangan?',
            'Mengapa keputusan yang terlalu lambat maupun terlalu ekstrem sama-sama menimbulkan risiko lanjutan?',
            'Mengapa risiko safeguarding dan dugaan fraud wajib dieskalasi terlepas dari skor matriks?'
          ],
          keyTakeaways: [
            'Tidak semua risiko berkembang menjadi masalah atau krisis bila sinyal peringatan dini ditindaklanjuti lebih awal.',
            'Keputusan awal menentukan ruang gerak di tahap berikutnya.',
            'Risiko keselamatan, safeguarding, dan dugaan fraud wajib mengikuti mekanisme eskalasi resmi organisasi terlepas dari skor matriks.'
          ],
          workplaceApplication: 'Identifikasi minimal satu risiko aktif pada proyek Anda beserta sinyal peringatan dininya dan tinjau ulang rencana mitigasinya bersama tim.'
        }),
        facilitator_notes_json: JSON.stringify({
          tujuan: 'Menguatkan kemampuan antisipasi risiko, analisis konsekuensi keputusan, dan kepatuhan eskalasi termasuk safeguarding.',
          durasi: '60 menit (25 menit materi, 20 menit simulasi keputusan bercabang, 15 menit peta risiko 5×5 & diskusi).',
          alurFasilitasi: [
            '00–25 mnt: Sampaikan perbedaan risiko–masalah–krisis, sinyal peringatan dini, eskalasi, dan prinsip khusus safeguarding.',
            '25–45 mnt: Peserta menjalankan Simulasi Keputusan Bertahap (pilih minimal 2 skenario termasuk skenario mitra/safeguarding). Tampilkan pola pilihan tahap 1 di proyektor.',
            '45–60 mnt: Peserta memetakan 1 risiko nyata (non-sensitif) pada Matriks Risiko 5×5 sebelum & sesudah mitigasi.'
          ],
          instruksiLatihan: 'Untuk skenario safeguarding, tegaskan berkali-kali: kasus bersifat FIKTIF, jangan menuliskan nama atau kasus nyata, dan jawaban refleksi sensitif tidak akan ditampilkan di layar bersama.',
          pertanyaanDiskusi: [
            'Pada skenario mitra dan perubahan ruang lingkup donor, mengapa verifikasi awal lebih kuat daripada keputusan tergesa-gesa?',
            'Apakah mitigasi selalu menurunkan dampak, atau lebih sering menurunkan kemungkinan terjadinya risiko?'
          ],
          halDiperhatikan: 'Ingatkan peserta bahwa ambang 1–4 / 5–14 / 15–25 adalah ambang pembelajaran, bukan kebijakan risiko resmi Penabulu. Bila skor sesudah mitigasi naik, dengarkan alasan peserta karena bisa saja muncul informasi risiko baru.',
          pokokPembahasan: 'Sinyal peringatan dini, konsekuensi keputusan bercabang, mitigasi terukur, dan mekanisme eskalasi wajib.',
          pesanUtama: 'Antisipasi dini selalu jauh lebih murah, lebih aman, dan lebih efektif dibandingkan pemadaman krisis.',
          kaitanPenabulu: 'Penguatan pengelolaan risiko dan akuntabilitas safeguarding merupakan pilar penting kesiapan Penabulu menuju standar tata kelola yang lebih kuat.'
        }),
        content_version: Config_.CONTENT_VERSION,
        is_active: true
      },
      {
        session_id: 'SES_05',
        session_order: 5,
        session_title: 'Kita Tidak Bekerja Sendiri',
        description: 'Memetakan tanggung jawab, kewenangan, dan koordinasi antarunit organisasi melalui Matriks Pembagian Peran serta Dinding Gagasan perbaikan sistem Penabulu.',
        material_duration: 24,
        practice_duration: 36,
        total_duration: 60,
        learning_objectives_json: JSON.stringify({
          sparkQuestion: 'Seberapa sering pekerjaan proyek melambat bukan karena ketidakmampuan tim, melainkan karena ketidakjelasan siapa yang berwenang memutuskan?',
          objectives: [
            'Membedakan pihak pelaksana, penanggung jawab hasil, pemegang keputusan, pihak dikonsultasikan, dan pihak diinformasikan.',
            'Memahami bahwa kewenangan PM bersumber dari kebijakan organisasi, kontrak, dan delegasi formal — bukan sekadar jabatan.',
            'Memetakan kesenjangan antara praktik kewenangan saat ini dan kondisi yang diharapkan.',
            'Merumuskan dan memprioritaskan gagasan perbaikan sistem organisasi secara konstruktif.'
          ],
          discussionQuestions: [
            'Pada situasi mana persentase "Belum jelas" paling tinggi, dan apa dampaknya di lapangan?',
            'Mengapa pandangan antarkelompok bisa berbeda mengenai siapa pemegang keputusan saat ini?',
            'Dari gagasan dengan suara terbanyak, langkah realistis apa yang dapat diusulkan kepada manajemen?'
          ],
          keyTakeaways: [
            'Keberhasilan proyek adalah kerja kolaboratif antara PM, tim proyek, manajemen, unit pendukung, mitra, dan masyarakat.',
            'Kewenangan harus jelas batasnya dan merujuk pada kebijakan resmi serta kontrak.',
            'Hasil pemetaan kelas adalah masukan konstruktif untuk dialog dengan manajemen, bukan penetapan kebijakan sepihak.'
          ],
          workplaceApplication: 'Klarifikasi alur persetujuan (keuangan, pengadaan, SDM, laporan donor) sejak awal proyek bersama unit terkait agar koordinasi lebih lancar.'
        }),
        facilitator_notes_json: JSON.stringify({
          tujuan: 'Membuka dialog jujur namun konstruktif mengenai pembagian peran, batas kewenangan, dan perbaikan dukungan sistem organisasi.',
          durasi: '60 menit (24 menit materi, 20 menit Matriks Pembagian Peran kelompok, 16 menit Dinding Gagasan & pemungutan suara).',
          alurFasilitasi: [
            '00–24 mnt: Bahas 5 jenis peran (pelaksana, penanggung jawab hasil, pemegang keputusan, dikonsultasikan, diinformasikan) dan dasar kewenangan.',
            '24–44 mnt: Kelompok mengisi Matriks Pembagian Peran (Praktik Saat Ini vs Kondisi Diharapkan). Tampilkan tingkat kesepakatan dan persentase "Belum jelas".',
            '44–54 mnt: Buka Dinding Gagasan. Fasilitator memoderasi dan menggabungkan gagasan serupa secara langsung.',
            '54–60 mnt: Buka Pemungutan Suara (maksimal 3 suara per peserta), lalu tampilkan 5 gagasan teratas di proyektor.'
          ],
          instruksiLatihan: 'Tegaskan bahwa pilihan mayoritas kelompok BUKAN penetapan kewenangan resmi organisasi. Moderasi gagasan agar bebas serangan personal dan tetap fokus pada perbaikan sistem.',
          pertanyaanDiskusi: [
            'Bagaimana cara menjembatani perbedaan pemahaman kewenangan antarunit secara sehat?',
            'Apa satu perbaikan proses yang dampaknya paling cepat dirasakan PM?'
          ],
          halDiperhatikan: 'Saring gagasan di panel moderasi sebelum tampil di layar proyektor; manfaatkan fitur penggabungan gagasan bila ada ide yang sama.',
          pokokPembahasan: 'Kejelasan peran lintas unit, dasar kewenangan, dan prioritas penguatan sistem organisasi.',
          pesanUtama: 'Manajer Proyek yang kuat membutuhkan sistem organisasi yang jelas, dan sistem yang jelas membutuhkan umpan balik konstruktif dari praktik lapangan.',
          kaitanPenabulu: 'Lima gagasan prioritas dari Dinding Gagasan dan peta kesenjangan kewenangan akan dirangkum dalam Laporan Organisasi untuk dibahas bersama manajemen Penabulu.'
        }),
        content_version: Config_.CONTENT_VERSION,
        is_active: true
      },
      {
        session_id: 'SES_06',
        session_order: 6,
        session_title: 'Apa yang Akan Saya Ubah?',
        description: 'Menutup rangkaian 6 jam pembelajaran dengan evaluasi singkat, penyusunan komitmen perbaikan 30 hari (Hentikan–Perbaiki–Mulai–Dukungan), serta pengunduhan ringkasan pembelajaran pribadi.',
        material_duration: 5,
        practice_duration: 10,
        total_duration: 15,
        learning_objectives_json: JSON.stringify({
          sparkQuestion: 'Mulai minggu depan, satu kebiasaan apa yang akan Anda hentikan dan satu praktik manajerial apa yang akan Anda mulai?',
          objectives: [
            'Merefleksikan pembelajaran terpenting dari keseluruhan enam sesi.',
            'Menyusun komitmen perbaikan 30 hari yang konkret, terukur, dan realistis.',
            'Menyimpan ringkasan pembelajaran pribadi dan memahami cara memperbarui status tindak lanjut.'
          ],
          discussionQuestions: [
            'Apa satu perubahan kecil berdaya ungkit besar yang paling siap Anda mulai minggu depan?',
            'Bagaimana kita saling menjaga agar komitmen 30 hari tidak berhenti sebagai catatan pelatihan?'
          ],
          keyTakeaways: [
            'Perubahan dari menjalankan kegiatan menuju mengelola proyek dibangun melalui kebiasaan kecil yang konsisten.',
            'Komitmen 30 hari dapat dibuka dan diperbarui kembali status pelaksanaannya pada halaman Tindak Lanjut.',
            'Unduh atau cetak ringkasan pembelajaran pribadi Anda sebagai pengingat praktik kerja.'
          ],
          workplaceApplication: 'Jadwalkan peninjauan mandiri pada hari ke-15 dan hari ke-30 untuk memperbarui status komitmen Anda di RUANG PM.'
        }),
        facilitator_notes_json: JSON.stringify({
          tujuan: 'Mengikat hasil pembelajaran ke dalam komitmen tindakan 30 hari yang konkret dan mengumpulkan umpan balik untuk perbaikan pelatihan berikutnya.',
          durasi: '15 menit (5 menit penutup & rangkuman benang merah, 10 menit evaluasi & komitmen 30 hari).',
          alurFasilitasi: [
            '00–05 mnt: Rangkum perjalanan Sesi 0–5: Waktu & Peran → 8 Dimensi → Kesehatan Proyek → Antisipasi Risiko → Kolaborasi Organisasi.',
            '05–12 mnt: Buka Evaluasi Pembelajaran dan Komitmen 30 Hari.',
            '12–15 mnt: Ajak 2–3 sukarelawan berbagi 1 komitmen singkat, lalu arahkan peserta mengunduh/mencetak Ringkasan Pembelajaran Pribadi.'
          ],
          instruksiLatihan: 'Pastikan peserta menyimpan kode peserta dan kode pemulihan mereka jika ingin memperbarui status tindak lanjut komitmen di hari ke-30.',
          pertanyaanDiskusi: [
            'Apa dukungan paling praktis yang dibutuhkan agar komitmen 30 hari ini terlaksana?'
          ],
          halDiperhatikan: 'Ingatkan bahwa evaluasi pelatihan dan penilaian mandiri tidak digunakan untuk mengklaim peningkatan kompetensi objektif secara tunggal.',
          pokokPembahasan: 'Sintesis 6 jam pelatihan dan rencana aksi pascapelatihan.',
          pesanUtama: 'Mengelola proyek dengan lebih baik bukan soal bekerja lebih keras sendirian, melainkan memimpin tujuan, informasi, risiko, dan tim secara lebih sadar.',
          kaitanPenabulu: 'Komitmen individu dan gagasan sistemik dari pelatihan ini menjadi pijakan nyata penguatan tata kelola proyek Yayasan Penabulu.'
        }),
        content_version: Config_.CONTENT_VERSION,
        is_active: true
      }
    ];
  },

  _buildMaterials_: function() {
    const now = SecurityService_.nowIso_();
    const v = Config_.CONTENT_VERSION;
    return [
      // SESI 0
      {
        material_id: 'MAT_S0_01',
        session_id: 'SES_00',
        material_order: 1,
        title: 'Mengapa RUANG PM Hadir Hari Ini?',
        content_type: 'concept',
        content_json: JSON.stringify({
          lead: 'Yayasan Penabulu mengelola beragam proyek pembangunan bersama masyarakat, mitra, dan berbagai sumber pendanaan donor.',
          paragraphs: [
            'Seiring langkah Penabulu mempersiapkan penguatan kualitas organisasi menuju afiliasi Oxfam, peran Manajer Proyek menjadi semakin strategis: bukan hanya memastikan kegiatan selesai sesuai jadwal, melainkan memimpin pencapaian hasil, menjaga akuntabilitas, mengelola risiko, dan mengambil keputusan berbasis bukti.',
            'Penting diingat: tidak semua proyek Penabulu didanai oleh Oxfam. Karena itu, seluruh konsep dan latihan hari ini dirancang relevan untuk berbagai jenis proyek nonprofit dan beragam donor.'
          ],
          highlights: [
            '40% penyampaian materi (144 menit) dan 60% refleksi, latihan, simulasi, serta diskusi (216 menit).',
            'Tidak ada sistem peringkat individu; perbedaan pengalaman menjadi ruang belajar bersama.',
            'Penilaian mandiri bukan evaluasi kinerja formal.'
          ]
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },

      // SESI 1
      {
        material_id: 'MAT_S1_01',
        session_id: 'SES_01',
        material_order: 1,
        title: 'Apa Itu Manajemen Proyek?',
        content_type: 'concept',
        content_json: JSON.stringify({
          lead: 'Manajemen proyek adalah proses merencanakan, mengorganisasi, memimpin, mengendalikan, dan mengevaluasi sumber daya serta pekerjaan untuk mencapai hasil yang telah disepakati.',
          paragraphs: [
            'Dalam organisasi nonprofit, sumber daya selalu terbatas sementara persoalan sosial, lingkungan, maupun kelembagaan bersifat dinamis. Mengelola proyek berarti menjaga agar energi tim, anggaran, dan kemitraan benar-benar menghasilkan perubahan bagi masyarakat — bukan berhenti pada daftar acara.'
          ],
          callout: {
            tone: 'info',
            title: 'Prinsip Dasar',
            text: 'Kegiatan adalah sarana, bukan tujuan akhir. Tujuan utama pengelolaan proyek adalah tercapainya keluaran dan hasil secara berkualitas, akuntabel, dan tepat waktu.'
          }
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        material_id: 'MAT_S1_02',
        session_id: 'SES_01',
        material_order: 2,
        title: 'Perbedaan Pelaksana Kegiatan dan Manajer Proyek',
        content_type: 'comparison',
        content_json: JSON.stringify({
          lead: 'Pergeseran dari pelaksana menuju manajer terlihat dari fokus perhatian sehari-hari.',
          table: {
            headers: ['Pelaksana Kegiatan', 'Manajer Proyek'],
            rows: [
              ['Memastikan kegiatan terlaksana', 'Memastikan kegiatan berkontribusi pada hasil'],
              ['Menyiapkan kebutuhan kegiatan', 'Memastikan sumber daya digunakan secara efektif'],
              ['Menyusun laporan', 'Menganalisis informasi dan kualitas'],
              ['Mengikuti rencana', 'Mengendalikan dan menyesuaikan rencana'],
              ['Menyelesaikan persoalan teknis', 'Mengantisipasi risiko dan menangani akar persoalan'],
              ['Mengerjakan tugas', 'Memastikan tim mampu menjalankan tugas']
            ]
          }
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        material_id: 'MAT_S1_03',
        session_id: 'SES_01',
        material_order: 3,
        title: 'Lima Fungsi Manajemen',
        content_type: 'framework',
        content_json: JSON.stringify({
          lead: 'Manajer Proyek menggerakkan lima fungsi saling terhubung sepanjang umur proyek.',
          steps: [
            { title: '1. Merencanakan', text: 'Menetapkan target keluaran/hasil, rencana kerja, jadwal, anggaran, peran, dan mitigasi risiko.' },
            { title: '2. Mengorganisasi', text: 'Membagi tanggung jawab, menyusun alur koordinasi tim, mitra, dan unit pendukung organisasi.' },
            { title: '3. Memimpin', text: 'Mengarahkan tim, menjaga motivasi dan keselamatan kerja, memfasilitasi pemecahan masalah, serta mengembangkan kapasitas anggota tim.' },
            { title: '4. Mengendalikan', text: 'Memantau kemajuan terhadap rencana, membaca deviasi lebih dini, dan mengambil tindakan korektif sesuai kewenangan.' },
            { title: '5. Mengevaluasi', text: 'Menilai capaian hasil, kualitas, akuntabilitas, serta memetik pembelajaran untuk perbaikan berkelanjutan.' }
          ]
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        material_id: 'MAT_S1_04',
        session_id: 'SES_01',
        material_order: 4,
        title: 'Delegasi dan Kepemilikan Terhadap Hasil',
        content_type: 'concept',
        content_json: JSON.stringify({
          lead: 'Delegasi bukan melepaskan tanggung jawab — delegasi adalah cara memastikan pekerjaan berjalan efektif sambil mengembangkan tim.',
          paragraphs: [
            'Ketika Manajer Proyek mendelegasikan tugas teknis kepada staf atau unit pendukung, PM tetap memiliki tanggung jawab memastikan pekerjaan tersebut sesuai tujuan, standar kualitas, tenggat, dan anggaran.',
            'Kepemilikan terhadap hasil proyek berarti PM melihat proyek secara utuh: keterkaitan antara kegiatan, keluaran, hasil, penggunaan anggaran, kualitas, kepatuhan, dan risiko.'
          ],
          highlights: [
            'Delegasikan tugas teknis dengan kejelasan hasil yang diharapkan, tenggat, dan ruang dukungan.',
            'Tetap pegang fungsi pengawasan mutu, analisis kemajuan, dan pengambilan keputusan dalam batas kewenangan.',
            'Kenali kapan keputusan memerlukan koordinasi atau persetujuan pimpinan dan unit lain.'
          ]
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },

      // SESI 2
      {
        material_id: 'MAT_S2_01',
        session_id: 'SES_02',
        material_order: 1,
        title: 'Siklus Proyek dan Lima Pilar Keseimbangan',
        content_type: 'framework',
        content_json: JSON.stringify({
          lead: 'Pemantauan dan pengendalian tidak terjadi hanya di akhir proyek — keduanya berjalan sepanjang siklus proyek.',
          steps: [
            { title: '1. Inisiasi dan Persiapan', text: 'Memahami kontrak, kerangka hasil, kebutuhan masyarakat, pembagian peran, dan kesiapan awal.' },
            { title: '2. Perencanaan', text: 'Menyusun rencana kerja rinci, jadwal, proyeksi anggaran, mekanisme monitoring, dan daftar risiko.' },
            { title: '3. Pelaksanaan', text: 'Menggerakkan tim dan mitra menjalankan intervensi sesuai standar kualitas dan akuntabilitas.' },
            { title: '4. Pemantauan dan Pengendalian (Berlangsung Sepanjang Siklus)', text: 'Mengukur kemajuan terhadap target periode berjalan, membaca penyimpangan, dan melakukan penyesuaian.' },
            { title: '5. Penutupan dan Keberlanjutan', text: 'Menyelesaikan pelaporan, audit/kepatuhan, serah terima hasil, dan pembelajaran organisasi.' }
          ],
          callout: {
            tone: 'info',
            title: 'Keterkaitan 5 Pilar Proyek',
            text: 'Ruang lingkup, Waktu, Biaya, Kualitas, dan Hasil saling memengaruhi. Menambah ruang lingkup tanpa menyesuaikan biaya atau waktu hampir pasti menekan kualitas dan hasil.'
          }
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        material_id: 'MAT_S2_02',
        session_id: 'SES_02',
        material_order: 2,
        title: 'Delapan Dimensi Pengelolaan Proyek',
        content_type: 'framework',
        content_json: JSON.stringify({
          lead: 'Seorang Manajer Proyek menjaga keseimbangan delapan dimensi secara bersamaan.',
          highlights: [
            '1. Hasil dan Perubahan — kerangka hasil, indikator, data dasar, dan pengukuran perubahan.',
            '2. Ruang Lingkup dan Kegiatan — kontrak, rencana kerja, dan daftar kewajiban proyek.',
            '3. Keuangan — anggaran, perbandingan anggaran vs realisasi, serta proyeksi pengeluaran.',
            '4. Waktu — jadwal pelaksanaan, target per periode, dan jadwal pelaporan.',
            '5. Tim — pembagian tanggung jawab, target kinerja staf, dan koordinasi rutin.',
            '6. Kemitraan — perjanjian kemitraan, target & kewajiban mitra, dan peninjauan kinerja.',
            '7. Risiko dan Kepatuhan — daftar risiko, rencana mitigasi, dan kewajiban kepatuhan.',
            '8. Kualitas dan Akuntabilitas — standar mutu, mekanisme pengaduan & umpan balik, serta perlindungan & inklusi.'
          ]
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        material_id: 'MAT_S2_03',
        session_id: 'SES_02',
        material_order: 3,
        title: 'Dari Kegiatan Menuju Dampak (Contoh Proyek Nonprofit)',
        content_type: 'example',
        content_json: JSON.stringify({
          lead: 'Memahami rantai perubahan membantu PM tidak terjebak hanya menghitung jumlah acara atau daftar hadir.',
          table: {
            headers: ['Tahap Rantai Perubahan', 'Penjelasan Singkat', 'Contoh Proyek Nonprofit (Pemberdayaan / Konservasi / Kesehatan / Transisi Energi / OMS)'],
            rows: [
              ['Kegiatan', 'Aktivitas yang dijalankan tim/mitra', 'Pelatihan pengelolaan keuangan usaha kelompok perempuan di 3 kabupaten; lokakarya tata kelola OMS.'],
              ['Keluaran (Output)', 'Produk atau layanan langsung dari kegiatan', '120 pengurus kelompok tani/perempuan terlatih; 15 OMS memiliki modul SOP keuangan dasar.'],
              ['Pemanfaatan Keluaran', 'Keluaran mulai dipakai oleh pihak sasaran', 'Kelompok usaha mulai menggunakan pembukuan rutin dan mengakses skema pembiayaan mikro; desa mengadopsi jadwal patroli konservasi.'],
              ['Hasil (Outcome)', 'Perubahan perilaku, praktik, kapasitas, atau layanan', 'Peningkatan ketahanan pendapatan usaha kelompok; layanan kesehatan ibu-anak lebih diakses; penurunan praktik ilegal di kawasan konservasi; energi bersih lokal beroperasi stabil.'],
              ['Dampak (Impact)', 'Perubahan jangka panjang yang lebih luas', 'Kesejahteraan dan ketahanan ekonomi masyarakat meningkat secara inklusif dan berkelanjutan.']
            ]
          }
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },

      // SESI 3
      {
        material_id: 'MAT_S3_01',
        session_id: 'SES_03',
        material_order: 1,
        title: 'Data, Informasi, Analisis, dan Keputusan',
        content_type: 'framework',
        content_json: JSON.stringify({
          lead: 'Angka mentah tidak otomatis memberi jawaban. Manajer Proyek mengolah data menjadi keputusan.',
          steps: [
            { title: '1. Data (Fakta Mentah)', text: 'Penyerapan anggaran mencapai 72%.' },
            { title: '2. Informasi (Data + Konteks & Target)', text: 'Penyerapan anggaran mencapai 72%, sementara waktu proyek telah berjalan 50% dan target penyerapan periode berjalan adalah 55%.' },
            { title: '3. Analisis (Memahami Sebab & Keterkaitan)', text: 'Terdapat deviasi +17 poin persentase terhadap rencana pengeluaran. Perlu diperiksa kemajuan keluaran, komitmen biaya, pola pengeluaran, efisiensi, dan proyeksi hingga akhir proyek.' },
            { title: '4. Keputusan (Tindakan Terukur Sesuai Kewenangan)', text: 'Melakukan peninjauan bersama tim keuangan, memeriksa proyeksi biaya hingga akhir proyek, dan menentukan penyesuaian yang diperlukan sesuai kewenangan organisasi.' }
          ]
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        material_id: 'MAT_S3_02',
        session_id: 'SES_03',
        material_order: 2,
        title: 'Mengapa Persentase Waktu Bukan Satu-Satunya Patokan?',
        content_type: 'concept',
        content_json: JSON.stringify({
          lead: 'Gunakan target periode berjalan sebagai dasar analisis, bukan asumsi linear.',
          paragraphs: [
            'Penyerapan anggaran tidak dapat dinilai hanya dengan membandingkannya terhadap persentase waktu proyek. Banyak proyek memiliki pola pengeluaran yang tidak merata — misalnya pengadaan peralatan besar di awal atau pencairan hibah mitra pada triwulan tertentu.',
            'Demikian pula keluaran dan hasil: pada bulan-bulan awal, fokus sering berada pada persiapan dan pembangunan kepercayaan masyarakat sehingga capaian hasil baru terlihat meningkat pada paruh kedua proyek.'
          ],
          callout: {
            tone: 'warning',
            title: 'Kaitan dengan TILIK Dashboard Penabulu',
            text: 'Instrumen pemantauan proyek seperti TILIK Dashboard membantu menyajikan indikator secara terstruktur. Namun nilainya ditentukan oleh bagaimana PM dan tim menganalisis bukti di balik angka serta menggunakannya untuk mengambil keputusan perbaikan.'
          }
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },

      // SESI 4
      {
        material_id: 'MAT_S4_01',
        session_id: 'SES_04',
        material_order: 1,
        title: 'Membedakan Risiko, Masalah, dan Krisis',
        content_type: 'comparison',
        content_json: JSON.stringify({
          lead: 'Tidak seluruh risiko akan berkembang menjadi masalah atau krisis — kunci utamanya adalah deteksi sinyal peringatan dini.',
          table: {
            headers: ['Konsep', 'Ciri Utama', 'Fokus Respons PM'],
            rows: [
              ['Risiko', 'Peristiwa yang belum terjadi tetapi memiliki kemungkinan terjadi dan berdampak pada tujuan proyek.', 'Identifikasi sinyal peringatan dini dan siapkan mitigasi proaktif.'],
              ['Masalah (Issue)', 'Persoalan yang sudah terjadi dan mulai mengganggu pelaksanaan, biaya, kualitas, atau hubungan kerja.', 'Analisis akar persoalan, jalankan tindakan korektif, dan koordinasikan dampaknya.'],
              ['Krisis', 'Masalah besar atau mendadak yang mengancam keselamatan, keberlangsungan proyek, hukum, kepatuhan, atau reputasi organisasi.', 'Aktifkan mekanisme eskalasi resmi organisasi segera dan prioritaskan keselamatan.' ]
            ]
          }
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        material_id: 'MAT_S4_02',
        session_id: 'SES_04',
        material_order: 2,
        title: 'Sinyal Peringatan Dini, Mitigasi, dan Eskalasi',
        content_type: 'concept',
        content_json: JSON.stringify({
          lead: 'Mengelola risiko berarti bertindak sebelum biaya perbaikan menjadi terlalu mahal.',
          paragraphs: [
            'Sinyal peringatan dini sering muncul dalam bentuk kecil: komunikasi mitra melambat, kehadiran warga menurun dua kali berturut-turut, lembur staf meningkat tajam, atau laporan keuangan terlambat disiapkan.',
            'Setiap rencana mitigasi memerlukan penanggung jawab yang jelas dan sinyal pemicu. Pengambilan keputusan selalu memperhatikan batas kewenangan organisasi.'
          ],
          callout: {
            tone: 'danger',
            title: 'Prinsip Wajib Risiko Berat & Safeguarding',
            text: 'Risiko keselamatan, safeguarding, dugaan fraud, atau risiko berat lainnya WAJIB mengikuti mekanisme pelaporan dan eskalasi resmi organisasi terlepas dari skor matriks risiko. Utamakan keselamatan dan kerahasiaan; PM tidak melakukan investigasi sendiri di luar mandat.'
          }
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },

      // SESI 5
      {
        material_id: 'MAT_S5_01',
        session_id: 'SES_05',
        material_order: 1,
        title: 'Lima Peran dalam Pengambilan Keputusan Organisasi',
        content_type: 'framework',
        content_json: JSON.stringify({
          lead: 'Kejelasan peran mencegah tumpang tindih, keterlambatan keputusan, maupun konflik antarunit.',
          steps: [
            { title: '1. Pihak yang Melaksanakan', text: 'Menjalankan pekerjaan teknis atau menyiapkan bahan keputusan.' },
            { title: '2. Pihak yang Bertanggung Jawab atas Hasil', text: 'Memastikan pekerjaan selesai sesuai standar kualitas, waktu, dan tujuan.' },
            { title: '3. Pihak yang Berwenang Memberikan Keputusan', text: 'Memiliki otoritas formal menyetujui atau menetapkan keputusan.' },
            { title: '4. Pihak yang Harus Dikonsultasikan', text: 'Memberikan masukan teknis/kepatuhan sebelum keputusan ditetapkan (komunikasi dua arah).' },
            { title: '5. Pihak yang Harus Diinformasikan', text: 'Menerima pemberitahuan mengenai keputusan atau perubahan agar selaras dalam pelaksanaan.' }
          ]
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        material_id: 'MAT_S5_02',
        session_id: 'SES_05',
        material_order: 2,
        title: 'Dari Mana Kewenangan Manajer Proyek Berasal?',
        content_type: 'concept',
        content_json: JSON.stringify({
          lead: 'Kewenangan PM tidak ditentukan semata-mata oleh nama jabatan.',
          paragraphs: [
            'Dalam organisasi nonprofit yang akuntabel, batas kewenangan Manajer Proyek mengacu pada kebijakan organisasi (keuangan, pengadaan, SDM, safeguarding), isi perjanjian hibah/kontrak donor, delegasi kewenangan tertulis, serta alur persetujuan yang berlaku.',
            'Ketika terjadi ketidakjelasan kewenangan, langkah profesional bukan mengambil keputusan sepihak maupun membiarkan proyek macet, melainkan memetakan kesenjangan tersebut dan membahasnya secara terstruktur bersama manajemen.'
          ],
          callout: {
            tone: 'warning',
            title: 'Catatan Penting Sesi 5',
            text: 'Latihan pada sesi ini bertujuan memetakan persepsi praktik saat ini dan usulan perbaikan. Penetapan kewenangan resmi organisasi memerlukan validasi manajemen dan kebijakan Yayasan Penabulu.'
          }
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      },

      // SESI 6
      {
        material_id: 'MAT_S6_01',
        session_id: 'SES_06',
        material_order: 1,
        title: 'Menjembatani Pelatihan ke Perubahan 30 Hari',
        content_type: 'takeaway',
        content_json: JSON.stringify({
          lead: 'Pelatihan enam jam hanya menjadi titik awal. Perubahan nyata terjadi saat kebiasaan kerja kita di proyek ikut bergeser.',
          highlights: [
            'HENTIKAN — satu kebiasaan operasional/teknis yang tidak lagi perlu Anda pegang sendiri atau menghambat peran manajerial.',
            'PERBAIKI — satu praktik pengelolaan yang sudah ada agar lebih konsisten dan berbasis bukti.',
            'MULAI — satu praktik baru (mis. tinjauan deviasi bulanan, pemantauan sinyal dini risiko, atau klarifikasi peran unit).',
            'DUKUNGAN — dukungan spesifik yang Anda butuhkan dari tim atau organisasi.'
          ],
          paragraphs: [
            'Setelah menyimpan komitmen, unduh atau cetak Ringkasan Pembelajaran Pribadi Anda. Anda juga dapat kembali membuka halaman Komitmen Perbaikan untuk memperbarui status pelaksanaan setelah pelatihan.'
          ]
        }),
        is_required: true,
        content_version: v,
        updated_at: now
      }
    ];
  },

  _buildExercises_: function() {
    const now = SecurityService_.nowIso_();
    const v = Config_.CONTENT_VERSION;
    return [
      // SESI 0
      {
        exercise_id: 'TIME_ALLOCATION',
        session_id: 'SES_00',
        exercise_order: 1,
        exercise_title: 'Ke Mana Waktu Saya Pergi?',
        exercise_type: 'percentage_allocation',
        response_scope: 'individual',
        instructions: 'Jika seluruh waktu kerja Anda sebagai Manajer Proyek dalam satu bulan terakhir adalah 100%, bagaimana Anda membagi waktu tersebut ke tujuh kategori berikut? Total harus tepat 100%.',
        configuration_json: JSON.stringify({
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
            { id: 'cat_7', label: 'Merencanakan dan mengambil keputusan', group: 'C' }
          ]
        }),
        analysis_rule_id: 'TIME_ALLOCATION_RULE',
        privacy_level: 'aggregate',
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        exercise_id: 'CAPACITY_SELF_ASSESSMENT',
        session_id: 'SES_00',
        exercise_order: 2,
        exercise_title: 'Peta Kapasitas Saya',
        exercise_type: 'rating_scale',
        response_scope: 'individual',
        instructions: 'Nilai persepsi kapasitas Anda saat ini pada delapan dimensi berikut (skala 1–5). Hasil ini bersifat refleksi pribadi untuk pembelajaran, bukan penilaian kinerja formal.',
        configuration_json: JSON.stringify({
          min: 1,
          max: 5,
          allowPrioritySelection: true,
          scaleLabels: {
            1: 'Belum memahami dan membutuhkan pendampingan intensif',
            2: 'Memahami dasar, tetapi masih membutuhkan bantuan',
            3: 'Mampu menjalankan dengan dukungan terbatas',
            4: 'Mampu menjalankan secara mandiri',
            5: 'Mampu menjalankan secara mandiri dan mendampingi orang lain'
          },
          dimensions: [
            { id: 'cap_1', label: 'Perencanaan proyek' },
            { id: 'cap_2', label: 'Pengelolaan keuangan' },
            { id: 'cap_3', label: 'Kepemimpinan dan pengelolaan tim' },
            { id: 'cap_4', label: 'Pengelolaan kemitraan' },
            { id: 'cap_5', label: 'Pemantauan dan analisis kemajuan proyek' },
            { id: 'cap_6', label: 'Pengelolaan risiko' },
            { id: 'cap_7', label: 'Pengambilan keputusan' },
            { id: 'cap_8', label: 'Kepatuhan dan akuntabilitas' }
          ]
        }),
        analysis_rule_id: 'CAPACITY_RADAR_RULE',
        privacy_level: 'aggregate',
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        exercise_id: 'LEARNING_EXPECTATIONS',
        session_id: 'SES_00',
        exercise_order: 3,
        exercise_title: 'Survei Tantangan dan Harapan',
        exercise_type: 'text_reflection',
        response_scope: 'individual',
        instructions: 'Bagikan tantangan nyata dan harapan belajar Anda. Kategori tantangan digunakan untuk pemetaan agregat kelas.',
        configuration_json: JSON.stringify({
          categoryRequired: true,
          categoryLabel: 'Kategori tantangan utama Anda',
          categoryOptions: Config_.CHALLENGE_CATEGORIES,
          fields: [
            { id: 'biggest_challenge', label: 'Apa tantangan terbesar Anda sebagai Manajer Proyek saat ini?', required: true, placeholder: 'Tuliskan secara ringkas berdasarkan pengalaman proyek Anda...' },
            { id: 'skill_to_strengthen', label: 'Apa satu kemampuan yang ingin Anda perkuat melalui pelatihan ini?', required: true, placeholder: 'Contoh: membaca deviasi keuangan vs keluaran, mengelola kinerja mitra...' },
            { id: 'org_system_issue', label: 'Apa persoalan sistem organisasi yang paling memengaruhi pekerjaan Anda?', required: false, placeholder: 'Opsional: proses administrasi, kejelasan kewenangan, koordinasi antarunit...' }
          ]
        }),
        analysis_rule_id: 'LEARNING_EXPECTATIONS_RULE',
        privacy_level: 'moderated_public',
        is_required: true,
        content_version: v,
        updated_at: now
      },

      // SESI 1
      {
        exercise_id: 'PM_ROLE_CLASSIFICATION',
        session_id: 'SES_01',
        exercise_order: 1,
        exercise_title: 'Haruskah Saya Mengerjakan Ini?',
        exercise_type: 'classification',
        response_scope: 'individual',
        instructions: 'Untuk setiap situasi di bawah ini, pilih pendekatan yang menurut Anda paling tepat bagi seorang Manajer Proyek. Pembahasan akan dibuka fasilitator setelah diskusi kelas.',
        configuration_json: JSON.stringify({
          options: ['Kerjakan langsung', 'Delegasikan', 'Awasi', 'Putuskan', 'Koordinasikan'],
          situations: SeedScenarios_.getRoleClassificationSituations_()
        }),
        analysis_rule_id: 'ROLE_CLASSIFICATION_RULE',
        privacy_level: 'aggregate',
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        exercise_id: 'PM_DEPENDENCY_REFLECTION',
        session_id: 'SES_01',
        exercise_order: 2,
        exercise_title: 'Refleksi: Dua Minggu Tanpa Kehadiran PM',
        exercise_type: 'single_choice',
        response_scope: 'individual',
        instructions: 'Jika Anda tidak berada di kantor selama dua minggu, apakah proyek Anda tetap dapat berjalan dengan baik?',
        configuration_json: JSON.stringify({
          requireReason: true,
          reasonLabel: 'Jelaskan alasan jawaban Anda (faktor tim, delegasi, atau sistem kerja)',
          options: [
            { id: 'yes_mostly', label: 'Ya, sebagian besar.' },
            { id: 'yes_with_obstacles', label: 'Ya, tetapi terdapat beberapa hambatan.' },
            { id: 'no_delayed', label: 'Tidak, banyak pekerjaan akan tertunda.' },
            { id: 'unsure', label: 'Belum dapat memastikan.' }
          ]
        }),
        analysis_rule_id: 'DEPENDENCY_REFLECTION_RULE',
        privacy_level: 'aggregate',
        is_required: true,
        content_version: v,
        updated_at: now
      },

      // SESI 2
      {
        exercise_id: 'PROJECT_READINESS_CHECK',
        session_id: 'SES_02',
        exercise_order: 1,
        exercise_title: 'Pemeriksaan Instrumen Proyek',
        exercise_type: 'readiness_checklist',
        response_scope: 'individual',
        instructions: 'Periksa ketersediaan dan pemanfaatan 24 instrumen pada proyek yang sedang atau terakhir Anda kelola. Pilih N/A apabila instrumen tidak relevan dengan karakteristik proyek Anda.',
        configuration_json: JSON.stringify({
          scaleOptions: [
            { value: 0, label: '0 — Belum tersedia' },
            { value: 1, label: '1 — Tersedia tetapi belum digunakan secara konsisten' },
            { value: 2, label: '2 — Tersedia, mutakhir, dan digunakan' },
            { value: 'NA', label: 'N/A — Tidak relevan dengan karakteristik proyek' }
          ],
          dimensions: [
            {
              id: 'dim_1',
              label: 'Hasil dan perubahan',
              indicators: [
                { id: 'ind_1_1', label: 'Kerangka hasil proyek' },
                { id: 'ind_1_2', label: 'Indikator dan target' },
                { id: 'ind_1_3', label: 'Data dasar dan mekanisme pengukuran' }
              ]
            },
            {
              id: 'dim_2',
              label: 'Ruang lingkup dan kegiatan',
              indicators: [
                { id: 'ind_2_1', label: 'Dokumen kontrak' },
                { id: 'ind_2_2', label: 'Rencana kerja' },
                { id: 'ind_2_3', label: 'Daftar kewajiban proyek' }
              ]
            },
            {
              id: 'dim_3',
              label: 'Keuangan',
              indicators: [
                { id: 'ind_3_1', label: 'Anggaran proyek' },
                { id: 'ind_3_2', label: 'Perbandingan anggaran dan realisasi' },
                { id: 'ind_3_3', label: 'Proyeksi pengeluaran' }
              ]
            },
            {
              id: 'dim_4',
              label: 'Waktu',
              indicators: [
                { id: 'ind_4_1', label: 'Jadwal pelaksanaan' },
                { id: 'ind_4_2', label: 'Target setiap periode' },
                { id: 'ind_4_3', label: 'Jadwal pelaporan' }
              ]
            },
            {
              id: 'dim_5',
              label: 'Tim',
              indicators: [
                { id: 'ind_5_1', label: 'Pembagian tanggung jawab' },
                { id: 'ind_5_2', label: 'Target kinerja staf' },
                { id: 'ind_5_3', label: 'Mekanisme koordinasi rutin' }
              ]
            },
            {
              id: 'dim_6',
              label: 'Kemitraan',
              indicators: [
                { id: 'ind_6_1', label: 'Perjanjian kemitraan' },
                { id: 'ind_6_2', label: 'Target dan kewajiban mitra' },
                { id: 'ind_6_3', label: 'Mekanisme peninjauan kinerja mitra' }
              ]
            },
            {
              id: 'dim_7',
              label: 'Risiko dan kepatuhan',
              indicators: [
                { id: 'ind_7_1', label: 'Daftar risiko' },
                { id: 'ind_7_2', label: 'Rencana mitigasi' },
                { id: 'ind_7_3', label: 'Daftar kewajiban kepatuhan' }
              ]
            },
            {
              id: 'dim_8',
              label: 'Kualitas dan akuntabilitas',
              indicators: [
                { id: 'ind_8_1', label: 'Standar kualitas pekerjaan' },
                { id: 'ind_8_2', label: 'Mekanisme pengaduan dan umpan balik' },
                { id: 'ind_8_3', label: 'Rencana perlindungan dan inklusi' }
              ]
            }
          ]
        }),
        analysis_rule_id: 'READINESS_CHECK_RULE',
        privacy_level: 'aggregate',
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        exercise_id: 'MINIMUM_PROJECT_STANDARD',
        session_id: 'SES_02',
        exercise_order: 2,
        exercise_title: 'Lembar Kerja Kelompok: Standar Minimum Instrumen Proyek',
        exercise_type: 'text_reflection',
        response_scope: 'group',
        instructions: 'Diskusikan bersama kelompok Anda dan kirimkan satu hasil resmi melalui pencatat kelompok.',
        configuration_json: JSON.stringify({
          fields: [
            { id: 'minimum_standard', label: 'Instrumen apa yang seharusnya menjadi standar minimum setiap proyek?', required: true, placeholder: 'Daftar instrumen wajib lintas skala proyek...' },
            { id: 'scalable_instruments', label: 'Instrumen apa yang dapat disesuaikan dengan skala proyek?', required: true, placeholder: 'Instrumen yang fleksibel tergantung durasi/anggaran/mitra...' },
            { id: 'org_to_develop', label: 'Instrumen apa yang perlu dikembangkan oleh organisasi?', required: true, placeholder: 'Template, sistem, atau panduan yang belum seragam...' },
            { id: 'unit_support_needed', label: 'Dukungan apa yang dibutuhkan dari unit lain (Keuangan, MEAL, SDM, Operasional)?', required: true, placeholder: 'Bentuk dukungan konkret antarunit...' }
          ]
        }),
        analysis_rule_id: 'MINIMUM_STANDARD_RULE',
        privacy_level: 'group_shared',
        is_required: true,
        content_version: v,
        updated_at: now
      },

      // SESI 3
      {
        exercise_id: 'PROJECT_HEALTH_SIMULATOR',
        session_id: 'SES_03',
        exercise_order: 1,
        exercise_title: 'Simulator Kesehatan Proyek (Studi Kasus Fiktif)',
        exercise_type: 'case_simulation',
        response_scope: 'group',
        instructions: 'Pelajari seluruh tab data kasus fiktif di bawah ini. Bersama kelompok, nilai status kesehatan tujuh dimensi proyek berdasarkan bukti (pencatat kelompok mengirimkan satu hasil resmi).',
        configuration_json: JSON.stringify({
          caseData: {
            isFictionalNotice: 'STUDI KASUS FIKTIF — Data di bawah ini disusun khusus untuk simulasi pembelajaran analisis kesehatan proyek dan bukan data proyek nyata Penabulu.',
            projectName: 'Proyek Penguatan Ekonomi dan Ketahanan Masyarakat',
            overview: {
              duration: '24 bulan',
              elapsed: '12 bulan (50%)',
              totalBudget: 4000000000,
              partnersCount: '4 organisasi mitra',
              interventionAreas: '3 kabupaten',
              staffCount: '8 orang staf proyek'
            },
            performanceMetrics: [
              { id: 'budget', label: 'Penyerapan anggaran', targetPct: 55, actualPct: 72 },
              { id: 'activities', label: 'Pelaksanaan kegiatan', targetPct: 65, actualPct: 80 },
              { id: 'outputs', label: 'Pencapaian keluaran', targetPct: 60, actualPct: 45 },
              { id: 'outcomes', label: 'Pencapaian hasil', targetPct: 30, actualPct: 20 },
              { id: 'reach', label: 'Jangkauan masyarakat', targetPct: 50, actualPct: 35 }
            ],
            financial: {
              totalBudget: 4000000000,
              plannedSpend: 2200000000,
              actualSpend: 2880000000,
              remainingBudget: 1120000000,
              plannedPct: 55,
              actualPct: 72
            },
            tabs: {
              program: [
                'Pelaksanaan kegiatan mencapai 80% (melampaui target periode berjalan 65%), karena tim menggelar sejumlah kegiatan tambahan untuk mengejar target.',
                'Namun pencapaian keluaran baru 45% (di bawah target 60%) dan pencapaian hasil baru 20% (target 30%).',
                'Jangkauan masyarakat baru mencapai 35% terhadap target periode berjalan 50%.',
                'Kualitas beberapa keluaran di lapangan belum diverifikasi oleh tim MEAL.'
              ],
              financial: [
                'Anggaran total Rp4.000.000.000 untuk 24 bulan; rencana pengeluaran kumulatif bulan ke-12 sebesar Rp2.200.000.000 (55%).',
                'Realisasi pengeluaran sudah mencapai Rp2.880.000.000 (72%), atau melampaui rencana sebesar +Rp680.000.000 (+17 poin persentase).',
                'Sisa anggaran Rp1.120.000.000 harus menopang 12 bulan tersisa beserta 55% keluaran yang belum tercapai.',
                'Belum tersedia rincian proyeksi biaya tersisa (forecast) per pos anggaran maupun status komitmen kontrak mitra.'
              ],
              team: [
                'Total 8 staf proyek tersebar di 3 kabupaten.',
                'Satu staf kunci bidang pendampingan usaha baru saja mengundurkan diri bulan lalu dan posisinya belum terisi.',
                'Beban pelaksanaan kegiatan tambahan meningkatkan jam kerja lembur staf lapangan.'
              ],
              partnership: [
                'Proyek bekerja sama dengan 4 organisasi mitra pelaksana.',
                'Dua mitra terlambat menyampaikan laporan naratif dan keuangan dalam periode terakhir.',
                'Belum dilakukan verifikasi lapangan terhadap penyebab keterlambatan laporan kedua mitra tersebut.'
              ],
              risk_accountability: [
                'Masyarakat di dua kecamatan menyampaikan keluhan mengenai jadwal kegiatan yang tidak sesuai dengan waktu luang warga.',
                'Donor telah menjadwalkan kunjungan monitoring lapangan dalam dua bulan ke depan.',
                'Sebagian kualitas keluaran belum diverifikasi sementara mekanisme tindak lanjut umpan balik masyarakat belum terdokumentasi tuntas.'
              ]
            }
          },
          progressiveUpdates: [
            {
              stageId: 'base',
              label: 'Tahap 1 — Informasi Dasar',
              items: [
                'Data kuantitatif program, keuangan, dan profil umum proyek tersedia pada tab di atas.',
                'Perhatikan kesenjangan antara kegiatan (80%), serapan anggaran (72%), dan keluaran (45%).'
              ]
            },
            {
              stageId: 'stage_2_partner_team',
              label: 'Tahap 2 — Pembaruan Mitra & Tim (Dibuka Fasilitator)',
              items: [
                'Catatan tambahan: Salah satu dari dua mitra yang terlambat lapor ternyata mengalami pergantian koordinator lapangan tanpa pemberitahuan resmi.',
                'Catatan tambahan: Beban kerja staf yang tersisa meningkat 30% sejak staf kunci mengundurkan diri.'
              ]
            },
            {
              stageId: 'stage_3_community_donor',
              label: 'Tahap 3 — Pembaruan Masyarakat & Donor (Dibuka Fasilitator)',
              items: [
                'Catatan tambahan: Kelompok perempuan menyampaikan bahwa lokasi pelatihan jauh dan waktunya berbenturan dengan aktivitas ekonomi harian.',
                'Catatan tambahan: Donor meminta laporan proyeksi anggaran dan rencana pemulihan target keluaran sebelum kunjungan monitoring 2 bulan mendatang.'
              ]
            }
          ],
          dimensions: [
            { id: 'health_program', label: 'Program dan hasil' },
            { id: 'health_finance', label: 'Keuangan' },
            { id: 'health_time', label: 'Waktu dan pelaksanaan' },
            { id: 'health_team', label: 'Tim' },
            { id: 'health_partner', label: 'Kemitraan' },
            { id: 'health_quality', label: 'Kualitas dan akuntabilitas' },
            { id: 'health_risk', label: 'Risiko dan kepatuhan' }
          ],
          facilitatorDiscussion: [
            'Banyak kegiatan terlaksana (80%) tidak otomatis berarti proyek berhasil ketika keluaran (45%), hasil (20%), dan jangkauan (35%) tertinggal.',
            'Penyerapan anggaran 72% (+Rp680 juta di atas rencana 55%) dengan sisa Rp1,12 miliar untuk 12 bulan memerlukan analisis proyeksi biaya dan penyebab pemborosan/percepatan.',
            'Keterlambatan laporan dari dua mitra dapat menutupi persoalan pelaksanaan, kualitas, atau tata kelola keuangan di tingkat mitra.',
            'Keluhan masyarakat mengenai jadwal kegiatan menunjukkan celah akuntabilitas yang wajib ditindaklanjuti melalui mekanisme umpan balik.',
            'Tindakan korektif harus menyasar akar persoalan, bukan sekadar menambah kegiatan baru.',
            'PM wajib mempertimbangkan batas kewenangan sebelum mengubah rencana kerja, target, atau realokasi anggaran.',
            'Informasi kesehatan proyek — termasuk melalui instrumen seperti TILIK Dashboard Penabulu — harus dipakai mengambil keputusan, bukan sekadar pelaporan.'
          ]
        }),
        analysis_rule_id: 'HEALTH_SIMULATOR_RULE',
        privacy_level: 'group_shared',
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        exercise_id: 'CORRECTIVE_ACTION_PLAN',
        session_id: 'SES_03',
        exercise_order: 2,
        exercise_title: 'Rencana Tindakan Korektif Kelompok',
        exercise_type: 'dynamic_table',
        response_scope: 'group',
        instructions: 'Susun rencana tindakan korektif berdasarkan diagnosis studi kasus di atas. Tandai maksimal 3 tindakan sebagai prioritas utama kelompok.',
        configuration_json: JSON.stringify({
          minRows: 3,
          requirePriorities: 3,
          columns: [
            { id: 'issue', label: 'Persoalan', required: true },
            { id: 'rootCause', label: 'Akar persoalan', required: true },
            { id: 'action', label: 'Tindakan', required: true },
            { id: 'owner', label: 'Penanggung jawab', required: true },
            { id: 'stakeholders', label: 'Pihak yang perlu dilibatkan', required: false },
            { id: 'deadline', label: 'Tenggat waktu', required: true },
            { id: 'indicator', label: 'Indikator penyelesaian', required: true },
            { id: 'escalation', label: 'Kebutuhan persetujuan / eskalasi', required: true }
          ]
        }),
        analysis_rule_id: 'CORRECTIVE_ACTION_RULE',
        privacy_level: 'group_shared',
        is_required: true,
        content_version: v,
        updated_at: now
      },

      // SESI 4
      {
        exercise_id: 'DECISION_SIMULATOR',
        session_id: 'SES_04',
        exercise_order: 1,
        exercise_title: 'Simulasi Pengambilan Keputusan Bertahap',
        exercise_type: 'branching_scenario',
        response_scope: 'individual',
        instructions: 'Pilih skenario di bawah ini dan ambil keputusan pada setiap tahap. Tahap berikutnya akan menyesuaikan dengan konsekuensi pilihan Anda. Selesaikan minimal 1 skenario (disarankan minimal 2 skenario).',
        configuration_json: JSON.stringify({
          scenarios: SeedScenarios_.getDecisionScenarios_()
        }),
        analysis_rule_id: 'DECISION_SIMULATOR_RULE',
        privacy_level: 'aggregate',
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        exercise_id: 'RISK_MATRIX',
        session_id: 'SES_04',
        exercise_order: 2,
        exercise_title: 'Peta Risiko Interaktif 5×5',
        exercise_type: 'risk_matrix',
        response_scope: 'individual',
        instructions: 'Petakan minimal satu risiko proyek (hindari data pribadi/kasus safeguarding nyata). Nilai kemungkinan dan dampak sebelum serta sesudah mitigasi (skala 1–5).',
        configuration_json: JSON.stringify({
          probabilityScale: [
            { value: 1, label: '1 — Sangat rendah' },
            { value: 2, label: '2 — Rendah' },
            { value: 3, label: '3 — Sedang' },
            { value: 4, label: '4 — Tinggi' },
            { value: 5, label: '5 — Sangat tinggi' }
          ],
          impactScale: [
            { value: 1, label: '1 — Sangat rendah' },
            { value: 2, label: '2 — Rendah' },
            { value: 3, label: '3 — Sedang' },
            { value: 4, label: '4 — Tinggi' },
            { value: 5, label: '5 — Sangat tinggi' }
          ],
          thresholds: Config_.DEFAULT_RISK_THRESHOLDS
        }),
        analysis_rule_id: 'RISK_MATRIX_RULE',
        privacy_level: 'aggregate',
        is_required: true,
        content_version: v,
        updated_at: now
      },

      // SESI 5
      {
        exercise_id: 'ORGANISATIONAL_ROLE_MATRIX',
        session_id: 'SES_05',
        exercise_order: 1,
        exercise_title: 'Matriks Pembagian Peran dan Kewenangan',
        exercise_type: 'role_matrix',
        response_scope: 'group',
        instructions: 'Bandingkan Praktik Saat Ini (Tab A) dan Kondisi yang Diharapkan (Tab B) untuk situasi organisasi berikut. Pilih satu pemegang keputusan utama; pihak dikonsultasikan dan diinformasikan dapat lebih dari satu.',
        configuration_json: JSON.stringify({
          parties: Config_.DEFAULT_ORG_PARTIES,
          situations: SeedScenarios_.getRoleMatrixSituations_()
        }),
        analysis_rule_id: 'ROLE_MATRIX_RULE',
        privacy_level: 'group_shared',
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        exercise_id: 'ORGANISATIONAL_IDEA_WALL',
        session_id: 'SES_05',
        exercise_order: 2,
        exercise_title: 'Dinding Gagasan Perbaikan Organisasi',
        exercise_type: 'idea_wall',
        response_scope: 'individual',
        instructions: 'Apa yang perlu Penabulu perbaiki agar Manajer Proyek dapat menjalankan fungsi manajerial secara lebih efektif? Gagasan ditampilkan anonim setelah disetujui fasilitator. Saat pemilihan dibuka, Anda dapat memilih maksimal 3 gagasan.',
        configuration_json: JSON.stringify({
          promptQuestion: 'Apa yang perlu Penabulu perbaiki agar Manajer Proyek dapat menjalankan fungsi manajerial secara lebih efektif?',
          categories: Config_.IDEA_CATEGORIES,
          maxVotes: Config_.LIMITS.MAX_VOTES_PER_PARTICIPANT
        }),
        analysis_rule_id: 'IDEA_WALL_RULE',
        privacy_level: 'moderated_public',
        is_required: true,
        content_version: v,
        updated_at: now
      },

      // SESI 6
      {
        exercise_id: 'TRAINING_EVALUATION',
        session_id: 'SES_06',
        exercise_order: 1,
        exercise_title: 'Evaluasi Pembelajaran',
        exercise_type: 'rating_scale',
        response_scope: 'individual',
        instructions: 'Berikan penilaian singkat Anda (skala 1–5) dan saran pengembangan untuk memperkuat pelatihan manajemen proyek Penabulu berikutnya.',
        configuration_json: JSON.stringify({
          min: 1,
          max: 5,
          scaleLabels: {
            1: 'Sangat kurang',
            2: 'Kurang',
            3: 'Cukup',
            4: 'Baik',
            5: 'Sangat baik'
          },
          items: [
            { id: 'eval_1', label: 'Seberapa relevan pelatihan ini dengan pekerjaan Anda?' },
            { id: 'eval_2', label: 'Seberapa membantu latihan dalam memahami fungsi Manajer Proyek?' },
            { id: 'eval_3', label: 'Seberapa membantu simulasi dalam memahami kesehatan proyek?' },
            { id: 'eval_4', label: 'Seberapa membantu diskusi dalam memahami kewenangan organisasi?' }
          ],
          openQuestions: [
            { id: 'key_learning', label: 'Pembelajaran paling penting hari ini', required: true },
            { id: 'need_strengthening', label: 'Materi yang masih membutuhkan penguatan', required: false },
            { id: 'suggestions', label: 'Saran pengembangan pelatihan berikutnya', required: false }
          ]
        }),
        analysis_rule_id: 'TRAINING_EVALUATION_RULE',
        privacy_level: 'aggregate',
        is_required: true,
        content_version: v,
        updated_at: now
      },
      {
        exercise_id: 'ACTION_COMMITMENT',
        session_id: 'SES_06',
        exercise_order: 2,
        exercise_title: 'Komitmen Perbaikan 30 Hari',
        exercise_type: 'commitment_form',
        response_scope: 'individual',
        instructions: 'Susun komitmen perbaikan 30 hari Anda menggunakan kerangka HENTIKAN, PERBAIKI, MULAI, dan DUKUNGAN. Komitmen ini dapat dicetak dan diperbarui kembali status pelaksanaannya.',
        configuration_json: JSON.stringify({
          types: [
            { id: 'HENTIKAN', label: 'HENTIKAN', subtitle: 'Praktik yang tidak lagi akan saya lakukan' },
            { id: 'PERBAIKI', label: 'PERBAIKI', subtitle: 'Praktik yang perlu saya tingkatkan' },
            { id: 'MULAI', label: 'MULAI', subtitle: 'Praktik baru yang akan saya terapkan' },
            { id: 'DUKUNGAN', label: 'DUKUNGAN', subtitle: 'Dukungan organisasi yang saya butuhkan' }
          ],
          followUpStatuses: [
            { id: 'belum_dimulai', label: 'Belum dimulai' },
            { id: 'sedang_dilakukan', label: 'Sedang dilakukan' },
            { id: 'selesai', label: 'Selesai' },
            { id: 'tertunda', label: 'Tertunda' },
            { id: 'tidak_lagi_relevan', label: 'Tidak lagi relevan' }
          ]
        }),
        analysis_rule_id: 'COMMITMENT_RULE',
        privacy_level: 'private',
        is_required: true,
        content_version: v,
        updated_at: now
      }
    ];
  },

  /**
   * Membuat angkatan DEMO terpisah (mode: 'demo') berisi peserta & data simulasi fiktif lengkap
   * agar fasilitator dapat mencoba seluruh dashboard, grafik, dan layar proyektor tanpa mencampur data produksi.
   */
  createDemoBatchWithData_: function(actorId) {
    // Pastikan kurikulum sudah di-seed
    if (DatabaseService_.getAllRows_('SESSIONS').length === 0) {
      this.seedAll_(false);
    }

    const suffix = SecurityService_.generateShortCode_('', 3);
    const batchCode = 'DEMO-' + suffix;
    const batch = TrainingService_.createBatch_({
      batchName: 'DEMO — Pelatihan Uji Coba Manajer Proyek',
      batchCode: batchCode,
      trainingDate: SecurityService_.nowIso_().slice(0, 10),
      status: 'active',
      mode: 'demo',
      openAllSessions: true
    }, actorId || 'demo_setup');

    const batchId = batch.batchId;

    // Buat 2 kelompok demo
    const grp1 = ParticipantService_.createGroup_(batchId, 'Kelompok A (Demo)', actorId);
    const grp2 = ParticipantService_.createGroup_(batchId, 'Kelompok B (Demo)', actorId);

    // Tambah 4 peserta fiktif
    const demoNames = ['Peserta Demo 1', 'Peserta Demo 2', 'Peserta Demo 3', 'Peserta Demo 4'];
    const joined = [];
    for (let i = 0; i < demoNames.length; i++) {
      const j = ParticipantService_.joinBatch_({
        batchCode: batchCode,
        displayName: demoNames[i],
        acceptedPrivacyNotice: true
      });
      const targetGroup = i < 2 ? grp1.groupId : grp2.groupId;
      ParticipantService_.assignParticipantToGroup_(batchId, j.participant.participantId, targetGroup, actorId);
      joined.push(j);
    }
    ParticipantService_.setGroupRecorder_(batchId, grp1.groupId, joined[0].participant.participantId, actorId);
    ParticipantService_.setGroupRecorder_(batchId, grp2.groupId, joined[2].participant.participantId, actorId);

    // Contoh respons TIME_ALLOCATION
    const timeSamples = [
      [35, 25, 15, 10, 5, 5, 5],
      [30, 20, 10, 15, 10, 5, 10],
      [20, 15, 15, 15, 15, 10, 10],
      [40, 20, 10, 10, 5, 0, 15]
    ];
    const capSamples = [
      { cap_1: 4, cap_2: 2, cap_3: 4, cap_4: 3, cap_5: 3, cap_6: 2, cap_7: 3, cap_8: 4 },
      { cap_1: 3, cap_2: 3, cap_3: 3, cap_4: 4, cap_5: 2, cap_6: 2, cap_7: 3, cap_8: 3 },
      { cap_1: 5, cap_2: 4, cap_3: 4, cap_4: 4, cap_5: 4, cap_6: 3, cap_7: 4, cap_8: 5 },
      { cap_1: 3, cap_2: 2, cap_3: 3, cap_4: 2, cap_5: 2, cap_6: 1, cap_7: 2, cap_8: 3 }
    ];

    for (let i = 0; i < joined.length; i++) {
      const sessObj = { batchId: batchId, participantId: joined[i].participant.participantId };
      ResponseService_.saveOrSubmitResponse_(sessObj, 'TIME_ALLOCATION', { values: timeSamples[i] }, false);
      ResponseService_.saveOrSubmitResponse_(sessObj, 'CAPACITY_SELF_ASSESSMENT', { scores: capSamples[i], priorityDimension: 'cap_6' }, false);
    }

    // Contoh respons kelompok Sesi 3
    const sRec1 = { batchId: batchId, participantId: joined[0].participant.participantId };
    const sRec2 = { batchId: batchId, participantId: joined[2].participant.participantId };
    ResponseService_.saveOrSubmitResponse_(sRec1, 'PROJECT_HEALTH_SIMULATOR', {
      assessments: {
        health_program: { status: 'merah', evidence: 'Kegiatan 80% tetapi keluaran baru 45% dan hasil 20%.', neededInfo: 'Hasil verifikasi mutu keluaran.', potentialImpact: 'Target kontrak tidak tercapai.', recommendedAction: 'Audit kualitas keluaran dan hentikan kegiatan tambahan non-prioritas.' },
        health_finance: { status: 'merah', evidence: 'Realisasi 72% melampaui rencana 55% (+Rp680 juta).', neededInfo: 'Proyeksi biaya 12 bulan ke depan.', potentialImpact: 'Defisit anggaran sebelum bulan ke-24.', recommendedAction: 'Tinjau proyeksi anggaran bersama Unit Keuangan minggu ini.' },
        health_time: { status: 'kuning', evidence: 'Kegiatan cepat tetapi tidak sejalan capaian keluaran.', neededInfo: 'Jadwal revisi mitra.', potentialImpact: 'Penumpukan koreksi menjelang akhir.', recommendedAction: 'Susun ulang rencana kerja semester kedua.' },
        health_team: { status: 'kuning', evidence: 'Satu staf kunci mengundurkan diri.', neededInfo: 'Status rekrutmen SDM.', potentialImpact: 'Kelelahan staf tersisa.', recommendedAction: 'Koordinasi percepatan rekrutmen dan redistribusi tugas.' },
        health_partner: { status: 'merah', evidence: '2 dari 4 mitra terlambat menyampaikan laporan.', neededInfo: 'Verifikasi lapangan dan kendala mitra.', potentialImpact: 'Gangguan pelaporan ke donor.', recommendedAction: 'Kunjungan verifikasi dan rencana pemulihan mitra.' },
        health_quality: { status: 'merah', evidence: 'Keluhan masyarakat soal jadwal dan keluaran belum diverifikasi.', neededInfo: 'Catatan lengkap umpan balik warga.', potentialImpact: 'Menurunnya kepercayaan warga.', recommendedAction: 'Dialog ulang jadwal bersama warga dan verifikasi MEAL.' },
        health_risk: { status: 'kuning', evidence: 'Kunjungan monitoring donor 2 bulan lagi.', neededInfo: 'Daftar kepatuhan kontrak donor.', potentialImpact: 'Temuan monitoring berat.', recommendedAction: 'Siapkan rencana pemulihan transparan bersama Direktur Program.' }
      }
    }, false);

    ResponseService_.saveOrSubmitResponse_(sRec2, 'PROJECT_HEALTH_SIMULATOR', {
      assessments: {
        health_program: { status: 'merah', evidence: 'Kesenjangan besar antara kegiatan 80% dan jangkauan 35%.', neededInfo: 'Data jangkauan terpilah per kabupaten.', potentialImpact: 'Manfaat proyek tidak inklusif.', recommendedAction: 'Evaluasi ulang metode pelibatan masyarakat.' },
        health_finance: { status: 'kuning', evidence: 'Pengeluaran 72%, namun belum diketahui apakah ada pembelian peralatan di muka.', neededInfo: 'Rincian pos belanja & komitmen biaya.', potentialImpact: 'Kesalahan diagnosis jika belum cek pos.', recommendedAction: 'Minta rincian realisasi per pos anggaran dari tim keuangan.' },
        health_time: { status: 'kuning', evidence: 'Waktu 50% namun pelaporan mitra tertunda.', neededInfo: 'Linimasa kegiatan tiap mitra.', potentialImpact: 'Keterlambatan berantai.', recommendedAction: 'Rapat evaluasi jadwal seluruh mitra.' },
        health_team: { status: 'merah', evidence: 'Kehilangan staf kunci di tengah beban tambahan.', neededInfo: 'Rencana serah terima kerja.', potentialImpact: 'Penurunan mutu pendampingan.', recommendedAction: 'Minta dukungan sementara dari program/SDM.' },
        health_partner: { status: 'merah', evidence: '50% mitra terlambat laporan.', neededInfo: 'Audit administrasi mitra.', potentialImpact: 'Risiko kepatuhan hibah.', recommendedAction: 'Pendampingan teknis intensif untuk kedua mitra.' },
        health_quality: { status: 'abu_abu', evidence: 'Beberapa keluaran belum diverifikasi sehingga mutu sebenarnya belum terukur.', neededInfo: 'Laporan verifikasi kualitas dari unit MEAL.', potentialImpact: 'Keputusan korektif tidak akurat.', recommendedAction: 'Lakukan verifikasi cepat bersama MEAL.' },
        health_risk: { status: 'merah', evidence: 'Risiko gabungan menjelang kunjungan donor.', neededInfo: 'Batas toleransi deviasi kontrak donor.', potentialImpact: 'Penundaan pencairan tahap berikutnya.', recommendedAction: 'Eskalasi segera ke Direktur Program.' }
      }
    }, false);

    // Contoh gagasan Dinding Gagasan & voting terbuka
    FacilitatorService_.updateSessionControl_(batchId, {
      sessionId: 'SES_05',
      exerciseId: 'ORGANISATIONAL_IDEA_WALL',
      accessStatus: 'open',
      extraConfig: { votingOpen: true }
    }, actorId);

    const idea1 = IdeaService_.submitIdea_(sRec1, {
      category: 'Pembagian kewenangan',
      ideaText: 'Menyusun matriks delegasi kewenangan yang jelas antara PM, Direktur Program, dan Unit Keuangan.'
    });
    const idea2 = IdeaService_.submitIdea_(sRec2, {
      category: 'Sistem informasi',
      ideaText: 'Menyediakan laporan perbandingan anggaran vs proyeksi bulanan secara rutin maksimal tanggal 10.'
    });
    const idea3 = IdeaService_.submitIdea_(sRec1, {
      category: 'Proses administrasi',
      ideaText: 'Menyederhanakan alur persetujuan logistik kegiatan lapangan agar PM fokus pada analisis hasil.'
    });
    IdeaService_.moderateIdea_(batchId, idea1.ideaId, 'approved', actorId);
    IdeaService_.moderateIdea_(batchId, idea2.ideaId, 'approved', actorId);
    // idea3 sengaja dibiarkan pending untuk mendemonstrasikan moderasi fasilitator

    IdeaService_.voteForIdea_(sRec1, idea1.ideaId, 'vote');
    IdeaService_.voteForIdea_(sRec2, idea1.ideaId, 'vote');
    IdeaService_.voteForIdea_(sRec2, idea2.ideaId, 'vote');

    // Biarkan aggregateVisible = false secara default agar hasil baru tampil saat fasilitator klik Tampilkan Hasil / Tutup Pengisian
    FacilitatorService_.updateSessionControl_(batchId, {
      sessionId: 'SES_00',
      exerciseId: 'TIME_ALLOCATION',
      aggregateVisible: false
    }, actorId);
    FacilitatorService_.updateSessionControl_(batchId, {
      sessionId: 'SES_03',
      exerciseId: 'PROJECT_HEALTH_SIMULATOR',
      aggregateVisible: false
    }, actorId);

    return {
      batchId: batchId,
      batchCode: batchCode,
      batchName: batch.batchName,
      mode: 'demo',
      demoParticipantsCount: joined.length,
      demoGroupsCount: 2
    };
  }
};

/**
 * SeedScenarios.gs — Data terstruktur untuk 12 situasi klasifikasi peran (Sesi 1),
 * 6 skenario keputusan bercabang minimal 2 tahap (Sesi 4), dan 12 situasi kewenangan organisasi (Sesi 5).
 * Seluruh skenario merupakan kasus fiktif pembelajaran.
 */

const SeedScenarios_ = {
  getRoleClassificationSituations_: function() {
    return [
      {
        id: 'sit_01',
        title: 'Memesan ruang pertemuan dan konsumsi kegiatan.',
        recommendedApproach: 'Delegasikan',
        acceptableAlternatives: ['Awasi'],
        explanation: 'Pekerjaan teknis logistik dapat dilakukan oleh staf administrasi atau unit pendukung. PM memastikan kegiatan sesuai tujuan, kebutuhan, kualitas, dan pagu anggaran.',
        authorityNote: 'Mengacu pada pembagian peran staf proyek dan prosedur pengadaan logistik organisasi.'
      },
      {
        id: 'sit_02',
        title: 'Menentukan tindakan ketika target proyek tidak tercapai.',
        recommendedApproach: 'Putuskan',
        acceptableAlternatives: ['Koordinasikan'],
        explanation: 'PM bertanggung jawab menganalisis penyebab ketertinggalan dan menyusun tindakan korektif, sambil berkoordinasi dengan pimpinan bila menyangkut perubahan target kontrak.',
        authorityNote: 'Perubahan target yang tercantum dalam perjanjian hibah memerlukan eskalasi dan persetujuan donor/manajemen.'
      },
      {
        id: 'sit_03',
        title: 'Memeriksa kualitas laporan kegiatan.',
        recommendedApproach: 'Awasi',
        acceptableAlternatives: ['Kerjakan langsung'],
        explanation: 'Staf pelaksana dapat menyusun draf laporan, sementara PM meninjau ketepatan data, keterkaitan dengan keluaran/hasil, dan kesesuaian standar kualitas.',
        authorityNote: 'PM menjaga standar mutu sebelum laporan diteruskan ke manajemen atau donor.'
      },
      {
        id: 'sit_04',
        title: 'Mengusulkan realokasi anggaran kepada donor.',
        recommendedApproach: 'Koordinasikan',
        acceptableAlternatives: ['Putuskan'],
        explanation: 'PM menyiapkan analisis kebutuhan dan dasar teknis realokasi, lalu berkoordinasi dengan Unit Keuangan dan Direktur Program sebelum diajukan secara resmi ke donor.',
        authorityNote: 'Batas persentase realokasi dan pejabat penandatangan resmi bergantung pada kebijakan organisasi serta kontrak donor.'
      },
      {
        id: 'sit_05',
        title: 'Menyiapkan daftar hadir kegiatan.',
        recommendedApproach: 'Delegasikan',
        acceptableAlternatives: ['Awasi'],
        explanation: 'Penyiapan formulir administrasi rutin sebaiknya didelegasikan agar PM memiliki ruang untuk fungsi perencanaan, pengendalian, dan analisis.',
        authorityNote: 'PM tetap memastikan bukti administrasi lengkap sesuai ketentuan audit dan kepatuhan.'
      },
      {
        id: 'sit_06',
        title: 'Menilai kinerja anggota tim.',
        recommendedApproach: 'Putuskan',
        acceptableAlternatives: ['Koordinasikan'],
        explanation: 'Sebagai pemimpin tim proyek, PM memberikan umpan balik berkala dan penilaian kinerja secara objektif, berkoordinasi dengan Unit SDM sesuai prosedur organisasi.',
        authorityNote: 'Keputusan administratif kepegawaian (sanksi, promosi, pemutusan kontrak) tetap mengikuti kebijakan SDM.'
      },
      {
        id: 'sit_07',
        title: 'Menentukan strategi mengatasi keterlambatan proyek.',
        recommendedApproach: 'Putuskan',
        acceptableAlternatives: ['Koordinasikan'],
        explanation: 'PM memetakan akar keterlambatan, menguji opsi penyesuaian jadwal atau sumber daya bersama tim, dan menentukan strategi percepatan tanpa mengorbankan kualitas.',
        authorityNote: 'Jika keterlambatan berdampak pada tenggat kontrak atau biaya, perlu persetujuan manajemen dan komunikasi resmi ke donor.'
      },
      {
        id: 'sit_08',
        title: 'Menyusun jadwal perjalanan staf.',
        recommendedApproach: 'Delegasikan',
        acceptableAlternatives: ['Awasi'],
        explanation: 'Staf atau asisten proyek dapat menyusun rincian rencana perjalanan; PM memeriksa kesesuaiannya dengan prioritas kerja, keamanan, dan anggaran.',
        authorityNote: 'Persetujuan perjalanan dinas mengikuti alur otorisasi operasional organisasi.'
      },
      {
        id: 'sit_09',
        title: 'Menangani persoalan kinerja mitra.',
        recommendedApproach: 'Koordinasikan',
        acceptableAlternatives: ['Putuskan', 'Awasi'],
        explanation: 'PM memimpin dialog berbasis bukti dengan mitra, menyepakati rencana perbaikan, serta melibatkan tim keuangan/program bila muncul risiko kontraktual.',
        authorityNote: 'Tindakan sanksi atau penghentian perjanjian kemitraan membutuhkan kajian manajemen dan kontrak.'
      },
      {
        id: 'sit_10',
        title: 'Memeriksa proyeksi pengeluaran proyek.',
        recommendedApproach: 'Awasi',
        acceptableAlternatives: ['Koordinasikan', 'Kerjakan langsung'],
        explanation: 'Data realisasi disiapkan oleh tim keuangan, sedangkan PM membaca proyeksi pengeluaran bersama rencana kegiatan untuk mencegah kelebihan atau kekurangan serapan.',
        authorityNote: 'Kolaborasi rutin antara PM dan Unit Keuangan krusial untuk pengendalian anggaran.'
      },
      {
        id: 'sit_11',
        title: 'Menangani perubahan ruang lingkup proyek.',
        recommendedApproach: 'Koordinasikan',
        acceptableAlternatives: ['Putuskan'],
        explanation: 'Perubahan ruang lingkup berdampak pada anggaran, waktu, keluaran, dan kontrak. PM menyusun analisis dampak lalu mengoordinasikan persetujuan ke manajemen dan donor.',
        authorityNote: 'PM tidak dapat mengubah ruang lingkup kontrak secara sepihak tanpa persetujuan formal sesuai delegasi kewenangan.'
      },
      {
        id: 'sit_12',
        title: 'Menentukan tindak lanjut hasil monitoring.',
        recommendedApproach: 'Putuskan',
        acceptableAlternatives: ['Koordinasikan'],
        explanation: 'Informasi monitoring hanya bermakna jika diterjemahkan menjadi keputusan perbaikan. PM bersama tim dan unit MEAL menetapkan tindak lanjut dan penanggung jawabnya.',
        authorityNote: 'Tindak lanjut yang melampaui anggaran atau jadwal proyek perlu dikoordinasikan dengan pimpinan.'
      }
    ];
  },

  getDecisionScenarios_: function() {
    return [
      {
        id: 'sc_partner_delay',
        title: 'Ada yang Tidak Beres dengan Mitra',
        category: 'Kemitraan',
        isSafeguarding: false,
        context: 'Proyek pemberdayaan ekonomi di dua kabupaten melibatkan mitra lokal sebagai pelaksana lapangan. Laporan berkala sangat menentukan pencairan tahap berikutnya.',
        initialInfo: 'Salah satu mitra terlambat menyampaikan laporan selama dua periode. Koordinator lapangan menyampaikan bahwa komunikasi dengan mitra semakin sulit, tetapi kegiatan dikabarkan masih berjalan.',
        facilitatorNote: 'Bandingkan respon menunda, respon reaktif ekstrem, respon melempar ke keuangan, dan respon verifikasi kolaboratif. Tekankan pentingnya verifikasi awal berbasis bukti serta memahami ketentuan perjanjian kemitraan.',
        stages: [
          {
            stageId: 'st1',
            title: 'Tahap 1 — Merespons Sinyal Awal',
            prompt: 'Apa langkah pertama yang Anda ambil sebagai Manajer Proyek?',
            choices: [
              {
                choiceId: 'A',
                label: 'Menunggu laporan pada periode berikutnya sambil berharap mitra segera mengirimkannya.',
                approachTag: 'Menunda',
                consequence: 'Keterlambatan berlanjut hingga tiga periode. Saat donor meminta laporan konsolidasi, ditemukan sebagian kegiatan belum memiliki bukti pelaksanaan dan pengeluaran belum terverifikasi.',
                nextStageId: 'st2_after_wait'
              },
              {
                choiceId: 'B',
                label: 'Menghubungi pimpinan mitra, menjadwalkan verifikasi lapangan & administrasi, lalu menyepakati rencana tindak lanjut tertulis.',
                approachTag: 'Verifikasi proaktif',
                consequence: 'PM memperoleh informasi lebih awal bahwa staf keuangan mitra baru saja mengundurkan diri dan sebagian kegiatan butuh penyesuaian jadwal. Ruang perbaikan masih terbuka lebar.',
                nextStageId: 'st2_after_verify'
              },
              {
                choiceId: 'C',
                label: 'Langsung mengusulkan penghentian kerja sama kepada manajemen.',
                approachTag: 'Eskalasi prematur',
                consequence: 'Manajemen meminta bukti verifikasi dan catatan pembinaan sesuai perjanjian kemitraan. Mitra merasa tidak diajak berdialog sehingga hubungan kerja memburuk dan masyarakat berisiko terdampak.',
                nextStageId: 'st2_after_terminate'
              },
              {
                choiceId: 'D',
                label: 'Menyerahkan seluruh persoalan kepada bagian keuangan untuk menagih laporan.',
                approachTag: 'Parsial / melepas koordinasi',
                consequence: 'Bagian keuangan hanya menagih bukti transaksi, sementara persoalan kualitas kegiatan dan kendala kapasitas mitra tidak teridentifikasi.',
                nextStageId: 'st2_after_wait'
              }
            ]
          },
          {
            stageId: 'st2_after_verify',
            title: 'Tahap 2 — Menindaklanjuti Temuan Verifikasi',
            prompt: 'Hasil verifikasi menunjukkan kegiatan lapangan berjalan 70%, tetapi mitra kekurangan kapasitas pelaporan keuangan. Apa langkah berikutnya?',
            choices: [
              {
                choiceId: 'B1',
                label: 'Menyusun rencana perbaikan bersama berbatas waktu, melibatkan tim keuangan untuk pendampingan teknis, dan melaporkan risiko ke Direktur Program.',
                approachTag: 'Kolaboratif & terukur',
                consequence: 'Mitra terbantu menyelesaikan laporan tertunda dalam 3 minggu dengan kualitas lebih baik, sementara manajemen mengetahui perkembangan risiko lebih awal.',
                isTerminal: true
              },
              {
                choiceId: 'B2',
                label: 'Mengerjakan sendiri seluruh laporan keuangan mitra agar cepat selesai.',
                approachTag: 'Mengambil alih tugas',
                consequence: 'Laporan selesai sementara, tetapi akuntabilitas peran menjadi kabur dan masalah kapasitas mitra terulang pada periode berikutnya.',
                isTerminal: true
              }
            ]
          },
          {
            stageId: 'st2_after_wait',
            title: 'Tahap 2 — Menangani Persoalan yang Sudah Membesar',
            prompt: 'Kini tenggat laporan donor tinggal 3 minggu dan data mitra belum lengkap. Keputusan apa yang Anda ambil?',
            choices: [
              {
                choiceId: 'A1',
                label: 'Segera melakukan verifikasi darurat bersama tim keuangan & MEAL, mengeskalasi status risiko kepada Direktur Program, dan menyiapkan komunikasi transparan ke donor bila perlu.',
                approachTag: 'Pemulihan transparan',
                consequence: 'Beban kerja tinggi, namun organisasi tetap menjaga akuntabilitas dan mencegah laporan tidak akurat dikirimkan ke donor.',
                isTerminal: true
              },
              {
                choiceId: 'A2',
                label: 'Menyusun laporan donor berdasarkan perkiraan lisan koordinator lapangan agar tepat waktu.',
                approachTag: 'Berisiko kepatuhan',
                consequence: 'Menimbulkan risiko serius terhadap integritas data, temuan audit, dan kepercayaan donor maupun organisasi.',
                isTerminal: true
              }
            ]
          },
          {
            stageId: 'st2_after_terminate',
            title: 'Tahap 2 — Memperbaiki Proses Kemitraan',
            prompt: 'Manajemen meminta Anda menempuh mekanisme klarifikasi sebelum keputusan kontrak apa pun diambil. Apa yang Anda lakukan?',
            choices: [
              {
                choiceId: 'C1',
                label: 'Memulai ulang komunikasi resmi berbasis klausul kontrak, melakukan verifikasi bersama, dan menyiapkan rencana transisi hanya jika perbaikan gagal.',
                approachTag: 'Proporsional & berbasis kontrak',
                consequence: 'Proses kembali sesuai tata kelola kemitraan, risiko gangguan layanan masyarakat dapat dikendalikan.',
                isTerminal: true
              },
              {
                choiceId: 'C2',
                label: 'Menghentikan komunikasi dengan mitra sambil menunggu keputusan tertulis manajemen.',
                approachTag: 'Pasif',
                consequence: 'Kegiatan di masyarakat terhenti tanpa kejelasan dan persoalan semakin sulit dipulihkan.',
                isTerminal: true
              }
            ]
          }
        ]
      },
      {
        id: 'sc_low_burnrate',
        title: 'Penyerapan Anggaran Baru 22% di Bulan ke-7',
        category: 'Keuangan',
        isSafeguarding: false,
        context: 'Proyek transisi energi komunitas berdurasi 12 bulan. Target serapan periode berjalan pada bulan ke-7 adalah 55%, namun realisasi tercatat baru 22%.',
        initialInfo: 'Tim keuangan memberi peringatan bahwa serapan sangat rendah. Di sisi lain, proses pengadaan peralatan teknis memang baru masuk tahap evaluasi penawaran.',
        facilitatorNote: 'Bahas perbedaan pola pengeluaran tidak merata (lump-sum procurement) dengan keterlambatan nyata. Dorong PM memeriksa komitmen biaya (committed cost) dan cashflow projection sebelum terburu-buru membuat kegiatan tambahan.',
        stages: [
          {
            stageId: 'st1',
            title: 'Tahap 1 — Membaca Angka Keuangan',
            prompt: 'Bagaimana Anda merespons peringatan serapan 22% tersebut?',
            choices: [
              {
                choiceId: 'A',
                label: 'Segera mengadakan beberapa lokakarya tambahan agar serapan anggaran cepat naik.',
                approachTag: 'Reaktif mengejar serapan',
                consequence: 'Serapan meningkat sedikit, namun kegiatan tambahan tidak selaras dengan kerangka hasil dan berisiko tidak disetujui donor.',
                nextStageId: 'st2_reactive'
              },
              {
                choiceId: 'B',
                label: 'Memeriksa rincian rencana vs realisasi, menghitung komitmen biaya pengadaan yang sedang berjalan, serta menyusun proyeksi pengeluaran 5 bulan tersisa bersama tim keuangan.',
                approachTag: 'Analisis berbasis proyeksi',
                consequence: 'Terlihat bahwa 38% anggaran sudah terikat kontrak pengadaan yang akan cair di bulan ke-8, tetapi tetap ada sisa 15% potensi under-spending pada pos pelatihan karena penundaan perizinan daerah.',
                nextStageId: 'st2_projection'
              },
              {
                choiceId: 'C',
                label: 'Menunda analisis hingga akhir triwulan karena peralatan akan segera dibayar.',
                approachTag: 'Menunda',
                consequence: 'Peluang untuk mengajukan penyesuaian rencana kerja atau no-cost extension semakin sempit ketika mendekati akhir proyek.',
                nextStageId: 'st2_reactive'
              }
            ]
          },
          {
            stageId: 'st2_projection',
            title: 'Tahap 2 — Menentukan Keputusan Anggaran',
            prompt: 'Proyeksi menunjukkan akhir proyek kemungkinan terserap 85% kecuali jadwal pelatihan dipercepat atau ada penyesuaian resmi. Langkah Anda?',
            choices: [
              {
                choiceId: 'B1',
                label: 'Menyusun skenario percepatan realistis bersama tim, mengonsultasikan opsi realokasi/penyesuaian dengan Unit Keuangan & Direktur Program, lalu berdialog awal dengan donor.',
                approachTag: 'Pengendalian proaktif',
                consequence: 'Keputusan tetap berada dalam batas kewenangan, kualitas hasil terjaga, dan donor menghargai transparansi informasi dini.',
                isTerminal: true
              },
              {
                choiceId: 'B2',
                label: 'Memindahkan anggaran pelatihan ke pembelian barang tambahan tanpa pemberitahuan ke manajemen/donor.',
                approachTag: 'Melampaui kewenangan',
                consequence: 'Menimbulkan potensi temuan kepatuhan dan biaya tidak layak (ineligible cost).',
                isTerminal: true
              }
            ]
          },
          {
            stageId: 'st2_reactive',
            title: 'Tahap 2 — Mengoreksi Arah',
            prompt: 'Tim keuangan menanyakan dasar kegiatan tambahan dan proyeksi akhir proyek. Apa tindakan korektif Anda?',
            choices: [
              {
                choiceId: 'A1',
                label: 'Menghentikan kegiatan ad-hoc yang tidak mendukung keluaran, lalu menyusun proyeksi pengeluaran berbasis rencana kerja bersama tim keuangan.',
                approachTag: 'Kembali ke rencana hasil',
                consequence: 'Pengendalian proyek kembali terarah pada hasil meskipun sebagian waktu telah terpakai.',
                isTerminal: true
              },
              {
                choiceId: 'A2',
                label: 'Tetap melanjutkan kegiatan tambahan agar laporan serapan terlihat tinggi.',
                approachTag: 'Berorientasi serapan semata',
                consequence: 'Anggaran terserap tetapi kualitas keluaran dan akuntabilitas kepada masyarakat maupun donor menurun.',
                isTerminal: true
              }
            ]
          }
        ]
      },
      {
        id: 'sc_staff_burnout',
        title: 'Kelelahan dan Risiko Pergantian Staf Kunci',
        category: 'Pengelolaan tim',
        isSafeguarding: false,
        context: 'Proyek konservasi memiliki 6 staf lapangan dengan jadwal padat di 3 kabupaten selama 4 bulan berturut-turut.',
        initialInfo: 'Dua staf lapangan menunjukkan tanda kelelahan berat, keterlambatan laporan meningkat, dan salah satu staf kunci mengisyaratkan ingin mengundurkan diri.',
        facilitatorNote: 'Bahas keseimbangan antara target proyek dan keberlanjutan kapasitas tim, pentingnya redistribusi beban kerja, dan kapan PM perlu melibatkan Unit SDM.',
        stages: [
          {
            stageId: 'st1',
            title: 'Tahap 1 — Merespons Sinyal Tim',
            prompt: 'Apa tindakan awal yang Anda pilih?',
            choices: [
              {
                choiceId: 'A',
                label: 'Menegur staf karena keterlambatan laporan dan mengingatkan tenggat donor yang ketat.',
                approachTag: 'Tekanan sepihak',
                consequence: 'Tekanan psikologis meningkat; staf kunci mengajukan pengunduran diri minggu berikutnya tanpa serah terima memadai.',
                nextStageId: 'st2_resign'
              },
              {
                choiceId: 'B',
                label: 'Melakukan percakapan satu-per-satu, memetakan ulang beban kerja tim, mengidentifikasi tugas yang dapat ditunda/didelegasikan, dan berkoordinasi dengan Unit SDM.',
                approachTag: 'Kepemimpinan suportif & terstruktur',
                consequence: 'Staf terbuka mengenai hambatan lapangan dan duplikasi administrasi. Tim menemukan beberapa kegiatan yang bisa digabungkan agar lebih efisien.',
                nextStageId: 'st2_rebalance'
              },
              {
                choiceId: 'C',
                label: 'Mengambil alih seluruh pekerjaan staf tersebut agar mereka bisa beristirahat.',
                approachTag: 'Mengambil alih',
                consequence: 'PM mengalami kelelahan sendiri dan fungsi pengendalian proyek keseluruhan ikut terganggu.',
                nextStageId: 'st2_resign'
              }
            ]
          },
          {
            stageId: 'st2_rebalance',
            title: 'Tahap 2 — Menjaga Keberlanjutan Kerja Tim',
            prompt: 'Beban kerja sudah dipetakan ulang, namun risiko staf kunci tetap pindah dalam 2 bulan masih ada. Apa langkah mitigasi Anda?',
            choices: [
              {
                choiceId: 'B1',
                label: 'Menyusun dokumentasi proses kerja bersama, melakukan pembagian pengetahuan antarstaf, dan menyiapkan rencana kontinjensi SDM dengan Unit SDM.',
                approachTag: 'Mitigasi berkelanjutan',
                consequence: 'Ketergantungan proyek pada satu individu berkurang drastis dan tim bekerja lebih sehat.',
                isTerminal: true
              },
              {
                choiceId: 'B2',
                label: 'Tidak menyiapkan rencana cadangan karena menganggap masalah sudah selesai.',
                approachTag: 'Lengah',
                consequence: 'Jika perubahan personel tetap terjadi, proyek kembali terguncang.',
                isTerminal: true
              }
            ]
          },
          {
            stageId: 'st2_resign',
            title: 'Tahap 2 — Menangani Dampak Kekosongan Posisi',
            prompt: 'Staf kunci resmi mengajukan pengunduran diri dengan waktu 30 hari. Langkah prioritas Anda?',
            choices: [
              {
                choiceId: 'A1',
                label: 'Menyusun rencana serah terima terstruktur, berkoordinasi segera dengan Unit SDM untuk rekrutmen, dan menyesuaikan jadwal kegiatan sementara bersama pimpinan.',
                approachTag: 'Pemulihan terencana',
                consequence: 'Risiko kehilangan memori institusional dapat ditekan meski jadwal perlu penyesuaian terbatas.',
                isTerminal: true
              },
              {
                choiceId: 'A2',
                label: 'Membagi seluruh beban staf yang keluar secara merata ke staf lain tanpa meninjau ulang jadwal kegiatan.',
                approachTag: 'Memicu kelelahan berantai',
                consequence: 'Risiko pengunduran diri susulan meningkat tajam.',
                isTerminal: true
              }
            ]
          }
        ]
      },
      {
        id: 'sc_community_drop',
        title: 'Penurunan Partisipasi Masyarakat',
        category: 'Akuntabilitas & Program',
        isSafeguarding: false,
        context: 'Proyek kesehatan dan gizi masyarakat menargetkan 12 sesi pendampingan kelompok warga.',
        initialInfo: 'Pada tiga pertemuan terakhir, kehadiran peserta turun dari 40 orang menjadi kurang dari 12 orang. Jadwal pertemuan bersamaan dengan musim panen dan mayoritas peserta perempuan kesulitan hadir di pagi hari.',
        facilitatorNote: 'Tekankan bahwa keberhasilan bukan sekadar "kegiatan terlaksana", melainkan pemanfaatan dan kesesuaian dengan realitas masyarakat (inklusi, waktu warga, mekanisme umpan balik).',
        stages: [
          {
            stageId: 'st1',
            title: 'Tahap 1 — Menyelidiki Penurunan Partisipasi',
            prompt: 'Langkah apa yang Anda prioritaskan?',
            choices: [
              {
                choiceId: 'A',
                label: 'Tetap menjalankan pertemuan sesuai jadwal semula agar target jumlah kegiatan terpenuhi.',
                approachTag: 'Berorientasi kegiatan',
                consequence: 'Target jumlah sesi tercapai di atas kertas, namun manfaat bagi masyarakat sangat rendah dan kelompok rentan tidak terwakili.',
                nextStageId: 'st2_low_relevance'
              },
              {
                choiceId: 'B',
                label: 'Mendengarkan langsung umpan balik warga (termasuk perempuan dan kelompok rentan) bersama tim lapangan untuk memahami hambatan waktu, lokasi, dan relevansi materi.',
                approachTag: 'Akuntabel & partisipatif',
                consequence: 'Warga mengusulkan pertemuan singkat sore hari di dusun masing-masing dengan format praktik langsung.',
                nextStageId: 'st2_adapt'
              },
              {
                choiceId: 'C',
                label: 'Memberikan insentif uang saku lebih besar tanpa memeriksa penyebab ketidakhadiran.',
                approachTag: 'Solusi instan berisiko',
                consequence: 'Anggaran membengkak dan menimbulkan ketergantungan tanpa menjawab persoalan aksesibilitas.',
                nextStageId: 'st2_low_relevance'
              }
            ]
          },
          {
            stageId: 'st2_adapt',
            title: 'Tahap 2 — Menyesuaikan Desain Pelaksanaan',
            prompt: 'Penyesuaian jadwal dan lokasi kelompok kecil sedikit mengubah jadwal kerja tim lapangan. Keputusan Anda?',
            choices: [
              {
                choiceId: 'B1',
                label: 'Menyesuaikan rencana pelaksanaan dan mendokumentasikan dasar adaptasi dari umpan balik warga dalam laporan monitoring.',
                approachTag: 'Adaptasi berbasis bukti',
                consequence: 'Partisipasi meningkat kembali secara inklusif dan proyek menunjukkan akuntabilitas nyata kepada masyarakat.',
                isTerminal: true
              },
              {
                choiceId: 'B2',
                label: 'Menolak usulan warga karena khawatir menyulitkan administrasi jadwal tim.',
                approachTag: 'Kaku',
                consequence: 'Partisipasi kembali merosot dan kepercayaan warga menurun.',
                isTerminal: true
              }
            ]
          },
          {
            stageId: 'st2_low_relevance',
            title: 'Tahap 2 — Merespons Temuan Monitoring',
            prompt: 'Tim MEAL mencatat jangkauan manfaat hanya 35% dari target meski 80% sesi sudah berjalan. Apa yang Anda lakukan?',
            choices: [
              {
                choiceId: 'A1',
                label: 'Menghentikan sementara pola lama, membuka dialog umpan balik dengan masyarakat, dan merancang ulang pendekatan sesi tersisa.',
                approachTag: 'Koreksi berorientasi hasil',
                consequence: 'Sisa sesi menjadi lebih relevan dan memberi pelajaran penting bagi organisasi.',
                isTerminal: true
              },
              {
                choiceId: 'A2',
                label: 'Fokus melaporkan jumlah sesi yang telah dilaksanakan sebagai capaian utama.',
                approachTag: 'Menutupi masalah hasil',
                consequence: 'Tidak menyelesaikan kesenjangan dampak dan berisiko saat evaluasi eksternal.',
                isTerminal: true
              }
            ]
          }
        ]
      },
      {
        id: 'sc_safeguarding_complaint',
        title: 'Keluhan Terhadap Perilaku Staf di Lapangan (Kasus Fiktif Safeguarding)',
        category: 'Safeguarding & Etika',
        isSafeguarding: true,
        context: 'PERHATIAN: Ini adalah skenario FIKTIF untuk pembelajaran prosedur. Jangan pernah menuliskan identitas korban atau pelaku nyata pada kolom refleksi.',
        initialInfo: 'Seorang tokoh masyarakat menyampaikan secara lisan kepada Anda bahwa ada dugaan perilaku tidak pantas dan intimidatif dari salah satu staf lapangan terhadap peserta kegiatan dari kelompok rentan.',
        facilitatorNote: 'PENTING: Tegaskan 4 prinsip utama safeguarding: (1) Utamakan keselamatan dan keamanan pihak terdampak, (2) Jaga kerahasiaan ketat (need-to-know basis), (3) Laporkan segera melalui mekanisme pelaporan resmi / Focal Point Safeguarding organisasi, (4) PM TIDAK melakukan investigasi sendiri atau mempertemukan pelapor dan terlapor secara sepihak. Risiko safeguarding wajib dieskalasi tanpa menunggu skor matriks.',
        stages: [
          {
            stageId: 'st1',
            title: 'Tahap 1 — Tindakan Pertama Saat Menerima Laporan',
            prompt: 'Apa langkah pertama yang paling tepat dan aman?',
            choices: [
              {
                choiceId: 'A',
                label: 'Langsung memanggil staf yang dimaksud dan menanyakan kebenaran laporan di depan tim agar cepat jelas.',
                approachTag: 'Berisiko membahayakan',
                consequence: 'Melanggar kerahasiaan, meningkatkan risiko intimidasi/balasan terhadap pelapor atau pihak terdampak, dan merusak integritas proses penanganan resmi.',
                nextStageId: 'st2_breach'
              },
              {
                choiceId: 'B',
                label: 'Mendengarkan pelapor dengan tenang tanpa menghakimi, mencatat informasi faktual secara terbatas dan rahasia, serta segera melapor ke Focal Point Safeguarding / mekanisme resmi organisasi.',
                approachTag: 'Sesuai prinsip safeguarding',
                consequence: 'Kerahasiaan dan keselamatan pihak terdampak terjaga. Focal Point Safeguarding segera memandu langkah perlindungan dan prosedur penanganan resmi sesuai mandat.',
                nextStageId: 'st2_proper'
              },
              {
                choiceId: 'C',
                label: 'Melakukan investigasi sendiri dengan mewawancarai warga satu per satu sebelum melapor ke kantor pusat.',
                approachTag: 'Di luar mandat PM',
                consequence: 'PM tidak memiliki mandat investigasi safeguarding; wawancara informal dapat menimbulkan trauma ulang dan membocorkan identitas.',
                nextStageId: 'st2_breach'
              },
              {
                choiceId: 'D',
                label: 'Menunggu hingga ada laporan tertulis resmi dan bukti lengkap sebelum meneruskan ke siapa pun.',
                approachTag: 'Menunda pelaporan',
                consequence: 'Penundaan memperbesar risiko bahaya berlanjut bagi masyarakat.',
                nextStageId: 'st2_breach'
              }
            ]
          },
          {
            stageId: 'st2_proper',
            title: 'Tahap 2 — Mendukung Langkah Perlindungan Resmi',
            prompt: 'Focal Point Safeguarding menerima laporan dan berkoordinasi dengan pimpinan terkait langkah pengamanan sementara. Apa peran Anda sebagai PM?',
            choices: [
              {
                choiceId: 'B1',
                label: 'Mengikuti arahan Focal Point Safeguarding & SDM untuk penyesuaian penugasan sementara bila diperlukan, menjaga kerahasiaan ketat, dan memastikan layanan proyek aman bagi warga.',
                approachTag: 'Aman & sesuai mandat',
                consequence: 'Keselamatan warga terlindungi dan proses resmi berjalan profesional serta akuntabel.',
                isTerminal: true
              },
              {
                choiceId: 'B2',
                label: 'Menceritakan kronologi kasus kepada seluruh tim proyek agar menjadi pelajaran bersama.',
                approachTag: 'Melanggar kerahasiaan',
                consequence: 'Membocorkan informasi rahasia dan membahayakan pihak-pihak yang terlibat.',
                isTerminal: true
              }
            ]
          },
          {
            stageId: 'st2_breach',
            title: 'Tahap 2 — Menghentikan Risiko Lanjutan',
            prompt: 'Anda menyadari langkah awal tersebut berisiko terhadap keselamatan dan kerahasiaan. Apa tindakan korektif segera?',
            choices: [
              {
                choiceId: 'A1',
                label: 'Segera menghentikan tindakan informal, melapor secara resmi ke Focal Point Safeguarding & pimpinan terkait termasuk kondisi yang sudah terjadi, serta mengikuti panduan perlindungan resmi.',
                approachTag: 'Koreksi segera ke jalur resmi',
                consequence: 'Organisasi dapat segera mengambil langkah pengamanan dan mitigasi risiko lanjutan bagi pihak terdampak.',
                isTerminal: true
              },
              {
                choiceId: 'A2',
                label: 'Menyelesaikan secara kekeluargaan di lokasi agar tidak mengganggu citra proyek.',
                approachTag: 'Tidak dapat diterima',
                consequence: 'Mengabaikan keselamatan pihak terdampak dan melanggar prinsip akuntabilitas serta perlindungan organisasi.',
                isTerminal: true
              }
            ]
          }
        ]
      },
      {
        id: 'sc_donor_scope_change',
        title: 'Permintaan Perubahan Ruang Lingkup oleh Donor',
        category: 'Ruang Lingkup & Donor',
        isSafeguarding: false,
        context: 'Pada bulan ke-9 dari proyek 18 bulan penguatan organisasi masyarakat sipil, perwakilan donor secara informal meminta penambahan 2 kabupaten baru dengan anggaran dan tenggat yang sama.',
        initialInfo: 'Donor menyampaikan permintaan tersebut dalam rapat koordinasi rutin dan berharap tim bisa langsung memulainya bulan depan.',
        facilitatorNote: 'Tekankan bahwa perubahan ruang lingkup selalu memengaruhi segitiga waktu-biaya-kualitas-hasil serta kontrak. PM perlu menganalisis dampak dan melibatkan manajemen sebelum menyetujui.',
        stages: [
          {
            stageId: 'st1',
            title: 'Tahap 1 — Merespons Permintaan dalam Rapat',
            prompt: 'Bagaimana sikap Anda saat rapat berlangsung?',
            choices: [
              {
                choiceId: 'A',
                label: 'Langsung menyetujui permintaan donor di tempat agar hubungan baik tetap terjaga.',
                approachTag: 'Komitmen sepihak tanpa kajian',
                consequence: 'Tim kewalahan, kualitas pendampingan di wilayah awal merosot, dan muncul defisit anggaran operasional.',
                nextStageId: 'st2_overcommitted'
              },
              {
                choiceId: 'B',
                label: 'Mencatat permintaan secara apresiatif, menjelaskan bahwa Anda perlu mengkaji dampak terhadap anggaran, waktu, tim, dan kualitas hasil bersama manajemen sebelum memberi jawaban resmi.',
                approachTag: 'Profesional & berbasis kajian',
                consequence: 'Donor memahami tata kelola organisasi. PM memiliki waktu menyusun analisis skenario (mis. realokasi target, tambahan dana, atau penyesuaian waktu).',
                nextStageId: 'st2_negotiate'
              },
              {
                choiceId: 'C',
                label: 'Langsung menolak mentah-mentah tanpa menjelaskan dampaknya.',
                approachTag: 'Kurang konstruktif',
                consequence: 'Komunikasi dengan donor menjadi tegang tanpa ruang dialog solusi.',
                nextStageId: 'st2_negotiate'
              }
            ]
          },
          {
            stageId: 'st2_negotiate',
            title: 'Tahap 2 — Mengajukan Opsi Terukur',
            prompt: 'Kajian bersama tim dan keuangan menunjukkan 2 kabupaten baru membutuhkan tambahan 20% biaya atau penyesuaian ruang lingkup wilayah lama. Apa langkah Anda?',
            choices: [
              {
                choiceId: 'B1',
                label: 'Menyajikan analisis dampak dan opsi skenario ke Direktur Program, lalu mengajukan respons resmi & amandemen tertulis bila disepakati bersama donor.',
                approachTag: 'Tata kelola perubahan formal',
                consequence: 'Kesepakatan realistis, terdokumentasi resmi, dan melindungi kualitas proyek serta kapasitas tim.',
                isTerminal: true
              },
              {
                choiceId: 'B2',
                label: 'Menjalankan sebagian kecil kegiatan di kabupaten baru secara informal tanpa amandemen.',
                approachTag: 'Scope creep',
                consequence: 'Risiko ketidaksesuaian anggaran dan temuan audit pada laporan keuangan.',
                isTerminal: true
              }
            ]
          },
          {
            stageId: 'st2_overcommitted',
            title: 'Tahap 2 — Menangani Dampak Kelebihan Beban',
            prompt: 'Satu bulan berjalan, biaya perjalanan melonjak dan tim mulai keteteran. Apa tindakan korektif Anda?',
            choices: [
              {
                choiceId: 'A1',
                label: 'Segera melapor secara terbuka ke Direktur Program & Unit Keuangan untuk menyusun kajian ulang dampak dan negosiasi penyesuaian formal dengan donor.',
                approachTag: 'Koreksi transparan',
                consequence: 'Organisasi dapat mengendalikan dampak finansial dan reputasi sebelum proyek gagal mencapai target inti.',
                isTerminal: true
              },
              {
                choiceId: 'A2',
                label: 'Memotong kegiatan pemantauan kualitas agar anggaran tetap cukup.',
                approachTag: 'Mengorbankan mutu',
                consequence: 'Kualitas keluaran dan akuntabilitas kepada masyarakat menurun tajam.',
                isTerminal: true
              }
            ]
          }
        ]
      }
    ];
  },

  getRoleMatrixSituations_: function() {
    return [
      { id: 'rm_01', title: 'Perubahan rencana kerja proyek' },
      { id: 'rm_02', title: 'Realokasi anggaran' },
      { id: 'rm_03', title: 'Penanganan kinerja staf yang buruk' },
      { id: 'rm_04', title: 'Keterlambatan pekerjaan mitra' },
      { id: 'rm_05', title: 'Persetujuan laporan donor' },
      { id: 'rm_06', title: 'Perubahan target proyek' },
      { id: 'rm_07', title: 'Penanganan keluhan masyarakat' },
      { id: 'rm_08', title: 'Komunikasi persoalan kepada donor' },
      { id: 'rm_09', title: 'Permohonan perpanjangan proyek' },
      { id: 'rm_10', title: 'Pengadaan kebutuhan proyek' },
      { id: 'rm_11', title: 'Perekrutan staf proyek' },
      { id: 'rm_12', title: 'Perubahan strategi intervensi' }
    ];
  }
};

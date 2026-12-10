/**
 * Tests.gs — Suite pengujian integrasi & unit yang dapat dijalankan langsung
 * di editor Google Apps Script (runAllTests) maupun melalui harness lokal Node.js.
 * Pengujian menggunakan angkatan uji terisolasi dan membersihkan datanya setelah selesai.
 */

function runAllTests() {
  const results = [];
  const assert = function(cond, msg) {
    if (!cond) throw new Error(msg || 'Assertion failed');
  };
  const test = function(id, name, fn) {
    try {
      fn();
      results.push({ id: id, name: name, status: 'LULUS', detail: 'OK' });
    } catch (e) {
      results.push({ id: id, name: name, status: 'GAGAL', detail: e && e.message ? e.message : String(e) });
    }
  };

  let fslToken = null;
  let batch1 = null;
  let batch2 = null;
  let ptkA = null;
  let ptkB = null;
  let ptkOtherBatch = null;
  let grp1 = null;
  let grp2 = null;

  // --- A. PENGUJIAN KONFIGURASI ---
  test(1, 'Database kosong dapat diinisialisasi', function() {
    const res = setupDatabase();
    assert(res.ok, 'setupDatabase gagal: ' + res.message);
    assert(res.data.totalSheets === 15, 'Harus membuat 15 sheet, aktual: ' + res.data.totalSheets);
  });

  test(2, 'Setup ulang bersifat idempotent dan tidak menghapus data', function() {
    DatabaseService_.setSetting_('test_idempotent_marker', 'KEEP_ME', 'marker uji');
    const res2 = setupDatabase();
    assert(res2.ok, 'setupDatabase kedua gagal');
    assert(DatabaseService_.getSetting_('test_idempotent_marker', '') === 'KEEP_ME', 'Data SETTINGS terhapus saat setup ulang');
  });

  test(3, 'Materi awal 7 sesi dan 15 latihan dapat dimasukkan', function() {
    const res = seedTrainingContent(false);
    assert(res.ok, 'seedTrainingContent gagal: ' + res.message);
    assert(DatabaseService_.getAllRows_('SESSIONS').length === 7, 'Harus ada 7 sesi');
    assert(DatabaseService_.getAllRows_('EXERCISES').length === 15, 'Harus ada 15 latihan');
  });

  test(4, 'Angkatan baru dapat dibuat oleh fasilitator terautentikasi', function() {
    const passRes = setFacilitatorPasscode('TestPasscode2026!');
    assert(passRes.ok, 'setFacilitatorPasscode gagal');
    const authRes = authenticateFacilitator({ passcode: 'TestPasscode2026!' });
    assert(authRes.ok && authRes.data.token, 'Login fasilitator gagal: ' + authRes.message);
    fslToken = authRes.data.token;

    const b1Res = createTrainingBatch(fslToken, {
      batchName: 'Uji Angkatan Produksi 1',
      batchCode: 'TEST-PROD-01',
      mode: 'production',
      status: 'active',
      openAllSessions: true
    });
    assert(b1Res.ok, 'Gagal membuat batch 1: ' + b1Res.message);
    batch1 = b1Res.data;

    const b2Res = createTrainingBatch(fslToken, {
      batchName: 'Uji Angkatan Produksi 2',
      batchCode: 'TEST-PROD-02',
      mode: 'production',
      status: 'active',
      openAllSessions: true
    });
    assert(b2Res.ok, 'Gagal membuat batch 2');
    batch2 = b2Res.data;
  });

  // --- B. PENGUJIAN PESERTA ---
  test(5, 'Peserta dapat bergabung menggunakan kode pelatihan valid', function() {
    const rA = joinTrainingBatch({ batchCode: 'TEST-PROD-01', displayName: 'Peserta A', acceptedPrivacyNotice: true });
    assert(rA.ok && rA.data.token, 'Peserta A gagal bergabung: ' + rA.message);
    ptkA = rA.data;

    const rB = joinTrainingBatch({ batchCode: 'TEST-PROD-01', displayName: '', acceptedPrivacyNotice: true });
    assert(rB.ok && rB.data.token, 'Peserta B (tanpa nama) gagal bergabung');
    ptkB = rB.data;

    const rC = joinTrainingBatch({ batchCode: 'TEST-PROD-02', displayName: 'Peserta Batch 2', acceptedPrivacyNotice: true });
    assert(rC.ok, 'Peserta batch 2 gagal bergabung');
    ptkOtherBatch = rC.data;
  });

  test(6, 'Kode angkatan yang salah ditolak', function() {
    const res = joinTrainingBatch({ batchCode: 'KODE-SALAH-999', acceptedPrivacyNotice: true });
    assert(!res.ok && res.errorCode === 'INVALID_BATCH_CODE', 'Kode salah seharusnya ditolak');
  });

  test(7, 'Peserta mendapatkan kode peserta unik', function() {
    assert(ptkA.participant.participantCode !== ptkB.participant.participantCode, 'Kode peserta harus unik');
  });

  test(8, 'Peserta dapat membaca materi sesi yang terbuka', function() {
    const res = getSessionContent(ptkA.token, 'SES_01');
    assert(res.ok && res.data.materials.length >= 4, 'Materi Sesi 1 gagal dimuat');
    assert(!res.data.facilitatorNotes, 'Catatan fasilitator tidak boleh bocor ke peserta');
  });

  test(9, 'Peserta dapat memulihkan sesi dan melanjutkan progres', function() {
    const res = restoreParticipantSession({
      batchCode: 'TEST-PROD-01',
      participantCode: ptkA.participant.participantCode,
      recoveryPin: ptkA.recoveryPin
    });
    assert(res.ok && res.data.token, 'Restore sesi gagal: ' + res.message);
    assert(res.data.participant.participantId === ptkA.participant.participantId, 'Participant ID tidak cocok');
  });

  test(10, 'Peserta tidak dapat mengakses jawaban pribadi peserta lain', function() {
    const subA = submitResponse(ptkA.token, 'TIME_ALLOCATION', { values: [20, 10, 10, 10, 5, 0, 45] });
    assert(subA.ok, 'Submit A gagal');
    const ownB = getOwnResponse(ptkB.token, 'TIME_ALLOCATION');
    assert(ownB.ok && ownB.data === null, 'Peserta B tidak boleh melihat jawaban Peserta A');
  });

  // --- C. PENGUJIAN LATIHAN & FORMULA ---
  test(11, 'Alokasi waktu 95% ditolak di backend', function() {
    const res = submitResponse(ptkB.token, 'TIME_ALLOCATION', { values: [30, 20, 15, 10, 10, 5, 5] });
    assert(!res.ok && res.errorCode === 'TOTAL_NOT_100', 'Alokasi 95% seharusnya ditolak');
  });

  test(12, 'Alokasi waktu 105% ditolak di backend', function() {
    const res = submitResponse(ptkB.token, 'TIME_ALLOCATION', { values: [40, 25, 15, 10, 5, 5, 5] });
    assert(!res.ok && res.errorCode === 'TOTAL_NOT_100', 'Alokasi 105% seharusnya ditolak');
  });

  test(13, 'Alokasi waktu 100% diterima dan tidak dinormalisasi otomatis', function() {
    const res = submitResponse(ptkB.token, 'TIME_ALLOCATION', { values: [35, 25, 15, 10, 5, 5, 5] });
    assert(res.ok, 'Alokasi 100% seharusnya diterima: ' + res.message);
  });

  test(14, 'Pengelompokan 3 kategori & acceptance test gabungan (A=45%, B=12.5%, C=42.5%) tepat', function() {
    const ownA = getOwnAnalysis(ptkA.token, 'TIME_ALLOCATION').data;
    assert(ownA.threeCategories.A.value === 30 && ownA.threeCategories.B.value === 10 && ownA.threeCategories.C.value === 60, 'Hasil Peserta A salah');
    const ownB = getOwnAnalysis(ptkB.token, 'TIME_ALLOCATION').data;
    assert(ownB.threeCategories.A.value === 60 && ownB.threeCategories.B.value === 15 && ownB.threeCategories.C.value === 25, 'Hasil Peserta B salah');

    const agg = getAggregateResults(fslToken, batch1.batchId, 'TIME_ALLOCATION').data;
    assert(agg.threeCategories.A.mean === 45, 'Gabungan A harus 45%, aktual: ' + agg.threeCategories.A.mean);
    assert(agg.threeCategories.B.mean === 12.5, 'Gabungan B harus 12.5%, aktual: ' + agg.threeCategories.B.mean);
    assert(agg.threeCategories.C.mean === 42.5, 'Gabungan C harus 42.5%, aktual: ' + agg.threeCategories.C.mean);
  });

  test(15, 'Pengisian ulang memperbarui jawaban (upsert), tidak menggandakan baris', function() {
    const before = DatabaseService_.findRows_('RESPONSES', function(r) {
      return r.batch_id === batch1.batchId && r.exercise_id === 'TIME_ALLOCATION';
    }).length;
    const resub = submitResponse(ptkA.token, 'TIME_ALLOCATION', { values: [20, 10, 10, 10, 5, 0, 45] });
    assert(resub.ok && resub.data.revisionNumber === 2, 'Revisi harus bertambah ke 2');
    const after = DatabaseService_.findRows_('RESPONSES', function(r) {
      return r.batch_id === batch1.batchId && r.exercise_id === 'TIME_ALLOCATION';
    }).length;
    assert(before === after && after === 2, 'Tidak boleh ada duplikasi baris jawaban');
  });

  test(16, 'Penilaian mandiri kapasitas (1-5) menghasilkan data radar peserta yang valid', function() {
    const bad = submitResponse(ptkA.token, 'CAPACITY_SELF_ASSESSMENT', {
      scores: { cap_1: 6, cap_2: 3, cap_3: 3, cap_4: 3, cap_5: 3, cap_6: 3, cap_7: 3, cap_8: 3 }
    });
    assert(!bad.ok, 'Skor 6 seharusnya ditolak');
    const ok = submitResponse(ptkA.token, 'CAPACITY_SELF_ASSESSMENT', {
      scores: { cap_1: 4, cap_2: 3, cap_3: 5, cap_4: 4, cap_5: 2, cap_6: 2, cap_7: 3, cap_8: 5 },
      priorityDimension: 'cap_6'
    });
    assert(ok.ok && ok.data.analysis.dimensions.length === 8 && ok.data.analysis.average === 3.5, 'Analisis radar kapasitas salah');
  });

  test(17, 'Indikator N/A dikeluarkan dari denominator pada Pemeriksaan Instrumen Proyek', function() {
    // 20 indikator bernilai 2, 4 indikator bernilai NA -> 40 / (20*2) = 100%
    const ex = ExerciseService_.getExerciseById_('PROJECT_READINESS_CHECK');
    const cfg = JSON.parse(ex.configuration_json);
    const ratings = {};
    let idx = 0;
    cfg.dimensions.forEach(function(d) {
      d.indicators.forEach(function(ind) {
        ratings[ind.id] = idx < 4 ? 'NA' : (idx < 14 ? 2 : 1); // 4 NA, 10*2=20, 10*1=10 -> 30/40 = 75%
        idx++;
      });
    });
    const res = submitResponse(ptkA.token, 'PROJECT_READINESS_CHECK', { ratings: ratings });
    assert(res.ok, 'Submit readiness gagal: ' + res.message);
    assert(res.data.analysis.totalRelevant === 20 && res.data.analysis.overallPercentage === 75, 'Formula N/A salah: ' + JSON.stringify(res.data.analysis));
  });

  test(18, 'Simulasi kesehatan proyek menggunakan target periode berjalan (55% vs 72%, deviasi +Rp680jt)', function() {
    grp1 = createGroup(fslToken, batch1.batchId, 'Kelompok Uji 1').data;
    grp2 = createGroup(fslToken, batch1.batchId, 'Kelompok Uji 2').data;
    assignParticipantToGroup(fslToken, batch1.batchId, ptkA.participant.participantId, grp1.groupId);
    assignParticipantToGroup(fslToken, batch1.batchId, ptkB.participant.participantId, grp1.groupId);
    setGroupRecorder(fslToken, batch1.batchId, grp1.groupId, ptkA.participant.participantId);

    const payload = {
      assessments: {
        health_program: { status: 'merah', evidence: 'Kegiatan 80% tetapi keluaran 45% (target 60%).', neededInfo: 'Verifikasi keluaran', potentialImpact: 'Target gagal', recommendedAction: 'Audit keluaran' },
        health_finance: { status: 'merah', evidence: 'Realisasi 72% vs rencana 55%.', neededInfo: 'Proyeksi biaya', potentialImpact: 'Defisit', recommendedAction: 'Review anggaran' },
        health_time: { status: 'kuning', evidence: 'Pelaksanaan cepat namun tidak sinkron.', neededInfo: '', potentialImpact: '', recommendedAction: '' },
        health_team: { status: 'kuning', evidence: '1 staf kunci resign.', neededInfo: '', potentialImpact: '', recommendedAction: '' },
        health_partner: { status: 'merah', evidence: '2 mitra terlambat laporan.', neededInfo: 'Verifikasi mitra', potentialImpact: 'Telat lapor donor', recommendedAction: 'Kunjungan mitra' },
        health_quality: { status: 'abu_abu', evidence: 'Keluaran belum diverifikasi.', neededInfo: 'Laporan verifikasi MEAL', potentialImpact: '', recommendedAction: '' },
        health_risk: { status: 'kuning', evidence: 'Monitoring donor 2 bulan lagi.', neededInfo: '', potentialImpact: '', recommendedAction: '' }
      }
    };
    const res = submitResponse(ptkA.token, 'PROJECT_HEALTH_SIMULATOR', payload);
    assert(res.ok, 'Submit Sesi 3 gagal: ' + res.message);
    assert(res.data.analysis.financialDeviation.rupiah === 680000000, 'Deviasi Rp harus 680000000');
    assert(res.data.analysis.financialDeviation.percentagePoints === 17, 'Deviasi poin % harus 17');
  });

  test(19, 'Skenario keputusan bercabang menyimpan jalur sesuai pilihan', function() {
    const res = submitResponse(ptkA.token, 'DECISION_SIMULATOR', {
      completedScenarios: {
        sc_partner_delay: {
          path: [{ stageId: 'st1', choiceId: 'B' }, { stageId: 'st2_after_verify', choiceId: 'B1' }],
          reflection: 'Verifikasi dini memberi ruang perbaikan bersama.'
        }
      }
    });
    assert(res.ok && res.data.analysis.completedCount === 1, 'Simulasi keputusan gagal');
  });

  test(20, 'Skor risiko 4x4 menghasilkan 16 (Tinggi) dan 2x4 menghasilkan 8 (Sedang)', function() {
    const res = submitResponse(ptkA.token, 'RISK_MATRIX', {
      risks: [{
        description: 'Keterlambatan laporan mitra',
        cause: 'Pergantian staf keuangan mitra',
        impactDescription: 'Penundaan pencairan donor',
        probBefore: 4, impactBefore: 4,
        mitigation: 'Pendampingan dan pengecekan bulanan',
        probAfter: 2, impactAfter: 4,
        owner: 'PM', earlyWarning: 'Telat respon > 5 hari'
      }]
    });
    assert(res.ok, 'Submit risk matrix gagal: ' + res.message);
    const rk = res.data.analysis.risks[0];
    assert(rk.scoreBefore === 16 && rk.categoryBefore.code === 'tinggi', 'Risiko awal harus 16 Tinggi');
    assert(rk.scoreAfter === 8 && rk.categoryAfter.code === 'sedang', 'Risiko akhir harus 8 Sedang');
    assert(rk.delta === -8, 'Perubahan skor harus turun 8 poin');
  });

  test(21, 'Matriks peran membandingkan Praktik Saat Ini vs Kondisi yang Diharapkan', function() {
    const res = submitResponse(ptkA.token, 'ORGANISATIONAL_ROLE_MATRIX', {
      situations: {
        rm_02: {
          current: { executor: 'Manajer Proyek', accountable: 'Manajer Proyek', decider: 'Belum jelas', consulted: ['Unit Keuangan'], informed: ['Tim Proyek'], authorityBasis: 'Belum tertulis' },
          expected: { executor: 'Manajer Proyek', accountable: 'Direktur Program', decider: 'Direktur Program', consulted: ['Unit Keuangan'], informed: ['Donor'], authorityBasis: 'SOP Keuangan' },
          commonIssue: 'Proses persetujuan lambat',
          proposedChange: 'Tetapkan batas kewenangan tertulis'
        }
      }
    });
    assert(res.ok && res.data.analysis.unclearCurrentCount === 1 && res.data.analysis.proposedShiftsCount === 1, 'Analisis role matrix salah');
  });

  test(22, 'Komitmen 30 hari dapat disimpan dan diperbarui status tindak lanjutnya', function() {
    const saveRes = saveCommitment(ptkA.token, {
      commitments: [{
        commitmentType: 'MULAI',
        actionDescription: 'Melakukan tinjauan deviasi bulanan bersama tim keuangan',
        deadline: 'Minggu ke-2',
        successIndicator: 'Tersedia laporan proyeksi bulanan',
        supportRequired: 'Unit Keuangan'
      }]
    });
    assert(saveRes.ok, 'Simpan komitmen gagal: ' + saveRes.message);
    const list = getOwnCommitments(ptkA.token).data;
    assert(list.length === 1, 'Harus ada 1 komitmen');
    const upd = updateCommitmentStatus(ptkA.token, list[0].commitmentId, 'sedang_dilakukan', 'Sudah dijadwalkan rapat perdana');
    assert(upd.ok && upd.data.implementationStatus === 'sedang_dilakukan', 'Update status komitmen gagal');
  });

  // --- D. PENGUJIAN FASILITATOR & KELOMPOK ---
  test(23, 'Fasilitator menutup latihan -> pengiriman setelah ditutup ditolak', function() {
    const closeRes = updateSessionControl(fslToken, batch1.batchId, {
      sessionId: 'SES_00', exerciseId: 'TIME_ALLOCATION', accessStatus: 'closed'
    });
    assert(closeRes.ok, 'Gagal menutup latihan');
    const blocked = submitResponse(ptkA.token, 'TIME_ALLOCATION', { values: [20, 10, 10, 10, 5, 0, 45] });
    assert(!blocked.ok && blocked.errorCode === 'EXERCISE_CLOSED', 'Pengiriman setelah ditutup harus ditolak');
    // Buka kembali untuk pengujian berikutnya
    updateSessionControl(fslToken, batch1.batchId, { sessionId: 'SES_00', exerciseId: 'TIME_ALLOCATION', accessStatus: 'open' });
  });

  test(24, 'Pembahasan latihan klasifikasi tersembunyi sebelum dibuka fasilitator', function() {
    const before = getExerciseConfiguration(ptkA.token, 'PM_ROLE_CLASSIFICATION').data;
    assert(!before.configuration.situations[0].recommendedApproach, 'Pembahasan tidak boleh bocor sebelum dibuka');
    revealDiscussion(fslToken, batch1.batchId, 'SES_01', 'PM_ROLE_CLASSIFICATION', true);
    const after = getExerciseConfiguration(ptkA.token, 'PM_ROLE_CLASSIFICATION').data;
    assert(Boolean(after.configuration.situations[0].recommendedApproach), 'Pembahasan harus tampil setelah dibuka');
  });

  test(25, 'Hasil kelompok hanya dapat diperbarui oleh pencatat kelompok', function() {
    // ptkB adalah anggota grp1 tetapi BUKAN pencatat (pencatat adalah ptkA)
    const denied = submitResponse(ptkB.token, 'MINIMUM_PROJECT_STANDARD', {
      answers: { minimum_standard: 'A', scalable_instruments: 'B', org_to_develop: 'C', unit_support_needed: 'D' }
    });
    assert(!denied.ok && denied.errorCode === 'RECORDER_ONLY', 'Anggota non-pencatat harus ditolak');
    const allowed = submitResponse(ptkA.token, 'MINIMUM_PROJECT_STANDARD', {
      answers: { minimum_standard: 'Rencana kerja & anggaran', scalable_instruments: 'Kemitraan', org_to_develop: 'Template proyeksi', unit_support_needed: 'Keuangan & MEAL' }
    });
    assert(allowed.ok, 'Pencatat kelompok harus diizinkan mengirim');
  });

  test(26, 'Fasilitator mengganti proyektor & data pribadi tidak muncul di proyektor', function() {
    const prjTok = issueProjectorAccess(fslToken, batch1.batchId).data.projectorToken;
    updateProjectorControl(fslToken, batch1.batchId, {
      displayMode: 'aggregate_result', selectedSessionId: 'SES_00', selectedExerciseId: 'TIME_ALLOCATION'
    });
    updateSessionControl(fslToken, batch1.batchId, {
      sessionId: 'SES_00', exerciseId: 'TIME_ALLOCATION', aggregateVisible: true
    });
    const prjData = getProjectorData(prjTok).data;
    assert(prjData.control.displayMode === 'aggregate_result', 'Mode proyektor tidak berubah');
    const serialized = JSON.stringify(prjData);
    assert(serialized.indexOf(ptkA.participant.participantCode) === -1 && serialized.indexOf('Peserta A') === -1, 'Identitas peserta tidak boleh muncul di proyektor');
  });

  // --- E. ISOLASI ANGKATAN & DRAF ---
  test(27, 'Draf tidak dihitung dalam agregasi dan data antarangkatan tidak tercampur', function() {
    // Batch 2 hanya punya draf, tidak boleh muncul di batch 1 maupun dihitung sebagai submitted di batch 2
    saveDraft(ptkOtherBatch.token, 'TIME_ALLOCATION', { values: [50, 50, 0, 0, 0, 0, 0] });
    const aggB2 = getAggregateResults(fslToken, batch2.batchId, 'TIME_ALLOCATION').data;
    assert(aggB2.empty && aggB2.validResponseCount === 0, 'Draf tidak boleh dihitung dalam agregat');

    submitResponse(ptkOtherBatch.token, 'TIME_ALLOCATION', { values: [100, 0, 0, 0, 0, 0, 0] });
    const aggB1 = getAggregateResults(fslToken, batch1.batchId, 'TIME_ALLOCATION').data;
    assert(aggB1.validResponseCount === 2 && aggB1.threeCategories.A.mean === 45, 'Data batch 2 mencemari batch 1!');
  });

  // --- F. PENGUJIAN KEAMANAN ---
  test(28, 'Peserta tidak dapat memanggil fungsi administrasi fasilitator', function() {
    const res = createTrainingBatch(ptkA.token, { batchName: 'Ilegal' });
    assert(!res.ok && res.errorCode === 'FORBIDDEN', 'Token peserta harus ditolak pada fungsi fasilitator');
    const res2 = updateSessionControl(ptkA.token, batch1.batchId, { sessionId: 'SES_00', accessStatus: 'locked' });
    assert(!res2.ok && res2.errorCode === 'FORBIDDEN', 'Token peserta tidak boleh mengubah kendali sesi');
  });

  test(29, 'Token kedaluwarsa atau tidak valid ditolak', function() {
    const fake = getFacilitatorDashboard('fsl_invalid_token_123', batch1.batchId);
    assert(!fake.ok && fake.errorCode === 'UNAUTHORIZED', 'Token palsu harus ditolak');
    // Simulasikan token yang sebelumnya valid lalu melewati masa berlaku (expiresAtMs < now)
    const store = AuthService_._loadSessionStore_();
    store['fsl_expired_test'] = { role: 'facilitator', actorId: 'test', issuedAtMs: 1000, expiresAtMs: 2000 };
    PropertiesService.getScriptProperties().setProperty(Config_.PROP_KEYS.ACTIVE_SESSIONS, JSON.stringify(store));
    const exp = getFacilitatorDashboard('fsl_expired_test', batch1.batchId);
    assert(!exp.ok && exp.errorCode === 'TOKEN_EXPIRED', 'Token kedaluwarsa harus ditolak, aktual: ' + exp.errorCode);
  });

  test(30, 'Sanitasi XSS, Spreadsheet Formula Injection, dan CSV Formula Injection bekerja', function() {
    const xssClean = SecurityService_.sanitizeText_('<script>alert(1)</script><b>Halo</b>');
    assert(xssClean.indexOf('<script') === -1 && xssClean.indexOf('alert') === -1 && xssClean === 'Halo', 'XSS tidak bersih: ' + xssClean);

    const sheetFormula = SecurityService_.sanitizeForSheet_('=SUM(A1:A10)');
    assert(sheetFormula.charAt(0) === "'", 'Formula sheet harus diberi prefiks aman');

    const csvFormula = SecurityService_.sanitizeForCsv_('+cmd|" /C calc"!A0');
    assert(csvFormula.indexOf("\"'") === 0, 'Formula CSV harus diberi prefiks aman: ' + csvFormula);
  });

  // --- G. PENGUJIAN DINDING GAGASAN & VOTING ---
  test(31, 'Gagasan baru menunggu moderasi, maks 3 suara, larang suara ganda, dan tolak saat voting ditutup', function() {
    const i1 = submitIdea(ptkA.token, { category: 'Pembagian kewenangan', ideaText: '=HYPERLINK("bad") Usulan kejelasan kewenangan' });
    assert(i1.ok && i1.data.moderationStatus === 'pending', 'Gagasan baru harus pending');

    // Voting masih ditutup -> harus ditolak
    moderateIdea(fslToken, batch1.batchId, i1.data.ideaId, 'approved');
    const voteClosed = voteForIdea(ptkA.token, i1.data.ideaId, 'vote');
    assert(!voteClosed.ok && voteClosed.errorCode === 'VOTING_CLOSED', 'Voting saat ditutup harus ditolak');

    // Buka voting & buat 3 gagasan lagi (total 4 approved)
    updateSessionControl(fslToken, batch1.batchId, { sessionId: 'SES_05', exerciseId: 'ORGANISATIONAL_IDEA_WALL', extraConfig: { votingOpen: true } });
    const i2 = submitIdea(ptkA.token, { category: 'Sistem informasi', ideaText: 'Dashboard proyeksi bulanan otomatis' }).data;
    const i3 = submitIdea(ptkA.token, { category: 'Proses administrasi', ideaText: 'Penyederhanaan alur perjalanan dinas' }).data;
    const i4 = submitIdea(ptkA.token, { category: 'Pengelolaan tim', ideaText: 'Mentoring rutin antar PM berpengalaman dan baru' }).data;
    moderateIdea(fslToken, batch1.batchId, i2.ideaId, 'approved');
    moderateIdea(fslToken, batch1.batchId, i3.ideaId, 'approved');
    moderateIdea(fslToken, batch1.batchId, i4.ideaId, 'approved');

    assert(voteForIdea(ptkA.token, i1.data.ideaId, 'vote').ok, 'Vote 1 gagal');
    const dupVote = voteForIdea(ptkA.token, i1.data.ideaId, 'vote');
    assert(!dupVote.ok && dupVote.errorCode === 'DUPLICATE_VOTE', 'Suara ganda harus ditolak');
    assert(voteForIdea(ptkA.token, i2.ideaId, 'vote').ok, 'Vote 2 gagal');
    assert(voteForIdea(ptkA.token, i3.ideaId, 'vote').ok, 'Vote 3 gagal');
    const fourthVote = voteForIdea(ptkA.token, i4.ideaId, 'vote');
    assert(!fourthVote.ok && fourthVote.errorCode === 'MAX_VOTES_REACHED', 'Suara ke-4 harus ditolak');

    // Verifikasi ekspor CSV bebas formula injection
    const csvRes = exportTrainingData(fslToken, batch1.batchId, 'ideas');
    assert(csvRes.ok && csvRes.data.content.indexOf('"=HYPERLINK') === -1, 'CSV masih mengandung formula berbahaya!');
  });

  // --- H. MODE DEMO & LAPORAN ---
  test(32, 'Mode DEMO terpisah dari produksi dan laporan individu/organisasi dapat dihasilkan', function() {
    const demoRes = createDemoBatch(fslToken);
    assert(demoRes.ok && demoRes.data.mode === 'demo', 'Buat angkatan demo gagal');
    const pReport = generateParticipantReport(ptkA.token);
    assert(pReport.ok && pReport.data.sections.timeAllocation, 'Laporan individu gagal');
    const oReport = generateTrainingReport(fslToken, batch1.batchId);
    assert(oReport.ok && oReport.data.participation.totalParticipants === 2, 'Laporan organisasi gagal');

    // Bersihkan angkatan uji agar tidak mencemari database
    purgeTrainingBatch(fslToken, batch1.batchId, batch1.batchCode);
    purgeTrainingBatch(fslToken, batch2.batchId, batch2.batchCode);
    purgeTrainingBatch(fslToken, demoRes.data.batchId, demoRes.data.batchCode);
  });

  const passed = results.filter(function(r) { return r.status === 'LULUS'; }).length;
  const failed = results.filter(function(r) { return r.status === 'GAGAL'; }).length;

  return {
    total: results.length,
    passed: passed,
    failed: failed,
    results: results
  };
}

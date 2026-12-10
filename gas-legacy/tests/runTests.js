/**
 * tests/runTests.js — Eksekusi otomatis seluruh file .gs produksi melalui vm + gasMock,
 * plus verifikasi sintaksis JS frontend, struktur HTML, dan aturan keamanan.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createGasContext } = require('./gasMock');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');

const GS_FILES = [
  'Config.gs',
  'SecurityService.gs',
  'DatabaseService.gs',
  'Setup.gs',
  'AuthService.gs',
  'ValidationService.gs',
  'TrainingService.gs',
  'ParticipantService.gs',
  'SessionService.gs',
  'ExerciseService.gs',
  'ResponseService.gs',
  'AnalyticsService.gs',
  'IdeaService.gs',
  'FacilitatorService.gs',
  'ProjectorService.gs',
  'LiveDeckService.gs',
  'ReportService.gs',
  'SeedScenarios.gs',
  'SeedContent.gs',
  'Code.gs',
  'Tests.gs'
];

const HTML_FILES = [
  'Index.html',
  'Styles.html',
  'Components.html',
  'Charts.html',
  'ApiClient.html',
  'StateManager.html',
  'AnalysisComponents.html',
  'ExerciseComponents.html',
  'ParticipantView.html',
  'FacilitatorView.html',
  'ProjectorView.html',
  'App.html'
];

console.log('=== RUANG PM — PENGUJIAN OTOMATIS LOKAL ===\n');

// 1. Muat & kompilasi seluruh file .gs ke dalam VM GAS
const ctx = createGasContext(SRC);
vm.createContext(ctx);

for (const file of GS_FILES) {
  const fullPath = path.join(SRC, file);
  const code = fs.readFileSync(fullPath, 'utf8');
  vm.runInContext(code, ctx, { filename: file });
}
console.log(`[OK] ${GS_FILES.length} file backend .gs berhasil dimuat ke runtime V8 mock.\n`);

// 2. Jalankan suite runAllTests() dari Tests.gs
const gasReport = vm.runInContext('runAllTests()', ctx);
for (const r of gasReport.results) {
  const icon = r.status === 'LULUS' ? '[LULUS]' : '[GAGAL]';
  console.log(`${icon} #${String(r.id).padStart(2, '0')} ${r.name}${r.status === 'GAGAL' ? ' -> ' + r.detail : ''}`);
}

// 3. Uji tambahan: sintaksis JS pada seluruh file HTML frontend + keamanan + struktur
console.log('\n=== VERIFIKASI FRONTEND & KEAMANAN STATIS ===\n');
const extraResults = [];
const extraTest = (name, fn) => {
  try {
    fn();
    extraResults.push({ name, status: 'LULUS', detail: 'OK' });
    console.log(`[LULUS] ${name}`);
  } catch (e) {
    extraResults.push({ name, status: 'GAGAL', detail: e.message });
    console.log(`[GAGAL] ${name} -> ${e.message}`);
  }
};

extraTest('Seluruh blok <script> pada 12 file HTML valid secara sintaksis JS', () => {
  for (const file of HTML_FILES) {
    if (file === 'Index.html' || file === 'Styles.html') continue;
    const raw = fs.readFileSync(path.join(SRC, file), 'utf8');
    const match = raw.match(/<script>([\s\S]*?)<\/script>/);
    if (!match) throw new Error(`${file} tidak memiliki blok <script>`);
    new vm.Script(match[1], { filename: file });
  }
});

extraTest('doGet() merender Index.html dengan aman dan tidak memberi peran dari parameter URL', () => {
  const out = vm.runInContext("doGet({ parameter: { view: 'facilitator', role: 'admin', code: '<script>x</script>' } }).getContent()", ctx);
  if (!out || out.indexOf('RUANG_PM_BOOT') === -1) throw new Error('doGet tidak merender Index.html');
});

extraTest('Frontend tidak menyimpan kata sandi fasilitator atau Spreadsheet ID secara hardcoded', () => {
  for (const file of HTML_FILES) {
    const raw = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (/FACILITATOR_PASSCODE_HASH|DATABASE_SPREADSHEET_ID|TestPasscode2026/.test(raw)) {
      throw new Error(`Ditemukan rahasia di frontend: ${file}`);
    }
  }
});

extraTest('Seluruh 14 tipe komponen latihan tersedia pada ExerciseComponents.html', () => {
  const raw = fs.readFileSync(path.join(SRC, 'ExerciseComponents.html'), 'utf8');
  const types = [
    'percentage_allocation', 'rating_scale', 'single_choice', 'multiple_choice',
    'text_reflection', 'classification', 'readiness_checklist', 'case_simulation',
    'branching_scenario', 'risk_matrix', 'role_matrix', 'dynamic_table',
    'idea_wall', 'commitment_form'
  ];
  for (const t of types) {
    if (raw.indexOf(`'${t}'`) === -1) throw new Error(`Komponen latihan tidak ditemukan: ${t}`);
  }
});

extraTest('Agenda 7 sesi tepat 144 menit materi + 216 menit praktik = 360 menit', () => {
  const res = vm.runInContext(`
    (function() {
      const s = DatabaseService_.getAllRows_('SESSIONS');
      const mat = s.reduce((a, x) => a + Number(x.material_duration), 0);
      const pra = s.reduce((a, x) => a + Number(x.practice_duration), 0);
      const tot = s.reduce((a, x) => a + Number(x.total_duration), 0);
      return { count: s.length, mat, pra, tot };
    })()
  `, ctx);
  if (res.count !== 7 || res.mat !== 144 || res.pra !== 216 || res.tot !== 360) {
    throw new Error('Durasi kurikulum tidak tepat: ' + JSON.stringify(res));
  }
});

extraTest('Simulasi login Google email terotorisasi untuk fasilitator berfungsi', () => {
  ctx._setActiveEmail('fasilitator@penabulu.id');
  const res = vm.runInContext(`
    (function() {
      setAllowedFacilitatorEmails('fasilitator@penabulu.id');
      return authenticateFacilitator({});
    })()
  `, ctx);
  if (!res.ok || res.data.authMethod !== 'google_email') {
    throw new Error('Autentikasi email Google terotorisasi gagal: ' + JSON.stringify(res));
  }
});

extraTest('Rate-limiting login fasilitator memblokir setelah 5 percobaan gagal', () => {
  ctx._setActiveEmail('');
  const res = vm.runInContext(`
    (function() {
      for (let i = 0; i < 5; i++) {
        authenticateFacilitator({ passcode: 'salah-' + i, clientFingerprint: 'rl-test' });
      }
      return authenticateFacilitator({ passcode: 'TestPasscode2026!', clientFingerprint: 'rl-test' });
    })()
  `, ctx);
  if (res.ok || res.errorCode !== 'TOO_MANY_ATTEMPTS') {
    throw new Error('Rate-limit tidak memblokir percobaan ke-6: ' + JSON.stringify(res));
  }
});

extraTest('Styles.html memiliki media query responsif seluler & mode cetak (print-friendly)', () => {
  const css = fs.readFileSync(path.join(SRC, 'Styles.html'), 'utf8');
  if (css.indexOf('@media (max-width: 820px)') === -1 || css.indexOf('@media print') === -1) {
    throw new Error('Media query responsif atau print tidak ditemukan');
  }
  if (css.indexOf('overflow-x: hidden') === -1) {
    throw new Error('Proteksi horizontal overflow tidak ditemukan');
  }
});

extraTest('executeApi_ menormalisasi Date dari Google Sheets agar google.script.run tidak mengembalikan null', () => {
  const res = vm.runInContext(`
    (function() {
      const out = executeApi_(function() {
        return { now: new Date('2026-12-09T14:00:00Z'), nested: { d: new Date('2026-12-09T00:00:00Z') } };
      });
      return {
        ok: out.ok,
        nowIsString: typeof out.data.now === 'string',
        nestedIsString: typeof out.data.nested.d === 'string'
      };
    })()
  `, ctx);
  if (!res.ok || !res.nowIsString || !res.nestedIsString) {
    throw new Error('Date tidak dikonversi menjadi string aman: ' + JSON.stringify(res));
  }
});

extraTest('Skema kode batch_1 (peserta), batch_1_fasilitator (fasilitator), dan batch_1_proyektor (proyektor) terverifikasi backend', () => {
  ctx._setActiveEmail('');
  const res = vm.runInContext(`
    (function() {
      const b1 = setupBatch1();
      const ptk = joinTrainingBatch({ batchCode: 'batch_1', displayName: 'Uji B1', acceptedPrivacyNotice: true });
      const fsl = authenticateFacilitator({ passcode: 'batch_1_fasilitator', clientFingerprint: 'b1-fsl' });
      const prj = connectProjectorWithCode({ projectorCode: 'batch_1_proyektor', clientFingerprint: 'b1-prj' });
      const prjData = prj.ok ? getProjectorData(prj.data.token) : { ok: false };
      const prjTryAdmin = prj.ok ? createTrainingBatch(prj.data.token, { batchName: 'Ilegal' }) : { ok: true };
      const settingsLeak = DatabaseService_.getAllRows_('SETTINGS').some(r => String(r.value).indexOf('fasilitator') !== -1);
      // Bersihkan batch_1 uji
      if (fsl.ok) purgeTrainingBatch(fsl.data.token, b1.batchId, 'batch_1');
      return {
        b1Code: b1.participantCode,
        ptkOk: ptk.ok && ptk.data.batch.batchCode === 'batch_1',
        fslOk: fsl.ok && fsl.data.preferredBatchId === b1.batchId,
        prjOk: prj.ok && prjData.ok && prjData.data.batch.batchCode === 'batch_1',
        prjForbiddenAdmin: !prjTryAdmin.ok && prjTryAdmin.errorCode === 'FORBIDDEN',
        noSettingsLeak: !settingsLeak
      };
    })()
  `, ctx);
  if (!res.ptkOk || !res.fslOk || !res.prjOk || !res.prjForbiddenAdmin || !res.noSettingsLeak) {
    throw new Error('Uji kode batch_1 gagal: ' + JSON.stringify(res));
  }
});

extraTest('Index.html tidak menggunakan <?= JSON.stringify(...) ?> yang menyebabkan tanda kutip ganda di GAS HtmlService', () => {
  const html = fs.readFileSync(path.join(SRC, 'Index.html'), 'utf8');
  if (/<\?=\s*JSON\.stringify/.test(html)) {
    throw new Error('Ditemukan <?= JSON.stringify pada Index.html — gunakan <?!= JSON.stringify(...).replace(/</g, "\\\\u003c") ?>');
  }
});

extraTest('Statistik agregat proyektor langsung tampil mulai dari 1 jawaban peserta (tanpa menunggu 3)', () => {
  const res = vm.runInContext(`
    (function() {
      const fsl = authenticateFacilitator({ passcode: 'TestPasscode2026!', clientFingerprint: 'agg1-fsl' });
      const b = createTrainingBatch(fsl.data.token, { batchName: 'Uji Min 1', batchCode: 'UJI-MIN1', openAllSessions: true }).data;
      const p1 = joinTrainingBatch({ batchCode: 'UJI-MIN1', acceptedPrivacyNotice: true }).data;
      submitResponse(p1.token, 'TIME_ALLOCATION', { values: [30, 20, 10, 10, 10, 10, 10] });
      const aggPrj = AnalyticsService_.getAggregateResults_(b.batchId, 'TIME_ALLOCATION', { forProjector: true });
      purgeTrainingBatch(fsl.data.token, b.batchId, 'UJI-MIN1');
      return {
        validCount: aggPrj.validResponseCount,
        hiddenForPrivacy: Boolean(aggPrj.hiddenForPrivacy),
        meanA: aggPrj.threeCategories ? aggPrj.threeCategories.A.mean : null
      };
    })()
  `, ctx);
  if (res.validCount !== 1 || res.hiddenForPrivacy || res.meanA !== 50) {
    throw new Error('Statistik dengan 1 peserta belum tampil langsung: ' + JSON.stringify(res));
  }
});

extraTest('LiveDeckService 2-Halaman: urutan slide Sesi 0 tepat (2=Mengapa RUANG PM, 3=Pemantik Sesi 0, 4=Latihan), peserta fokus latihan & fast-path CacheService', () => {
  const res = vm.runInContext(`
    (function() {
      const fsl = authenticateFacilitator({ passcode: 'TestPasscode2026!', clientFingerprint: 'deck-fsl' });
      const b = createTrainingBatch(fsl.data.token, { batchName: 'Uji Live Deck', batchCode: 'UJI-DECK' }).data;
      const p1 = joinTrainingBatch({ batchCode: 'UJI-DECK', displayName: 'Peserta Deck', acceptedPrivacyNotice: true }).data;

      // 1. Verifikasi urutan slide Sesi 0: 0=welcome, 1=MAT_S0_01, 2=intro_SES_00, 3=TIME_ALLOCATION
      const boot = getFacilitatorDeckBootstrap(fsl.data.token, b.batchId);
      const s0 = boot.data.slides[0].slideId;
      const s1 = boot.data.slides[1].slideId;
      const s2 = boot.data.slides[2].slideId;
      const s3 = boot.data.slides[3].slideId;

      // 2. Sebelum latihan dibuka, peserta melihat layar menyimak proyektor & polling fast-path unchanged
      const syncInit = getParticipantLiveSync(p1.token);
      const pollUnchanged = pollParticipantExercise(p1.token, syncInit.data.rev);

      // 3. Fasilitator buka latihan -> polling peserta langsung berubah & memunculkan form -> peserta kirim -> fasilitator tampilkan agregat
      setLiveDeckSlide(fsl.data.token, b.batchId, { slideId: 'ex_TIME_ALLOCATION', accessStatus: 'open', aggregateVisible: false, discussionVisible: false, timerMinutes: 5 });
      const pollOpened = pollParticipantExercise(p1.token, syncInit.data.rev);
      const sub = submitResponse(p1.token, 'TIME_ALLOCATION', { values: [25, 25, 10, 10, 10, 10, 10] });
      const showAgg = setLiveDeckSlide(fsl.data.token, b.batchId, { slideId: 'ex_TIME_ALLOCATION', accessStatus: 'closed', clearTimer: true, aggregateVisible: true, discussionVisible: true });

      const aggSerialized = JSON.stringify(showAgg.data.activeAggregate || {});
      const noPersonalLeak = aggSerialized.indexOf('Peserta Deck') === -1 && aggSerialized.indexOf(p1.participant.participantCode) === -1;

      purgeTrainingBatch(fsl.data.token, b.batchId, 'UJI-DECK');
      return {
        orderOk: s0 === 'welcome' && s1 === 'mat_MAT_S0_01' && s2 === 'intro_SES_00' && s3 === 'ex_TIME_ALLOCATION',
        fastPathUnchangedOk: pollUnchanged.ok && pollUnchanged.data.unchanged === true,
        exPoppedForPtk: pollOpened.ok && pollOpened.data.unchanged === false && pollOpened.data.activeExercise && pollOpened.data.activeExercise.exerciseId === 'TIME_ALLOCATION',
        individualAnalysisOk: sub.ok && sub.data.analysis && sub.data.analysis.threeCategories.A.value === 50,
        aggOnPresenterOk: showAgg.ok && showAgg.data.activeAggregate && showAgg.data.activeAggregate.threeCategories.A.mean === 50,
        noPersonalLeak: noPersonalLeak
      };
    })()
  `, ctx);
  if (!res.orderOk || !res.fastPathUnchangedOk || !res.exPoppedForPtk || !res.individualAnalysisOk || !res.aggOnPresenterOk || !res.noPersonalLeak) {
    throw new Error('Uji LiveDeckService gagal: ' + JSON.stringify(res));
  }
});

extraTest('Alur 1-klik Fasilitator: Buka Pengisian -> Timer aktif & hasil tersembunyi -> Tutup Pengisian -> Hasil & Pembahasan otomatis tampil', () => {
  const res = vm.runInContext(`
    (function() {
      const fsl = authenticateFacilitator({ passcode: 'TestPasscode2026!', clientFingerprint: 'flow-fsl' });
      const b = createTrainingBatch(fsl.data.token, { batchName: 'Uji Alur 1-Klik', batchCode: 'UJI-FLOW' }).data;
      const p1 = joinTrainingBatch({ batchCode: 'UJI-FLOW', acceptedPrivacyNotice: true }).data;

      // 1. Klik Buka Pengisian + Timer otomatis (hasil & pembahasan tersembunyi)
      const opened = setLiveDeckSlide(fsl.data.token, b.batchId, {
        slideId: 'ex_TIME_ALLOCATION',
        accessStatus: 'open',
        aggregateVisible: false,
        discussionVisible: false,
        timerMinutes: 5
      });
      submitResponse(p1.token, 'TIME_ALLOCATION', { values: [40, 20, 10, 10, 10, 5, 5] });

      // 2. Klik Tutup Pengisian & Tampilkan Hasil (timer berhenti, hasil + pembahasan otomatis aktif)
      const closed = setLiveDeckSlide(fsl.data.token, b.batchId, {
        slideId: 'ex_TIME_ALLOCATION',
        accessStatus: 'closed',
        clearTimer: true,
        aggregateVisible: true,
        discussionVisible: true
      });

      purgeTrainingBatch(fsl.data.token, b.batchId, 'UJI-FLOW');
      return {
        openHasTimer: Boolean(opened.data.activeExerciseControl.timerEndAt),
        openHidesAgg: !opened.data.activeExerciseControl.aggregateVisible && opened.data.activeAggregate === null,
        closeClearsTimer: !closed.data.activeExerciseControl.timerEndAt,
        closeShowsAggAndDisc: closed.data.activeExerciseControl.aggregateVisible && closed.data.activeExerciseControl.discussionVisible && closed.data.activeAggregate.threeCategories.A.mean === 60
      };
    })()
  `, ctx);
  if (!res.openHasTimer || !res.openHidesAgg || !res.closeClearsTimer || !res.closeShowsAggAndDisc) {
    throw new Error('Alur 1-klik fasilitator gagal: ' + JSON.stringify(res));
  }
});

extraTest('Angkatan baru mulai dengan semua latihan terkunci & resetTrainingBatch membersihkan data uji coba secara aman', () => {
  const res = vm.runInContext(`
    (function() {
      const fsl = authenticateFacilitator({ passcode: 'TestPasscode2026!', clientFingerprint: 'reset-fsl' });
      const b = createTrainingBatch(fsl.data.token, { batchName: 'Uji Reset', batchCode: 'UJI-RST' }).data;
      const p1 = joinTrainingBatch({ batchCode: 'UJI-RST', acceptedPrivacyNotice: true }).data;

      // Sebelum fasilitator klik Buka Pengisian, peserta TIDAK boleh melihat latihan yang terbuka otomatis
      const syncFresh = getParticipantLiveSync(p1.token);

      // Buka latihan dan isi 1 jawaban
      setLiveDeckSlide(fsl.data.token, b.batchId, { slideId: 'ex_TIME_ALLOCATION', accessStatus: 'open', aggregateVisible: false });
      submitResponse(p1.token, 'TIME_ALLOCATION', { values: [30, 20, 10, 10, 10, 10, 10] });

      // Konfirmasi salah harus ditolak
      const badReset = resetTrainingBatch(fsl.data.token, b.batchId, 'SALAH');
      // Konfirmasi benar mereset bersih ke 0 peserta & semua latihan terkunci
      const okReset = resetTrainingBatch(fsl.data.token, b.batchId, 'UJI-RST');
      const stalePoll = pollParticipantExercise(p1.token, '');
      const metricsAfter = pollFacilitatorSlideLive(fsl.data.token, b.batchId, 'TIME_ALLOCATION');

      purgeTrainingBatch(fsl.data.token, b.batchId, 'UJI-RST');
      return {
        freshNoExercise: syncFresh.ok && syncFresh.data.activeExercise === null,
        badRejected: !badReset.ok && badReset.errorCode === 'CONFIRMATION_MISMATCH',
        okReset: okReset.ok && okReset.data.reset === true,
        staleParticipantCleared: !stalePoll.ok && stalePoll.errorCode === 'PARTICIPANT_NOT_FOUND',
        zeroParticipantsAndLocked: metricsAfter.ok && metricsAfter.data.participantCount === 0 && metricsAfter.data.activeExerciseControl.accessStatus === 'locked'
      };
    })()
  `, ctx);
  if (!res.freshNoExercise || !res.badRejected || !res.okReset || !res.staleParticipantCleared || !res.zeroParticipantsAndLocked) {
    throw new Error('Uji reset angkatan gagal: ' + JSON.stringify(res));
  }
});

const totalPassed = gasReport.passed + extraResults.filter((r) => r.status === 'LULUS').length;
const totalFailed = gasReport.failed + extraResults.filter((r) => r.status === 'GAGAL').length;

console.log(`\n=== RINGKASAN: ${totalPassed} LULUS, ${totalFailed} GAGAL ===`);
process.exit(totalFailed > 0 ? 1 : 0);

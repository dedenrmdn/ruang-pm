import assert from 'node:assert/strict';
import { computeAggregateAnalysis, computeIndividualAnalysis } from '../lib/analytics';
import { buildDeckSlides, EXERCISES, getExerciseById, SESSIONS } from '../lib/curriculum';
import { sanitizeForCsv, sanitizeText, signSessionToken, verifySessionToken } from '../lib/security';
import { validateExerciseResponse } from '../lib/validation';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err: any) {
    failed++;
    console.error(`  ✗ ${name}\n    ${err?.message || err}`);
  }
}

console.log('\n=== RUANG PM v3.0 — Automated Core Test Suite ===\n');

// 1. Kurikulum & Urutan Slide Presentasi
test('Struktur 7 sesi berdurasi tepat 144 menit materi + 216 menit praktik = 360 menit', () => {
  assert.equal(SESSIONS.length, 7);
  const mat = SESSIONS.reduce((a, s) => a + s.materialDuration, 0);
  const prac = SESSIONS.reduce((a, s) => a + s.practiceDuration, 0);
  const tot = SESSIONS.reduce((a, s) => a + s.totalDuration, 0);
  assert.equal(mat, 144);
  assert.equal(prac, 216);
  assert.equal(tot, 360);
});

test('Seluruh 15 latihan inti terdaftar lengkap di seluruh sesi 0–6', () => {
  assert.equal(EXERCISES.length, 15);
  assert.ok(getExerciseById('TIME_ALLOCATION'));
  assert.ok(getExerciseById('CAPACITY_SELF_ASSESSMENT'));
  assert.ok(getExerciseById('PROJECT_HEALTH_SIMULATOR'));
  assert.ok(getExerciseById('DECISION_SIMULATOR'));
  assert.ok(getExerciseById('RISK_MATRIX'));
  assert.ok(getExerciseById('ORGANISATIONAL_ROLE_MATRIX'));
  assert.ok(getExerciseById('ORGANISATIONAL_IDEA_WALL'));
  assert.ok(getExerciseById('ACTION_COMMITMENT'));
});

test('Urutan Slide Sesi 0 tepat: Welcome -> Mengapa RUANG PM Hadir -> Pemantik Sesi 0 -> Latihan Alokasi Waktu', () => {
  const slides = buildDeckSlides(true);
  assert.equal(slides[0].slideId, 'welcome');
  assert.equal(slides[1].slideId, 'mat_MAT_S0_01');
  assert.equal(slides[2].slideId, 'intro_SES_00');
  assert.equal(slides[3].slideId, 'ex_TIME_ALLOCATION');
});

// 2. Validasi Latihan
test('Alokasi waktu 95% dan 105% ditolak; 100% diterima', () => {
  const ex = getExerciseById('TIME_ALLOCATION')!;
  assert.throws(() => validateExerciseResponse(ex, { values: [20, 10, 10, 10, 5, 0, 40] }, false), /kurang 5%/i);
  assert.throws(() => validateExerciseResponse(ex, { values: [25, 10, 10, 10, 5, 0, 45] }, false), /Kurangi 5%/i);
  const ok = validateExerciseResponse(ex, { values: [20, 10, 10, 10, 5, 0, 45] }, false);
  assert.deepEqual(ok.values, [20, 10, 10, 10, 5, 0, 45]);
});

test('Skala kapasitas 1–5 menolak skor 0 atau 6', () => {
  const ex = getExerciseById('CAPACITY_SELF_ASSESSMENT')!;
  assert.throws(
    () =>
      validateExerciseResponse(
        ex,
        { scores: { perencanaan: 6, keuangan: 3, tim: 3, kemitraan: 3, pemantauan: 3, risiko: 3, keputusan: 3, akuntabilitas: 3 } },
        false
      ),
    /skala bulat 1–5/i
  );
});

// 3. Acceptance Tests Analisis Deterministik
test('Acceptance Test Sesi 0: Peserta A [20,10,10,10,5,0,45] & B [35,25,15,10,5,5,5] -> Gabungan A=45%, B=12.5%, C=42.5%', () => {
  const ex = getExerciseById('TIME_ALLOCATION')!;
  const indA = computeIndividualAnalysis(ex, { values: [20, 10, 10, 10, 5, 0, 45] });
  assert.equal(indA.threeCategories.A.value, 30);
  assert.equal(indA.threeCategories.B.value, 10);
  assert.equal(indA.threeCategories.C.value, 60);
  assert.ok(indA.reflectionQuestions.some((q: string) => q.includes('mengidentifikasi persoalan')));

  const indB = computeIndividualAnalysis(ex, { values: [35, 25, 15, 10, 5, 5, 5] });
  assert.equal(indB.threeCategories.A.value, 60);
  assert.equal(indB.threeCategories.B.value, 15);
  assert.equal(indB.threeCategories.C.value, 25);

  const agg = computeAggregateAnalysis(
    ex,
    [
      { response_status: 'submitted', response_json: { values: [20, 10, 10, 10, 5, 0, 45] } },
      { response_status: 'submitted', response_json: { values: [35, 25, 15, 10, 5, 5, 5] } },
      { response_status: 'draft', response_json: { values: [100, 0, 0, 0, 0, 0, 0] } }, // draf wajib diabaikan
    ],
    { minAggregateResponses: 1 }
  );
  assert.equal(agg.validCount, 2);
  assert.equal(agg.threeCategories.A.mean, 45);
  assert.equal(agg.threeCategories.B.mean, 12.5);
  assert.equal(agg.threeCategories.C.mean, 42.5);
});

test('Acceptance Test Sesi 2: Indikator N/A dikeluarkan dari penyebut skor kelengkapan', () => {
  const ex = getExerciseById('PROJECT_READINESS_CHECK')!;
  const ratings: Record<string, string> = {};
  let idx = 0;
  for (const d of ex.configuration.dimensions) {
    for (const ind of d.indicators) {
      ratings[ind.id] = idx < 2 ? '2' : idx < 4 ? '1' : 'NA';
      idx++;
    }
  }
  const res = computeIndividualAnalysis(ex, { ratings });
  // 4 indikator relevan: skor aktual = 2+2+1+1 = 6; maks = 4*2 = 8 -> 75%
  assert.equal(res.totalRelevant, 4);
  assert.equal(res.totalNotApplicable, 20);
  assert.equal(res.overallPercentage, 75);
});

test('Acceptance Test Sesi 3: Deviasi anggaran menggunakan target periode berjalan (Rp2,88M - Rp2,2M = +Rp680jt)', () => {
  const ex = getExerciseById('PROJECT_HEALTH_SIMULATOR')!;
  const fin = ex.configuration.caseData.financial;
  assert.equal(fin.actualSpend - fin.plannedSpend, 680000000);
  const bud = ex.configuration.caseData.performanceMetrics[0];
  assert.equal(bud.targetPct, 55);
  assert.equal(bud.actualPct, 72);
  assert.equal(bud.actualPct - bud.targetPct, 17);
});

test('Acceptance Test Sesi 4: Matriks Risiko 4×4=16 (Tinggi) -> 2×4=8 (Sedang), turun 8 poin', () => {
  const ex = getExerciseById('RISK_MATRIX')!;
  const res = computeIndividualAnalysis(ex, {
    risks: [
      {
        description: 'Keterlambatan laporan mitra',
        probBefore: 4,
        impactBefore: 4,
        probAfter: 2,
        impactAfter: 4,
      },
    ],
  });
  const r = res.risks[0];
  assert.equal(r.scoreBefore, 16);
  assert.equal(r.categoryBefore.label, 'Tinggi');
  assert.equal(r.scoreAfter, 8);
  assert.equal(r.categoryAfter.label, 'Sedang');
  assert.equal(r.delta, -8);
  assert.equal(r.increasedWarning, false);
});

test('Acceptance Test Sesi 5: Matriks Peran mendeteksi hasil seri tanpa menetapkan pemenang tunggal', () => {
  const ex = getExerciseById('ORGANISATIONAL_ROLE_MATRIX')!;
  const firstSitId = ex.configuration.situations[0].id;
  const agg = computeAggregateAnalysis(
    ex,
    [
      { response_status: 'submitted', response_json: { situations: { [firstSitId]: { current: { decider: 'Manajer Proyek' }, expected: { decider: 'Manajer Proyek' } } } } },
      { response_status: 'submitted', response_json: { situations: { [firstSitId]: { current: { decider: 'Direktur Program' }, expected: { decider: 'Manajer Proyek' } } } } },
    ],
    { minAggregateResponses: 1 }
  );
  assert.equal(agg.situationStats[0].current.hasTie, true);
  assert.equal(agg.situationStats[0].current.dominantParty, null);
  assert.equal(agg.situationStats[0].expected.hasTie, false);
  assert.equal(agg.situationStats[0].expected.dominantParty, 'Manajer Proyek');
});

// 4. Keamanan: Token HMAC, Role Enforcement, Expiry, XSS & CSV Formula Injection
test('Token HMAC memverifikasi peran dan menolak token kedaluwarsa atau peran tidak sah', () => {
  const { token: ptkToken } = signSessionToken({ role: 'participant', batchId: 'b1', participantId: 'p1' }, 300);
  const ok = verifySessionToken(ptkToken, ['participant']);
  assert.equal(ok.participantId, 'p1');
  assert.throws(() => verifySessionToken(ptkToken, ['facilitator']), /hak akses/i);

  const { token: expired } = signSessionToken({ role: 'facilitator', actorId: 'f1' }, -10);
  assert.throws(() => verifySessionToken(expired, ['facilitator']), /berakhir/i);
});

test('Sanitasi XSS menghapus tag script dan event handler berbahaya', () => {
  const dirty = '<script>alert(1)</script><img src=x onerror=alert(2)>Halo PM';
  const clean = sanitizeText(dirty);
  assert.ok(!clean.includes('<script>'));
  assert.ok(!clean.includes('onerror='));
  assert.ok(clean.includes('Halo PM'));
});

test('Sanitasi CSV mencegah formula injection (=, +, -, @)', () => {
  assert.equal(sanitizeForCsv('=SUM(A1:A5)'), `"'=SUM(A1:A5)"`);
  assert.equal(sanitizeForCsv('+cmd|test'), `"'+cmd|test"`);
  assert.equal(sanitizeForCsv('-2+3'), `"'-2+3"`);
  assert.equal(sanitizeForCsv('@mention'), `"'@mention"`);
  assert.equal(sanitizeForCsv('Aman'), '"Aman"');
});

console.log(`\nHasil: ${passed} lulus, ${failed} gagal.\n`);
if (failed > 0) process.exit(1);

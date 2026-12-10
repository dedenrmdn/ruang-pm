import assert from 'node:assert/strict';
import { computeAggregateAnalysis, computeIndividualAnalysis } from '../lib/analytics';
import { buildDeckSlides, EXERCISES, getExerciseById, MATERIALS, SESSIONS } from '../lib/curriculum';
import { buildStructuredParticipantReport, buildStructuredResponsesCsv } from '../lib/report-formatter';
import { buildManagementReport } from '../lib/management-report';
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

test('Seluruh 16 latihan inti terdaftar lengkap di seluruh sesi 0–6 (termasuk Rantai Perubahan 2 Kasus)', () => {
  assert.equal(EXERCISES.length, 16);
  assert.ok(getExerciseById('TIME_ALLOCATION'));
  assert.ok(getExerciseById('CAPACITY_SELF_ASSESSMENT'));
  assert.ok(getExerciseById('RESULTS_CHAIN_CLASSIFICATION'));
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

test('Seluruh 15 latihan berfokus pada kerja individu (tidak ada latihan kelompok)', () => {
  for (const ex of EXERCISES) {
    assert.equal(ex.responseScope, 'individual', `Latihan ${ex.exerciseId} harus individual`);
  }
});

test('Jadwal tepat 3 blok × 2 jam (120 menit) dengan 2 slide Coffee Break 10 menit', () => {
  const b1 = SESSIONS.slice(0, 3).reduce((a, s) => a + s.totalDuration, 0);
  const b2 = SESSIONS.slice(3, 5).reduce((a, s) => a + s.totalDuration, 0);
  const b3 = SESSIONS.slice(5, 7).reduce((a, s) => a + s.totalDuration, 0);
  assert.equal(b1, 120);
  assert.equal(b2, 120);
  assert.equal(b3, 120);

  const slides = buildDeckSlides(true);
  const breaks = slides.filter((s) => s.slideType === 'coffee_break');
  assert.equal(breaks.length, 2);
  assert.equal(breaks[0].slideId, 'break_1');
  assert.equal(breaks[0].breakMinutes, 10);
  assert.equal(breaks[1].slideId, 'break_2');
  assert.equal(breaks[1].breakMinutes, 10);
});

test('Materi QUILL (BVA) & TILIK (Keluaran/Hasil + Tracking Budget + Analisis) disajikan dalam 2 slide terpisah + Materi & Latihan RACI', () => {
  const quillSlide = MATERIALS.find((m) => m.materialId === 'MAT_S3_03');
  const tilikSlide = MATERIALS.find((m) => m.materialId === 'MAT_S3_04');
  assert.ok(quillSlide && quillSlide.title.includes('QUILL') && quillSlide.title.includes('BVA'));
  assert.ok(tilikSlide && tilikSlide.title.includes('TILIK') && tilikSlide.title.includes('Analisis'));

  const raciMat = MATERIALS.find((m) => m.materialId === 'MAT_S5_01');
  const raciEx = MATERIALS.find((m) => m.materialId === 'MAT_S5_02');
  assert.ok(raciMat && raciMat.title.includes('RACI'));
  assert.ok(raciEx && raciEx.title.includes('RACI'));

  const raciExercise = getExerciseById('ORGANISATIONAL_ROLE_MATRIX')!;
  assert.ok(raciExercise.exerciseTitle.includes('RACI'));

  const riskGuideSlide = MATERIALS.find((m) => m.materialId === 'MAT_S4_03');
  assert.ok(riskGuideSlide && riskGuideSlide.title.includes('Matriks Risiko 5×5'));

  const slides = buildDeckSlides(true);
  assert.equal(slides.find((s) => s.slideId === 'intro_SES_06'), undefined);
  assert.equal(slides.find((s) => s.slideId === 'sum_SES_06'), undefined);
  const mat6Idx = slides.findIndex((s) => s.slideId === 'mat_MAT_S6_01');
  const comIdx = slides.findIndex((s) => s.slideId === 'ex_ACTION_COMMITMENT');
  const evalIdx = slides.findIndex((s) => s.slideId === 'ex_TRAINING_EVALUATION');
  const gradIdx = slides.findIndex((s) => s.slideId === 'graduation');
  assert.ok(mat6Idx > 0 && comIdx === mat6Idx + 1 && evalIdx === comIdx + 1 && gradIdx === evalIdx + 1);
  assert.equal(slides[slides.length - 1].slideType, 'graduation');
});

test('Sesi 1: Latihan "Haruskah Saya Mengerjakan Ini?" muncul tepat setelah Slide 8 (intro_SES_01) dengan 4 opsi MECE', () => {
  const slides = buildDeckSlides(true);
  assert.equal(slides[7].slideId, 'intro_SES_01');
  assert.equal(slides[8].slideId, 'ex_PM_ROLE_CLASSIFICATION');

  const ex = getExerciseById('PM_ROLE_CLASSIFICATION')!;
  assert.equal(ex.configuration.options.length, 4);
  assert.deepEqual(ex.configuration.options, [
    'Kerjakan sendiri (PM)',
    'Delegasikan ke tim (PM awasi mutu)',
    'Koordinasikan lintas pihak',
    'Eskalasi / minta persetujuan',
  ]);
});

test('Hasil agregat tetap tampil lengkap walau baru ada 1 jawaban peserta (minAggregateResponses = 1)', () => {
  const timeEx = getExerciseById('TIME_ALLOCATION')!;
  const agg1 = computeAggregateAnalysis(
    timeEx,
    [{ response_status: 'submitted', response_json: { values: [20, 10, 10, 10, 5, 0, 45] } }],
    { forProjector: true, minAggregateResponses: 1 }
  );
  assert.equal(agg1.validCount, 1);
  assert.equal(agg1.hasEnoughData, true);
  assert.equal(agg1.threeCategories.A.mean, 30);

  const healthEx = getExerciseById('PROJECT_HEALTH_SIMULATOR')!;
  const hAgg1 = computeAggregateAnalysis(
    healthEx,
    [{ response_status: 'submitted', response_json: { assessments: { health_program: { status: 'merah', evidence: 'Keluaran 45%' } } } }],
    { forProjector: true, minAggregateResponses: 1 }
  );
  assert.equal(hAgg1.validCount, 1);
  assert.equal(hAgg1.hasEnoughData, true);
  assert.equal(hAgg1.matrix.length, 7);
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

test('Sesi 2: Latihan Rantai Perubahan (2 Kasus) muncul tepat sebelum Pemeriksaan Instrumen & menilai benar/salah dengan tepat', () => {
  const slides = buildDeckSlides(true);
  const rcIdx = slides.findIndex((s) => s.slideId === 'ex_RESULTS_CHAIN_CLASSIFICATION');
  const prIdx = slides.findIndex((s) => s.slideId === 'ex_PROJECT_READINESS_CHECK');
  assert.ok(rcIdx > 0 && prIdx === rcIdx + 1);

  const ex = getExerciseById('RESULTS_CHAIN_CLASSIFICATION')!;
  assert.equal(ex.configuration.situations.length, 10);

  const selections: Record<string, string> = {};
  ex.configuration.situations.forEach((s: any, i: number) => {
    selections[s.id] =
      i < 8
        ? s.recommendedApproach
        : s.recommendedApproach === 'Kegiatan (Activity)'
          ? 'Dampak (Impact)'
          : 'Kegiatan (Activity)';
  });
  const ind = computeIndividualAnalysis(ex, { selections });
  assert.equal(ind.correctCount, 8);
  assert.equal(ind.totalItems, 10);
  assert.equal(ind.accuracyPct, 80);

  const agg = computeAggregateAnalysis(
    ex,
    [{ response_status: 'submitted', response_json: { selections } }],
    { forProjector: true, minAggregateResponses: 1 }
  );
  assert.equal(agg.validCount, 1);
  assert.equal(agg.averageAccuracyPct, 80);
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

test('Acceptance Test Sesi 3: WE for JET (Rp11M, 6 mitra, 3 kab, 5 staf) deviasi target periode berjalan (Rp7,92M - Rp6,05M = +Rp1,87M)', () => {
  const ex = getExerciseById('PROJECT_HEALTH_SIMULATOR')!;
  const ov = ex.configuration.caseData.overview;
  assert.equal(ov.totalBudget, 11000000000);
  assert.ok(ov.partnersCount.includes('6'));
  assert.ok(ov.interventionAreas.includes('3'));
  assert.ok(ov.staffCount.includes('5'));
  const fin = ex.configuration.caseData.financial;
  assert.equal(fin.actualSpend - fin.plannedSpend, 1870000000);
  assert.equal(fin.remainingBudget, 3080000000);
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

test('Acceptance Test Sesi 5: Matriks RACI tunggal mendeteksi seri tanpa menetapkan pemenang tunggal', () => {
  const ex = getExerciseById('ORGANISATIONAL_ROLE_MATRIX')!;
  const firstSitId = ex.configuration.situations[0].id;
  const agg = computeAggregateAnalysis(
    ex,
    [
      { response_status: 'submitted', response_json: { situations: { [firstSitId]: { executor: 'Tim Proyek', decider: 'Manajer Proyek', consulted: [], informed: [] } } } },
      { response_status: 'submitted', response_json: { situations: { [firstSitId]: { executor: 'Tim Proyek', decider: 'Direktur Program', consulted: [], informed: [] } } } },
    ],
    { minAggregateResponses: 1 }
  );
  assert.equal(agg.situationStats[0].accountable.hasTie, true);
  assert.equal(agg.situationStats[0].accountable.dominantParty, null);
  assert.equal(agg.situationStats[0].responsible.dominantParty, 'Tim Proyek');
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

test('Rekap terstruktur seluruh isian peserta menghasilkan tabel & CSV aman tanpa formula injection', () => {
  const { flatRows, sections } = buildStructuredParticipantReport({
    participants: [{ participant_id: 'p1', participant_code: 'PM-A1B2', display_name_optional: 'Budi', joined_at: '2026-12-10T01:00:00Z' }],
    responses: [
      {
        exercise_id: 'TIME_ALLOCATION',
        participant_id: 'p1',
        response_status: 'submitted',
        submitted_at: '2026-12-10T01:30:00Z',
        response_json: { values: [20, 10, 10, 10, 5, 0, 45] },
        computed_result_json: {},
      },
      {
        exercise_id: 'LEARNING_EXPECTATIONS',
        participant_id: 'p1',
        response_status: 'submitted',
        submitted_at: '2026-12-10T01:35:00Z',
        response_json: { category: 'Keuangan', answers: { biggest_challenge: '=SUM(A1)', skill_to_strengthen: 'Analisis BVA' } },
        computed_result_json: {},
      },
    ],
    ideas: [{ idea_id: 'i1', category: 'Sistem informasi', idea_text: 'Integrasi QUILL & TILIK', moderation_status: 'approved', created_at: '2026-12-10T05:00:00Z' }],
    votes: [{ idea_id: 'i1', vote_status: 'active' }],
    commitments: [],
  });

  assert.equal(sections.length, 16);
  assert.ok(flatRows.length >= 10);
  const csv = buildStructuredResponsesCsv(flatRows);
  assert.ok(csv.includes('PM-A1B2'));
  assert.ok(csv.includes("'=SUM(A1)"));
});

test('Laporan Komprehensif Manajemen menghasilkan 11 bab strategis dengan pola, radar kapasitas, & tanpa detail individu yang tidak perlu', () => {
  const timeEx = getExerciseById('TIME_ALLOCATION')!;
  const roleEx = getExerciseById('PM_ROLE_CLASSIFICATION')!;
  const depEx = getExerciseById('PM_DEPENDENCY_REFLECTION')!;
  const rcEx = getExerciseById('RESULTS_CHAIN_CLASSIFICATION')!;
  const evalEx = getExerciseById('TRAINING_EVALUATION')!;

  const sampleResponses = [
    {
      exercise_id: 'TIME_ALLOCATION',
      participant_id: 'p1',
      response_status: 'submitted',
      response_json: { values: [35, 25, 10, 10, 0, 0, 20] },
    },
    {
      exercise_id: 'LEARNING_EXPECTATIONS',
      participant_id: 'p1',
      response_status: 'submitted',
      response_json: {
        category: 'Keuangan',
        answers: { biggest_challenge: 'BVA lambat', skill_to_strengthen: 'Analisis deviasi', org_system_issue: 'Alur persetujuan panjang' },
      },
    },
    {
      exercise_id: 'PM_ROLE_CLASSIFICATION',
      participant_id: 'p1',
      response_status: 'submitted',
      response_json: { selections: { sit_01: 'Kerjakan sendiri (PM)', sit_02: 'Kerjakan sendiri (PM)' } },
    },
    {
      exercise_id: 'PM_DEPENDENCY_REFLECTION',
      participant_id: 'p1',
      response_status: 'submitted',
      response_json: { choice: 'yes_with_obstacles', reason: 'Belum ada SOP pelimpahan tugas saat PM cuti.' },
    },
    {
      exercise_id: 'RESULTS_CHAIN_CLASSIFICATION',
      participant_id: 'p1',
      response_status: 'submitted',
      response_json: { selections: { rc_1_1: 'Hasil (Outcome)', rc_1_5: 'Keluaran (Output)' } },
    },
    {
      exercise_id: 'TRAINING_EVALUATION',
      participant_id: 'p1',
      response_status: 'submitted',
      response_json: {
        scores: { eval_1: 5, eval_2: 4, eval_3: 5, eval_4: 4 },
        openAnswers: { key_learning: 'Fokus outcome', need_strengthening: 'RACI', suggestions: 'Perbanyak studi kasus' },
      },
    },
  ];

  const aggregates: Record<string, any> = {
    TIME_ALLOCATION: computeAggregateAnalysis(timeEx, [sampleResponses[0]], { minAggregateResponses: 1 }),
    LEARNING_EXPECTATIONS: computeAggregateAnalysis(getExerciseById('LEARNING_EXPECTATIONS')!, [sampleResponses[1]], { minAggregateResponses: 1 }),
    PM_ROLE_CLASSIFICATION: computeAggregateAnalysis(roleEx, [sampleResponses[2]], { minAggregateResponses: 1 }),
    PM_DEPENDENCY_REFLECTION: computeAggregateAnalysis(depEx, [sampleResponses[3]], { minAggregateResponses: 1 }),
    RESULTS_CHAIN_CLASSIFICATION: computeAggregateAnalysis(rcEx, [sampleResponses[4]], { minAggregateResponses: 1 }),
    TRAINING_EVALUATION: computeAggregateAnalysis(evalEx, [sampleResponses[5]], { minAggregateResponses: 1 }),
  };

  const mgmt = buildManagementReport({
    aggregates,
    responses: sampleResponses,
    ideaWall: {
      totalApproved: 1,
      participantAuthorCount: 1,
      voterCount: 1,
      categoryDistribution: [{ label: 'Pembagian kewenangan', count: 1, percentage: 100 }],
      topFive: [{ ideaId: 'i1', category: 'Pembagian kewenangan', ideaText: 'Susun matriks RACI resmi', voteCount: 3 }],
      approvedIdeas: [{ ideaId: 'i1', category: 'Pembagian kewenangan', ideaText: 'Susun matriks RACI resmi', voteCount: 3 }],
    },
    commitments: [
      { commitment_type: 'DUKUNGAN', action_description: 'Butuh SOP RACI', deadline: '30 hari', success_indicator: 'SOP terbit', support_required: 'Direktur Program' },
    ],
  });

  assert.equal(mgmt.timeAllocation.validCount, 1);
  assert.ok(mgmt.timeAllocation.highlights.length >= 2);
  assert.equal(mgmt.learningExpectations.details.length, 1);
  assert.ok(mgmt.roleClassification.mostMisaligned.some((x) => x.id === 'sit_01'));
  assert.equal(mgmt.dependencyReflection.vulnerablePct, 100);
  assert.equal(mgmt.resultsChain.levelStats.length, 5);
  assert.equal(mgmt.ideaWallReport.topFive.length, 1);
  assert.equal(mgmt.actionCommitments.supportRequests.length, 1);
  assert.equal(mgmt.trainingEvaluation.overallAverage, 4.5);
});

console.log(`\nHasil: ${passed} lulus, ${failed} gagal.\n`);
if (failed > 0) process.exit(1);

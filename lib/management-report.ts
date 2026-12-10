import { mean, round1, round2 } from './analytics';
import { getExerciseById } from './curriculum';
import { RESULTS_CHAIN_OPTIONS } from './scenarios';

export interface ManagementReportInput {
  aggregates: Record<string, any>;
  responses: any[];
  ideaWall: {
    totalApproved: number;
    participantAuthorCount: number;
    voterCount: number;
    categoryDistribution: { category?: string; label?: string; count: number; percentage: number }[];
    topIdeas?: { ideaId: string; category: string; ideaText: string; voteCount: number }[];
    topFive?: { ideaId: string; category: string; ideaText: string; voteCount: number }[];
    approvedIdeas: { ideaId: string; category: string; ideaText: string; voteCount: number }[];
  };
  commitments: any[];
}

function groupByExercise(responses: any[]): Record<string, any[]> {
  const map: Record<string, any[]> = {};
  for (const r of responses || []) {
    if (r.response_status && r.response_status !== 'submitted') continue;
    if (!map[r.exercise_id]) map[r.exercise_id] = [];
    map[r.exercise_id].push(r);
  }
  return map;
}

/**
 * Membangun objek Laporan Komprehensif Pelatihan khusus untuk Manajemen Yayasan Penabulu.
 * Urutan & cakupan disesuaikan langsung dengan kebutuhan manajemen:
 *  - Tanpa tabel ringkasan agregat mentah & tanpa daftar nama/kode individu
 *  - Melewati Pemeriksaan Instrumen, Simulator Kesehatan, & Simulasi Keputusan/Risiko
 *  - Menyajikan 11 bab temuan strategis berbasis pola, highlight, grafik visual, & sintesis reflektif
 */
export function buildManagementReport(input: ManagementReportInput) {
  const { aggregates, responses, ideaWall, commitments } = input;
  const byEx = groupByExercise(responses);

  // =========================================================================
  // 1. KE MANA WAKTU SAYA PERGI? (TIME_ALLOCATION)
  // =========================================================================
  const timeAgg = aggregates.TIME_ALLOCATION || {};
  const timeRows = byEx.TIME_ALLOCATION || [];
  const zeroAnalysisCount = timeRows.filter((r) => Number(r.response_json?.values?.[4] ?? 0) === 0).length;
  const zeroRiskCount = timeRows.filter((r) => Number(r.response_json?.values?.[5] ?? 0) === 0).length;
  const catStats: any[] = Array.isArray(timeAgg.categoryStats) ? timeAgg.categoryStats : [];
  const sortedTimeCats = [...catStats].sort((a, b) => (b.mean || 0) - (a.mean || 0));
  const topActivities = sortedTimeCats.slice(0, 2);
  const bottomActivities = [...catStats].sort((a, b) => (a.mean || 0) - (b.mean || 0)).slice(0, 2);
  const meanA = timeAgg.threeCategories?.A?.mean ?? 0;
  const meanB = timeAgg.threeCategories?.B?.mean ?? 0;
  const meanC = timeAgg.threeCategories?.C?.mean ?? 0;
  const timeHighlights: string[] = [];
  if (timeRows.length > 0) {
    if (meanA > meanC) {
      timeHighlights.push(
        `Porsi waktu kerja Manajer Proyek paling besar terserap pada Pelaksanaan & Administrasi (${meanA}%), lebih tinggi dibandingkan Fungsi Manajerial Inti (${meanC}%) dan Koordinasi Eksternal (${meanB}%).`
      );
    } else if (meanC > meanA) {
      timeHighlights.push(
        `Porsi Fungsi Manajerial Inti (${meanC}%) lebih besar dibanding Pelaksanaan & Administrasi (${meanA}%), dengan Koordinasi Eksternal sebesar ${meanB}%.`
      );
    } else {
      timeHighlights.push(
        `Alokasi waktu Pelaksanaan & Administrasi (${meanA}%) dan Fungsi Manajerial Inti (${meanC}%) berada pada proporsi seimbang, dengan Koordinasi Eksternal ${meanB}%.`
      );
    }
    if (topActivities.length) {
      timeHighlights.push(
        `Aktivitas yang paling banyak menyita waktu: ${topActivities.map((x) => `${x.label} (rata-rata ${x.mean}%)`).join(' dan ')}.`
      );
    }
    if (bottomActivities.length) {
      timeHighlights.push(
        `Aktivitas dengan porsi waktu terkecil: ${bottomActivities.map((x) => `${x.label} (rata-rata ${x.mean}%)`).join(' dan ')}.`
      );
    }
    if (zeroAnalysisCount > 0 || zeroRiskCount > 0) {
      timeHighlights.push(
        `Catatan perhatian: ${zeroAnalysisCount} dari ${timeRows.length} peserta melaporkan 0% alokasi waktu khusus untuk analisis kemajuan proyek, dan ${zeroRiskCount} dari ${timeRows.length} peserta melaporkan 0% untuk antisipasi risiko.`
      );
    }
  }
  const timeAllocation = {
    validCount: timeRows.length,
    objective:
      'Memetakan distribusi nyata waktu kerja Manajer Proyek dalam satu bulan terakhir antara pelaksanaan & administrasi, koordinasi eksternal, dan fungsi manajerial inti (pengelolaan tim, analisis kemajuan, antisipasi risiko, serta pengambilan keputusan).',
    threeCategories: timeAgg.threeCategories || null,
    categoryStats: catStats,
    highlights: timeHighlights,
    narrative: timeAgg.narrative || '',
    implication:
      meanA > meanC
        ? 'Tingginya beban operasional dan administrasi menunjukkan perlunya penguatan mekanisme delegasi, penyederhanaan alur administrasi, serta dukungan unit terkait agar PM memiliki ruang lebih memadai untuk mengendalikan mutu, kemajuan hasil, dan risiko proyek.'
        : 'Pola alokasi ini dapat dijadikan bahan dialog manajemen untuk memastikan waktu manajerial benar-benar berdampak pada kualitas pengendalian proyek dan keberlanjutan hasil.',
  };

  // =========================================================================
  // 2. PETA KAPASITAS MANAJER PROYEK (CAPACITY_SELF_ASSESSMENT)
  // =========================================================================
  const capAgg = aggregates.CAPACITY_SELF_ASSESSMENT || {};
  const capDims: any[] = Array.isArray(capAgg.dimensionStats) ? capAgg.dimensionStats : [];
  const capSortedAsc = [...capDims].sort((a, b) => (a.mean || 0) - (b.mean || 0));
  const capSortedDesc = [...capDims].sort((a, b) => (b.mean || 0) - (a.mean || 0));
  const capSortedSpread = [...capDims].sort((a, b) => (b.stdDev || 0) - (a.stdDev || 0));
  const capOverallAvg = capDims.length ? round2(mean(capDims.map((d) => Number(d.mean || 0)))) : 0;
  const capacityMap = {
    validCount: capAgg.validCount || 0,
    objective:
      'Memetakan persepsi kapasitas mandiri peserta pada 8 dimensi inti pengelolaan proyek (skala 1–5) guna menentukan prioritas penguatan kapasitas lintas Manajer Proyek secara reflektif (bukan penilaian kinerja individu).',
    overallAverage: capOverallAvg,
    dimensions: capDims,
    strongestAreas: capSortedDesc.slice(0, 2),
    priorityGrowthAreas: capSortedAsc.slice(0, 3),
    mostDiverseArea: capSortedSpread[0] || null,
    narrative: capAgg.narrative || '',
    implication: capSortedAsc.length
      ? `Area prioritas penguatan kapasitas lanjutan berdasarkan persepsi peserta adalah ${capSortedAsc
          .slice(0, 3)
          .map((d) => `${d.label} (${d.mean}/5)`)
          .join(', ')}. ${
          capSortedSpread[0] && capSortedSpread[0].stdDev >= 0.7
            ? `Sementara itu, dimensi "${capSortedSpread[0].label}" menunjukkan keragaman tingkat keyakinan tertinggi antarpeserta (simpangan baku ${capSortedSpread[0].stdDev}), sehingga potensial diperkuat melalui pendampingan sejawat (peer-coaching).`
            : ''
        }`
      : '',
  };

  // =========================================================================
  // 3. SURVEI TANTANGAN & HARAPAN (LEARNING_EXPECTATIONS) — DETAIL ANONIM
  // =========================================================================
  const expAgg = aggregates.LEARNING_EXPECTATIONS || {};
  const expRows = byEx.LEARNING_EXPECTATIONS || [];
  const expectationDetails = expRows.map((r, idx) => ({
    index: idx + 1,
    category: r.response_json?.category || 'Lainnya',
    biggestChallenge: r.response_json?.answers?.biggest_challenge || '-',
    skillToStrengthen: r.response_json?.answers?.skill_to_strengthen || '-',
    orgSystemIssue: r.response_json?.answers?.org_system_issue || '-',
  }));
  const learningExpectations = {
    validCount: expRows.length,
    objective:
      'Mengidentifikasi tantangan nyata yang dihadapi Manajer Proyek di lapangan, kompetensi prioritas yang ingin diperkuat, serta persoalan sistem organisasi yang paling memengaruhi efektivitas pelaksanaan proyek.',
    categories: Array.isArray(expAgg.categories) ? expAgg.categories : [],
    details: expectationDetails,
    narrative: expAgg.narrative || '',
  };

  // =========================================================================
  // 4. HARUSKAH SAYA MENGERJAKAN INI? (PM_ROLE_CLASSIFICATION)
  // =========================================================================
  const roleEx = getExerciseById('PM_ROLE_CLASSIFICATION');
  const roleSits: any[] = roleEx?.configuration?.situations || [];
  const roleOpts: string[] = roleEx?.configuration?.options || [];
  const roleRows = byEx.PM_ROLE_CLASSIFICATION || [];
  const optionTotals: Record<string, number> = Object.fromEntries(roleOpts.map((o) => [o, 0]));
  let totalRoleAnswers = 0;

  const roleSituationInsights = roleSits.map((s: any) => {
    const dist: Record<string, number> = Object.fromEntries(roleOpts.map((o) => [o, 0]));
    let alignedCount = 0;
    let exactRecommendedCount = 0;
    const accepted = new Set<string>([s.recommendedApproach, ...(s.acceptableAlternatives || [])]);

    for (const r of roleRows) {
      const ch = r.response_json?.selections?.[s.id];
      if (!ch) continue;
      if (dist[ch] !== undefined) dist[ch]++;
      if (optionTotals[ch] !== undefined) optionTotals[ch]++;
      totalRoleAnswers++;
      if (ch === s.recommendedApproach) exactRecommendedCount++;
      if (accepted.has(ch)) alignedCount++;
    }

    const total = roleRows.length;
    const sortedChoices = Object.entries(dist)
      .filter(([, c]) => c > 0)
      .sort((a, b) => b[1] - a[1]);
    const topChoice = sortedChoices[0]?.[0] || '-';
    const topChoicePct = total ? round1(((sortedChoices[0]?.[1] || 0) / total) * 100) : 0;
    const wrongChoices = sortedChoices.filter(([opt]) => !accepted.has(opt));
    const topWrongChoice = wrongChoices[0]?.[0] || null;
    const topWrongPct = total && wrongChoices[0] ? round1((wrongChoices[0][1] / total) * 100) : 0;
    const alignedPct = total ? round1((alignedCount / total) * 100) : 0;
    const misalignedPct = total ? round1(100 - alignedPct) : 0;

    return {
      id: s.id,
      title: s.title,
      recommendedApproach: s.recommendedApproach,
      acceptableAlternatives: s.acceptableAlternatives || [],
      explanation: s.explanation || '',
      topChoice,
      topChoicePct,
      topWrongChoice,
      topWrongPct,
      alignedPct,
      exactRecommendedPct: total ? round1((exactRecommendedCount / total) * 100) : 0,
      misalignedPct,
      distribution: dist,
    };
  });

  const avgRoleAlignmentPct = roleSituationInsights.length
    ? round1(mean(roleSituationInsights.map((x) => x.alignedPct)))
    : 0;
  const mostMisalignedSituations = [...roleSituationInsights]
    .filter((x) => x.misalignedPct > 0)
    .sort((a, b) => b.misalignedPct - a.misalignedPct)
    .slice(0, 4);
  const operationalDelegationSits = roleSituationInsights.filter(
    (s) => s.recommendedApproach === 'Delegasikan ke tim (PM awasi mutu)'
  );
  const directOnOperationalPct = operationalDelegationSits.length && roleRows.length
    ? round1(
        mean(
          operationalDelegationSits.map(
            (s) => ((s.distribution['Kerjakan sendiri (PM)'] || 0) / roleRows.length) * 100
          )
        )
      )
    : 0;

  const roleReflections: string[] = [];
  if (roleRows.length > 0) {
    roleReflections.push(
      `Rata-rata keselarasan pemetaan peran peserta terhadap 12 situasi kerja sebesar ${avgRoleAlignmentPct}% (termasuk alternatif pendekatan yang masih dapat diterima).`
    );
    if (directOnOperationalPct > 15) {
      roleReflections.push(
        `Pada tugas administratif/teknis yang idealnya didelegasikan, masih terdapat rata-rata ${directOnOperationalPct}% pilihan "Kerjakan sendiri (PM)" — mengindikasikan kebiasaan operasional yang masih melekat atau keterbatasan dukungan staf di proyek.`
      );
    }
    if (mostMisalignedSituations.length > 0) {
      const topMiss = mostMisalignedSituations[0];
      roleReflections.push(
        `Kekeliruan/perbedaan pandangan terbesar muncul pada situasi "${topMiss.title}" (${topMiss.misalignedPct}% memilih di luar pendekatan disarankan${
          topMiss.topWrongChoice ? `, terbanyak memilih "${topMiss.topWrongChoice}"` : ''
        }; pendekatan disarankan: "${topMiss.recommendedApproach}").`
      );
    }
    roleReflections.push(
      'Refleksi bagi manajemen: perbedaan persepsi pada batas delegasi, koordinasi lintas unit, dan eskalasi perlu ditindaklanjuti dengan penegasan mandat peran PM serta dukungan sumber daya staf pendukung yang proporsional.'
    );
  }

  const roleClassification = {
    validCount: roleRows.length,
    objective:
      'Menguji kejelasan batas peran Manajer Proyek pada 12 situasi kerja nyata — membedakan mana yang dikerjakan sendiri, didelegasikan sambil diawasi mutunya, dikoordinasikan lintas pihak, atau dieskalasikan untuk persetujuan.',
    averageAlignmentPct: avgRoleAlignmentPct,
    optionDistribution: roleOpts.map((label) => ({
      label,
      count: optionTotals[label] || 0,
      percentage: totalRoleAnswers ? round1(((optionTotals[label] || 0) / totalRoleAnswers) * 100) : 0,
    })),
    situations: [...roleSituationInsights].sort((a, b) => a.alignedPct - b.alignedPct),
    mostMisaligned: mostMisalignedSituations,
    reflections: roleReflections,
  };

  // =========================================================================
  // 5. DUA MINGGU TANPA KEHADIRAN PM (PM_DEPENDENCY_REFLECTION)
  // =========================================================================
  const depEx = getExerciseById('PM_DEPENDENCY_REFLECTION');
  const depOpts: any[] = depEx?.configuration?.options || [];
  const depOptMap = new Map(depOpts.map((o: any) => [o.id, o.label]));
  const depAgg = aggregates.PM_DEPENDENCY_REFLECTION || {};
  const depRows = byEx.PM_DEPENDENCY_REFLECTION || [];
  const depDist: any[] = Array.isArray(depAgg.options) ? depAgg.options : [];
  const majorityDep = [...depDist].sort((a, b) => (b.count || 0) - (a.count || 0))[0] || null;
  const vulnerableCount = depRows.filter((r) =>
    ['yes_with_obstacles', 'no_delayed', 'unsure'].includes(r.response_json?.choice)
  ).length;
  const vulnerablePct = depRows.length ? round1((vulnerableCount / depRows.length) * 100) : 0;
  const reasonsGrouped = depOpts
    .map((o: any) => {
      const reasons = depRows
        .filter((r) => r.response_json?.choice === o.id && r.response_json?.reason)
        .map((r) => String(r.response_json.reason).trim())
        .filter(Boolean);
      return {
        optionId: o.id,
        label: o.label,
        count: depRows.filter((r) => r.response_json?.choice === o.id).length,
        percentage: depRows.length ? round1((depRows.filter((r) => r.response_json?.choice === o.id).length / depRows.length) * 100) : 0,
        reasons,
      };
    })
    .filter((g) => g.count > 0);

  const dependencyHighlights: string[] = [];
  if (depRows.length > 0 && majorityDep) {
    dependencyHighlights.push(
      `Mayoritas peserta (${majorityDep.percentage}%, ${majorityDep.count} dari ${depRows.length} responden) menjawab: "${majorityDep.label}".`
    );
    dependencyHighlights.push(
      `Secara keseluruhan, ${vulnerablePct}% proyek peserta dinilai masih mengalami hambatan, tertunda, atau belum dapat dipastikan keberlangsungannya bila PM berhalangan selama dua minggu.`
    );
    dependencyHighlights.push(
      'Temuan ini menandakan masih adanya ketergantungan pada figur individu PM dibandingkan sistem kerja tim — sehingga penting membangun SOP pelimpahan tugas, dokumentasi kerja bersama, dan penguatan kapasitas staf inti proyek.'
    );
  }

  const dependencyReflection = {
    validCount: depRows.length,
    objective:
      'Mengukur tingkat kemandirian sistem kerja tim proyek dan mendeteksi risiko ketergantungan operasional terhadap figur individu Manajer Proyek.',
    distribution: depDist,
    majorityOption: majorityDep,
    vulnerablePct,
    reasonsGrouped,
    highlights: dependencyHighlights,
    optionLabelMap: Object.fromEntries(depOptMap),
  };

  // =========================================================================
  // 6. LATIHAN RANTAI PERUBAHAN (RESULTS_CHAIN_CLASSIFICATION)
  // =========================================================================
  const rcEx = getExerciseById('RESULTS_CHAIN_CLASSIFICATION');
  const rcSits: any[] = rcEx?.configuration?.situations || [];
  const rcAgg = aggregates.RESULTS_CHAIN_CLASSIFICATION || {};
  const rcRows = byEx.RESULTS_CHAIN_CLASSIFICATION || [];
  const rcItemStats: any[] = Array.isArray(rcAgg.itemStats) ? rcAgg.itemStats : [];

  // Hitung ketepatan per 5 tingkatan Rantai Perubahan (Kegiatan, Keluaran, Pemanfaatan Keluaran, Hasil, Dampak)
  const levelStats = RESULTS_CHAIN_OPTIONS.map((level) => {
    const levelItems = rcSits.filter((s: any) => s.recommendedApproach === level);
    let totalAttempts = 0;
    let totalCorrect = 0;
    const wrongConfusions: Record<string, number> = {};
    for (const sit of levelItems) {
      for (const r of rcRows) {
        const chosen = r.response_json?.selections?.[sit.id];
        if (!chosen) continue;
        totalAttempts++;
        if (chosen === level) {
          totalCorrect++;
        } else {
          wrongConfusions[chosen] = (wrongConfusions[chosen] || 0) + 1;
        }
      }
    }
    const topConfusion = Object.entries(wrongConfusions).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    return {
      level,
      correctPct: totalAttempts ? round1((totalCorrect / totalAttempts) * 100) : 0,
      totalCorrect,
      totalAttempts,
      topConfusion,
    };
  });

  const sortedLevelsAsc = [...levelStats].sort((a, b) => a.correctPct - b.correctPct);
  const trickiestItems = [...rcItemStats].sort((a, b) => (a.correctPct || 0) - (b.correctPct || 0)).slice(0, 3);
  const rcHighlights: string[] = [];
  if (rcRows.length > 0) {
    rcHighlights.push(
      `Rata-rata ketepatan seluruh peserta dalam memetakan 10 pernyataan rantai perubahan (2 studi kasus) adalah ${rcAgg.averageAccuracyPct ?? 0}%.`
    );
    if (sortedLevelsAsc[0]) {
      rcHighlights.push(
        `Tingkatan yang paling sering tertukar adalah "${sortedLevelsAsc[0].level}" (ketepatan ${sortedLevelsAsc[0].correctPct}%${
          sortedLevelsAsc[0].topConfusion ? `, paling sering tertukar dengan "${sortedLevelsAsc[0].topConfusion}"` : ''
        }).`
      );
    }
    if (sortedLevelsAsc[sortedLevelsAsc.length - 1]) {
      const best = sortedLevelsAsc[sortedLevelsAsc.length - 1];
      rcHighlights.push(`Tingkatan yang paling dikuasai peserta adalah "${best.level}" (ketepatan ${best.correctPct}%).`);
    }
    rcHighlights.push(
      'Implikasi bagi manajemen: kejelasan membedakan Keluaran (Output), Pemanfaatan Keluaran (Use of Output), dan Hasil (Outcome) sangat krusial agar pelaporan dan pemantauan proyek di Penabulu benar-benar mengukur perubahan nyata, bukan sekadar daftar aktivitas terlaksana.'
    );
  }

  const resultsChain = {
    validCount: rcRows.length,
    objective:
      'Mengukur ketajaman pemahaman Manajer Proyek dalam membedakan lima tingkatan perubahan proyek (Kegiatan → Keluaran → Pemanfaatan Keluaran → Hasil → Dampak) pada dua studi kasus proyek nonprofit.',
    averageAccuracyPct: rcAgg.averageAccuracyPct ?? 0,
    levelStats,
    trickiestItems,
    highlights: rcHighlights,
  };

  // =========================================================================
  // 7. (ITEM 8) REFLEKSI STANDAR MINIMUM INSTRUMEN PROYEK (GRAFIK SAJA)
  // =========================================================================
  const minAgg = aggregates.MINIMUM_PROJECT_STANDARD || {};
  const fieldSummaries: any[] = Array.isArray(minAgg.fieldSummaries) ? minAgg.fieldSummaries : [];
  const minimumStandard = {
    validCount: minAgg.validCount || 0,
    objective:
      'Menghimpun pandangan kolektif para Manajer Proyek mengenai instrumen yang layak menjadi standar minimum wajib di semua proyek Penabulu, instrumen yang fleksibel sesuai skala, instrumen yang perlu dikembangkan organisasi, serta dukungan lintas unit yang paling dibutuhkan.',
    fieldSummaries,
    highlights: fieldSummaries
      .map((fs) => {
        const top = fs.topOptions?.[0];
        return top ? `${fs.label.replace(/\?$/, '')}: paling banyak dipilih "${top.label}" (${top.percentage}%).` : '';
      })
      .filter(Boolean),
  };

  // =========================================================================
  // 8. (ITEM 11) LATIHAN MATRIKS RACI (HIGHLIGHT SAJA, TANPA DETAIL INDIVIDU)
  // =========================================================================
  const raciAgg = aggregates.ORGANISATIONAL_ROLE_MATRIX || {};
  const raciSits: any[] = Array.isArray(raciAgg.situationStats) ? raciAgg.situationStats : [];
  const answeredRaciSits = raciSits.filter((s) => (s.accountable?.validCount || 0) > 0);
  const avgRaciAgreement = answeredRaciSits.length
    ? round1(mean(answeredRaciSits.map((s) => Number(s.accountable?.agreementRate || 0))))
    : 0;
  const strongAgreementSits = answeredRaciSits.filter(
    (s) => !s.accountable?.hasTie && (s.accountable?.agreementRate || 0) >= 70 && (s.unclearPct || 0) === 0
  );
  const needClarificationSits = [...answeredRaciSits]
    .filter((s) => s.accountable?.hasTie || (s.accountable?.agreementRate || 0) < 70 || (s.unclearPct || 0) > 0)
    .sort((a, b) => (a.accountable?.agreementRate || 0) - (b.accountable?.agreementRate || 0));

  const raciHighlights: string[] = [];
  if (raciAgg.validCount > 0) {
    raciHighlights.push(
      `Rata-rata tingkat kesepakatan antar-PM dalam menentukan pemegang keputusan akhir (Accountable / A) adalah ${avgRaciAgreement}%.`
    );
    raciHighlights.push(
      `${strongAgreementSits.length} dari ${answeredRaciSits.length} situasi memiliki keselarasan kuat (≥70%), sedangkan ${needClarificationSits.length} situasi masih menunjukkan perbedaan persepsi, hasil seri, atau pilihan "Belum jelas".`
    );
    if (needClarificationSits.length > 0) {
      raciHighlights.push(
        `Situasi yang paling mendesak untuk diselaraskan kewenangannya oleh manajemen: ${needClarificationSits
          .slice(0, 3)
          .map((s) => `"${s.title}" (kesepakatan A: ${s.accountable?.agreementRate ?? 0}%${s.unclearPct > 0 ? `, belum jelas ${s.unclearPct}%` : ''})`)
          .join('; ')}.`
      );
    }
  }

  const raciMatrix = {
    validCount: raciAgg.validCount || 0,
    objective:
      'Memetakan kesamaan persepsi Manajer Proyek mengenai pembagian peran Responsible (R) dan Accountable (A) pada 12 situasi kunci proyek guna mengidentifikasi celah kewenangan yang perlu diklarifikasi organisasi.',
    averageAgreementPct: avgRaciAgreement,
    strongAgreementCount: strongAgreementSits.length,
    needClarificationCount: needClarificationSits.length,
    totalEvaluatedSituations: answeredRaciSits.length,
    situations: raciSits.map((s) => ({
      id: s.id,
      title: s.title,
      dominantR: s.responsible?.hasTie
        ? `Seri (${(s.responsible.tiedParties || []).join(' / ')})`
        : s.responsible?.dominantParty || '-',
      dominantA: s.accountable?.hasTie
        ? `Seri (${(s.accountable.tiedParties || []).join(' / ')})`
        : s.accountable?.dominantParty || '-',
      agreementAPct: s.accountable?.agreementRate ?? 0,
      hasTieA: Boolean(s.accountable?.hasTie),
      unclearPct: s.unclearPct ?? 0,
      needsClarification: Boolean(
        s.accountable?.hasTie || (s.accountable?.agreementRate || 0) < 70 || (s.unclearPct || 0) > 0
      ),
    })),
    highlights: raciHighlights,
    limitation:
      'Pemetaan ini mencerminkan persepsi peserta saat ini, bukan penetapan resmi. Penetapan kewenangan definitif memerlukan validasi manajemen dan kebijakan tertulis Yayasan Penabulu.',
  };

  // =========================================================================
  // 9. (ITEM 12) DINDING GAGASAN PERBAIKAN ORGANISASI (POLA, TREN & GAGASAN)
  // =========================================================================
  const normalizedCatDist = (ideaWall.categoryDistribution || []).map((c) => ({
    label: c.label || c.category || 'Lainnya',
    count: Number(c.count || 0),
    percentage: Number(c.percentage || 0),
  }));
  const normalizedTopFive = (ideaWall.topFive || ideaWall.topIdeas || []).slice(0, 5);

  const ideasByCategoryMap = new Map<string, { ideaText: string; voteCount: number }[]>();
  for (const idea of ideaWall.approvedIdeas || []) {
    const cat = idea.category || 'Lainnya';
    if (!ideasByCategoryMap.has(cat)) ideasByCategoryMap.set(cat, []);
    ideasByCategoryMap.get(cat)!.push({ ideaText: idea.ideaText, voteCount: idea.voteCount || 0 });
  }
  const groupedByCategory = normalizedCatDist.map((c) => ({
    category: c.label,
    count: c.count,
    percentage: c.percentage,
    ideas: (ideasByCategoryMap.get(c.label) || []).sort((a, b) => b.voteCount - a.voteCount),
  }));

  const ideaHighlights: string[] = [];
  if (ideaWall.totalApproved > 0) {
    const topCat = normalizedCatDist[0];
    const secondCat = normalizedCatDist[1];
    ideaHighlights.push(
      `Terkumpul ${ideaWall.totalApproved} gagasan perbaikan organisasi secara anonim dari ${ideaWall.participantAuthorCount} peserta (${ideaWall.voterCount} peserta ikut memberikan suara prioritas).`
    );
    if (topCat) {
      ideaHighlights.push(
        `Tren isu paling dominan berada pada tema "${topCat.label}" (${topCat.count} gagasan / ${topCat.percentage}%)${
          secondCat ? `, diikuti "${secondCat.label}" (${secondCat.count} gagasan / ${secondCat.percentage}%)` : ''
        }.`
      );
    }
    if (normalizedTopFive[0]) {
      ideaHighlights.push(
        `Gagasan dengan dukungan suara tertinggi (${normalizedTopFive[0].voteCount} suara — ${normalizedTopFive[0].category}): "${normalizedTopFive[0].ideaText}".`
      );
    }
  }

  const ideaWallReport = {
    totalIdeas: ideaWall.totalApproved || 0,
    authorCount: ideaWall.participantAuthorCount || 0,
    voterCount: ideaWall.voterCount || 0,
    objective:
      'Menjaring aspirasi perbaikan sistem kerja organisasi secara anonim dari para Manajer Proyek serta memetakan tema tren dan prioritas bersama melalui pemungutan suara.',
    categoryDistribution: normalizedCatDist,
    topFive: normalizedTopFive,
    groupedByCategory,
    highlights: ideaHighlights,
  };

  // =========================================================================
  // 10. (ITEM 13) KOMITMEN PERBAIKAN 30 HARI (REKAP, HASIL & POLA ANONIM)
  // =========================================================================
  const commTypes = [
    { id: 'HENTIKAN', label: 'HENTIKAN', subtitle: 'Kebiasaan lama yang akan dihentikan oleh PM' },
    { id: 'PERBAIKI', label: 'PERBAIKI', subtitle: 'Praktik kerja yang akan ditingkatkan mutunya' },
    { id: 'MULAI', label: 'MULAI', subtitle: 'Praktik manajerial baru yang akan diterapkan' },
    { id: 'DUKUNGAN', label: 'DUKUNGAN', subtitle: 'Dukungan organisasi / unit yang dibutuhkan PM' },
  ];
  const commRows = byEx.ACTION_COMMITMENT || [];
  // Sumber komitmen: ambil dari table `commitments` jika tersedia, fallback ke `responses` ACTION_COMMITMENT
  const normalizedCommitments: {
    type: string;
    action: string;
    deadline: string;
    indicator: string;
    support: string;
  }[] = [];

  if (Array.isArray(commitments) && commitments.length > 0) {
    for (const c of commitments) {
      if (!c.action_description) continue;
      normalizedCommitments.push({
        type: String(c.commitment_type || '').toUpperCase(),
        action: String(c.action_description || '').trim(),
        deadline: String(c.deadline || '-').trim() || '-',
        indicator: String(c.success_indicator || '-').trim() || '-',
        support: String(c.support_required || '-').trim() || '-',
      });
    }
  } else {
    for (const r of commRows) {
      for (const c of r.response_json?.commitments || []) {
        if (!c?.actionDescription) continue;
        normalizedCommitments.push({
          type: String(c.commitmentType || '').toUpperCase(),
          action: String(c.actionDescription || '').trim(),
          deadline: String(c.deadline || '-').trim() || '-',
          indicator: String(c.successIndicator || '-').trim() || '-',
          support: String(c.supportRequired || '-').trim() || '-',
        });
      }
    }
  }

  const totalCommitmentsCount = normalizedCommitments.length;
  const quadrants = commTypes.map((qt) => {
    const items = normalizedCommitments.filter((c) => c.type === qt.id);
    return {
      id: qt.id,
      label: qt.label,
      subtitle: qt.subtitle,
      count: items.length,
      percentage: totalCommitmentsCount ? round1((items.length / totalCommitmentsCount) * 100) : 0,
      items,
    };
  });

  const supportQuadrant = quadrants.find((q) => q.id === 'DUKUNGAN');
  const commitmentHighlights: string[] = [];
  if (commRows.length > 0 || totalCommitmentsCount > 0) {
    const respondentCnt = commRows.length || new Set((commitments || []).map((c: any) => c.participant_id)).size;
    commitmentHighlights.push(
      `Sebanyak ${respondentCnt} peserta telah merumuskan total ${totalCommitmentsCount} butir Komitmen Perbaikan 30 Hari di empat kuadran (Hentikan, Perbaiki, Mulai, dan Dukungan).`
    );
    const largestQ = [...quadrants].sort((a, b) => b.count - a.count)[0];
    if (largestQ && largestQ.count > 0) {
      commitmentHighlights.push(
        `Fokus perubahan terbesar peserta berada pada kuadran ${largestQ.label} (${largestQ.count} butir / ${largestQ.percentage}%).`
      );
    }
    if (supportQuadrant && supportQuadrant.count > 0) {
      commitmentHighlights.push(
        `Terdapat ${supportQuadrant.count} kebutuhan dukungan spesifik dari organisasi/unit pendukung yang dicatat peserta sebagai prasyarat keberhasilan perubahan 30 hari — layak ditindaklanjuti dalam rapat koordinasi manajemen.`
      );
    }
  }

  const actionCommitments = {
    respondentCount: commRows.length || new Set((commitments || []).map((c: any) => c.participant_id)).size,
    totalItems: totalCommitmentsCount,
    objective:
      'Menjembatani hasil pelatihan menjadi perubahan perilaku dan praktik pengelolaan proyek yang konkret dalam 30 hari ke depan melalui kerangka HENTIKAN – PERBAIKI – MULAI – DUKUNGAN.',
    quadrants,
    supportRequests: supportQuadrant?.items || [],
    highlights: commitmentHighlights,
  };

  // =========================================================================
  // 11. (ITEM 14) EVALUASI PEMBELAJARAN (TINGKAT EVALUASI & POLA UMPAN BALIK)
  // =========================================================================
  const evalEx = getExerciseById('TRAINING_EVALUATION');
  const evalItems: any[] = evalEx?.configuration?.items || [];
  const evalAgg = aggregates.TRAINING_EVALUATION || {};
  const evalRows = byEx.TRAINING_EVALUATION || [];

  const evalScoreDetails = evalItems.map((it: any) => {
    const vals = evalRows
      .map((r) => Number(r.response_json?.scores?.[it.id]))
      .filter((v) => !Number.isNaN(v) && v >= 1 && v <= 5);
    const highCount = vals.filter((v) => v >= 4).length;
    const avg = vals.length ? round2(mean(vals)) : 0;
    const aggMatch = (evalAgg.scoresSummary || []).find((x: any) => x.id === it.id);
    return {
      id: it.id,
      label: it.label,
      mean: avg,
      median: aggMatch?.median ?? 0,
      highRatingPct: vals.length ? round1((highCount / vals.length) * 100) : 0,
      count: vals.length,
    };
  });

  const overallEvalScore = evalScoreDetails.length
    ? round2(mean(evalScoreDetails.map((d) => d.mean)))
    : 0;
  const overallPositivePct = evalScoreDetails.length
    ? round1(mean(evalScoreDetails.map((d) => d.highRatingPct)))
    : 0;
  const sortedEvalDesc = [...evalScoreDetails].sort((a, b) => b.mean - a.mean);
  const sortedEvalAsc = [...evalScoreDetails].sort((a, b) => a.mean - b.mean);

  const keyLearnings = evalRows
    .map((r) => String(r.response_json?.openAnswers?.key_learning || '').trim())
    .filter(Boolean);
  const needStrengthening = evalRows
    .map((r) => String(r.response_json?.openAnswers?.need_strengthening || '').trim())
    .filter(Boolean);
  const suggestions = evalRows
    .map((r) => String(r.response_json?.openAnswers?.suggestions || '').trim())
    .filter(Boolean);

  const evalHighlights: string[] = [];
  if (evalRows.length > 0) {
    const ratingBand =
      overallEvalScore >= 4.5
        ? 'Sangat Baik'
        : overallEvalScore >= 3.8
          ? 'Baik'
          : overallEvalScore >= 3.0
            ? 'Cukup Baik'
            : 'Perlu Penguatan';
    evalHighlights.push(
      `Tingkat kepuasan & relevansi keseluruhan pelatihan mencapai ${overallEvalScore} / 5,00 (kategori ${ratingBand}), dengan rata-rata ${overallPositivePct}% penilaian berada pada skor 4–5 (Baik hingga Sangat Baik).`
    );
    if (sortedEvalDesc[0]) {
      evalHighlights.push(
        `Aspek dengan penilaian tertinggi: "${sortedEvalDesc[0].label}" (${sortedEvalDesc[0].mean}/5).`
      );
    }
    if (sortedEvalAsc[0] && sortedEvalAsc[0].id !== sortedEvalDesc[0]?.id) {
      evalHighlights.push(
        `Aspek dengan skor relatif paling rendah yang menjadi ruang penyempurnaan: "${sortedEvalAsc[0].label}" (${sortedEvalAsc[0].mean}/5).`
      );
    }
  }

  const trainingEvaluation = {
    validCount: evalRows.length,
    objective:
      'Mengukur persepsi relevansi dan kebermanfaatan pelatihan bagi tugas Manajer Proyek serta menghimpun umpan balik untuk penyempurnaan program penguatan kapasitas tahap selanjutnya.',
    overallAverage: overallEvalScore,
    overallPositivePct,
    scoreDetails: evalScoreDetails,
    keyLearnings,
    needStrengthening,
    suggestions,
    highlights: evalHighlights,
    limitation:
      'Survei evaluasi mengukur persepsi relevansi dan kebermanfaatan belajar peserta; penilaian perubahan kompetensi objektif perlu ditindaklanjuti melalui observasi penerapan komitmen 30 hari di proyek.',
  };

  return {
    timeAllocation,
    capacityMap,
    learningExpectations,
    roleClassification,
    dependencyReflection,
    resultsChain,
    minimumStandard,
    raciMatrix,
    ideaWallReport,
    actionCommitments,
    trainingEvaluation,
  };
}

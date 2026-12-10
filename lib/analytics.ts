import { APP_CONFIG, formatRupiah } from './security';
import type { ExerciseDef, RiskThresholds } from './types';

export const round1 = (val: number) => Math.round(Number(val) * 10) / 10;
export const round2 = (val: number) => Math.round(Number(val) * 100) / 100;

export function mean(arr: number[]): number {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + Number(b), 0) / arr.length;
}

export function median(arr: number[]): number {
  if (!arr.length) return 0;
  const sorted = [...arr].map(Number).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function stdDev(arr: number[]): number {
  if (arr.length <= 1) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((acc, v) => acc + (Number(v) - m) ** 2, 0) / arr.length);
}

export function classifyRiskScore(score: number, thresholds: RiskThresholds = APP_CONFIG.DEFAULT_RISK_THRESHOLDS) {
  if (score <= (thresholds.lowMax || 4)) return { code: 'rendah', label: 'Rendah' };
  if (score <= (thresholds.mediumMax || 14)) return { code: 'sedang', label: 'Sedang' };
  return { code: 'tinggi', label: 'Tinggi' };
}

export function computeIndividualAnalysis(
  exercise: ExerciseDef,
  payload: Record<string, any>,
  thresholds: RiskThresholds = APP_CONFIG.DEFAULT_RISK_THRESHOLDS
): Record<string, any> {
  const config = exercise.configuration || {};

  switch (exercise.analysisRuleId) {
    case 'TIME_ALLOCATION_RULE': {
      const v: number[] = payload.values;
      const catA = Number(v[0]) + Number(v[1]);
      const catB = Number(v[2]);
      const catC = Number(v[3]) + Number(v[4]) + Number(v[5]) + Number(v[6]);
      let narrative = '';
      if (catA > catC) {
        narrative =
          'Waktu Anda lebih banyak digunakan untuk pelaksanaan kegiatan dan administrasi dibandingkan fungsi manajerial lainnya. Apakah terdapat pekerjaan yang dapat didelegasikan atau proses organisasi yang dapat disederhanakan?';
      } else if (catC > catA) {
        narrative =
          'Anda mengalokasikan lebih banyak waktu untuk fungsi manajerial lainnya dibandingkan pelaksanaan dan administrasi. Refleksikan apakah alokasi tersebut telah mendukung pengendalian proyek secara efektif.';
      } else {
        narrative =
          'Alokasi waktu antara pelaksanaan, administrasi, dan fungsi manajerial lainnya relatif seimbang. Apakah pembagian tersebut sesuai dengan kebutuhan proyek Anda?';
      }
      const reflectionQuestions: string[] = [];
      if (Number(v[4]) === 0) reflectionQuestions.push('Kapan Anda biasanya melakukan analisis terhadap kemajuan dan kesehatan proyek?');
      if (Number(v[5]) === 0) reflectionQuestions.push('Bagaimana Anda mengidentifikasi persoalan sebelum berkembang menjadi masalah yang lebih besar?');
      reflectionQuestions.push('Dari tujuh aktivitas di atas, aktivitas mana yang paling menyita energi namun sebenarnya dapat dikerjakan dengan cara berbeda?');
      return {
        definition: 'Pengelompokan alokasi waktu bulanan Manajer Proyek ke dalam 3 kelompok fungsi utama.',
        formula: 'A = (1+2), B = (3), C = (4+5+6+7), dengan A + B + C = 100%.',
        threeCategories: {
          A: { label: 'Pelaksanaan dan Administrasi', value: catA },
          B: { label: 'Koordinasi Eksternal', value: catB },
          C: { label: 'Fungsi Manajerial Lainnya', value: catC },
        },
        categories: (config.categories || []).map((c: any, idx: number) => ({
          id: c.id,
          label: c.label,
          group: c.group,
          value: Number(v[idx]),
        })),
        narrative,
        externalCoordinationNote: 'Koordinasi eksternal dengan donor dan mitra juga merupakan bagian penting dari fungsi manajemen proyek.',
        reflectionQuestions,
        limitation: 'Hasil ini merupakan estimasi persepsi pribadi dalam satu bulan terakhir dan tidak menetapkan persentase ideal baku tanpa kebijakan resmi organisasi.',
      };
    }

    case 'CAPACITY_RADAR_RULE': {
      const dims = config.dimensions || [];
      const scores = payload.scores || {};
      const items = dims.map((d: any) => ({ id: d.id, label: d.label, score: Number(scores[d.id]) }));
      const nums = items.map((x: any) => x.score);
      const maxScore = Math.max(...nums);
      const minScore = Math.min(...nums);
      const avg = round2(mean(nums));
      const highest = items.filter((x: any) => x.score === maxScore);
      const lowest = items.filter((x: any) => x.score === minScore);
      return {
        definition: 'Pemetaan persepsi kapasitas pribadi Manajer Proyek pada 8 dimensi (skala 1–5).',
        formula: 'Rata-rata = jumlah skor 8 dimensi / 8.',
        average: avg,
        dimensions: items,
        highestDimensions: highest,
        lowestDimensions: lowest,
        narrative: `Rata-rata persepsi kapasitas Anda adalah ${avg} dari 5. Dimensi tertinggi: ${highest.map((x: any) => x.label).join(', ')}. Area yang dapat diprioritaskan untuk penguatan: ${lowest.map((x: any) => x.label).join(', ')}.`,
        reflectionQuestions: [
          'Pengalaman proyek nyata apa yang paling memengaruhi tingkat keyakinan Anda pada dimensi terendah?',
          'Dukungan apa yang paling membantu memperkuat area prioritas Anda?',
        ],
        limitation: 'Hasil ini merupakan persepsi kapasitas mandiri untuk refleksi belajar, bukan pengukuran kompetensi objektif maupun penilaian kinerja formal.',
      };
    }

    case 'ROLE_CLASSIFICATION_RULE': {
      const sits = config.situations || [];
      const sels = payload.selections || {};
      const directCount = sits.filter((s: any) => sels[s.id] === 'Kerjakan langsung').length;
      return {
        totalSituations: sits.length,
        directWorkRatio: round1((directCount / Math.max(sits.length, 1)) * 100),
        narrative: `Dari ${sits.length} situasi, Anda memilih "Kerjakan langsung" pada ${directCount} situasi. Perbedaan pilihan antarpeserta sering dipengaruhi skala proyek, ketersediaan tim pendukung, dan batas kewenangan organisasi.`,
        limitation: 'Klasifikasi ini membuka ruang refleksi tentang delegasi dan kewenangan; tidak selalu hanya ada satu pendekatan benar untuk semua konteks.',
      };
    }

    case 'RESULTS_CHAIN_RULE': {
      const sits = config.situations || [];
      const selections = payload.selections || {};
      let correctCount = 0;
      const items = sits.map((s: any) => {
        const chosen = selections[s.id] || '';
        const isCorrect = chosen === s.recommendedApproach;
        if (isCorrect) correctCount++;
        return {
          id: s.id,
          caseId: s.caseId,
          caseTitle: s.caseTitle,
          title: s.title,
          chosen,
          correctAnswer: s.recommendedApproach,
          isCorrect,
          explanation: s.explanation || '',
        };
      });
      const accuracyPct = sits.length ? round1((correctCount / sits.length) * 100) : 0;
      return {
        correctCount,
        totalItems: sits.length,
        accuracyPct,
        items,
        narrative: `Anda memetakan ${correctCount} dari ${sits.length} pernyataan (${accuracyPct}%) tepat sesuai tahapan rantai perubahan. Pelajari rincian benar/salah di bawah — terutama perbedaan Keluaran (Output), Pemanfaatan Keluaran (Use of Output), dan Hasil (Outcome).`,
        limitation: 'Latihan ini bertujuan mempertajam pemahaman rantai perubahan proyek, bukan penilaian kinerja individu.',
      };
    }

    case 'READINESS_CHECK_RULE': {
      const dims = config.dimensions || [];
      const ratings = payload.ratings || {};
      let totalActual = 0;
      let totalRelevant = 0;
      const notAvailable: any[] = [];
      const inconsistent: any[] = [];
      const wellUsed: any[] = [];
      const notApplicable: any[] = [];
      const dimensionScores = dims.map((dim: any) => {
        let dActual = 0;
        let dRel = 0;
        for (const ind of dim.indicators || []) {
          const val = ratings[ind.id];
          if (val === 'NA') {
            notApplicable.push({ dimension: dim.label, label: ind.label });
            continue;
          }
          const num = Number(val);
          dActual += num;
          dRel++;
          totalActual += num;
          totalRelevant++;
          if (num === 0) notAvailable.push({ dimension: dim.label, label: ind.label });
          else if (num === 1) inconsistent.push({ dimension: dim.label, label: ind.label });
          else if (num === 2) wellUsed.push({ dimension: dim.label, label: ind.label });
        }
        return {
          id: dim.id,
          label: dim.label,
          relevantCount: dRel,
          percentage: dRel > 0 ? round1((dActual / (dRel * 2)) * 100) : null,
        };
      });
      if (totalRelevant === 0) {
        return {
          calculable: false,
          overallPercentage: null,
          totalRelevant: 0,
          totalNotApplicable: notApplicable.length,
          dimensionScores,
          notAvailable: [],
          inconsistent: [],
          wellUsed: [],
          notApplicable,
          narrative: 'Seluruh indikator ditandai tidak relevan (N/A), sehingga skor kelengkapan tidak dapat dihitung.',
          limitation: 'Kelengkapan instrumen tidak otomatis berarti proyek sehat.',
        };
      }
      const overallPercentage = round1((totalActual / (totalRelevant * 2)) * 100);
      const priorityDims = dimensionScores
        .filter((d: any) => d.percentage !== null)
        .sort((a: any, b: any) => (a.percentage ?? 0) - (b.percentage ?? 0))
        .slice(0, 3);
      return {
        calculable: true,
        overallPercentage,
        totalActualScore: totalActual,
        totalMaxScore: totalRelevant * 2,
        totalRelevant,
        totalNotApplicable: notApplicable.length,
        dimensionScores,
        notAvailable,
        inconsistent,
        wellUsed,
        notApplicable,
        priorityRecommendations: priorityDims.map((d: any) => `Perkuat instrumen pada dimensi ${d.label} (kelengkapan saat ini ${d.percentage}%).`),
        narrative: `Skor kelengkapan instrumen proyek Anda adalah ${overallPercentage}% (${totalRelevant} indikator relevan; ${notApplicable.length} N/A dikeluarkan dari penyebut).`,
        limitation: 'Kelengkapan instrumen tidak sama dengan kesehatan proyek; dokumen hanya berdampak bila mutakhir dan dipakai mengambil keputusan.',
      };
    }

    case 'HEALTH_SIMULATOR_RULE': {
      const assessments = payload.assessments || {};
      const counts = { hijau: 0, kuning: 0, merah: 0, abu_abu: 0 };
      for (const dim of config.dimensions || []) {
        const st = assessments[dim.id]?.status as keyof typeof counts;
        if (st && counts[st] !== undefined) counts[st]++;
      }
      const fin = config.caseData?.financial || {};
      const deviationRp = Number(fin.actualSpend || 0) - Number(fin.plannedSpend || 0);
      const deviationPctPoints = round1(Number(fin.actualPct || 0) - Number(fin.plannedPct || 0));
      return {
        statusCounts: counts,
        financialDeviation: {
          rupiah: deviationRp,
          rupiahFormatted: `${deviationRp >= 0 ? '+' : ''}${formatRupiah(deviationRp)}`,
          percentagePoints: deviationPctPoints,
        },
        narrative: `Kelompok mencatat ${counts.merah} dimensi Merah, ${counts.kuning} Kuning, ${counts.hijau} Hijau, dan ${counts.abu_abu} Belum Cukup Data. Deviasi pengeluaran terhadap rencana sebesar +${formatRupiah(deviationRp)} (+${deviationPctPoints} poin persentase).`,
        limitation: 'Status kesehatan tidak ditentukan secara otomatis dari persentase semata, melainkan berdasarkan bukti dan konteks proyek.',
      };
    }

    case 'RISK_MATRIX_RULE': {
      const evaluated = (payload.risks || []).map((r: any) => {
        const scoreBefore = Number(r.probBefore) * Number(r.impactBefore);
        const scoreAfter = Number(r.probAfter) * Number(r.impactAfter);
        const delta = scoreAfter - scoreBefore;
        const catBefore = classifyRiskScore(scoreBefore, thresholds);
        const catAfter = classifyRiskScore(scoreAfter, thresholds);
        const increased = scoreAfter > scoreBefore;
        const changeText =
          delta < 0
            ? `Turun ${Math.abs(delta)} poin (${scoreBefore} → ${scoreAfter})`
            : delta > 0
              ? `Naik ${delta} poin (${scoreBefore} → ${scoreAfter})`
              : `Tetap (${scoreBefore} → ${scoreAfter})`;
        return {
          id: r.id,
          description: r.description,
          probBefore: Number(r.probBefore),
          impactBefore: Number(r.impactBefore),
          scoreBefore,
          categoryBefore: catBefore,
          probAfter: Number(r.probAfter),
          impactAfter: Number(r.impactAfter),
          scoreAfter,
          categoryAfter: catAfter,
          delta,
          changeText,
          increasedWarning: increased,
          increaseWarningMessage: increased
            ? 'Skor risiko setelah mitigasi meningkat. Pastikan Anda menuliskan penjelasan apabila ada informasi atau risiko baru.'
            : '',
          escalationNotice: r.isEscalationMandatory
            ? 'Risiko keselamatan, safeguarding, dugaan fraud, atau risiko berat lainnya tetap wajib mengikuti mekanisme eskalasi resmi organisasi terlepas dari skor matriks.'
            : '',
        };
      });
      return {
        thresholds,
        risks: evaluated,
        narrative: `Total ${evaluated.length} risiko telah dihitung ulang di server.`,
        limitation: thresholds.note || APP_CONFIG.DEFAULT_RISK_THRESHOLDS.note,
      };
    }

    case 'ROLE_MATRIX_RULE': {
      const sits = payload.situations || {};
      const configSits = config.situations || [];
      const ids = Object.keys(sits);
      let clearCount = 0;
      let unclearCount = 0;
      let overlapWarnCount = 0;
      const details = ids.map((id) => {
        const raw = sits[id]?.current || sits[id] || {};
        const title = configSits.find((s: any) => s.id === id)?.title || id;
        const r = raw.executor || '';
        const a = raw.decider || raw.accountable || '';
        const c: string[] = Array.isArray(raw.consulted) ? raw.consulted : [];
        const inf: string[] = Array.isArray(raw.informed) ? raw.informed : [];
        const hasOverlapCI = c.some((p) => inf.includes(p));
        const isUnclear = !a || a === 'Belum jelas' || !r || r === 'Belum jelas';
        if (isUnclear) unclearCount++;
        else clearCount++;
        if (hasOverlapCI) overlapWarnCount++;
        const note = isUnclear
          ? 'Peran R atau A masih kosong / "Belum jelas" — perlu diklarifikasi agar akuntabilitas tidak kabur.'
          : hasOverlapCI
            ? 'Ada pihak yang masuk di C sekaligus I — cukup pilih C (karena pihak yang dikonsultasikan otomatis mengetahui keputusan).'
            : 'Struktur RACI terdefinisi jelas (1 A dan R teridentifikasi).';
        return { id, title, r, a, cCount: c.length, iCount: inf.length, isUnclear, hasOverlapCI, note };
      });
      return {
        answeredSituations: ids.length,
        clearCount,
        unclearCount,
        overlapWarnCount,
        details,
        narrative: `Anda memetakan ${ids.length} situasi RACI: ${clearCount} sudah jelas struktur R & A-nya, ${unclearCount} masih memiliki peran "Belum jelas"/kosong${overlapWarnCount > 0 ? `, dan ${overlapWarnCount} memiliki tumpang tindih C & I` : ''}.`,
        limitation: 'Pemetaan ini mengecek kejelasan struktur RACI berdasarkan pemahaman Anda atas tugas & fungsi organisasi; validasi resmi tetap mengacu pada SOP dan kebijakan Yayasan Penabulu.',
      };
    }

    case 'DECISION_SIMULATOR_RULE': {
      const completed = payload.completedScenarios || {};
      return {
        completedCount: Object.keys(completed).length,
        totalScenarios: (config.scenarios || []).length,
        narrative: `Anda telah menyelesaikan ${Object.keys(completed).length} dari ${(config.scenarios || []).length} skenario keputusan bertahap.`,
      };
    }

    case 'TRAINING_EVALUATION_RULE': {
      const vals = Object.values(payload.scores || {}).map(Number);
      return {
        average: round2(mean(vals)),
        narrative: 'Terima kasih atas masukan Anda untuk penguatan pelatihan Penabulu berikutnya.',
      };
    }

    case 'COMMITMENT_RULE':
      return {
        totalCommitments: (payload.commitments || []).length,
        narrative: 'Komitmen 30 hari Anda telah tersimpan dan dapat ditindaklanjuti kembali pascapelatihan.',
      };

    default:
      return { narrative: 'Jawaban Anda telah tersimpan.' };
  }
}

export function computeAggregateAnalysis(
  exercise: ExerciseDef,
  rawRows: { group_id?: string | null; response_json: any; computed_result_json?: any; response_status?: string }[],
  options: {
    forProjector?: boolean;
    minAggregateResponses?: number;
    groupNameMap?: Record<string, string>;
    thresholds?: RiskThresholds;
  } = {}
): Record<string, any> {
  const submittedRows = (rawRows || []).filter((r) => !r.response_status || r.response_status === 'submitted');
  const minResp = options.minAggregateResponses ?? 1;
  const validCount = submittedRows.length;
  const config = exercise.configuration || {};
  const gMap = options.groupNameMap || {};
  const thresholds = options.thresholds || APP_CONFIG.DEFAULT_RISK_THRESHOLDS;

  const base: Record<string, any> = {
    exerciseId: exercise.exerciseId,
    exerciseTitle: exercise.exerciseTitle,
    exerciseType: exercise.exerciseType,
    responseScope: exercise.responseScope,
    privacyLevel: exercise.privacyLevel,
    validCount,
    validResponseCount: validCount,
    minResponses: minResp,
    minAggregateResponses: minResp,
    hasEnoughData: validCount >= minResp,
    computedAt: new Date().toISOString(),
  };

  if (validCount === 0) {
    return { ...base, empty: true, hasEnoughData: false, message: 'Belum ada jawaban terkirim.' };
  }
  if (options.forProjector && exercise.responseScope === 'individual' && validCount < minResp) {
    return {
      ...base,
      hiddenForPrivacy: true,
      hasEnoughData: false,
      message: `Menunggu minimal ${minResp} jawaban peserta untuk menampilkan statistik agregat (saat ini: ${validCount}).`,
    };
  }

  switch (exercise.analysisRuleId) {
    case 'TIME_ALLOCATION_RULE': {
      const cats = config.categories || [];
      const perCat: number[][] = cats.map(() => []);
      const sA: number[] = [];
      const sB: number[] = [];
      const sC: number[] = [];
      for (const r of submittedRows) {
        const vals = r.response_json?.values;
        if (!Array.isArray(vals) || vals.length !== 7) continue;
        vals.forEach((v, i) => perCat[i].push(Number(v)));
        sA.push(Number(vals[0]) + Number(vals[1]));
        sB.push(Number(vals[2]));
        sC.push(Number(vals[3]) + Number(vals[4]) + Number(vals[5]) + Number(vals[6]));
      }
      const dispA = round1(mean(sA));
      const dispB = round1(mean(sB));
      const dispC = round1(mean(sC));
      const showRange = sA.length >= 2;
      return {
        ...base,
        threeCategories: {
          A: { label: 'Pelaksanaan dan Administrasi', mean: dispA, median: round1(median(sA)), min: showRange ? Math.min(...sA) : null, max: showRange ? Math.max(...sA) : null },
          B: { label: 'Koordinasi Eksternal', mean: dispB, median: round1(median(sB)), min: showRange ? Math.min(...sB) : null, max: showRange ? Math.max(...sB) : null },
          C: { label: 'Fungsi Manajerial Lainnya', mean: dispC, median: round1(median(sC)), min: showRange ? Math.min(...sC) : null, max: showRange ? Math.max(...sC) : null },
        },
        categoryStats: cats.map((c: any, i: number) => ({
          id: c.id,
          label: c.label,
          group: c.group,
          mean: round1(mean(perCat[i])),
          median: round1(median(perCat[i])),
        })),
        roundingNote: Math.abs(round1(dispA + dispB + dispC) - 100) > 0.01 ? 'Perbedaan kecil dari 100% berasal dari pembulatan satu desimal.' : '',
        narrative: `Rata-rata peserta mengalokasikan ${dispA}% waktunya untuk pelaksanaan dan administrasi, ${dispB}% untuk koordinasi eksternal, serta ${dispC}% untuk fungsi manajerial lainnya. Temuan ini dapat digunakan untuk mendiskusikan kebutuhan delegasi, kapasitas tim, dan efisiensi proses organisasi.`,
        limitation: 'Hasil mencerminkan pola persepsi agregat peserta dan tidak menetapkan persentase ideal baku organisasi.',
      };
    }

    case 'CAPACITY_RADAR_RULE': {
      const dims = config.dimensions || [];
      const dimensionStats = dims.map((d: any) => {
        const vals = submittedRows.map((r) => Number(r.response_json?.scores?.[d.id])).filter((v) => !Number.isNaN(v));
        return {
          id: d.id,
          label: d.label,
          mean: round2(mean(vals)),
          median: round1(median(vals)),
          stdDev: round2(stdDev(vals)),
        };
      });
      const sorted = [...dimensionStats].sort((a, b) => a.mean - b.mean);
      return {
        ...base,
        dimensionStats,
        narrative: `Area yang paling membutuhkan penguatan berdasarkan persepsi peserta: ${sorted.slice(0, 2).map((d) => `${d.label} (${d.mean}/5)`).join(' dan ')}.`,
        limitation: 'Hasil ini menggambarkan persepsi kapasitas kelompok, bukan pengukuran kompetensi objektif dan tidak memeringkat peserta.',
      };
    }

    case 'LEARNING_EXPECTATIONS_RULE': {
      const counts: Record<string, number> = {};
      for (const r of submittedRows) {
        const cat = r.response_json?.category || 'Lainnya';
        counts[cat] = (counts[cat] || 0) + 1;
      }
      const categories = Object.entries(counts)
        .map(([label, count]) => ({ label, count, percentage: round1((count / validCount) * 100) }))
        .sort((a, b) => b.count - a.count);
      return {
        ...base,
        categories,
        narrative: categories[0] ? `Kategori tantangan paling banyak dipilih: ${categories[0].label} (${categories[0].percentage}%).` : '',
        limitation: 'Teks refleksi individu tidak ditampilkan di layar bersama untuk menjaga kerahasiaan peserta.',
      };
    }

    case 'ROLE_CLASSIFICATION_RULE': {
      const sits = config.situations || [];
      const opts = config.options || [];
      const situationStats = sits.map((s: any) => {
        const dist: Record<string, number> = Object.fromEntries(opts.map((o: string) => [o, 0]));
        for (const r of submittedRows) {
          const ch = r.response_json?.selections?.[s.id];
          if (ch && dist[ch] !== undefined) dist[ch]++;
        }
        let topOption = '';
        let maxC = 0;
        for (const o of opts) {
          if (dist[o] > maxC) {
            maxC = dist[o];
            topOption = o;
          }
        }
        return {
          id: s.id,
          title: s.title,
          topChoice: topOption,
          topOption,
          doDirectPct: round1((((dist['Kerjakan sendiri (PM)'] || 0) + (dist['Kerjakan langsung'] || 0)) / validCount) * 100),
          directWorkPct: round1((((dist['Kerjakan sendiri (PM)'] || 0) + (dist['Kerjakan langsung'] || 0)) / validCount) * 100),
          agreementPct: round1((maxC / validCount) * 100),
          recommendedApproach: s.recommendedApproach || '',
          explanation: s.explanation || '',
        };
      });
      const div = [...situationStats].sort((a, b) => a.agreementPct - b.agreementPct);
      return {
        ...base,
        situationStats,
        narrative: div[0] ? `Perbedaan pandangan terbesar terlihat pada "${div[0].title}" (kesepakatan ${div[0].agreementPct}%).` : '',
      };
    }

    case 'DEPENDENCY_REFLECTION_RULE': {
      const options = (config.options || []).map((o: any) => {
        const count = submittedRows.filter((r) => r.response_json?.choice === o.id).length;
        return { id: o.id, label: o.label, count, percentage: round1((count / validCount) * 100) };
      });
      return {
        ...base,
        options,
        distribution: options,
        narrative: 'Distribusi ini membantu membuka diskusi mengenai ketergantungan proyek pada individu PM dibanding sistem tim.',
      };
    }

    case 'RESULTS_CHAIN_RULE': {
      const sits = config.situations || [];
      const opts = config.options || [];
      const itemStats = sits.map((s: any) => {
        const dist: Record<string, number> = Object.fromEntries(opts.map((o: string) => [o, 0]));
        let correctCnt = 0;
        for (const r of submittedRows) {
          const ch = r.response_json?.selections?.[s.id];
          if (ch && dist[ch] !== undefined) dist[ch]++;
          if (ch === s.recommendedApproach) correctCnt++;
        }
        let topChoice = '';
        let maxC = 0;
        for (const o of opts) {
          if (dist[o] > maxC) {
            maxC = dist[o];
            topChoice = o;
          }
        }
        return {
          id: s.id,
          caseId: s.caseId,
          caseTitle: s.caseTitle,
          title: s.title,
          correctAnswer: s.recommendedApproach,
          explanation: s.explanation || '',
          topChoice,
          correctCount: correctCnt,
          correctPct: round1((correctCnt / validCount) * 100),
        };
      });
      const avgAccuracy = itemStats.length ? round1(mean(itemStats.map((x: any) => x.correctPct))) : 0;
      const trickiest = [...itemStats].sort((a, b) => a.correctPct - b.correctPct)[0];
      return {
        ...base,
        averageAccuracyPct: avgAccuracy,
        itemStats,
        narrative: trickiest
          ? `Rata-rata ketepatan kelas sebesar ${avgAccuracy}%. Pernyataan yang paling sering tertukar: "${trickiest.title}" (${trickiest.correctPct}% tepat; jawaban tepat: ${trickiest.correctAnswer}).`
          : `Rata-rata ketepatan kelas sebesar ${avgAccuracy}%.`,
      };
    }

    case 'READINESS_CHECK_RULE': {
      const dims = config.dimensions || [];
      const overalls = submittedRows
        .map((r) => r.computed_result_json?.overallPercentage)
        .filter((v) => typeof v === 'number');
      const dimensionStats = dims.map((d: any, idx: number) => {
        const vals = submittedRows
          .map((r) => r.computed_result_json?.dimensionScores?.[idx]?.percentage)
          .filter((v) => typeof v === 'number');
        const avgPct = vals.length ? round1(mean(vals)) : null;
        return { id: d.id, label: d.label, meanPercentage: avgPct, averageScore: avgPct, validCount: vals.length };
      });
      const indCounts: Record<string, any> = {};
      for (const d of dims) {
        for (const ind of d.indicators) {
          indCounts[ind.id] = { id: ind.id, label: ind.label, c0: 0, c1: 0, c2: 0, cNA: 0 };
        }
      }
      for (const r of submittedRows) {
        const ratings = r.response_json?.ratings || {};
        for (const id of Object.keys(indCounts)) {
          const v = ratings[id];
          if (v === 0) indCounts[id].c0++;
          else if (v === 1) indCounts[id].c1++;
          else if (v === 2) indCounts[id].c2++;
          else if (v === 'NA') indCounts[id].cNA++;
        }
      }
      const all = Object.values(indCounts);
      const averageCompleteness = overalls.length ? round1(mean(overalls)) : null;
      const mostMissing = [...all]
        .filter((x) => x.c0 > 0)
        .sort((a, b) => b.c0 - a.c0)
        .slice(0, 5)
        .map((x) => ({ ...x, missingCount: x.c0 }));
      const mostInconsistent = [...all]
        .filter((x) => x.c1 > 0)
        .sort((a, b) => b.c1 - a.c1)
        .slice(0, 5)
        .map((x) => ({ ...x, inconsistentCount: x.c1 }));
      return {
        ...base,
        averageCompleteness,
        averageOverallScore: averageCompleteness,
        dimensionStats,
        dimensionAverages: dimensionStats,
        mostMissingInstruments: mostMissing,
        mostMissing,
        mostInconsistentInstruments: mostInconsistent,
        mostInconsistent,
        narrative: averageCompleteness !== null ? `Rata-rata kelengkapan instrumen proyek peserta adalah ${averageCompleteness}% (N/A dikeluarkan dari penyebut).` : '',
        limitation: 'Kelengkapan instrumen tidak otomatis setara dengan kesehatan proyek.',
      };
    }

    case 'MINIMUM_STANDARD_RULE': {
      const formatFieldVal = (val: any) => {
        if (!val) return { selected: [], other: '' };
        if (typeof val === 'string') return { selected: [], other: val };
        return {
          selected: Array.isArray(val.selected) ? val.selected : [],
          other: typeof val.other === 'string' ? val.other : '',
        };
      };
      const entries = submittedRows.map((r, idx) => {
        const raw = r.response_json?.answers || {};
        return {
          respondentLabel: `Peserta #${idx + 1}`,
          answers: {
            minimum_standard: formatFieldVal(raw.minimum_standard),
            scalable_instruments: formatFieldVal(raw.scalable_instruments),
            org_to_develop: formatFieldVal(raw.org_to_develop),
            unit_support_needed: formatFieldVal(raw.unit_support_needed),
          },
        };
      });
      // Hitung frekuensi opsi terpilih per kolom
      const fields = config.fields || [];
      const fieldSummaries = fields.map((f: any) => {
        const counts: Record<string, number> = {};
        const others: string[] = [];
        for (const e of entries) {
          const cell = (e.answers as any)[f.id];
          for (const opt of cell?.selected || []) {
            counts[opt] = (counts[opt] || 0) + 1;
          }
          if (cell?.other) others.push(cell.other);
        }
        const topOptions = Object.entries(counts)
          .map(([label, count]) => ({ label, count, percentage: round1((count / validCount) * 100) }))
          .sort((a, b) => b.count - a.count);
        return { id: f.id, label: f.label, topOptions, others };
      });
      return {
        ...base,
        entries,
        fieldSummaries,
        narrative: `Terkumpul pilihan & usulan standar minimum instrumen proyek dari ${validCount} peserta (ditampilkan anonim dalam tabel).`,
      };
    }

    case 'HEALTH_SIMULATOR_RULE': {
      const dims = config.dimensions || [];
      const respondents = submittedRows.map((_, idx) => ({
        groupId: `resp_${idx + 1}`,
        groupName: `Peserta #${idx + 1}`,
      }));
      const matrixRows = dims.map((dim: any) => {
        const counts = { hijau: 0, kuning: 0, merah: 0, abu_abu: 0 };
        const cells = submittedRows.map((r, idx) => {
          const a = r.response_json?.assessments?.[dim.id] || {};
          const st = (a.status || 'abu_abu') as keyof typeof counts;
          if (counts[st] !== undefined) counts[st]++;
          return {
            groupId: `resp_${idx + 1}`,
            groupName: `Peserta #${idx + 1}`,
            status: st,
            evidence: a.evidence || '',
            neededInfo: a.neededInfo || '',
            potentialImpact: a.potentialImpact || '',
            recommendedAction: a.recommendedAction || '',
          };
        });
        const maxCnt = Math.max(counts.hijau, counts.kuning, counts.merah, counts.abu_abu);
        return {
          dimensionId: dim.id,
          dimensionLabel: dim.label,
          statusCounts: counts,
          cells,
          agreementPct: round1((maxCnt / validCount) * 100),
        };
      });
      const sorted = [...matrixRows].sort((a, b) => b.agreementPct - a.agreementPct);
      return {
        ...base,
        groups: respondents,
        matrix: matrixRows,
        matrixRows,
        highestAgreementDimension: sorted[0] ? { label: sorted[0].dimensionLabel, agreementPct: sorted[0].agreementPct } : null,
        highestDivergenceDimension: sorted[sorted.length - 1]
          ? { label: sorted[sorted.length - 1].dimensionLabel, agreementPct: sorted[sorted.length - 1].agreementPct }
          : null,
        narrative: `Terkumpul diagnosis kesehatan proyek dari ${validCount} peserta (anonim). Fokus diskusi diarahkan pada kekuatan bukti dan kebutuhan informasi tambahan.`,
      };
    }

    case 'CORRECTIVE_ACTION_RULE': {
      const plans = submittedRows.map((r, idx) => {
        const rows = r.response_json?.rows || [];
        const priorityRows = rows.filter((x: any) => x.isPriority);
        return {
          respondentLabel: `Peserta #${idx + 1}`,
          priorityRows: priorityRows.length ? priorityRows : rows.slice(0, 3),
          allRows: rows,
        };
      });
      return {
        ...base,
        plans,
        narrative: `Terkumpul rencana tindakan korektif prioritas dari ${validCount} peserta (ditampilkan anonim).`,
      };
    }

    case 'DECISION_SIMULATOR_RULE': {
      const scenarioStats = (config.scenarios || []).map((sc: any) => {
        const st1 = sc.stages?.[0];
        const counts: Record<string, any> = {};
        for (const ch of st1?.choices || []) {
          counts[ch.choiceId] = { choiceId: ch.choiceId, label: ch.label, approachTag: ch.approachTag || '', count: 0 };
        }
        let completedBy = 0;
        for (const r of submittedRows) {
          const rec = r.response_json?.completedScenarios?.[sc.id];
          if (!rec?.path?.length) continue;
          completedBy++;
          const first = rec.path[0].choiceId;
          if (counts[first]) counts[first].count++;
        }
        const stage1Distribution = Object.values(counts).map((c: any) => ({
          ...c,
          percentage: completedBy > 0 ? round1((c.count / completedBy) * 100) : 0,
        }));
        return {
          scenarioId: sc.id,
          title: sc.title,
          category: sc.category || '',
          isSafeguarding: Boolean(sc.isSafeguarding),
          context: sc.context || '',
          initialInfo: sc.initialInfo || '',
          stage1Prompt: st1?.prompt || '',
          facilitatorNote: sc.facilitatorNote || '',
          completedBy,
          completedCount: completedBy,
          stage1Choices: stage1Distribution,
          stage1Distribution,
        };
      });
      return {
        ...base,
        scenarioStats,
        narrative: 'Pola pilihan tahap awal memperlihatkan kecenderungan respons peserta saat menghadapi sinyal peringatan dini.',
      };
    }

    case 'RISK_MATRIX_RULE': {
      const before: number[] = [];
      const after: number[] = [];
      for (const r of submittedRows) {
        for (const rk of r.computed_result_json?.risks || []) {
          before.push(Number(rk.scoreBefore));
          after.push(Number(rk.scoreAfter));
        }
      }
      return {
        ...base,
        totalRisksMapped: before.length,
        averageScoreBefore: round1(mean(before)),
        averageScoreAfter: round1(mean(after)),
        thresholds,
        narrative: `Dari ${before.length} risiko dipetakan, rata-rata skor berubah dari ${round1(mean(before))} menjadi ${round1(mean(after))} setelah mitigasi.`,
        limitation: thresholds.note,
      };
    }

    case 'ROLE_MATRIX_RULE': {
      const sits = config.situations || [];
      const summarize = (dist: Record<string, number>, total: number) => {
        if (!total) return { validCount: 0, dominantParty: null, hasTie: false, tiedParties: [], agreementRate: 0 };
        const entries = Object.entries(dist).sort((a, b) => b[1] - a[1]);
        const maxC = entries[0][1];
        const tied = entries.filter((e) => e[1] === maxC).map((e) => e[0]);
        return {
          validCount: total,
          dominantParty: tied.length > 1 ? null : entries[0][0],
          hasTie: tied.length > 1,
          tiedParties: tied.length > 1 ? tied : [],
          agreementRate: round1((maxC / total) * 100),
        };
      };
      const situationStats = sits.map((sit: any) => {
        const rDist: Record<string, number> = {};
        const aDist: Record<string, number> = {};
        let rTot = 0;
        let aTot = 0;
        let unclearA = 0;
        for (const r of submittedRows) {
          const rawEntry = r.response_json?.situations?.[sit.id];
          const entry = rawEntry?.current || rawEntry;
          if (entry?.executor) {
            rTot++;
            rDist[entry.executor] = (rDist[entry.executor] || 0) + 1;
          }
          const aVal = entry?.decider || entry?.accountable;
          if (aVal) {
            aTot++;
            aDist[aVal] = (aDist[aVal] || 0) + 1;
            if (aVal === 'Belum jelas') unclearA++;
          }
        }
        return {
          id: sit.id,
          title: sit.title,
          responsible: summarize(rDist, rTot),
          accountable: summarize(aDist, aTot),
          current: summarize(aDist, aTot),
          unclearPct: aTot > 0 ? round1((unclearA / aTot) * 100) : 0,
        };
      });
      return {
        ...base,
        situationStats,
        narrative: 'Perbandingan pilihan R (Responsible) dan A (Accountable) kelas memperlihatkan sejauh mana pemahaman tugas dan fungsi organisasi sudah selaras antar-PM.',
        limitation: 'Hasil merupakan pemetaan persepsi peserta terhadap RACI organisasi saat ini; penetapan kewenangan resmi mengacu pada SOP dan kebijakan Yayasan Penabulu.',
      };
    }

    case 'COMMITMENT_RULE': {
      const types = ['HENTIKAN', 'PERBAIKI', 'MULAI', 'DUKUNGAN'];
      const typeCounts = types.map((t) => {
        let cnt = 0;
        for (const r of submittedRows) {
          const list = r.response_json?.commitments || [];
          if (list.some((c: any) => c.commitmentType === t && c.actionDescription)) cnt++;
        }
        return { label: t, count: cnt, percentage: round1((cnt / validCount) * 100) };
      });
      const anonymousRows = submittedRows.map((r, idx) => {
        const list = Array.isArray(r.response_json?.commitments) ? r.response_json.commitments : [];
        const byType: Record<string, string> = {};
        for (const c of list) {
          if (c?.commitmentType && c?.actionDescription) {
            byType[c.commitmentType] = c.actionDescription;
          }
        }
        return {
          respondentLabel: `Peserta #${idx + 1}`,
          HENTIKAN: byType.HENTIKAN || '-',
          PERBAIKI: byType.PERBAIKI || '-',
          MULAI: byType.MULAI || '-',
          DUKUNGAN: byType.DUKUNGAN || '-',
        };
      });
      return {
        ...base,
        typeCounts,
        anonymousRows,
        narrative: `${validCount} peserta telah menyusun Komitmen Perbaikan 30 Hari. Tabel di bawah menampilkan rencana perubahan secara anonim sebagai bahan refleksi & inspirasi bersama.`,
      };
    }

    case 'TRAINING_EVALUATION_RULE': {
      const scoresSummary = (config.items || []).map((it: any) => {
        const vals = submittedRows.map((r) => Number(r.response_json?.scores?.[it.id])).filter((v) => !Number.isNaN(v));
        return { id: it.id, label: it.label, mean: round2(mean(vals)), median: round1(median(vals)) };
      });
      return {
        ...base,
        scoresSummary,
        narrative: 'Hasil evaluasi mengukur persepsi relevansi dan kebermanfaatan pelatihan bagi peserta.',
        limitation: 'Survei evaluasi dan penilaian mandiri tidak dapat disimpulkan tunggal sebagai bukti objektif peningkatan kompetensi.',
      };
    }

    default:
      return { ...base, narrative: `Terdapat ${validCount} jawaban valid.` };
  }
}

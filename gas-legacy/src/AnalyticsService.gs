/**
 * AnalyticsService.gs — Mesin analisis deterministik (tanpa AI) untuk seluruh 15 latihan RUANG PM.
 * Setiap analisis menyertakan definisi, formula, sumber data, jumlah respons valid,
 * hasil numerik, narasi reflektif, dan keterbatasan interpretasi.
 */

const AnalyticsService_ = {
  /**
   * Pembulatan tampilan maksimal 1 angka desimal (perhitungan internal tetap presisi penuh).
   */
  round1_: function(val) {
    return Math.round(Number(val) * 10) / 10;
  },

  round2_: function(val) {
    return Math.round(Number(val) * 100) / 100;
  },

  mean_: function(arr) {
    if (!arr || arr.length === 0) return 0;
    let s = 0;
    for (let i = 0; i < arr.length; i++) s += Number(arr[i]);
    return s / arr.length;
  },

  median_: function(arr) {
    if (!arr || arr.length === 0) return 0;
    const sorted = arr.map(Number).sort(function(a, b) { return a - b; });
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  },

  stdDev_: function(arr) {
    if (!arr || arr.length <= 1) return 0;
    const m = this.mean_(arr);
    let sq = 0;
    for (let i = 0; i < arr.length; i++) {
      const d = Number(arr[i]) - m;
      sq += d * d;
    }
    return Math.sqrt(sq / arr.length);
  },

  classifyRiskScore_: function(score, thresholds) {
    const t = thresholds || DatabaseService_.getSettingJson_('risk_thresholds_json', Config_.DEFAULT_RISK_THRESHOLDS);
    if (score <= (t.lowMax || 4)) return { code: 'rendah', label: 'Rendah' };
    if (score <= (t.mediumMax || 14)) return { code: 'sedang', label: 'Sedang' };
    return { code: 'tinggi', label: 'Tinggi' };
  },

  /**
   * Dispatch analisis individu/kelompok berdasarkan analysis_rule_id atau exercise_type.
   */
  computeIndividualAnalysis_: function(exercise, payload) {
    const config = DatabaseService_.parseJsonSafe_(exercise.configuration_json, {});
    const rule = exercise.analysis_rule_id || exercise.exercise_type;

    switch (rule) {
      case 'TIME_ALLOCATION_RULE':
        return this._analyzeTimeAllocationIndividual_(config, payload);
      case 'CAPACITY_RADAR_RULE':
        return this._analyzeCapacityIndividual_(config, payload);
      case 'LEARNING_EXPECTATIONS_RULE':
        return this._analyzeExpectationsIndividual_(payload);
      case 'ROLE_CLASSIFICATION_RULE':
        return this._analyzeClassificationIndividual_(config, payload);
      case 'DEPENDENCY_REFLECTION_RULE':
        return this._analyzeDependencyIndividual_(config, payload);
      case 'READINESS_CHECK_RULE':
        return this._analyzeReadinessIndividual_(config, payload);
      case 'MINIMUM_STANDARD_RULE':
        return {
          summary: 'Lembar kerja standar minimum kelompok telah tersimpan untuk dibahas bersama.',
          answeredFields: Object.keys(payload.answers || {}).length
        };
      case 'HEALTH_SIMULATOR_RULE':
        return this._analyzeHealthSimulatorIndividual_(config, payload);
      case 'CORRECTIVE_ACTION_RULE':
        return this._analyzeCorrectiveActionIndividual_(payload);
      case 'DECISION_SIMULATOR_RULE':
        return this._analyzeDecisionSimulatorIndividual_(config, payload);
      case 'RISK_MATRIX_RULE':
        return this._analyzeRiskMatrixIndividual_(payload);
      case 'ROLE_MATRIX_RULE':
        return this._analyzeRoleMatrixIndividual_(config, payload);
      case 'TRAINING_EVALUATION_RULE':
        return this._analyzeEvaluationIndividual_(config, payload);
      case 'COMMITMENT_RULE':
        return {
          totalCommitments: (payload.commitments || []).length,
          summary: 'Komitmen 30 hari Anda telah tersimpan dan dapat ditindaklanjuti kembali setelah pelatihan.'
        };
      default:
        return { summary: 'Jawaban Anda telah tersimpan.' };
    }
  },

  // =========================================================================
  // ANALISIS INDIVIDU
  // =========================================================================

  _analyzeTimeAllocationIndividual_: function(config, payload) {
    const v = payload.values; // 7 angka
    const catA = Number(v[0]) + Number(v[1]); // Pelaksanaan dan Administrasi
    const catB = Number(v[2]);                // Koordinasi Eksternal
    const catC = Number(v[3]) + Number(v[4]) + Number(v[5]) + Number(v[6]); // Fungsi Manajerial Lainnya

    let narrative = '';
    if (catA > catC) {
      narrative = 'Waktu Anda lebih banyak digunakan untuk pelaksanaan kegiatan dan administrasi dibandingkan fungsi manajerial lainnya. Apakah terdapat pekerjaan yang dapat didelegasikan atau proses organisasi yang dapat disederhanakan?';
    } else if (catC > catA) {
      narrative = 'Anda mengalokasikan lebih banyak waktu untuk fungsi manajerial lainnya dibandingkan pelaksanaan dan administrasi. Refleksikan apakah alokasi tersebut telah mendukung pengendalian proyek secara efektif.';
    } else {
      narrative = 'Alokasi waktu antara pelaksanaan, administrasi, dan fungsi manajerial lainnya relatif seimbang. Apakah pembagian tersebut sesuai dengan kebutuhan proyek Anda?';
    }

    const reflectionQuestions = [];
    if (Number(v[4]) === 0) {
      reflectionQuestions.push('Kapan Anda biasanya melakukan analisis terhadap kemajuan dan kesehatan proyek?');
    }
    if (Number(v[5]) === 0) {
      reflectionQuestions.push('Bagaimana Anda mengidentifikasi persoalan sebelum berkembang menjadi masalah yang lebih besar?');
    }
    reflectionQuestions.push('Dari tujuh aktivitas di atas, aktivitas mana yang paling menyita energi namun sebenarnya dapat dikerjakan dengan cara berbeda?');

    const categories = (config.categories || []).map(function(c, idx) {
      return { id: c.id, label: c.label, group: c.group, value: Number(v[idx]) };
    });

    return {
      definition: 'Pengelompokan alokasi waktu bulanan Manajer Proyek ke dalam 3 kelompok fungsi utama.',
      formula: 'A = (1+2), B = (3), C = (4+5+6+7), dengan A + B + C = 100%.',
      threeCategories: {
        A: { label: 'Pelaksanaan dan Administrasi', value: catA },
        B: { label: 'Koordinasi Eksternal', value: catB },
        C: { label: 'Fungsi Manajerial Lainnya', value: catC }
      },
      categories: categories,
      narrative: narrative,
      externalCoordinationNote: 'Koordinasi eksternal dengan donor dan mitra juga merupakan bagian penting dari fungsi manajemen proyek.',
      reflectionQuestions: reflectionQuestions,
      limitation: 'Hasil ini merupakan estimasi persepsi pribadi dalam satu bulan terakhir dan tidak menetapkan persentase ideal baku tanpa kebijakan resmi organisasi.'
    };
  },

  _analyzeCapacityIndividual_: function(config, payload) {
    const dims = config.dimensions || [];
    const scores = payload.scores || {};
    const items = [];
    const nums = [];
    let maxScore = -1;
    let minScore = 999;

    for (let i = 0; i < dims.length; i++) {
      const val = Number(scores[dims[i].id]);
      nums.push(val);
      if (val > maxScore) maxScore = val;
      if (val < minScore) minScore = val;
      items.push({ id: dims[i].id, label: dims[i].label, score: val });
    }

    const avg = this.round2_(this.mean_(nums));
    const highest = items.filter(function(x) { return x.score === maxScore; });
    const lowest = items.filter(function(x) { return x.score === minScore; });

    const prioDim = dims.find(function(d) { return d.id === payload.priorityDimension; });

    return {
      definition: 'Pemetaan persepsi kapasitas pribadi Manajer Proyek pada 8 dimensi (skala 1–5).',
      formula: 'Rata-rata = jumlah skor 8 dimensi / 8.',
      average: avg,
      dimensions: items,
      highestDimensions: highest,
      lowestDimensions: lowest,
      priorityArea: prioDim ? prioDim.label : (lowest[0] ? lowest[0].label : ''),
      narrative:
        'Rata-rata persepsi kapasitas Anda adalah ' + avg + ' dari 5. Dimensi yang paling Anda kuasai saat ini adalah ' +
        highest.map(function(x) { return x.label; }).join(', ') +
        ', sedangkan area yang dapat diprioritaskan untuk penguatan adalah ' +
        lowest.map(function(x) { return x.label; }).join(', ') + '.',
      reflectionQuestions: [
        'Pengalaman proyek nyata apa yang paling memengaruhi tingkat keyakinan Anda pada dimensi terendah?',
        'Dukungan apa (rekan sejawat, sistem organisasi, atau perangkat kerja) yang paling membantu memperkuat area prioritas Anda?'
      ],
      limitation: 'Hasil ini merupakan persepsi kapasitas mandiri untuk refleksi belajar, bukan pengukuran kompetensi objektif maupun penilaian kinerja formal.'
    };
  },

  _analyzeExpectationsIndividual_: function(payload) {
    return {
      category: payload.category || 'Lainnya',
      summary: 'Refleksi tantangan dan harapan belajar Anda telah dicatat. Ringkasan anonim akan digunakan fasilitator untuk memfokuskan diskusi.'
    };
  },

  _analyzeClassificationIndividual_: function(config, payload) {
    const sits = config.situations || [];
    const sels = payload.selections || {};
    const counts = {};
    const opts = config.options || [];
    for (let i = 0; i < opts.length; i++) counts[opts[i]] = 0;

    let directCount = 0;
    const details = [];
    for (let i = 0; i < sits.length; i++) {
      const s = sits[i];
      const chosen = sels[s.id];
      if (counts[chosen] !== undefined) counts[chosen]++;
      if (chosen === 'Kerjakan langsung') directCount++;
      details.push({
        id: s.id,
        title: s.title,
        chosen: chosen,
        recommendedApproach: s.recommendedApproach,
        explanation: s.explanation,
        acceptableAlternatives: s.acceptableAlternatives || [],
        authorityNote: s.authorityNote || ''
      });
    }

    return {
      counts: counts,
      totalSituations: sits.length,
      directWorkRatio: this.round1_((directCount / Math.max(sits.length, 1)) * 100),
      details: details,
      narrative:
        'Dari ' + sits.length + ' situasi, Anda memilih "Kerjakan langsung" pada ' + directCount + ' situasi. ' +
        'Perbedaan pilihan antarpeserta sering kali dipengaruhi skala proyek, ketersediaan staf pendukung, dan batas kewenangan organisasi.',
      limitation: 'Klasifikasi ini membuka ruang refleksi tentang delegasi dan kewenangan; tidak selalu hanya ada satu jawaban benar untuk setiap konteks proyek.'
    };
  },

  _analyzeDependencyIndividual_: function(config, payload) {
    const opt = (config.options || []).find(function(o) { return o.id === payload.choice; });
    return {
      choiceId: payload.choice,
      choiceLabel: opt ? opt.label : payload.choice,
      narrative: 'Refleksi ketergantungan proyek terhadap kehadiran PM telah tersimpan dan akan menjadi bahan diskusi bersama tentang sistem kerja dan delegasi tim.'
    };
  },

  _analyzeReadinessIndividual_: function(config, payload) {
    const dims = config.dimensions || [];
    const ratings = payload.ratings || {};

    let totalActual = 0;
    let totalRelevant = 0;
    const notAvailable = [];
    const inconsistent = [];
    const wellUsed = [];
    const notApplicable = [];
    const dimensionScores = [];

    for (let d = 0; d < dims.length; d++) {
      const dim = dims[d];
      let dActual = 0;
      let dRelevant = 0;
      for (let i = 0; i < dim.indicators.length; i++) {
        const ind = dim.indicators[i];
        const val = ratings[ind.id];
        if (val === 'NA') {
          notApplicable.push({ dimension: dim.label, label: ind.label });
          continue;
        }
        const num = Number(val);
        dActual += num;
        dRelevant++;
        totalActual += num;
        totalRelevant++;
        if (num === 0) notAvailable.push({ dimension: dim.label, label: ind.label });
        else if (num === 1) inconsistent.push({ dimension: dim.label, label: ind.label });
        else if (num === 2) wellUsed.push({ dimension: dim.label, label: ind.label });
      }
      dimensionScores.push({
        id: dim.id,
        label: dim.label,
        relevantCount: dRelevant,
        actualScore: dActual,
        maxScore: dRelevant * 2,
        percentage: dRelevant > 0 ? this.round1_((dActual / (dRelevant * 2)) * 100) : null
      });
    }

    if (totalRelevant === 0) {
      return {
        calculable: false,
        overallPercentage: null,
        totalRelevant: 0,
        totalNotApplicable: notApplicable.length,
        dimensionScores: dimensionScores,
        notAvailable: [],
        inconsistent: [],
        wellUsed: [],
        notApplicable: notApplicable,
        narrative: 'Seluruh indikator ditandai tidak relevan (N/A), sehingga skor kelengkapan instrumen tidak dapat dihitung.',
        limitation: 'Kelengkapan instrumen tidak otomatis berarti proyek sehat; instrumen perlu digunakan secara nyata dalam pengendalian.'
      };
    }

    const overallRaw = (totalActual / (totalRelevant * 2)) * 100;
    const overallPct = this.round1_(overallRaw);

    const priorityDims = dimensionScores
      .filter(function(d) { return d.percentage !== null; })
      .sort(function(a, b) { return a.percentage - b.percentage; })
      .slice(0, 3);

    return {
      calculable: true,
      definition: 'Persentase kelengkapan dan pemanfaatan instrumen pengelolaan proyek pada indikator yang relevan.',
      formula: 'Skor kelengkapan = total skor aktual / (jumlah indikator relevan × 2) × 100%. Indikator N/A dikeluarkan dari penyebut.',
      overallPercentage: overallPct,
      totalActualScore: totalActual,
      totalMaxScore: totalRelevant * 2,
      totalRelevant: totalRelevant,
      totalNotApplicable: notApplicable.length,
      dimensionScores: dimensionScores,
      notAvailable: notAvailable,
      inconsistent: inconsistent,
      wellUsed: wellUsed,
      notApplicable: notApplicable,
      priorityRecommendations: priorityDims.map(function(d) {
        return 'Perkuat instrumen pada dimensi ' + d.label + ' (kelengkapan saat ini ' + d.percentage + '%).';
      }),
      narrative:
        'Skor kelengkapan instrumen pada proyek Anda adalah ' + overallPct + '% (berdasarkan ' + totalRelevant + ' indikator relevan; ' +
        notApplicable.length + ' indikator N/A tidak dihitung). Terdapat ' + notAvailable.length +
        ' instrumen belum tersedia dan ' + inconsistent.length + ' instrumen tersedia namun belum digunakan secara konsisten.',
      limitation: 'Kelengkapan dokumen atau instrumen tidak sama dengan kesehatan proyek. Dokumen hanya berdampak apabila mutakhir dan dipakai mengambil keputusan.'
    };
  },

  _analyzeHealthSimulatorIndividual_: function(config, payload) {
    const assessments = payload.assessments || {};
    const dims = config.dimensions || [];
    const counts = { hijau: 0, kuning: 0, merah: 0, abu_abu: 0 };
    const redDims = [];
    const grayDims = [];

    for (let i = 0; i < dims.length; i++) {
      const d = dims[i];
      const a = assessments[d.id];
      if (!a) continue;
      if (counts[a.status] !== undefined) counts[a.status]++;
      if (a.status === 'merah') redDims.push(d.label);
      if (a.status === 'abu_abu') grayDims.push(d.label);
    }

    const fin = (config.caseData && config.caseData.financial) || {};
    const deviationRp = Number(fin.actualSpend || 0) - Number(fin.plannedSpend || 0);
    const deviationPctPoints = this.round1_(Number(fin.actualPct || 0) - Number(fin.plannedPct || 0));

    return {
      statusCounts: counts,
      redDimensions: redDims,
      insufficientDataDimensions: grayDims,
      financialDeviation: {
        rupiah: deviationRp,
        rupiahFormatted: (deviationRp >= 0 ? '+' : '') + SecurityService_.formatRupiah_(deviationRp),
        percentagePoints: deviationPctPoints
      },
      narrative:
        'Penilaian kelompok mencatat ' + counts.merah + ' dimensi Merah, ' + counts.kuning + ' Kuning, ' +
        counts.hijau + ' Hijau, dan ' + counts.abu_abu + ' Belum Cukup Data. ' +
        'Deviasi pengeluaran terhadap rencana periode berjalan sebesar ' +
        ((deviationRp >= 0 ? '+' : '') + SecurityService_.formatRupiah_(deviationRp)) +
        ' (' + (deviationPctPoints >= 0 ? '+' : '') + deviationPctPoints + ' poin persentase).',
      limitation: 'Status kesehatan tidak ditentukan secara otomatis dari angka persentase semata, melainkan memerlukan verifikasi bukti, kualitas keluaran, dan konteks proyek.'
    };
  },

  _analyzeCorrectiveActionIndividual_: function(payload) {
    const rows = payload.rows || [];
    const priorities = rows.filter(function(r) { return r.isPriority; });
    const needEscalation = rows.filter(function(r) {
      return r.escalation && r.escalation.toLowerCase() !== 'tidak' && r.escalation.toLowerCase() !== 'tidak ada';
    });
    return {
      totalActions: rows.length,
      priorityCount: priorities.length,
      escalationCount: needEscalation.length,
      priorityActions: priorities.map(function(p) { return p.action || p.issue; }),
      narrative:
        'Kelompok menyusun ' + rows.length + ' rencana tindakan korektif dengan ' + priorities.length + ' tindakan prioritas. ' +
        'Pastikan setiap tindakan terhubung langsung ke akar persoalan dan memperhatikan batas kewenangan persetujuan.'
    };
  },

  _analyzeDecisionSimulatorIndividual_: function(config, payload) {
    const scenarios = config.scenarios || [];
    const completed = payload.completedScenarios || {};
    const summaries = [];

    for (let i = 0; i < scenarios.length; i++) {
      const sc = scenarios[i];
      const rec = completed[sc.id];
      if (!rec) continue;
      const stageMap = {};
      for (let s = 0; s < (sc.stages || []).length; s++) {
        stageMap[sc.stages[s].stageId] = sc.stages[s];
      }
      const choicesTrail = (rec.path || []).map(function(step) {
        const st = stageMap[step.stageId];
        const ch = st ? (st.choices || []).find(function(c) { return c.choiceId === step.choiceId; }) : null;
        return {
          stageId: step.stageId,
          choiceId: step.choiceId,
          choiceLabel: ch ? ch.label : step.choiceId,
          approachTag: ch ? (ch.approachTag || '') : '',
          consequence: ch ? (ch.consequence || '') : ''
        };
      });
      summaries.push({
        scenarioId: sc.id,
        title: sc.title,
        isSafeguarding: Boolean(sc.isSafeguarding),
        stepsTaken: choicesTrail.length,
        trail: choicesTrail
      });
    }

    return {
      completedCount: summaries.length,
      totalScenarios: scenarios.length,
      summaries: summaries,
      narrative:
        'Anda telah menyelesaikan ' + summaries.length + ' dari ' + scenarios.length +
        ' skenario simulasi pengambilan keputusan bertahap. Perhatikan bagaimana keputusan pada tahap awal memengaruhi ruang gerak dan risiko pada tahap berikutnya.'
    };
  },

  _analyzeRiskMatrixIndividual_: function(payload) {
    const thresholds = DatabaseService_.getSettingJson_('risk_thresholds_json', Config_.DEFAULT_RISK_THRESHOLDS);
    const risks = payload.risks || [];
    const evaluated = [];

    for (let i = 0; i < risks.length; i++) {
      const r = risks[i];
      const scoreBefore = Number(r.probBefore) * Number(r.impactBefore);
      const scoreAfter = Number(r.probAfter) * Number(r.impactAfter);
      const delta = scoreAfter - scoreBefore;
      const catBefore = this.classifyRiskScore_(scoreBefore, thresholds);
      const catAfter = this.classifyRiskScore_(scoreAfter, thresholds);
      const increased = scoreAfter > scoreBefore;

      let changeText = 'Tetap (' + scoreBefore + ' → ' + scoreAfter + ')';
      if (delta < 0) changeText = 'Turun ' + Math.abs(delta) + ' poin (' + scoreBefore + ' → ' + scoreAfter + ')';
      if (delta > 0) changeText = 'Naik ' + delta + ' poin (' + scoreBefore + ' → ' + scoreAfter + ')';

      evaluated.push({
        id: r.id,
        description: r.description,
        probBefore: Number(r.probBefore),
        impactBefore: Number(r.impactBefore),
        scoreBefore: scoreBefore,
        categoryBefore: catBefore,
        probAfter: Number(r.probAfter),
        impactAfter: Number(r.impactAfter),
        scoreAfter: scoreAfter,
        categoryAfter: catAfter,
        delta: delta,
        changeText: changeText,
        categoryChanged: catBefore.code !== catAfter.code,
        increasedWarning: increased,
        increaseWarningMessage: increased
          ? 'Skor risiko setelah mitigasi meningkat. Hal ini tidak selalu keliru jika terdapat informasi baru atau risiko lanjutan — pastikan Anda menuliskan penjelasannya.'
          : '',
        escalationNotice: r.isEscalationMandatory
          ? 'Risiko terkait keselamatan, safeguarding, dugaan fraud, atau risiko berat lainnya tetap wajib mengikuti mekanisme eskalasi resmi organisasi terlepas dari skor matriks.'
          : ''
      });
    }

    return {
      definition: 'Penilaian matriks risiko 5×5 sebelum dan sesudah mitigasi.',
      formula: 'Skor risiko = Kemungkinan (1–5) × Dampak (1–5).',
      thresholds: thresholds,
      risks: evaluated,
      narrative:
        'Total ' + evaluated.length + ' risiko telah dianalisis ulang di backend. ' +
        'Perubahan skor dan kategori membantu menilai efektivitas rencana mitigasi.',
      limitation: thresholds.note || Config_.DEFAULT_RISK_THRESHOLDS.note
    };
  },

  _analyzeRoleMatrixIndividual_: function(config, payload) {
    const situations = payload.situations || {};
    const ids = Object.keys(situations);
    let unclearCurrent = 0;
    let shiftCount = 0;

    for (let i = 0; i < ids.length; i++) {
      const s = situations[ids[i]];
      if (s.current && s.current.decider === 'Belum jelas') unclearCurrent++;
      if (s.current && s.expected && s.current.decider && s.expected.decider && s.current.decider !== s.expected.decider) {
        shiftCount++;
      }
    }

    return {
      answeredSituations: ids.length,
      unclearCurrentCount: unclearCurrent,
      proposedShiftsCount: shiftCount,
      narrative:
        'Anda/kelompok memetakan ' + ids.length + ' situasi kewenangan. Terdapat ' + unclearCurrent +
        ' situasi dengan pemegang keputusan "Belum jelas" pada praktik saat ini dan ' + shiftCount +
        ' usulan pergeseran pemegang keputusan pada kondisi yang diharapkan.',
      limitation: 'Hasil merupakan pemetaan persepsi dan usulan peserta. Penetapan kewenangan resmi memerlukan validasi manajemen dan kebijakan organisasi.'
    };
  },

  _analyzeEvaluationIndividual_: function(config, payload) {
    const scores = payload.scores || {};
    const vals = Object.keys(scores).map(function(k) { return Number(scores[k]); });
    return {
      average: this.round2_(this.mean_(vals)),
      summary: 'Terima kasih atas masukan Anda. Evaluasi ini digunakan untuk meningkatkan kualitas penguatan kapasitas PM Penabulu berikutnya.'
    };
  },

  // =========================================================================
  // ANALISIS AGREGAT (FASILITATOR & PROYEKTOR)
  // =========================================================================

  _resolveMinAggregateResponses_: function() {
    if (DatabaseService_.getSetting_('min_aggregate_responses_migrated_v1', '') !== 'true') {
      const cur = DatabaseService_.getSetting_('min_aggregate_responses', '');
      if (!cur || String(cur) === '3') {
        DatabaseService_.setSetting_('min_aggregate_responses', '1', 'Jumlah minimal respons valid sebelum statistik agregat ditampilkan di proyektor.');
      }
      DatabaseService_.setSetting_('min_aggregate_responses_migrated_v1', 'true', 'Penanda migrasi default ambang agregat ke 1.');
    }
    const parsed = parseInt(DatabaseService_.getSetting_('min_aggregate_responses', String(Config_.LIMITS.DEFAULT_MIN_AGGREGATE_RESPONSES)), 10);
    return isNaN(parsed) || parsed < 1 ? 1 : parsed;
  },

  getAggregateResults_: function(batchId, exerciseId, options) {
    const opts = options || {};
    const minResp = this._resolveMinAggregateResponses_();
    const ver = DatabaseService_.getBatchCacheVersion_(batchId);
    const cacheKey = 'agg2_' + batchId + '_' + exerciseId + '_' + (opts.forProjector ? 'prj' : 'fsl') + '_' + minResp + '_' + ver;
    const cached = DatabaseService_.getCachedJson_(cacheKey);
    if (cached) return cached;

    const exercise = ExerciseService_.getExerciseById_(exerciseId);
    const config = DatabaseService_.parseJsonSafe_(exercise.configuration_json, {});

    // Hanya ambil respons valid (submitted), abaikan draft, isolasi ketat per batch_id
    const rawResponses = DatabaseService_.findRows_('RESPONSES', function(r) {
      return r.batch_id === batchId && r.exercise_id === exerciseId && r.response_status === 'submitted';
    });

    // Deduplikasi ekstra berdasarkan response_key (ambil yang updated_at terbaru bila ada anomali)
    const dedupMap = {};
    for (let i = 0; i < rawResponses.length; i++) {
      const r = rawResponses[i];
      const existing = dedupMap[r.response_key];
      if (!existing || String(r.updated_at) >= String(existing.updated_at)) {
        dedupMap[r.response_key] = r;
      }
    }
    const validRows = Object.keys(dedupMap).map(function(k) { return dedupMap[k]; });
    const validCount = validRows.length;

    const baseResult = {
      batchId: batchId,
      exerciseId: exerciseId,
      exerciseTitle: exercise.exercise_title,
      exerciseType: exercise.exercise_type,
      responseScope: exercise.response_scope,
      privacyLevel: exercise.privacy_level,
      validResponseCount: validCount,
      minAggregateResponses: minResp,
      belowThreshold: opts.forProjector && exercise.response_scope === 'individual' && validCount < minResp,
      computedAt: SecurityService_.nowIso_()
    };

    if (validCount === 0) {
      baseResult.empty = true;
      baseResult.message = 'Belum ada jawaban terkirim.';
      DatabaseService_.setCachedJson_(cacheKey, baseResult, 30);
      return baseResult;
    }

    if (baseResult.belowThreshold) {
      baseResult.hiddenForPrivacy = true;
      baseResult.message = 'Menunggu minimal ' + minResp + ' jawaban peserta untuk menampilkan statistik agregat pada layar bersama (saat ini: ' + validCount + ').';
      DatabaseService_.setCachedJson_(cacheKey, baseResult, 20);
      return baseResult;
    }

    const parsedList = validRows.map(function(r) {
      return {
        responseId: r.response_id,
        groupId: r.group_id,
        response: DatabaseService_.parseJsonSafe_(r.response_json, {}),
        computed: DatabaseService_.parseJsonSafe_(r.computed_result_json, {})
      };
    });

    const rule = exercise.analysis_rule_id || exercise.exercise_type;
    let detail = {};

    switch (rule) {
      case 'TIME_ALLOCATION_RULE':
        detail = this._aggregateTimeAllocation_(config, parsedList, minResp);
        break;
      case 'CAPACITY_RADAR_RULE':
        detail = this._aggregateCapacity_(config, parsedList);
        break;
      case 'LEARNING_EXPECTATIONS_RULE':
        detail = this._aggregateExpectations_(parsedList, opts.forProjector);
        break;
      case 'ROLE_CLASSIFICATION_RULE':
        detail = this._aggregateClassification_(config, parsedList);
        break;
      case 'DEPENDENCY_REFLECTION_RULE':
        detail = this._aggregateDependency_(config, parsedList, opts.forProjector);
        break;
      case 'READINESS_CHECK_RULE':
        detail = this._aggregateReadiness_(config, parsedList);
        break;
      case 'MINIMUM_STANDARD_RULE':
        detail = this._aggregateMinimumStandard_(batchId, config, parsedList);
        break;
      case 'HEALTH_SIMULATOR_RULE':
        detail = this._aggregateHealthSimulator_(batchId, config, parsedList);
        break;
      case 'CORRECTIVE_ACTION_RULE':
        detail = this._aggregateCorrectiveAction_(batchId, parsedList);
        break;
      case 'DECISION_SIMULATOR_RULE':
        detail = this._aggregateDecisionSimulator_(config, parsedList);
        break;
      case 'RISK_MATRIX_RULE':
        detail = this._aggregateRiskMatrix_(parsedList);
        break;
      case 'ROLE_MATRIX_RULE':
        detail = this._aggregateRoleMatrix_(batchId, config, parsedList);
        break;
      case 'TRAINING_EVALUATION_RULE':
        detail = this._aggregateEvaluation_(config, parsedList, opts.forProjector);
        break;
      case 'COMMITMENT_RULE':
        detail = this._aggregateCommitments_(batchId);
        break;
      default:
        detail = { narrative: 'Terdapat ' + validCount + ' jawaban valid.' };
    }

    const finalResult = Object.assign(baseResult, detail);
    DatabaseService_.setCachedJson_(cacheKey, finalResult, 30);
    return finalResult;
  },

  _aggregateTimeAllocation_: function(config, list, minResp) {
    const categories = config.categories || [];
    const n = list.length;
    const perCatSeries = categories.map(function() { return []; });
    const seriesA = [];
    const seriesB = [];
    const seriesC = [];

    for (let i = 0; i < n; i++) {
      const vals = (list[i].response && list[i].response.values) || [];
      if (vals.length !== 7) continue;
      for (let c = 0; c < 7; c++) perCatSeries[c].push(Number(vals[c]));
      seriesA.push(Number(vals[0]) + Number(vals[1]));
      seriesB.push(Number(vals[2]));
      seriesC.push(Number(vals[3]) + Number(vals[4]) + Number(vals[5]) + Number(vals[6]));
    }

    const meanA = this.mean_(seriesA);
    const meanB = this.mean_(seriesB);
    const meanC = this.mean_(seriesC);
    const dispA = this.round1_(meanA);
    const dispB = this.round1_(meanB);
    const dispC = this.round1_(meanC);
    const dispSum = this.round1_(dispA + dispB + dispC);

    const showMinMax = seriesA.length >= minResp;

    const categoryStats = categories.map(function(cat, idx) {
      const arr = perCatSeries[idx];
      const item = {
        id: cat.id,
        label: cat.label,
        group: cat.group,
        mean: AnalyticsService_.round1_(AnalyticsService_.mean_(arr)),
        median: AnalyticsService_.round1_(AnalyticsService_.median_(arr))
      };
      if (showMinMax && arr.length > 0) {
        item.min = Math.min.apply(null, arr);
        item.max = Math.max.apply(null, arr);
      }
      return item;
    });

    const threeCategories = {
      A: {
        label: 'Pelaksanaan dan Administrasi',
        mean: dispA,
        meanRaw: meanA,
        median: this.round1_(this.median_(seriesA)),
        min: showMinMax ? Math.min.apply(null, seriesA) : null,
        max: showMinMax ? Math.max.apply(null, seriesA) : null
      },
      B: {
        label: 'Koordinasi Eksternal',
        mean: dispB,
        meanRaw: meanB,
        median: this.round1_(this.median_(seriesB)),
        min: showMinMax ? Math.min.apply(null, seriesB) : null,
        max: showMinMax ? Math.max.apply(null, seriesB) : null
      },
      C: {
        label: 'Fungsi Manajerial Lainnya',
        mean: dispC,
        meanRaw: meanC,
        median: this.round1_(this.median_(seriesC)),
        min: showMinMax ? Math.min.apply(null, seriesC) : null,
        max: showMinMax ? Math.max.apply(null, seriesC) : null
      }
    };

    const narrative =
      'Rata-rata peserta mengalokasikan ' + dispA + '% waktunya untuk pelaksanaan dan administrasi, ' +
      dispB + '% untuk koordinasi eksternal, serta ' + dispC + '% untuk fungsi manajerial lainnya. ' +
      'Temuan ini dapat digunakan untuk mendiskusikan kebutuhan delegasi, kapasitas tim, dan efisiensi proses organisasi.';

    return {
      definition: 'Rata-rata dan median alokasi waktu kerja bulanan seluruh peserta valid.',
      formula: 'Rata-rata dihitung dari satu jawaban terbaru yang valid per peserta (tidak termasuk draf).',
      threeCategories: threeCategories,
      categoryStats: categoryStats,
      roundingNote: Math.abs(dispSum - 100) > 0.01
        ? 'Perbedaan kecil dari 100% pada tampilan berasal dari pembulatan satu angka desimal.'
        : '',
      narrative: narrative,
      limitation: 'Hasil mencerminkan pola persepsi agregat peserta dan tidak menetapkan persentase ideal baku organisasi.'
    };
  },

  _aggregateCapacity_: function(config, list) {
    const dims = config.dimensions || [];
    const dimStats = dims.map(function(d) {
      const vals = [];
      const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      for (let i = 0; i < list.length; i++) {
        const s = list[i].response && list[i].response.scores && list[i].response.scores[d.id];
        if (s !== undefined) {
          const n = Number(s);
          vals.push(n);
          if (dist[n] !== undefined) dist[n]++;
        }
      }
      return {
        id: d.id,
        label: d.label,
        mean: AnalyticsService_.round2_(AnalyticsService_.mean_(vals)),
        median: AnalyticsService_.round1_(AnalyticsService_.median_(vals)),
        stdDev: AnalyticsService_.round2_(AnalyticsService_.stdDev_(vals)),
        distribution: dist
      };
    });

    const sortedByMean = dimStats.slice().sort(function(a, b) { return a.mean - b.mean; });
    const sortedBySpread = dimStats.slice().sort(function(a, b) { return b.stdDev - a.stdDev; });

    return {
      definition: 'Rata-rata dan sebaran persepsi kapasitas mandiri peserta pada 8 dimensi (skala 1–5).',
      formula: 'Rata-rata per dimensi = total skor dimensi / jumlah peserta valid.',
      dimensionStats: dimStats,
      needsStrengthening: sortedByMean.slice(0, 3),
      mostDiverseAreas: sortedBySpread.slice(0, 3),
      narrative:
        'Area yang paling banyak membutuhkan penguatan berdasarkan persepsi peserta adalah ' +
        sortedByMean.slice(0, 2).map(function(d) { return d.label + ' (' + d.mean + '/5)'; }).join(' dan ') +
        '. Keberagaman kapasitas tertinggi terlihat pada ' +
        (sortedBySpread[0] ? sortedBySpread[0].label : '-') +
        ', yang membuka peluang pembelajaran antarpeserta.',
      limitation: 'Hasil ini menggambarkan persepsi kapasitas kelompok, bukan pengukuran kompetensi objektif dan tidak digunakan untuk memeringkat peserta.'
    };
  },

  _aggregateExpectations_: function(list, forProjector) {
    const catCounts = {};
    const anonymizedNotes = [];
    for (let i = 0; i < list.length; i++) {
      const r = list[i].response || {};
      const cat = r.category || 'Lainnya';
      catCounts[cat] = (catCounts[cat] || 0) + 1;
      // Di layar proyektor hanya tampilkan distribusi kategori (teks bebas tidak dibuka tanpa moderasi)
      if (!forProjector && r.answers) {
        anonymizedNotes.push({
          category: cat,
          challenge: r.answers.biggest_challenge || '',
          skillWanted: r.answers.skill_to_strengthen || '',
          systemIssue: r.answers.org_system_issue || ''
        });
      }
    }

    const categories = Object.keys(catCounts).map(function(k) {
      return { label: k, count: catCounts[k], percentage: AnalyticsService_.round1_((catCounts[k] / list.length) * 100) };
    }).sort(function(a, b) { return b.count - a.count; });

    return {
      categories: categories,
      reflections: forProjector ? [] : anonymizedNotes,
      narrative:
        categories.length > 0
          ? 'Tantangan yang paling sering diidentifikasi peserta berada pada kategori ' + categories[0].label + ' (' + categories[0].percentage + '%).'
          : 'Belum ada data kategori tantangan.',
      limitation: 'Teks refleksi individu tidak ditampilkan pada layar proyektor tanpa persetujuan dan moderasi untuk menjaga kerahasiaan peserta.'
    };
  },

  _aggregateClassification_: function(config, list) {
    const sits = config.situations || [];
    const options = config.options || [];
    const n = list.length;

    const situationStats = sits.map(function(s) {
      const dist = {};
      for (let o = 0; o < options.length; o++) dist[options[o]] = 0;
      for (let i = 0; i < n; i++) {
        const chosen = list[i].response && list[i].response.selections && list[i].response.selections[s.id];
        if (chosen && dist[chosen] !== undefined) dist[chosen]++;
      }
      let maxCount = 0;
      let topOption = '';
      const distPct = {};
      for (let o = 0; o < options.length; o++) {
        const opt = options[o];
        const c = dist[opt];
        distPct[opt] = AnalyticsService_.round1_((c / n) * 100);
        if (c > maxCount) {
          maxCount = c;
          topOption = opt;
        }
      }
      const agreementPct = AnalyticsService_.round1_((maxCount / n) * 100);
      return {
        id: s.id,
        title: s.title,
        distribution: dist,
        distributionPct: distPct,
        topOption: topOption,
        agreementPct: agreementPct,
        directWorkPct: distPct['Kerjakan langsung'] || 0,
        recommendedApproach: s.recommendedApproach,
        explanation: s.explanation,
        acceptableAlternatives: s.acceptableAlternatives || [],
        authorityNote: s.authorityNote || ''
      };
    });

    const mostDoneDirectly = situationStats.slice().sort(function(a, b) { return b.directWorkPct - a.directWorkPct; }).slice(0, 3);
    const highestDivergence = situationStats.slice().sort(function(a, b) { return a.agreementPct - b.agreementPct; }).slice(0, 3);

    return {
      options: options,
      situationStats: situationStats,
      mostDoneDirectly: mostDoneDirectly,
      highestDivergence: highestDivergence,
      discussionPrompts: [
        mostDoneDirectly[0]
          ? 'Mengapa situasi "' + mostDoneDirectly[0].title + '" masih banyak dipilih untuk dikerjakan langsung (' + mostDoneDirectly[0].directWorkPct + '%)?'
          : '',
        highestDivergence[0]
          ? 'Apa yang menyebabkan perbedaan pandangan terbesar pada situasi "' + highestDivergence[0].title + '" (kesepakatan ' + highestDivergence[0].agreementPct + '%)?'
          : ''
      ].filter(Boolean),
      narrative:
        'Perbedaan pandangan terbesar terlihat pada "' + (highestDivergence[0] ? highestDivergence[0].title : '-') +
        '". Diskusikan faktor kapasitas tim pendukung dan batas kewenangan organisasi yang memengaruhinya.'
    };
  },

  _aggregateDependency_: function(config, list, forProjector) {
    const options = config.options || [];
    const n = list.length;
    const stats = options.map(function(o) {
      const count = list.filter(function(x) { return x.response && x.response.choice === o.id; }).length;
      return {
        id: o.id,
        label: o.label,
        count: count,
        percentage: AnalyticsService_.round1_((count / n) * 100)
      };
    });
    return {
      options: stats,
      narrative: 'Distribusi ini membantu membuka diskusi mengenai ketergantungan proyek pada individu PM dibanding sistem tim dan dokumentasi kerja.',
      limitation: forProjector ? 'Alasan pribadi peserta tidak ditampilkan pada layar bersama.' : ''
    };
  },

  _aggregateReadiness_: function(config, list) {
    const dims = config.dimensions || [];
    const overallScores = [];
    const indicatorCounts = {};

    for (let d = 0; d < dims.length; d++) {
      for (let i = 0; i < dims[d].indicators.length; i++) {
        const ind = dims[d].indicators[i];
        indicatorCounts[ind.id] = {
          id: ind.id,
          dimension: dims[d].label,
          label: ind.label,
          c0: 0, c1: 0, c2: 0, cNA: 0
        };
      }
    }

    const dimAgg = dims.map(function(d) {
      return { id: d.id, label: d.label, scores: [] };
    });

    for (let i = 0; i < list.length; i++) {
      const comp = list[i].computed || {};
      if (comp.calculable && comp.overallPercentage !== null && comp.overallPercentage !== undefined) {
        overallScores.push(Number(comp.overallPercentage));
      }
      if (Array.isArray(comp.dimensionScores)) {
        for (let d = 0; d < comp.dimensionScores.length; d++) {
          if (comp.dimensionScores[d].percentage !== null) {
            dimAgg[d].scores.push(Number(comp.dimensionScores[d].percentage));
          }
        }
      }
      const ratings = (list[i].response && list[i].response.ratings) || {};
      const keys = Object.keys(indicatorCounts);
      for (let k = 0; k < keys.length; k++) {
        const id = keys[k];
        const v = ratings[id];
        if (v === 0) indicatorCounts[id].c0++;
        else if (v === 1) indicatorCounts[id].c1++;
        else if (v === 2) indicatorCounts[id].c2++;
        else if (v === 'NA') indicatorCounts[id].cNA++;
      }
    }

    const dimSummary = dimAgg.map(function(d) {
      return {
        id: d.id,
        label: d.label,
        meanPercentage: d.scores.length > 0 ? AnalyticsService_.round1_(AnalyticsService_.mean_(d.scores)) : null,
        validCount: d.scores.length
      };
    });

    const allInds = Object.keys(indicatorCounts).map(function(k) { return indicatorCounts[k]; });
    const topMissing = allInds.slice().sort(function(a, b) { return b.c0 - a.c0; }).slice(0, 5);
    const topInconsistent = allInds.slice().sort(function(a, b) { return b.c1 - a.c1; }).slice(0, 5);
    const topNA = allInds.slice().sort(function(a, b) { return b.cNA - a.cNA; }).slice(0, 3);

    const avgOverall = overallScores.length > 0 ? this.round1_(this.mean_(overallScores)) : null;

    return {
      definition: 'Rata-rata kelengkapan dan konsistensi pemanfaatan 24 instrumen proyek antarpeserta.',
      formula: 'Indikator N/A dikeluarkan dari penyebut setiap peserta sebelum dihitung rata-rata.',
      averageCompleteness: avgOverall,
      dimensionStats: dimSummary,
      mostMissingInstruments: topMissing,
      mostInconsistentInstruments: topInconsistent,
      mostVariedByProjectNA: topNA,
      narrative:
        (avgOverall !== null ? 'Rata-rata kelengkapan instrumen proyek peserta adalah ' + avgOverall + '%. ' : '') +
        (topMissing[0] && topMissing[0].c0 > 0 ? 'Instrumen yang paling sering belum tersedia: ' + topMissing[0].label + '. ' : '') +
        (topInconsistent[0] && topInconsistent[0].c1 > 0 ? 'Instrumen yang paling sering tersedia namun belum digunakan konsisten: ' + topInconsistent[0].label + '.' : ''),
      limitation: 'Perbedaan proporsi N/A menunjukkan variasi skala dan jenis proyek; kelengkapan instrumen tidak otomatis setara dengan kesehatan proyek.'
    };
  },

  _aggregateMinimumStandard_: function(batchId, config, list) {
    const groups = DatabaseService_.findRows_('GROUPS', function(g) { return g.batch_id === batchId; });
    const gMap = {};
    for (let i = 0; i < groups.length; i++) gMap[groups[i].group_id] = groups[i].group_name;

    const matrix = list.map(function(item) {
      return {
        groupId: item.groupId,
        groupName: gMap[item.groupId] || 'Kelompok',
        answers: (item.response && item.response.answers) || {}
      };
    });
    return {
      fields: config.fields || [],
      groupMatrix: matrix,
      narrative: 'Matriks usulan standar minimum dari ' + matrix.length + ' kelompok siap dibandingkan untuk menyepakati kebutuhan penguatan sistem proyek.'
    };
  },

  _aggregateHealthSimulator_: function(batchId, config, list) {
    const groups = DatabaseService_.findRows_('GROUPS', function(g) { return g.batch_id === batchId; });
    const gMap = {};
    for (let i = 0; i < groups.length; i++) gMap[groups[i].group_id] = groups[i].group_name;

    const dims = config.dimensions || [];
    const groupColumns = list.map(function(item) {
      return { groupId: item.groupId, groupName: gMap[item.groupId] || 'Kelompok' };
    });

    const rows = [];
    const neededInfoPool = [];
    const actionPool = [];

    for (let d = 0; d < dims.length; d++) {
      const dim = dims[d];
      const cells = [];
      const statusCounts = { hijau: 0, kuning: 0, merah: 0, abu_abu: 0 };

      for (let g = 0; g < list.length; g++) {
        const a = (list[g].response && list[g].response.assessments && list[g].response.assessments[dim.id]) || {};
        const st = a.status || 'abu_abu';
        if (statusCounts[st] !== undefined) statusCounts[st]++;
        cells.push({
          groupId: list[g].groupId,
          groupName: gMap[list[g].groupId] || 'Kelompok',
          status: st,
          evidence: a.evidence || '',
          neededInfo: a.neededInfo || '',
          potentialImpact: a.potentialImpact || '',
          recommendedAction: a.recommendedAction || ''
        });
        if (a.neededInfo) neededInfoPool.push({ dimension: dim.label, groupName: gMap[list[g].groupId] || 'Kelompok', text: a.neededInfo });
        if (a.recommendedAction) actionPool.push({ dimension: dim.label, groupName: gMap[list[g].groupId] || 'Kelompok', status: st, text: a.recommendedAction });
      }

      const maxCnt = Math.max(statusCounts.hijau, statusCounts.kuning, statusCounts.merah, statusCounts.abu_abu);
      const agreementPct = list.length > 0 ? this.round1_((maxCnt / list.length) * 100) : 0;

      rows.push({
        dimensionId: dim.id,
        dimensionLabel: dim.label,
        cells: cells,
        statusCounts: statusCounts,
        agreementPct: agreementPct
      });
    }

    const sortedAgreement = rows.slice().sort(function(a, b) { return b.agreementPct - a.agreementPct; });
    const highestAgreement = sortedAgreement[0] || null;
    const highestDivergence = sortedAgreement[sortedAgreement.length - 1] || null;

    return {
      groups: groupColumns,
      matrixRows: rows,
      highestAgreementDimension: highestAgreement ? { label: highestAgreement.dimensionLabel, agreementPct: highestAgreement.agreementPct } : null,
      highestDivergenceDimension: highestDivergence ? { label: highestDivergence.dimensionLabel, agreementPct: highestDivergence.agreementPct } : null,
      requestedInfoList: neededInfoPool,
      recommendedActionsList: actionPool,
      narrative:
        'Perbandingan ' + groupColumns.length + ' kelompok menunjukkan kesepakatan tertinggi pada dimensi ' +
        (highestAgreement ? highestAgreement.dimensionLabel + ' (' + highestAgreement.agreementPct + '%)' : '-') +
        ' dan perbedaan penilaian terbesar pada ' +
        (highestDivergence ? highestDivergence.dimensionLabel + ' (' + highestDivergence.agreementPct + '%)' : '-') +
        '. Fokus diskusi diarahkan pada kekuatan bukti dan kualitas argumen, bukan menentukan kelompok terbaik.'
    };
  },

  _aggregateCorrectiveAction_: function(batchId, list) {
    const groups = DatabaseService_.findRows_('GROUPS', function(g) { return g.batch_id === batchId; });
    const gMap = {};
    for (let i = 0; i < groups.length; i++) gMap[groups[i].group_id] = groups[i].group_name;

    const groupPlans = list.map(function(item) {
      const rows = (item.response && item.response.rows) || [];
      return {
        groupId: item.groupId,
        groupName: gMap[item.groupId] || 'Kelompok',
        totalRows: rows.length,
        priorities: rows.filter(function(r) { return r.isPriority; }),
        allRows: rows
      };
    });

    return {
      groupPlans: groupPlans,
      narrative: 'Terkumpul rencana tindakan korektif dari ' + groupPlans.length + ' kelompok untuk membandingkan ketajaman akar persoalan dan kebutuhan eskalasi.'
    };
  },

  _aggregateDecisionSimulator_: function(config, list) {
    const scenarios = config.scenarios || [];
    const stats = scenarios.map(function(sc) {
      const stage1Counts = {};
      let completedBy = 0;
      const stage1 = (sc.stages || [])[0];
      if (stage1 && stage1.choices) {
        for (let c = 0; c < stage1.choices.length; c++) {
          stage1Counts[stage1.choices[c].choiceId] = {
            choiceId: stage1.choices[c].choiceId,
            label: stage1.choices[c].label,
            approachTag: stage1.choices[c].approachTag || '',
            count: 0
          };
        }
      }
      for (let i = 0; i < list.length; i++) {
        const rec = list[i].response && list[i].response.completedScenarios && list[i].response.completedScenarios[sc.id];
        if (!rec || !Array.isArray(rec.path) || rec.path.length === 0) continue;
        completedBy++;
        const firstChoice = rec.path[0].choiceId;
        if (stage1Counts[firstChoice]) stage1Counts[firstChoice].count++;
      }
      return {
        scenarioId: sc.id,
        title: sc.title,
        isSafeguarding: Boolean(sc.isSafeguarding),
        completedBy: completedBy,
        stage1Choices: Object.keys(stage1Counts).map(function(k) {
          const item = stage1Counts[k];
          return Object.assign({}, item, {
            percentage: completedBy > 0 ? AnalyticsService_.round1_((item.count / completedBy) * 100) : 0
          });
        })
      };
    });

    return {
      scenarioStats: stats,
      narrative: 'Pola pilihan tahap awal memperlihatkan kecenderungan respon peserta saat menghadapi sinyal peringatan dini pada 6 skenario.'
    };
  },

  _aggregateRiskMatrix_: function(list) {
    const thresholds = DatabaseService_.getSettingJson_('risk_thresholds_json', Config_.DEFAULT_RISK_THRESHOLDS);
    const beforeScores = [];
    const afterScores = [];
    const catBeforeCounts = { rendah: 0, sedang: 0, tinggi: 0 };
    const catAfterCounts = { rendah: 0, sedang: 0, tinggi: 0 };
    const pointsBefore = [];
    const pointsAfter = [];
    let increasedCount = 0;

    for (let i = 0; i < list.length; i++) {
      const compRisks = (list[i].computed && list[i].computed.risks) || [];
      for (let r = 0; r < compRisks.length; r++) {
        const rk = compRisks[r];
        beforeScores.push(rk.scoreBefore);
        afterScores.push(rk.scoreAfter);
        if (rk.categoryBefore && catBeforeCounts[rk.categoryBefore.code] !== undefined) catBeforeCounts[rk.categoryBefore.code]++;
        if (rk.categoryAfter && catAfterCounts[rk.categoryAfter.code] !== undefined) catAfterCounts[rk.categoryAfter.code]++;
        if (rk.increasedWarning) increasedCount++;
        pointsBefore.push({ p: rk.probBefore, i: rk.impactBefore, score: rk.scoreBefore });
        pointsAfter.push({ p: rk.probAfter, i: rk.impactAfter, score: rk.scoreAfter });
      }
    }

    const avgBefore = this.round1_(this.mean_(beforeScores));
    const avgAfter = this.round1_(this.mean_(afterScores));
    const avgReduction = this.round1_(avgBefore - avgAfter);

    return {
      totalRisksMapped: beforeScores.length,
      averageScoreBefore: avgBefore,
      averageScoreAfter: avgAfter,
      averageReduction: avgReduction,
      categoryBeforeCounts: catBeforeCounts,
      categoryAfterCounts: catAfterCounts,
      pointsBefore: pointsBefore,
      pointsAfter: pointsAfter,
      increasedAfterMitigationCount: increasedCount,
      thresholds: thresholds,
      narrative:
        'Dari ' + beforeScores.length + ' risiko yang dipetakan, rata-rata skor berubah dari ' + avgBefore +
        ' menjadi ' + avgAfter + ' setelah mitigasi (perubahan rata-rata ' + (avgReduction >= 0 ? 'turun ' : 'naik ') + Math.abs(avgReduction) + ' poin).',
      limitation: thresholds.note || Config_.DEFAULT_RISK_THRESHOLDS.note
    };
  },

  _aggregateRoleMatrix_: function(batchId, config, list) {
    const situations = config.situations || [];
    const situationStats = [];

    for (let s = 0; s < situations.length; s++) {
      const sit = situations[s];
      const currDist = {};
      const expDist = {};
      let validCurr = 0;
      let validExp = 0;
      let unclearCurr = 0;
      let unclearExp = 0;

      for (let i = 0; i < list.length; i++) {
        const entry = list[i].response && list[i].response.situations && list[i].response.situations[sit.id];
        if (!entry) continue;
        if (entry.current && entry.current.decider) {
          validCurr++;
          currDist[entry.current.decider] = (currDist[entry.current.decider] || 0) + 1;
          if (entry.current.decider === 'Belum jelas') unclearCurr++;
        }
        if (entry.expected && entry.expected.decider) {
          validExp++;
          expDist[entry.expected.decider] = (expDist[entry.expected.decider] || 0) + 1;
          if (entry.expected.decider === 'Belum jelas') unclearExp++;
        }
      }

      const summarizeDist = function(dist, total) {
        if (total === 0) {
          return { validCount: 0, dominantParty: null, hasTie: false, agreementRate: 0, distribution: [] };
        }
        const entries = Object.keys(dist).map(function(p) {
          return { party: p, count: dist[p], percentage: AnalyticsService_.round1_((dist[p] / total) * 100) };
        }).sort(function(a, b) { return b.count - a.count; });
        const maxCount = entries[0].count;
        const tied = entries.filter(function(e) { return e.count === maxCount; });
        const hasTie = tied.length > 1;
        return {
          validCount: total,
          dominantParty: hasTie ? null : entries[0].party,
          tiedParties: hasTie ? tied.map(function(t) { return t.party; }) : [],
          hasTie: hasTie,
          tieNote: hasTie ? 'Belum ada pilihan dominan tunggal (hasil seri).' : '',
          agreementRate: AnalyticsService_.round1_((maxCount / total) * 100),
          distribution: entries
        };
      };

      const currSummary = summarizeDist(currDist, validCurr);
      const expSummary = summarizeDist(expDist, validExp);

      situationStats.push({
        id: sit.id,
        title: sit.title,
        current: currSummary,
        expected: expSummary,
        unclearCurrentPct: validCurr > 0 ? this.round1_((unclearCurr / validCurr) * 100) : 0,
        unclearExpectedPct: validExp > 0 ? this.round1_((unclearExp / validExp) * 100) : 0
      });
    }

    const answered = situationStats.filter(function(x) { return x.current.validCount > 0; });
    const highestDivergence = answered.slice().sort(function(a, b) {
      return a.current.agreementRate - b.current.agreementRate;
    }).slice(0, 3);
    const highestUnclear = answered.slice().sort(function(a, b) {
      return b.unclearCurrentPct - a.unclearCurrentPct;
    }).slice(0, 3);

    return {
      definition: 'Perbandingan pemegang keputusan utama antara Praktik Saat Ini dan Kondisi yang Diharapkan.',
      formula: 'Tingkat kesepakatan = jumlah kelompok memilih pihak terbanyak / jumlah kelompok dengan jawaban valid × 100%.',
      situationStats: situationStats,
      highestDivergence: highestDivergence,
      highestUnclear: highestUnclear,
      narrative:
        (highestUnclear[0] && highestUnclear[0].unclearCurrentPct > 0
          ? 'Ketidakjelasan kewenangan tertinggi saat ini muncul pada situasi "' + highestUnclear[0].title + '" (' + highestUnclear[0].unclearCurrentPct + '% Belum jelas). '
          : '') +
        (highestDivergence[0]
          ? 'Perbedaan pandangan terbesar terlihat pada "' + highestDivergence[0].title + '" (kesepakatan ' + highestDivergence[0].current.agreementRate + '%).'
          : ''),
      limitation: 'Hasil merupakan pemetaan persepsi dan usulan peserta. Penetapan kewenangan resmi memerlukan validasi manajemen dan kebijakan organisasi.'
    };
  },

  _aggregateEvaluation_: function(config, list, forProjector) {
    const items = config.items || [];
    const scoresSummary = items.map(function(it) {
      const vals = list
        .map(function(x) { return x.response && x.response.scores ? Number(x.response.scores[it.id]) : NaN; })
        .filter(function(v) { return !isNaN(v); });
      return {
        id: it.id,
        label: it.label,
        mean: AnalyticsService_.round2_(AnalyticsService_.mean_(vals)),
        median: AnalyticsService_.round1_(AnalyticsService_.median_(vals))
      };
    });

    const openFeedback = forProjector ? [] : list.map(function(x) {
      return (x.response && x.response.openAnswers) || {};
    });

    return {
      scoresSummary: scoresSummary,
      openFeedback: openFeedback,
      narrative: 'Hasil evaluasi ini mengukur persepsi relevansi dan kebermanfaatan pelatihan bagi peserta.',
      limitation: 'Survei evaluasi pelatihan dan penilaian mandiri tidak dapat disimpulkan secara tunggal sebagai bukti objektif peningkatan kompetensi kerja.'
    };
  },

  _aggregateCommitments_: function(batchId) {
    const rows = DatabaseService_.findRows_('COMMITMENTS', function(r) {
      return r.batch_id === batchId;
    });
    const byType = { HENTIKAN: 0, PERBAIKI: 0, MULAI: 0, DUKUNGAN: 0 };
    const byStatus = { belum_dimulai: 0, sedang_dilakukan: 0, selesai: 0, tertunda: 0, tidak_lagi_relevan: 0 };
    const uniqueParticipants = {};

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (byType[r.commitment_type] !== undefined) byType[r.commitment_type]++;
      const st = r.implementation_status || 'belum_dimulai';
      if (byStatus[st] !== undefined) byStatus[st]++;
      uniqueParticipants[r.participant_id] = true;
    }

    return {
      totalCommitments: rows.length,
      participantCount: Object.keys(uniqueParticipants).length,
      byType: byType,
      byStatus: byStatus,
      narrative:
        Object.keys(uniqueParticipants).length + ' peserta telah mencatat total ' + rows.length +
        ' komitmen perbaikan 30 hari.'
    };
  }
};

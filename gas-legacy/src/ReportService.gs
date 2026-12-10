/**
 * ReportService.gs — Pembuatan laporan pembelajaran individu (peserta sendiri),
 * laporan agregat organisasi (fasilitator), dan ekspor CSV aman terhadap formula injection.
 */

const ReportService_ = {
  /**
   * Laporan individu peserta (hanya dapat diakses oleh peserta pemiliknya sendiri).
   */
  generateParticipantReport_: function(session) {
    const batchId = session.batchId;
    const participantId = session.participantId;
    const ctx = ParticipantService_.getParticipantContext_(participantId, batchId);

    const exercises = DatabaseService_.getAllRows_('EXERCISES');
    const exMap = {};
    for (let i = 0; i < exercises.length; i++) exMap[exercises[i].exercise_id] = exercises[i];

    const groupId = ctx.participant.groupId || '';
    const responses = DatabaseService_.findRows_('RESPONSES', function(r) {
      if (r.batch_id !== batchId || r.response_status !== 'submitted') return false;
      if (r.response_scope === 'group') return groupId && r.group_id === groupId;
      return r.participant_id === participantId;
    });

    const byExercise = {};
    for (let i = 0; i < responses.length; i++) {
      const r = responses[i];
      byExercise[r.exercise_id] = {
        exerciseId: r.exercise_id,
        exerciseTitle: exMap[r.exercise_id] ? exMap[r.exercise_id].exercise_title : r.exercise_id,
        responseScope: r.response_scope,
        submittedAt: r.submitted_at,
        response: DatabaseService_.parseJsonSafe_(r.response_json, {}),
        analysis: DatabaseService_.parseJsonSafe_(r.computed_result_json, {})
      };
    }

    const commitments = ResponseService_.getOwnCommitments_(batchId, participantId);

    return {
      generatedAt: SecurityService_.nowIso_(),
      generatedAtFormatted: SecurityService_.formatDateId_(new Date()),
      appName: Config_.APP_NAME,
      tagline: Config_.TAGLINE,
      batch: ctx.batch,
      participant: {
        participantCode: ctx.participant.participantCode,
        displayName: ctx.participant.displayName || ctx.participant.participantCode,
        groupName: ctx.participant.groupName || '-'
      },
      progress: ctx.progress,
      sections: {
        timeAllocation: byExercise['TIME_ALLOCATION'] || null,
        capacityMap: byExercise['CAPACITY_SELF_ASSESSMENT'] || null,
        learningExpectations: byExercise['LEARNING_EXPECTATIONS'] || null,
        roleClassification: byExercise['PM_ROLE_CLASSIFICATION'] || null,
        dependencyReflection: byExercise['PM_DEPENDENCY_REFLECTION'] || null,
        readinessCheck: byExercise['PROJECT_READINESS_CHECK'] || null,
        groupMinimumStandard: byExercise['MINIMUM_PROJECT_STANDARD'] || null,
        groupHealthAssessment: byExercise['PROJECT_HEALTH_SIMULATOR'] || null,
        groupCorrectivePlan: byExercise['CORRECTIVE_ACTION_PLAN'] || null,
        decisionSimulator: byExercise['DECISION_SIMULATOR'] || null,
        riskMatrix: byExercise['RISK_MATRIX'] || null,
        roleMatrix: byExercise['ORGANISATIONAL_ROLE_MATRIX'] || null,
        trainingEvaluation: byExercise['TRAINING_EVALUATION'] || null
      },
      commitments: commitments,
      disclaimer:
        'Ringkasan ini merupakan dokumen refleksi pembelajaran individu dan bukan instrumen penilaian kinerja formal.'
    };
  },

  /**
   * Laporan agregat organisasi untuk fasilitator & pembelajaran Yayasan Penabulu.
   */
  generateTrainingReport_: function(batchId) {
    const batch = TrainingService_.getBatchById_(batchId);
    const participants = DatabaseService_.findRows_('PARTICIPANTS', function(p) {
      return p.batch_id === batchId && p.participant_status === 'active';
    });
    const groups = DatabaseService_.findRows_('GROUPS', function(g) {
      return g.batch_id === batchId;
    });
    const allSubmitted = DatabaseService_.findRows_('RESPONSES', function(r) {
      return r.batch_id === batchId && r.response_status === 'submitted';
    });

    const uniqueActiveParticipants = {};
    for (let i = 0; i < allSubmitted.length; i++) {
      if (allSubmitted[i].participant_id) uniqueActiveParticipants[allSubmitted[i].participant_id] = true;
    }

    const agg = function(exId) {
      try {
        return AnalyticsService_.getAggregateResults_(batchId, exId, { forProjector: false });
      } catch (e) {
        return { empty: true, exerciseId: exId };
      }
    };

    const timeAlloc = agg('TIME_ALLOCATION');
    const capacity = agg('CAPACITY_SELF_ASSESSMENT');
    const readiness = agg('PROJECT_READINESS_CHECK');
    const roleClass = agg('PM_ROLE_CLASSIFICATION');
    const healthSim = agg('PROJECT_HEALTH_SIMULATOR');
    const capPlan = agg('CORRECTIVE_ACTION_PLAN');
    const decisions = agg('DECISION_SIMULATOR');
    const riskMatrix = agg('RISK_MATRIX');
    const roleMatrix = agg('ORGANISATIONAL_ROLE_MATRIX');
    const evaluation = agg('TRAINING_EVALUATION');
    const commitments = agg('ACTION_COMMITMENT');
    const ideas = IdeaService_.getIdeaResults_(batchId, 'facilitator', null);

    // Narasi sintesis deterministik (tanpa klaim sebab-akibat berlebihan)
    const executiveFindings = [];
    if (!timeAlloc.empty && timeAlloc.threeCategories) {
      executiveFindings.push(timeAlloc.narrative);
    }
    if (!capacity.empty && capacity.narrative) {
      executiveFindings.push(capacity.narrative);
    }
    if (!readiness.empty && readiness.narrative) {
      executiveFindings.push(readiness.narrative);
    }
    if (!roleMatrix.empty && roleMatrix.narrative) {
      executiveFindings.push(roleMatrix.narrative);
    }
    if (ideas.topFiveIdeas && ideas.topFiveIdeas.length > 0) {
      executiveFindings.push(
        'Prioritas perbaikan organisasi dengan dukungan suara terbanyak dari peserta: "' +
        ideas.topFiveIdeas[0].ideaText + '" (' + ideas.topFiveIdeas[0].voteCount + ' suara).'
      );
    }

    return {
      generatedAt: SecurityService_.nowIso_(),
      generatedAtFormatted: SecurityService_.formatDateId_(new Date()),
      batch: {
        batchId: batch.batch_id,
        batchCode: batch.batch_code,
        batchName: batch.batch_name,
        trainingDate: batch.training_date,
        trainingDateFormatted: SecurityService_.formatDateId_(batch.training_date),
        mode: batch.mode || 'production',
        status: batch.status
      },
      participation: {
        totalParticipants: participants.length,
        participatingRespondents: Object.keys(uniqueActiveParticipants).length,
        participationRate: participants.length > 0
          ? AnalyticsService_.round1_((Object.keys(uniqueActiveParticipants).length / participants.length) * 100)
          : 0,
        groupCount: groups.length,
        totalSubmittedResponses: allSubmitted.length
      },
      executiveFindings: executiveFindings,
      methodologyNote:
        'Seluruh temuan pada laporan ini dihitung secara deterministik dari jawaban valid peserta/kelompok (tidak termasuk draf). ' +
        'Temuan survei dan penilaian mandiri menggambarkan persepsi peserta pada saat pelatihan, tidak menyimpulkan hubungan sebab-akibat secara tunggal, ' +
        'dan tidak menjadi bukti objektif peningkatan kompetensi maupun penetapan kebijakan resmi tanpa validasi manajemen Penabulu.',
      aggregates: {
        timeAllocation: timeAlloc,
        capacity: capacity,
        roleClassification: roleClass,
        readiness: readiness,
        healthSimulator: healthSim,
        correctiveAction: capPlan,
        decisionSimulator: decisions,
        riskMatrix: riskMatrix,
        roleMatrix: roleMatrix,
        ideas: {
          totalApprovedIdeas: ideas.totalApprovedIdeas,
          totalParticipantsEngaged: ideas.totalParticipantsEngaged,
          categoryDistribution: ideas.categoryDistribution,
          topFiveIdeas: ideas.topFiveIdeas,
          approvedIdeas: ideas.approvedIdeas
        },
        evaluation: evaluation,
        commitments: commitments
      }
    };
  },

  /**
   * Mengekspor data agregat dan hasil kelompok (tanpa data identitas pribadi) dalam format CSV aman.
   */
  exportTrainingDataCsv_: function(batchId, exportType) {
    const report = this.generateTrainingReport_(batchId);
    const csvCell = function(v) { return SecurityService_.sanitizeForCsv_(v); };
    const lines = [];

    const addRow = function(arr) {
      lines.push(arr.map(csvCell).join(','));
    };

    if (exportType === 'ideas') {
      addRow(['Kategori', 'Gagasan', 'Jumlah Suara', 'Jumlah Gabungan']);
      const list = (report.aggregates.ideas && report.aggregates.ideas.approvedIdeas) || [];
      for (let i = 0; i < list.length; i++) {
        addRow([list[i].category, list[i].ideaText, list[i].voteCount, list[i].mergedCount || 0]);
      }
      return {
        filename: 'RUANG_PM_Gagasan_' + report.batch.batchCode + '.csv',
        mimeType: 'text/csv;charset=utf-8;',
        content: '\uFEFF' + lines.join('\r\n')
      };
    }

    if (exportType === 'groups') {
      addRow(['Dimensi Kesehatan Proyek', 'Kelompok', 'Status', 'Bukti/Alasan', 'Informasi Dibutuhkan', 'Tindakan Disarankan']);
      const rows = (report.aggregates.healthSimulator && report.aggregates.healthSimulator.matrixRows) || [];
      for (let i = 0; i < rows.length; i++) {
        for (let c = 0; c < rows[i].cells.length; c++) {
          const cell = rows[i].cells[c];
          addRow([rows[i].dimensionLabel, cell.groupName, cell.status, cell.evidence, cell.neededInfo, cell.recommendedAction]);
        }
      }
      return {
        filename: 'RUANG_PM_Hasil_Kelompok_' + report.batch.batchCode + '.csv',
        mimeType: 'text/csv;charset=utf-8;',
        content: '\uFEFF' + lines.join('\r\n')
      };
    }

    // Default: ringkasan agregat lengkap
    addRow(['Bagian', 'Indikator / Dimensi', 'Nilai Utama', 'Keterangan / Catatan']);
    addRow(['Identitas', 'Nama Angkatan', report.batch.batchName, report.batch.batchCode + ' (' + report.batch.mode + ')']);
    addRow(['Identitas', 'Tanggal Pelatihan', report.batch.trainingDateFormatted, 'Status: ' + report.batch.status]);
    addRow(['Partisipasi', 'Jumlah Peserta', report.participation.totalParticipants, 'Kelompok: ' + report.participation.groupCount]);

    const ta = report.aggregates.timeAllocation;
    if (ta && !ta.empty && ta.threeCategories) {
      addRow(['Alokasi Waktu', ta.threeCategories.A.label, ta.threeCategories.A.mean + '%', 'Median: ' + ta.threeCategories.A.median + '%']);
      addRow(['Alokasi Waktu', ta.threeCategories.B.label, ta.threeCategories.B.mean + '%', 'Median: ' + ta.threeCategories.B.median + '%']);
      addRow(['Alokasi Waktu', ta.threeCategories.C.label, ta.threeCategories.C.mean + '%', 'Median: ' + ta.threeCategories.C.median + '%']);
    }

    const cap = report.aggregates.capacity;
    if (cap && !cap.empty && Array.isArray(cap.dimensionStats)) {
      for (let i = 0; i < cap.dimensionStats.length; i++) {
        const d = cap.dimensionStats[i];
        addRow(['Peta Kapasitas', d.label, d.mean + ' / 5', 'Median: ' + d.median + ', SD: ' + d.stdDev]);
      }
    }

    const rd = report.aggregates.readiness;
    if (rd && !rd.empty && Array.isArray(rd.dimensionStats)) {
      addRow(['Instrumen Proyek', 'Rata-rata Kelengkapan', (rd.averageCompleteness !== null ? rd.averageCompleteness + '%' : '-'), 'N/A dikeluarkan dari penyebut']);
      for (let i = 0; i < rd.dimensionStats.length; i++) {
        const d = rd.dimensionStats[i];
        addRow(['Instrumen Proyek', d.label, d.meanPercentage !== null ? d.meanPercentage + '%' : '-', 'N=' + d.validCount]);
      }
    }

    const topIdeas = (report.aggregates.ideas && report.aggregates.ideas.topFiveIdeas) || [];
    for (let i = 0; i < topIdeas.length; i++) {
      addRow(['Top Gagasan #' + (i + 1), topIdeas[i].category, topIdeas[i].voteCount + ' suara', topIdeas[i].ideaText]);
    }

    const ev = report.aggregates.evaluation;
    if (ev && !ev.empty && Array.isArray(ev.scoresSummary)) {
      for (let i = 0; i < ev.scoresSummary.length; i++) {
        addRow(['Evaluasi Pelatihan', ev.scoresSummary[i].label, ev.scoresSummary[i].mean + ' / 5', 'Median: ' + ev.scoresSummary[i].median]);
      }
    }

    return {
      filename: 'RUANG_PM_Laporan_Agregat_' + report.batch.batchCode + '.csv',
      mimeType: 'text/csv;charset=utf-8;',
      content: '\uFEFF' + lines.join('\r\n')
    };
  }
};

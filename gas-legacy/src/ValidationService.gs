/**
 * ValidationService.gs — Validasi ketat di sisi backend untuk seluruh 14 jenis komponen latihan
 * dan aturan integritas data RUANG PM.
 */

const ValidationService_ = {
  /**
   * Validasi payload jawaban sesuai konfigurasi latihan.
   * Mengembalikan payload yang telah dinormalisasi/disanitasi (tanpa mengubah makna jawaban).
   */
  validateExerciseResponse_: function(exercise, rawPayload, isDraft) {
    const type = exercise.exercise_type;
    const config = DatabaseService_.parseJsonSafe_(exercise.configuration_json, {});
    const payload = SecurityService_.sanitizeDeep_(rawPayload || {});

    if (isDraft) {
      return payload;
    }

    switch (type) {
      case 'percentage_allocation':
        return this._validatePercentageAllocation_(config, payload);
      case 'rating_scale':
        return this._validateRatingScale_(config, payload);
      case 'text_reflection':
        return this._validateTextReflection_(config, payload);
      case 'classification':
        return this._validateClassification_(config, payload);
      case 'single_choice':
        return this._validateSingleChoice_(config, payload);
      case 'multiple_choice':
        return this._validateMultipleChoice_(config, payload);
      case 'readiness_checklist':
        return this._validateReadinessChecklist_(config, payload);
      case 'case_simulation':
        return this._validateCaseSimulation_(config, payload);
      case 'dynamic_table':
        return this._validateDynamicTable_(config, payload);
      case 'branching_scenario':
        return this._validateBranchingScenario_(config, payload);
      case 'risk_matrix':
        return this._validateRiskMatrix_(config, payload);
      case 'role_matrix':
        return this._validateRoleMatrix_(config, payload);
      case 'commitment_form':
        return this._validateCommitmentForm_(config, payload);
      default:
        return payload;
    }
  },

  _validatePercentageAllocation_: function(config, payload) {
    const categories = config.categories || [];
    const values = payload.values;
    if (!Array.isArray(values) || values.length !== categories.length) {
      throw SecurityService_.createError_(
        'VALIDATION_ERROR',
        'Jumlah kategori alokasi waktu tidak sesuai (' + categories.length + ' kategori diperlukan).'
      );
    }
    const clean = [];
    let sum = 0;
    for (let i = 0; i < values.length; i++) {
      const n = Number(values[i]);
      if (isNaN(n) || !isFinite(n) || n < 0 || n > 100) {
        throw SecurityService_.createError_(
          'VALIDATION_ERROR',
          'Setiap alokasi persentase harus berupa angka antara 0% sampai 100%.'
        );
      }
      clean.push(n);
      sum += n;
    }
    // Tanpa normalisasi otomatis — harus tepat 100%
    if (Math.abs(sum - 100) > 0.0001) {
      const diff = 100 - sum;
      const msg = diff > 0
        ? 'Total alokasi waktu saat ini ' + sum + '%. Masih kurang ' + diff + '% agar tepat 100%.'
        : 'Total alokasi waktu saat ini ' + sum + '%. Kurangi ' + Math.abs(diff) + '% agar tepat 100%.';
      throw SecurityService_.createError_('TOTAL_NOT_100', msg);
    }
    return {
      values: clean,
      note: SecurityService_.sanitizeText_(payload.note || '', Config_.LIMITS.MAX_TEXT_MEDIUM)
    };
  },

  _validateRatingScale_: function(config, payload) {
    const items = config.dimensions || config.items || [];
    const scores = payload.scores || {};
    const minVal = config.min || 1;
    const maxVal = config.max || 5;
    const cleanScores = {};

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const raw = scores[item.id];
      const num = Number(raw);
      if (raw === undefined || raw === null || raw === '' || isNaN(num) || !Number.isInteger(num) || num < minVal || num > maxVal) {
        throw SecurityService_.createError_(
          'VALIDATION_ERROR',
          'Seluruh pernyataan wajib diisi dengan skala bulat ' + minVal + '–' + maxVal + ' (belum lengkap: ' + item.label + ').'
        );
      }
      cleanScores[item.id] = num;
    }

    const out = { scores: cleanScores };
    if (config.allowPrioritySelection) {
      out.priorityDimension = SecurityService_.sanitizeText_(payload.priorityDimension || '', 100);
    }
    if (config.openQuestions && Array.isArray(config.openQuestions)) {
      out.openAnswers = {};
      for (let i = 0; i < config.openQuestions.length; i++) {
        const q = config.openQuestions[i];
        const ans = SecurityService_.sanitizeText_((payload.openAnswers && payload.openAnswers[q.id]) || '', Config_.LIMITS.MAX_TEXT_LONG);
        if (q.required && !ans) {
          throw SecurityService_.createError_('VALIDATION_ERROR', 'Pertanyaan "' + q.label + '" wajib diisi.');
        }
        out.openAnswers[q.id] = ans;
      }
    }
    return out;
  },

  _validateTextReflection_: function(config, payload) {
    const fields = config.fields || [];
    const answers = payload.answers || {};
    const clean = {};
    for (let i = 0; i < fields.length; i++) {
      const f = fields[i];
      const val = SecurityService_.sanitizeText_(answers[f.id] || '', f.maxLength || Config_.LIMITS.MAX_TEXT_LONG);
      if (f.required && !val) {
        throw SecurityService_.createError_('VALIDATION_ERROR', 'Isian "' + f.label + '" wajib dilengkapi.');
      }
      clean[f.id] = val;
    }
    const out = { answers: clean };
    if (config.categoryOptions) {
      const cat = SecurityService_.sanitizeText_(payload.category || '', 100);
      if (config.categoryRequired && config.categoryOptions.indexOf(cat) === -1) {
        throw SecurityService_.createError_('VALIDATION_ERROR', 'Pilih kategori tantangan yang tersedia.');
      }
      out.category = cat;
    }
    return out;
  },

  _validateClassification_: function(config, payload) {
    const situations = config.situations || [];
    const options = config.options || [];
    const selections = payload.selections || {};
    const clean = {};

    for (let i = 0; i < situations.length; i++) {
      const sit = situations[i];
      const chosen = selections[sit.id];
      if (!chosen || options.indexOf(chosen) === -1) {
        throw SecurityService_.createError_(
          'VALIDATION_ERROR',
          'Seluruh situasi wajib diklasifikasikan (belum dipilih: situasi #' + (i + 1) + ').'
        );
      }
      clean[sit.id] = chosen;
    }
    return {
      selections: clean,
      notes: payload.notes || {}
    };
  },

  _validateSingleChoice_: function(config, payload) {
    const options = config.options || [];
    const choice = payload.choice;
    const validIds = options.map(function(o) { return typeof o === 'string' ? o : o.id; });
    if (!choice || validIds.indexOf(choice) === -1) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Pilih salah satu opsi yang tersedia.');
    }
    const reason = SecurityService_.sanitizeText_(payload.reason || '', Config_.LIMITS.MAX_TEXT_LONG);
    if (config.requireReason && !reason) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Alasan jawaban wajib diisi.');
    }
    return { choice: choice, reason: reason };
  },

  _validateMultipleChoice_: function(config, payload) {
    const options = config.options || [];
    const choices = Array.isArray(payload.choices) ? payload.choices : [];
    const validIds = options.map(function(o) { return typeof o === 'string' ? o : o.id; });
    const clean = choices.filter(function(c) { return validIds.indexOf(c) !== -1; });
    if (clean.length === 0) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Pilih minimal satu opsi.');
    }
    return { choices: clean, reason: SecurityService_.sanitizeText_(payload.reason || '', Config_.LIMITS.MAX_TEXT_LONG) };
  },

  _validateReadinessChecklist_: function(config, payload) {
    const dimensions = config.dimensions || [];
    const ratings = payload.ratings || {};
    const allowed = [0, 1, 2, 'NA'];
    const clean = {};

    for (let d = 0; d < dimensions.length; d++) {
      const inds = dimensions[d].indicators || [];
      for (let i = 0; i < inds.length; i++) {
        const ind = inds[i];
        const raw = ratings[ind.id];
        let val = raw;
        if (raw === '0' || raw === '1' || raw === '2') val = Number(raw);
        if (raw === 'N/A' || raw === 'na') val = 'NA';
        if (allowed.indexOf(val) === -1) {
          throw SecurityService_.createError_(
            'VALIDATION_ERROR',
            'Seluruh indikator wajib diisi dengan 0, 1, 2, atau N/A (belum diisi: ' + ind.label + ').'
          );
        }
        clean[ind.id] = val;
      }
    }
    return {
      ratings: clean,
      projectContext: SecurityService_.sanitizeText_(payload.projectContext || '', Config_.LIMITS.MAX_TEXT_MEDIUM)
    };
  },

  _validateCaseSimulation_: function(config, payload) {
    const dimensions = config.dimensions || [];
    const assessments = payload.assessments || {};
    const validStatuses = ['hijau', 'kuning', 'merah', 'abu_abu'];
    const clean = {};

    for (let i = 0; i < dimensions.length; i++) {
      const dim = dimensions[i];
      const item = assessments[dim.id] || {};
      if (validStatuses.indexOf(item.status) === -1) {
        throw SecurityService_.createError_(
          'VALIDATION_ERROR',
          'Pilih status kesehatan (Hijau, Kuning, Merah, atau Abu-abu) untuk dimensi "' + dim.label + '".'
        );
      }
      const evidence = SecurityService_.sanitizeText_(item.evidence || '', Config_.LIMITS.MAX_TEXT_LONG);
      const neededInfo = SecurityService_.sanitizeText_(item.neededInfo || '', Config_.LIMITS.MAX_TEXT_MEDIUM);
      const potentialImpact = SecurityService_.sanitizeText_(item.potentialImpact || '', Config_.LIMITS.MAX_TEXT_MEDIUM);
      const recommendedAction = SecurityService_.sanitizeText_(item.recommendedAction || '', Config_.LIMITS.MAX_TEXT_LONG);

      if (!evidence) {
        throw SecurityService_.createError_(
          'VALIDATION_ERROR',
          'Bukti atau alasan penilaian wajib diisi untuk dimensi "' + dim.label + '".'
        );
      }
      if (item.status === 'merah' && !recommendedAction) {
        throw SecurityService_.createError_(
          'VALIDATION_ERROR',
          'Dimensi "' + dim.label + '" berstatus Merah wajib menyertakan tindakan prioritas.'
        );
      }
      if (item.status === 'abu_abu' && !neededInfo) {
        throw SecurityService_.createError_(
          'VALIDATION_ERROR',
          'Dimensi "' + dim.label + '" berstatus Belum Cukup Data wajib menyebutkan informasi tambahan yang dibutuhkan.'
        );
      }

      clean[dim.id] = {
        status: item.status,
        evidence: evidence,
        neededInfo: neededInfo,
        potentialImpact: potentialImpact,
        recommendedAction: recommendedAction
      };
    }

    return { assessments: clean };
  },

  _validateDynamicTable_: function(config, payload) {
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    const minRows = config.minRows || 1;
    if (rows.length < minRows) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Tambahkan minimal ' + minRows + ' baris rencana tindakan.');
    }
    if (rows.length > Config_.LIMITS.MAX_CAP_ROWS) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Maksimal ' + Config_.LIMITS.MAX_CAP_ROWS + ' baris diperbolehkan.');
    }
    const cols = config.columns || [];
    const cleanRows = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i] || {};
      const cleanR = { id: r.id || ('row_' + (i + 1)), isPriority: Boolean(r.isPriority) };
      for (let c = 0; c < cols.length; c++) {
        const col = cols[c];
        const val = SecurityService_.sanitizeText_(r[col.id] || '', Config_.LIMITS.MAX_TEXT_MEDIUM);
        if (col.required && !val) {
          throw SecurityService_.createError_(
            'VALIDATION_ERROR',
            'Baris #' + (i + 1) + ': kolom "' + col.label + '" wajib diisi.'
          );
        }
        cleanR[col.id] = val;
      }
      cleanRows.push(cleanR);
    }

    if (config.requirePriorities) {
      const prioCount = cleanRows.filter(function(r) { return r.isPriority; }).length;
      if (prioCount === 0 || prioCount > config.requirePriorities) {
        throw SecurityService_.createError_(
          'VALIDATION_ERROR',
          'Pilih 1 hingga ' + config.requirePriorities + ' tindakan prioritas kelompok.'
        );
      }
    }

    return { rows: cleanRows };
  },

  _validateBranchingScenario_: function(config, payload) {
    const scenarios = config.scenarios || [];
    const scenarioMap = {};
    for (let i = 0; i < scenarios.length; i++) {
      scenarioMap[scenarios[i].id] = scenarios[i];
    }
    const completed = payload.completedScenarios || {};
    const ids = Object.keys(completed);
    if (ids.length === 0) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Selesaikan minimal satu skenario simulasi keputusan.');
    }
    const clean = {};
    for (let i = 0; i < ids.length; i++) {
      const sid = ids[i];
      const sc = scenarioMap[sid];
      if (!sc) continue;
      const entry = completed[sid] || {};
      const path = Array.isArray(entry.path) ? entry.path : [];
      if (path.length < 2) {
        throw SecurityService_.createError_(
          'VALIDATION_ERROR',
          'Skenario "' + sc.title + '" harus diselesaikan minimal 2 tahap keputusan.'
        );
      }
      clean[sid] = {
        path: path.map(function(step) {
          return {
            stageId: SecurityService_.sanitizeText_(step.stageId || '', 60),
            choiceId: SecurityService_.sanitizeText_(step.choiceId || '', 60)
          };
        }),
        reflection: SecurityService_.sanitizeText_(entry.reflection || '', Config_.LIMITS.MAX_TEXT_LONG)
      };
    }
    return { completedScenarios: clean };
  },

  _validateRiskMatrix_: function(config, payload) {
    const entries = Array.isArray(payload.risks) ? payload.risks : [payload];
    if (entries.length === 0) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Tambahkan minimal satu entri risiko.');
    }
    const cleanRisks = [];
    for (let i = 0; i < entries.length; i++) {
      const r = entries[i] || {};
      const desc = SecurityService_.sanitizeText_(r.description || '', Config_.LIMITS.MAX_TEXT_MEDIUM);
      const cause = SecurityService_.sanitizeText_(r.cause || '', Config_.LIMITS.MAX_TEXT_MEDIUM);
      const impactText = SecurityService_.sanitizeText_(r.impactDescription || '', Config_.LIMITS.MAX_TEXT_MEDIUM);
      const mitigation = SecurityService_.sanitizeText_(r.mitigation || '', Config_.LIMITS.MAX_TEXT_LONG);
      const owner = SecurityService_.sanitizeText_(r.owner || '', Config_.LIMITS.MAX_TEXT_SHORT);
      const earlyWarning = SecurityService_.sanitizeText_(r.earlyWarning || '', Config_.LIMITS.MAX_TEXT_MEDIUM);
      const increaseExplanation = SecurityService_.sanitizeText_(r.increaseExplanation || '', Config_.LIMITS.MAX_TEXT_MEDIUM);

      if (!desc || !mitigation) {
        throw SecurityService_.createError_('VALIDATION_ERROR', 'Deskripsi risiko dan rencana mitigasi wajib diisi.');
      }

      const p1 = Number(r.probBefore);
      const i1 = Number(r.impactBefore);
      const p2 = Number(r.probAfter);
      const i2 = Number(r.impactAfter);
      const nums = [p1, i1, p2, i2];
      for (let k = 0; k < nums.length; k++) {
        if (!Number.isInteger(nums[k]) || nums[k] < 1 || nums[k] > 5) {
          throw SecurityService_.createError_('VALIDATION_ERROR', 'Nilai kemungkinan dan dampak risiko harus bilangan bulat 1–5.');
        }
      }

      cleanRisks.push({
        id: r.id || ('risk_' + (i + 1)),
        description: desc,
        cause: cause,
        impactDescription: impactText,
        probBefore: p1,
        impactBefore: i1,
        mitigation: mitigation,
        probAfter: p2,
        impactAfter: i2,
        owner: owner,
        earlyWarning: earlyWarning,
        isEscalationMandatory: Boolean(r.isEscalationMandatory),
        increaseExplanation: increaseExplanation
      });
    }
    return { risks: cleanRisks };
  },

  _validateRoleMatrix_: function(config, payload) {
    const situations = config.situations || [];
    const allowedParties = DatabaseService_.getSettingJson_('org_parties_json', Config_.DEFAULT_ORG_PARTIES);
    const items = payload.situations || {};
    const clean = {};
    let answeredCount = 0;

    for (let i = 0; i < situations.length; i++) {
      const sit = situations[i];
      const entry = items[sit.id];
      if (!entry) continue;

      const cleanTab = function(tabObj) {
        const t = tabObj || {};
        const decider = SecurityService_.sanitizeText_(t.decider || '', 120);
        const executor = SecurityService_.sanitizeText_(t.executor || '', 120);
        const accountable = SecurityService_.sanitizeText_(t.accountable || '', 120);
        const consulted = Array.isArray(t.consulted)
          ? t.consulted.filter(function(p) { return allowedParties.indexOf(p) !== -1; })
          : [];
        const informed = Array.isArray(t.informed)
          ? t.informed.filter(function(p) { return allowedParties.indexOf(p) !== -1; })
          : [];
        const basis = SecurityService_.sanitizeText_(t.authorityBasis || '', Config_.LIMITS.MAX_TEXT_MEDIUM);

        if (decider && allowedParties.indexOf(decider) === -1) {
          throw SecurityService_.createError_('VALIDATION_ERROR', 'Pihak pemegang keputusan tidak valid pada situasi: ' + sit.title);
        }
        return {
          executor: executor,
          accountable: accountable,
          decider: decider,
          consulted: consulted,
          informed: informed,
          authorityBasis: basis
        };
      };

      const curr = cleanTab(entry.current);
      const exp = cleanTab(entry.expected);
      if (curr.decider || exp.decider) answeredCount++;

      clean[sit.id] = {
        current: curr,
        expected: exp,
        commonIssue: SecurityService_.sanitizeText_(entry.commonIssue || '', Config_.LIMITS.MAX_TEXT_MEDIUM),
        proposedChange: SecurityService_.sanitizeText_(entry.proposedChange || '', Config_.LIMITS.MAX_TEXT_MEDIUM)
      };
    }

    if (answeredCount === 0) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Isi minimal satu situasi pada Matriks Pembagian Peran.');
    }

    return { situations: clean };
  },

  _validateCommitmentForm_: function(config, payload) {
    const list = Array.isArray(payload.commitments) ? payload.commitments : [];
    const allowedTypes = ['HENTIKAN', 'PERBAIKI', 'MULAI', 'DUKUNGAN'];
    const clean = [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i] || {};
      if (allowedTypes.indexOf(c.commitmentType) === -1) continue;
      const desc = SecurityService_.sanitizeText_(c.actionDescription || '', Config_.LIMITS.MAX_TEXT_LONG);
      if (!desc) continue;
      clean.push({
        commitmentId: c.commitmentId || '',
        commitmentType: c.commitmentType,
        actionDescription: desc,
        deadline: SecurityService_.sanitizeText_(c.deadline || '', 60),
        successIndicator: SecurityService_.sanitizeText_(c.successIndicator || '', Config_.LIMITS.MAX_TEXT_MEDIUM),
        supportRequired: SecurityService_.sanitizeText_(c.supportRequired || '', Config_.LIMITS.MAX_TEXT_MEDIUM),
        implementationStatus: c.implementationStatus || 'belum_dimulai',
        followUpNote: SecurityService_.sanitizeText_(c.followUpNote || '', Config_.LIMITS.MAX_TEXT_LONG)
      });
    }
    if (clean.length === 0) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Isi minimal satu komitmen perbaikan 30 hari.');
    }
    return { commitments: clean };
  }
};

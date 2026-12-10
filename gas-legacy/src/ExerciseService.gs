/**
 * ExerciseService.gs — Pengambilan konfigurasi latihan dan kontrol visibilitas pembahasan
 * serta informasi bertahap (mis. tahap informasi studi kasus Sesi 3).
 */

const ExerciseService_ = {
  getExerciseById_: function(exerciseId) {
    const ex = DatabaseService_.findOne_('EXERCISES', function(e) {
      return e.exercise_id === exerciseId;
    });
    if (!ex) {
      throw SecurityService_.createError_('EXERCISE_NOT_FOUND', 'Latihan tidak ditemukan.');
    }
    return ex;
  },

  getExerciseControl_: function(batchId, sessionId, exerciseId) {
    const map = SessionService_.getControlMap_(batchId);
    const ctrl = map[sessionId + '::' + exerciseId];
    if (ctrl) return ctrl;
    const sessCtrl = map[sessionId + '::'];
    return {
      sessionId: sessionId,
      exerciseId: exerciseId,
      accessStatus: sessCtrl ? sessCtrl.accessStatus : 'locked',
      discussionVisible: false,
      aggregateVisible: false,
      timerEndAt: '',
      extraConfig: {}
    };
  },

  /**
   * Memformat konfigurasi latihan secara aman sesuai peran dan status visibilitas pembahasan.
   * Pembahasan dan catatan fasilitator disembunyikan dari peserta sampai fasilitator membukanya.
   */
  formatExerciseForClient_: function(exerciseRow, control, role) {
    const rawConfig = DatabaseService_.parseJsonSafe_(exerciseRow.configuration_json, {});
    const config = JSON.parse(JSON.stringify(rawConfig)); // deep clone

    // Dinamis: suntikkan daftar pihak organisasi & ambang risiko dari SETTINGS
    if (exerciseRow.exercise_type === 'role_matrix') {
      config.parties = DatabaseService_.getSettingJson_('org_parties_json', Config_.DEFAULT_ORG_PARTIES);
    }
    if (exerciseRow.exercise_type === 'risk_matrix') {
      config.thresholds = DatabaseService_.getSettingJson_('risk_thresholds_json', Config_.DEFAULT_RISK_THRESHOLDS);
    }

    const isFacilitator = role === 'facilitator';
    const showDiscussion = isFacilitator || Boolean(control.discussionVisible);

    if (!showDiscussion) {
      // Sembunyikan pembahasan pada latihan klasifikasi
      if (Array.isArray(config.situations)) {
        config.situations = config.situations.map(function(s) {
          const copy = Object.assign({}, s);
          delete copy.recommendedApproach;
          delete copy.explanation;
          delete copy.acceptableAlternatives;
          delete copy.authorityNote;
          return copy;
        });
      }
      delete config.facilitatorDiscussion;
    }

    // Sesi 3: saring informasi bertahap studi kasus sesuai yang sudah dibuka fasilitator
    if (exerciseRow.exercise_id === 'PROJECT_HEALTH_SIMULATOR' && config.progressiveUpdates && !isFacilitator) {
      const revealed = (control.extraConfig && Array.isArray(control.extraConfig.revealedStages))
        ? control.extraConfig.revealedStages
        : ['base'];
      config.progressiveUpdates = config.progressiveUpdates.filter(function(u) {
        return revealed.indexOf(u.stageId) !== -1;
      });
    }

    // Sesi 4: sembunyikan catatan fasilitator pada skenario dari peserta
    if (exerciseRow.exercise_type === 'branching_scenario' && Array.isArray(config.scenarios) && !isFacilitator) {
      config.scenarios = config.scenarios.map(function(sc) {
        const copy = Object.assign({}, sc);
        if (!showDiscussion) {
          delete copy.facilitatorNote;
        }
        return copy;
      });
    }

    return {
      exerciseId: exerciseRow.exercise_id,
      sessionId: exerciseRow.session_id,
      exerciseOrder: Number(exerciseRow.exercise_order),
      exerciseTitle: exerciseRow.exercise_title,
      exerciseType: exerciseRow.exercise_type,
      responseScope: exerciseRow.response_scope,
      instructions: exerciseRow.instructions,
      configuration: config,
      analysisRuleId: exerciseRow.analysis_rule_id,
      privacyLevel: exerciseRow.privacy_level,
      isRequired: DatabaseService_.toBool_(exerciseRow.is_required),
      contentVersion: exerciseRow.content_version,
      control: {
        accessStatus: control.accessStatus,
        discussionVisible: Boolean(control.discussionVisible),
        aggregateVisible: Boolean(control.aggregateVisible),
        timerEndAt: control.timerEndAt || '',
        extraConfig: control.extraConfig || {}
      },
      serverNow: SecurityService_.nowIso_()
    };
  },

  getExerciseState_: function(batchId, exerciseId, role) {
    const ex = this.getExerciseById_(exerciseId);
    const ctrl = this.getExerciseControl_(batchId, ex.session_id, ex.exercise_id);
    const responses = DatabaseService_.findRows_('RESPONSES', function(r) {
      return r.batch_id === batchId && r.exercise_id === exerciseId && r.response_status === 'submitted';
    });
    return {
      exerciseId: exerciseId,
      sessionId: ex.session_id,
      accessStatus: ctrl.accessStatus,
      discussionVisible: Boolean(ctrl.discussionVisible),
      aggregateVisible: Boolean(ctrl.aggregateVisible),
      timerEndAt: ctrl.timerEndAt || '',
      extraConfig: ctrl.extraConfig || {},
      submittedCount: responses.length,
      serverNow: SecurityService_.nowIso_()
    };
  }
};

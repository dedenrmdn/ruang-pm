/**
 * FacilitatorService.gs — Dashboard fasilitator, kendali sesi/latihan/pembahasan/agregat/timer,
 * pembukaan informasi bertahap Sesi 3, dan pembaruan pengaturan non-rahasia.
 */

const FacilitatorService_ = {
  getDashboard_: function(batchId) {
    const batch = TrainingService_.getBatchById_(batchId);
    const participants = DatabaseService_.findRows_('PARTICIPANTS', function(p) {
      return p.batch_id === batchId && p.participant_status === 'active';
    });
    const groups = DatabaseService_.findRows_('GROUPS', function(g) {
      return g.batch_id === batchId;
    });
    const responses = DatabaseService_.findRows_('RESPONSES', function(r) {
      return r.batch_id === batchId && r.response_status === 'submitted';
    });
    const sessions = SessionService_.getAvailableSessions_(batchId, null, true);
    const projector = ProjectorService_.getProjectorControl_(batchId);

    // Hitung jumlah respons unik per exercise
    const countByExercise = {};
    for (let i = 0; i < responses.length; i++) {
      const exId = responses[i].exercise_id;
      countByExercise[exId] = (countByExercise[exId] || 0) + 1;
    }

    // Identifikasi sesi & latihan aktif (terbuka terbaru)
    let activeSession = null;
    let activeExercise = null;
    for (let i = 0; i < sessions.length; i++) {
      const s = sessions[i];
      if (s.accessStatus === 'open') activeSession = s;
      for (let e = 0; e < s.exercises.length; e++) {
        const ex = s.exercises[e];
        ex.submittedCount = countByExercise[ex.exerciseId] || 0;
        const denom = ex.responseScope === 'group' ? groups.length : participants.length;
        ex.completionRate = denom > 0 ? AnalyticsService_.round1_((ex.submittedCount / denom) * 100) : 0;
        if (ex.accessStatus === 'open') activeExercise = ex;
      }
    }

    const ideas = IdeaService_.getIdeaResults_(batchId, 'facilitator', null);

    return {
      batch: {
        batchId: batch.batch_id,
        batchCode: batch.batch_code,
        batchName: batch.batch_name,
        trainingDate: batch.training_date,
        trainingDateFormatted: SecurityService_.formatDateId_(batch.training_date),
        status: batch.status,
        mode: batch.mode || 'production'
      },
      summary: {
        registeredParticipants: participants.length,
        joinedParticipants: participants.length,
        groupCount: groups.length,
        activeSessionId: activeSession ? activeSession.sessionId : '',
        activeSessionTitle: activeSession ? activeSession.sessionTitle : 'Belum ada sesi aktif',
        activeExerciseId: activeExercise ? activeExercise.exerciseId : '',
        activeExerciseTitle: activeExercise ? activeExercise.exerciseTitle : 'Belum ada latihan terbuka',
        activeExerciseCompletionRate: activeExercise ? activeExercise.completionRate : 0,
        totalSubmittedResponses: responses.length,
        pendingIdeasCount: (ideas.pendingIdeas || []).length,
        approvedIdeasCount: ideas.totalApprovedIdeas
      },
      sessions: sessions,
      projectorControl: projector,
      settings: this.getEditableSettings_(),
      serverNow: SecurityService_.nowIso_()
    };
  },

  /**
   * Memperbarui kendali sesi atau latihan (accessStatus, discussionVisible, aggregateVisible, timer, extraConfig).
   */
  updateSessionControl_: function(batchId, payload, actorId) {
    TrainingService_.getBatchById_(batchId);
    const p = payload || {};
    const sessionId = SecurityService_.sanitizeText_(p.sessionId || '', 40);
    const exerciseId = SecurityService_.sanitizeText_(p.exerciseId || '', 80);
    if (!sessionId) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'sessionId wajib disertakan.');
    }

    const validAccess = ['locked', 'open', 'closed'];
    const now = SecurityService_.nowIso_();

    const saved = DatabaseService_.upsertRow_(
      'SESSION_CONTROL',
      function(r) {
        return r.batch_id === batchId && r.session_id === sessionId && String(r.exercise_id || '') === exerciseId;
      },
      function(existing) {
        const prevExtra = existing ? DatabaseService_.parseJsonSafe_(existing.extra_config_json, {}) : {};
        const nextExtra = Object.assign({}, prevExtra, p.extraConfig || {});

        let nextTimerEnd = existing ? (existing.timer_end_at || '') : '';
        if (p.clearTimer) {
          nextTimerEnd = '';
        } else if (p.timerMinutes !== undefined && p.timerMinutes !== null && Number(p.timerMinutes) > 0) {
          const endMs = new Date().getTime() + (Number(p.timerMinutes) * 60 * 1000);
          nextTimerEnd = SecurityService_.nowIso_(new Date(endMs));
        } else if (p.timerEndAt !== undefined) {
          nextTimerEnd = p.timerEndAt || '';
        }

        const nextAccess = (p.accessStatus && validAccess.indexOf(p.accessStatus) !== -1)
          ? p.accessStatus
          : (existing ? existing.access_status : 'locked');

        return {
          batch_id: batchId,
          session_id: sessionId,
          exercise_id: exerciseId,
          access_status: nextAccess,
          discussion_visible: p.discussionVisible !== undefined
            ? Boolean(p.discussionVisible)
            : (existing ? DatabaseService_.toBool_(existing.discussion_visible) : false),
          aggregate_visible: p.aggregateVisible !== undefined
            ? Boolean(p.aggregateVisible)
            : (existing ? DatabaseService_.toBool_(existing.aggregate_visible) : false),
          timer_end_at: nextTimerEnd,
          updated_at: now,
          updated_by: actorId || 'fasilitator',
          extra_config_json: JSON.stringify(nextExtra)
        };
      }
    );

    DatabaseService_.bumpBatchCacheVersion_(batchId);
    DatabaseService_.logAudit_(batchId, 'facilitator', actorId, 'SESSION_CONTROL_UPDATED', exerciseId ? 'exercise' : 'session', exerciseId || sessionId, {
      accessStatus: saved.access_status,
      discussionVisible: saved.discussion_visible,
      aggregateVisible: saved.aggregate_visible,
      hasTimer: Boolean(saved.timer_end_at)
    });

    return {
      sessionId: saved.session_id,
      exerciseId: saved.exercise_id,
      accessStatus: saved.access_status,
      discussionVisible: DatabaseService_.toBool_(saved.discussion_visible),
      aggregateVisible: DatabaseService_.toBool_(saved.aggregate_visible),
      timerEndAt: saved.timer_end_at || '',
      extraConfig: DatabaseService_.parseJsonSafe_(saved.extra_config_json, {}),
      serverNow: now
    };
  },

  setActiveExercise_: function(batchId, sessionId, exerciseId, timerMinutes, actorId) {
    // Pastikan sesi juga terbuka
    this.updateSessionControl_(batchId, { sessionId: sessionId, exerciseId: '', accessStatus: 'open' }, actorId);
    const updated = this.updateSessionControl_(batchId, {
      sessionId: sessionId,
      exerciseId: exerciseId,
      accessStatus: 'open',
      timerMinutes: timerMinutes || 0
    }, actorId);
    return updated;
  },

  revealDiscussion_: function(batchId, sessionId, exerciseId, visible, actorId) {
    return this.updateSessionControl_(batchId, {
      sessionId: sessionId,
      exerciseId: exerciseId,
      discussionVisible: Boolean(visible)
    }, actorId);
  },

  getEditableSettings_: function() {
    return {
      minAggregateResponses: AnalyticsService_._resolveMinAggregateResponses_(),
      riskThresholds: DatabaseService_.getSettingJson_('risk_thresholds_json', Config_.DEFAULT_RISK_THRESHOLDS),
      orgParties: DatabaseService_.getSettingJson_('org_parties_json', Config_.DEFAULT_ORG_PARTIES),
      retentionPolicyNote: DatabaseService_.getSetting_('retention_policy_note', '')
    };
  },

  updateSettings_: function(payload, actorId) {
    const p = payload || {};
    if (p.minAggregateResponses !== undefined) {
      const m = parseInt(p.minAggregateResponses, 10);
      if (isNaN(m) || m < 1 || m > 20) {
        throw SecurityService_.createError_('VALIDATION_ERROR', 'Jumlah minimum respons agregat harus antara 1 sampai 20.');
      }
      DatabaseService_.setSetting_('min_aggregate_responses', String(m), 'Jumlah minimal respons sebelum statistik agregat ditampilkan.');
    }
    if (p.riskThresholds && typeof p.riskThresholds === 'object') {
      const lowMax = parseInt(p.riskThresholds.lowMax, 10);
      const mediumMax = parseInt(p.riskThresholds.mediumMax, 10);
      if (isNaN(lowMax) || isNaN(mediumMax) || lowMax < 1 || mediumMax <= lowMax || mediumMax >= 25) {
        throw SecurityService_.createError_('VALIDATION_ERROR', 'Ambang batas risiko tidak valid (pastikan 1 <= rendah < sedang < 25).');
      }
      DatabaseService_.setSetting_('risk_thresholds_json', {
        lowMax: lowMax,
        mediumMax: mediumMax,
        highMin: mediumMax + 1,
        note: Config_.DEFAULT_RISK_THRESHOLDS.note
      }, 'Ambang kategori risiko simulasi pembelajaran.');
    }
    if (Array.isArray(p.orgParties) && p.orgParties.length >= 2) {
      const cleaned = p.orgParties
        .map(function(x) { return SecurityService_.sanitizeText_(x, 80); })
        .filter(Boolean);
      if (cleaned.indexOf('Belum jelas') === -1) cleaned.push('Belum jelas');
      DatabaseService_.setSetting_('org_parties_json', cleaned, 'Daftar pihak organisasi pada Matriks Pembagian Peran Sesi 5.');
    }
    if (p.retentionPolicyNote !== undefined) {
      DatabaseService_.setSetting_('retention_policy_note', SecurityService_.sanitizeText_(p.retentionPolicyNote, 600), 'Catatan kebijakan retensi data.');
    }
    DatabaseService_.logAudit_('', 'facilitator', actorId, 'SETTINGS_UPDATED', 'settings', 'global', {
      keys: Object.keys(p)
    });
    return this.getEditableSettings_();
  }
};

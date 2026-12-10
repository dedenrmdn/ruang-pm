/**
 * SessionService.gs — Pengelolaan sesi pembelajaran, materi bertahap,
 * dan penggabungan status kendali sesi/latihan per angkatan.
 */

const SessionService_ = {
  getControlMap_: function(batchId) {
    const ver = DatabaseService_.getBatchCacheVersion_(batchId);
    const cacheKey = 'ctrl_' + batchId + '_' + ver;
    const cached = DatabaseService_.getCachedJson_(cacheKey);
    if (cached) return cached;

    const rows = DatabaseService_.findRows_('SESSION_CONTROL', function(r) {
      return r.batch_id === batchId;
    });
    const map = {};
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const key = r.session_id + '::' + (r.exercise_id || '');
      map[key] = {
        sessionId: r.session_id,
        exerciseId: r.exercise_id || '',
        accessStatus: r.access_status || 'locked',
        discussionVisible: DatabaseService_.toBool_(r.discussion_visible),
        aggregateVisible: DatabaseService_.toBool_(r.aggregate_visible),
        timerEndAt: r.timer_end_at || '',
        extraConfig: DatabaseService_.parseJsonSafe_(r.extra_config_json, {}),
        updatedAt: r.updated_at || ''
      };
    }
    DatabaseService_.setCachedJson_(cacheKey, map, 30);
    return map;
  },

  /**
   * Mengembalikan daftar seluruh sesi beserta status akses, progres peserta, dan ringkasan latihan.
   */
  getAvailableSessions_: function(batchId, participantId, includeFacilitatorNotes) {
    const sessions = DatabaseService_.findRows_('SESSIONS', function(s) {
      return DatabaseService_.toBool_(s.is_active);
    });
    sessions.sort(function(a, b) { return Number(a.session_order) - Number(b.session_order); });

    const materials = DatabaseService_.getAllRows_('MATERIALS');
    const exercises = DatabaseService_.getAllRows_('EXERCISES');
    const controlMap = this.getControlMap_(batchId);

    const progressMap = {};
    if (participantId) {
      const progRows = DatabaseService_.findRows_('PROGRESS', function(r) {
        return r.batch_id === batchId && r.participant_id === participantId;
      });
      for (let i = 0; i < progRows.length; i++) {
        progressMap[progRows[i].session_id] = progRows[i];
      }
    }

    return sessions.map(function(s) {
      const ctrl = controlMap[s.session_id + '::'] || {
        accessStatus: Number(s.session_order) === 0 ? 'open' : 'locked',
        discussionVisible: false,
        aggregateVisible: false,
        timerEndAt: ''
      };
      const sessMats = materials.filter(function(m) { return m.session_id === s.session_id; });
      const sessExs = exercises
        .filter(function(e) { return e.session_id === s.session_id; })
        .sort(function(a, b) { return Number(a.exercise_order) - Number(b.exercise_order); });

      const prog = progressMap[s.session_id];
      const pct = prog ? Number(prog.progress_percentage) : 0;

      let completionStatus = 'belum_dibuka';
      if (ctrl.accessStatus === 'locked') {
        completionStatus = 'belum_dibuka';
      } else if (pct >= 100) {
        completionStatus = 'selesai';
      } else if (pct > 0) {
        completionStatus = 'sedang_berlangsung';
      } else if (ctrl.accessStatus === 'closed') {
        completionStatus = 'belum_selesai';
      } else {
        completionStatus = 'dapat_diakses';
      }

      const objMeta = DatabaseService_.parseJsonSafe_(s.learning_objectives_json, {});

      const result = {
        sessionId: s.session_id,
        sessionOrder: Number(s.session_order),
        sessionTitle: s.session_title,
        description: s.description,
        materialDuration: Number(s.material_duration),
        practiceDuration: Number(s.practice_duration),
        totalDuration: Number(s.total_duration),
        sparkQuestion: objMeta.sparkQuestion || '',
        objectives: objMeta.objectives || [],
        discussionQuestions: objMeta.discussionQuestions || [],
        keyTakeaways: objMeta.keyTakeaways || [],
        workplaceApplication: objMeta.workplaceApplication || '',
        materialCount: sessMats.length,
        exerciseCount: sessExs.length,
        accessStatus: ctrl.accessStatus,
        completionStatus: completionStatus,
        progressPercentage: pct,
        exercises: sessExs.map(function(e) {
          const eCtrl = controlMap[s.session_id + '::' + e.exercise_id] || {
            accessStatus: ctrl.accessStatus,
            discussionVisible: false,
            aggregateVisible: false,
            timerEndAt: '',
            extraConfig: {}
          };
          return {
            exerciseId: e.exercise_id,
            exerciseOrder: Number(e.exercise_order),
            exerciseTitle: e.exercise_title,
            exerciseType: e.exercise_type,
            responseScope: e.response_scope,
            privacyLevel: e.privacy_level,
            isRequired: DatabaseService_.toBool_(e.is_required),
            accessStatus: eCtrl.accessStatus,
            discussionVisible: eCtrl.discussionVisible,
            aggregateVisible: eCtrl.aggregateVisible,
            timerEndAt: eCtrl.timerEndAt,
            extraConfig: eCtrl.extraConfig
          };
        })
      };

      if (includeFacilitatorNotes) {
        result.facilitatorNotes = DatabaseService_.parseJsonSafe_(s.facilitator_notes_json, {});
      }
      return result;
    });
  },

  /**
   * Mengambil konten materi bertahap + daftar latihan suatu sesi.
   */
  getSessionContent_: function(batchId, sessionId, role, participantId) {
    const sess = DatabaseService_.findOne_('SESSIONS', function(s) {
      return s.session_id === sessionId;
    });
    if (!sess) {
      throw SecurityService_.createError_('SESSION_NOT_FOUND', 'Sesi pembelajaran tidak ditemukan.');
    }

    const controlMap = this.getControlMap_(batchId);
    const sCtrl = controlMap[sessionId + '::'] || { accessStatus: 'locked' };
    if (role === 'participant' && sCtrl.accessStatus === 'locked') {
      throw SecurityService_.createError_(
        'SESSION_LOCKED',
        'Sesi ini belum dibuka oleh fasilitator. Tunggu arahan fasilitator untuk melanjutkan.'
      );
    }

    const materials = DatabaseService_.findRows_('MATERIALS', function(m) {
      return m.session_id === sessionId;
    }).sort(function(a, b) {
      return Number(a.material_order) - Number(b.material_order);
    }).map(function(m) {
      return {
        materialId: m.material_id,
        sessionId: m.session_id,
        materialOrder: Number(m.material_order),
        title: m.title,
        contentType: m.content_type,
        content: DatabaseService_.parseJsonSafe_(m.content_json, {}),
        isRequired: DatabaseService_.toBool_(m.is_required),
        contentVersion: m.content_version
      };
    });

    const exercises = DatabaseService_.findRows_('EXERCISES', function(e) {
      return e.session_id === sessionId;
    }).sort(function(a, b) {
      return Number(a.exercise_order) - Number(b.exercise_order);
    }).map(function(e) {
      const eCtrl = controlMap[sessionId + '::' + e.exercise_id] || {
        accessStatus: 'locked',
        discussionVisible: false,
        aggregateVisible: false,
        timerEndAt: '',
        extraConfig: {}
      };
      return ExerciseService_.formatExerciseForClient_(e, eCtrl, role);
    });

    const objMeta = DatabaseService_.parseJsonSafe_(sess.learning_objectives_json, {});

    const out = {
      sessionId: sess.session_id,
      sessionOrder: Number(sess.session_order),
      sessionTitle: sess.session_title,
      description: sess.description,
      materialDuration: Number(sess.material_duration),
      practiceDuration: Number(sess.practice_duration),
      totalDuration: Number(sess.total_duration),
      sparkQuestion: objMeta.sparkQuestion || '',
      objectives: objMeta.objectives || [],
      discussionQuestions: objMeta.discussionQuestions || [],
      keyTakeaways: objMeta.keyTakeaways || [],
      workplaceApplication: objMeta.workplaceApplication || '',
      accessStatus: sCtrl.accessStatus,
      materials: materials,
      exercises: exercises,
      serverNow: SecurityService_.nowIso_()
    };

    if (role === 'facilitator') {
      out.facilitatorNotes = DatabaseService_.parseJsonSafe_(sess.facilitator_notes_json, {});
    }

    return out;
  }
};

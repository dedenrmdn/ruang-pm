/**
 * ProjectorService.gs — Pengelolaan mode layar proyektor (tampilan layar penuh bersama,
 * bebas data identitas pribadi dan bebas teks sensitif tanpa moderasi).
 */

const ProjectorService_ = {
  ALLOWED_MODES: [
    'welcome',
    'session_title',
    'spark_question',
    'material',
    'exercise_instruction',
    'response_counter',
    'timer',
    'aggregate_result',
    'group_comparison',
    'idea_wall',
    'idea_voting',
    'session_summary'
  ],

  getProjectorControl_: function(batchId) {
    const row = DatabaseService_.findOne_('PROJECTOR_CONTROL', function(r) {
      return r.batch_id === batchId;
    });
    if (!row) {
      return {
        batchId: batchId,
        displayMode: 'welcome',
        selectedSessionId: 'SES_00',
        selectedExerciseId: '',
        selectedMaterialId: '',
        displayConfiguration: {},
        updatedAt: ''
      };
    }
    return {
      batchId: row.batch_id,
      displayMode: row.display_mode || 'welcome',
      selectedSessionId: row.selected_session_id || 'SES_00',
      selectedExerciseId: row.selected_exercise_id || '',
      selectedMaterialId: row.selected_material_id || '',
      displayConfiguration: DatabaseService_.parseJsonSafe_(row.display_configuration_json, {}),
      updatedAt: row.updated_at || ''
    };
  },

  updateProjectorControl_: function(batchId, payload, actorId) {
    TrainingService_.getBatchById_(batchId);
    const p = payload || {};
    const mode = this.ALLOWED_MODES.indexOf(p.displayMode) !== -1 ? p.displayMode : 'welcome';
    const now = SecurityService_.nowIso_();

    const saved = DatabaseService_.upsertRow_(
      'PROJECTOR_CONTROL',
      function(r) { return r.batch_id === batchId; },
      function(existing) {
        return {
          batch_id: batchId,
          display_mode: mode,
          selected_session_id: p.selectedSessionId !== undefined ? p.selectedSessionId : (existing ? existing.selected_session_id : 'SES_00'),
          selected_exercise_id: p.selectedExerciseId !== undefined ? p.selectedExerciseId : (existing ? existing.selected_exercise_id : ''),
          selected_material_id: p.selectedMaterialId !== undefined ? p.selectedMaterialId : (existing ? existing.selected_material_id : ''),
          display_configuration_json: JSON.stringify(p.displayConfiguration || (existing ? DatabaseService_.parseJsonSafe_(existing.display_configuration_json, {}) : {})),
          updated_at: now
        };
      }
    );

    DatabaseService_.bumpBatchCacheVersion_(batchId);
    DatabaseService_.logAudit_(batchId, 'facilitator', actorId, 'PROJECTOR_UPDATED', 'projector', batchId, {
      displayMode: mode,
      sessionId: saved.selected_session_id,
      exerciseId: saved.selected_exercise_id
    });

    return this.getProjectorControl_(batchId);
  },

  /**
   * Menyusun payload aman untuk layar proyektor berdasarkan kendali fasilitator.
   * Tidak pernah menyertakan nama/kode peserta, jawaban pribadi, atau gagasan belum disetujui.
   */
  getProjectorData_: function(batchId) {
    const batch = TrainingService_.getBatchById_(batchId);
    const ctrl = this.getProjectorControl_(batchId);
    const participants = DatabaseService_.findRows_('PARTICIPANTS', function(p) {
      return p.batch_id === batchId && p.participant_status === 'active';
    });
    const groups = DatabaseService_.findRows_('GROUPS', function(g) {
      return g.batch_id === batchId;
    });

    const sess = ctrl.selectedSessionId
      ? DatabaseService_.findOne_('SESSIONS', function(s) { return s.session_id === ctrl.selectedSessionId; })
      : null;
    const objMeta = sess ? DatabaseService_.parseJsonSafe_(sess.learning_objectives_json, {}) : {};

    let materialData = null;
    if (ctrl.selectedMaterialId) {
      const m = DatabaseService_.findOne_('MATERIALS', function(x) { return x.material_id === ctrl.selectedMaterialId; });
      if (m) {
        materialData = {
          materialId: m.material_id,
          title: m.title,
          contentType: m.content_type,
          content: DatabaseService_.parseJsonSafe_(m.content_json, {})
        };
      }
    }

    let exerciseInfo = null;
    let exerciseControl = null;
    let aggregateData = null;
    let submittedCount = 0;

    if (ctrl.selectedExerciseId) {
      const ex = DatabaseService_.findOne_('EXERCISES', function(e) { return e.exercise_id === ctrl.selectedExerciseId; });
      if (ex) {
        exerciseControl = ExerciseService_.getExerciseControl_(batchId, ex.session_id, ex.exercise_id);
        const submitted = DatabaseService_.findRows_('RESPONSES', function(r) {
          return r.batch_id === batchId && r.exercise_id === ex.exercise_id && r.response_status === 'submitted';
        });
        submittedCount = submitted.length;
        exerciseInfo = {
          exerciseId: ex.exercise_id,
          exerciseTitle: ex.exercise_title,
          exerciseType: ex.exercise_type,
          responseScope: ex.response_scope,
          instructions: ex.instructions,
          privacyLevel: ex.privacy_level
        };

        if ((ctrl.displayMode === 'aggregate_result' || ctrl.displayMode === 'group_comparison') && exerciseControl.aggregateVisible) {
          // Jangan tampilkan detail sensitif pribadi pada proyektor
          if (ex.privacy_level === 'private') {
            aggregateData = {
              hiddenForPrivacy: true,
              validResponseCount: submittedCount,
              message: 'Latihan ini bersifat refleksi pribadi. Hanya jumlah progres pengisian yang ditampilkan pada layar bersama.'
            };
          } else {
            aggregateData = AnalyticsService_.getAggregateResults_(batchId, ex.exercise_id, { forProjector: true });
          }
        }
      }
    }

    let ideaWallData = null;
    if (ctrl.displayMode === 'idea_wall' || ctrl.displayMode === 'idea_voting') {
      ideaWallData = IdeaService_.getIdeaResults_(batchId, 'projector', null);
    }

    return {
      batch: {
        batchId: batch.batch_id,
        batchCode: batch.batch_code,
        batchName: batch.batch_name,
        trainingDateFormatted: SecurityService_.formatDateId_(batch.training_date),
        mode: batch.mode || 'production'
      },
      stats: {
        participantCount: participants.length,
        groupCount: groups.length,
        submittedCount: submittedCount
      },
      control: ctrl,
      session: sess ? {
        sessionId: sess.session_id,
        sessionOrder: Number(sess.session_order),
        sessionTitle: sess.session_title,
        description: sess.description,
        totalDuration: Number(sess.total_duration),
        sparkQuestion: objMeta.sparkQuestion || '',
        objectives: objMeta.objectives || [],
        discussionQuestions: objMeta.discussionQuestions || [],
        keyTakeaways: objMeta.keyTakeaways || [],
        workplaceApplication: objMeta.workplaceApplication || ''
      } : null,
      material: materialData,
      exercise: exerciseInfo,
      exerciseControl: exerciseControl,
      aggregate: aggregateData,
      ideaWall: ideaWallData,
      serverNow: SecurityService_.nowIso_()
    };
  }
};

/**
 * ResponseService.gs — Penyimpanan draf, pengiriman jawaban valid (upsert anti-duplikasi),
 * penegakan hak akses individu/pencatat kelompok, perhitungan progres, dan komitmen 30 hari.
 */

const ResponseService_ = {
  buildResponseKey_: function(batchId, exerciseId, scope, participantId, groupId) {
    const ownerId = scope === 'group' ? groupId : participantId;
    return batchId + '::' + exerciseId + '::' + ownerId;
  },

  /**
   * Menyimpan draf atau mengirimkan jawaban resmi dengan validasi penuh & LockService upsert.
   */
  saveOrSubmitResponse_: function(session, exerciseId, rawPayload, isDraft) {
    const batchId = session.batchId;
    const participantId = session.participantId;

    const batch = TrainingService_.getBatchById_(batchId);
    if (batch.status !== 'active') {
      throw SecurityService_.createError_('BATCH_NOT_ACTIVE', 'Angkatan pelatihan sudah tidak menerima pengiriman baru.');
    }

    const exercise = ExerciseService_.getExerciseById_(exerciseId);
    const control = ExerciseService_.getExerciseControl_(batchId, exercise.session_id, exercise.exercise_id);

    if (control.accessStatus !== 'open') {
      const msg = control.accessStatus === 'closed'
        ? 'Pengisian latihan ini telah ditutup oleh fasilitator.'
        : 'Latihan ini belum dibuka oleh fasilitator.';
      throw SecurityService_.createError_('EXERCISE_CLOSED', msg);
    }

    // Periksa hak akses kelompok bila response_scope === 'group'
    let groupId = '';
    if (exercise.response_scope === 'group') {
      const participant = DatabaseService_.findOne_('PARTICIPANTS', function(p) {
        return p.participant_id === participantId && p.batch_id === batchId;
      });
      if (!participant || !participant.group_id) {
        throw SecurityService_.createError_(
          'NO_GROUP_ASSIGNED',
          'Anda belum ditempatkan pada kelompok. Minta fasilitator menempatkan Anda ke dalam kelompok.'
        );
      }
      const group = DatabaseService_.findOne_('GROUPS', function(g) {
        return g.group_id === participant.group_id && g.batch_id === batchId;
      });
      if (!group) {
        throw SecurityService_.createError_('GROUP_NOT_FOUND', 'Kelompok Anda tidak ditemukan.');
      }
      if (group.recorder_participant_id !== participantId) {
        throw SecurityService_.createError_(
          'RECORDER_ONLY',
          'Hanya pencatat kelompok yang ditunjuk fasilitator yang dapat mengirim atau memperbarui jawaban resmi kelompok.'
        );
      }
      groupId = group.group_id;
    }

    // Validasi & sanitasi di backend
    const cleanPayload = ValidationService_.validateExerciseResponse_(exercise, rawPayload, Boolean(isDraft));

    // Hitung analisis individu/kelompok secara deterministik (bila submit)
    let computed = {};
    if (!isDraft) {
      computed = AnalyticsService_.computeIndividualAnalysis_(exercise, cleanPayload);
    }

    const responseKey = this.buildResponseKey_(batchId, exerciseId, exercise.response_scope, participantId, groupId);
    const now = SecurityService_.nowIso_();

    const saved = DatabaseService_.upsertRow_(
      'RESPONSES',
      function(r) { return r.response_key === responseKey; },
      function(existing) {
        const prevRev = existing ? Number(existing.revision_number || 0) : 0;
        const nextRev = isDraft ? prevRev : (prevRev + 1);
        const nextStatus = isDraft
          ? (existing && existing.response_status === 'submitted' ? 'submitted' : 'draft')
          : 'submitted';
        return {
          response_id: existing ? existing.response_id : Utilities.getUuid(),
          batch_id: batchId,
          session_id: exercise.session_id,
          exercise_id: exercise.exercise_id,
          participant_id: participantId,
          group_id: groupId,
          response_scope: exercise.response_scope,
          response_key: responseKey,
          response_json: JSON.stringify(cleanPayload),
          computed_result_json: JSON.stringify(isDraft && existing && existing.computed_result_json
            ? DatabaseService_.parseJsonSafe_(existing.computed_result_json, {})
            : computed),
          response_status: nextStatus,
          content_version: exercise.content_version || Config_.CONTENT_VERSION,
          revision_number: nextRev,
          created_at: existing ? existing.created_at : now,
          updated_at: now,
          submitted_at: isDraft ? (existing ? existing.submitted_at : '') : now
        };
      }
    );

    // Sinkronisasi khusus untuk komitmen 30 hari ke sheet COMMITMENTS
    if (!isDraft && exercise.exercise_id === 'ACTION_COMMITMENT' && Array.isArray(cleanPayload.commitments)) {
      this.syncCommitments_(batchId, participantId, cleanPayload.commitments);
    }

    // Perbarui progres peserta jika sudah dikirim
    if (!isDraft) {
      if (exercise.response_scope === 'group' && groupId) {
        const members = DatabaseService_.findRows_('PARTICIPANTS', function(m) {
          return m.batch_id === batchId && m.group_id === groupId && m.participant_status === 'active';
        });
        for (let i = 0; i < members.length; i++) {
          this.recalculateSessionProgress_(batchId, members[i].participant_id, exercise.session_id);
        }
      } else {
        this.recalculateSessionProgress_(batchId, participantId, exercise.session_id);
      }
      DatabaseService_.bumpBatchCacheVersion_(batchId);
    }

    return {
      responseId: saved.response_id,
      exerciseId: saved.exercise_id,
      responseStatus: saved.response_status,
      revisionNumber: Number(saved.revision_number),
      updatedAt: saved.updated_at,
      submittedAt: saved.submitted_at,
      response: cleanPayload,
      analysis: isDraft ? null : computed
    };
  },

  /**
   * Mengambil jawaban milik peserta sendiri (atau kelompok peserta untuk latihan kelompok).
   */
  getOwnResponse_: function(session, exerciseId) {
    const batchId = session.batchId;
    const participantId = session.participantId;
    const exercise = ExerciseService_.getExerciseById_(exerciseId);

    let groupId = '';
    if (exercise.response_scope === 'group') {
      const p = DatabaseService_.findOne_('PARTICIPANTS', function(r) {
        return r.participant_id === participantId && r.batch_id === batchId;
      });
      groupId = p ? (p.group_id || '') : '';
      if (!groupId) return null;
    }

    const key = this.buildResponseKey_(batchId, exerciseId, exercise.response_scope, participantId, groupId);
    const row = DatabaseService_.findOne_('RESPONSES', function(r) {
      return r.response_key === key;
    });

    if (!row) return null;

    return {
      responseId: row.response_id,
      exerciseId: row.exercise_id,
      responseScope: row.response_scope,
      responseStatus: row.response_status,
      revisionNumber: Number(row.revision_number || 0),
      response: DatabaseService_.parseJsonSafe_(row.response_json, {}),
      analysis: DatabaseService_.parseJsonSafe_(row.computed_result_json, null),
      updatedAt: row.updated_at,
      submittedAt: row.submitted_at
    };
  },

  /**
   * Memperbarui progres belajar peserta berdasarkan aktivitas wajib pada suatu sesi.
   */
  recalculateSessionProgress_: function(batchId, participantId, sessionId) {
    const requiredExercises = DatabaseService_.findRows_('EXERCISES', function(e) {
      return e.session_id === sessionId && DatabaseService_.toBool_(e.is_required);
    });

    const participant = DatabaseService_.findOne_('PARTICIPANTS', function(p) {
      return p.participant_id === participantId && p.batch_id === batchId;
    });
    const groupId = participant ? (participant.group_id || '') : '';

    const submittedRows = DatabaseService_.findRows_('RESPONSES', function(r) {
      if (r.batch_id !== batchId || r.session_id !== sessionId || r.response_status !== 'submitted') return false;
      if (r.response_scope === 'group') return groupId && r.group_id === groupId;
      return r.participant_id === participantId;
    });

    const completedSet = {};
    for (let i = 0; i < submittedRows.length; i++) {
      completedSet[submittedRows[i].exercise_id] = true;
    }

    // Dinding gagasan (Sesi 5): dianggap selesai bila peserta mengirim gagasan atau memberikan suara
    if (sessionId === 'SES_05') {
      const hasIdea = DatabaseService_.findOne_('IDEAS', function(id) {
        return id.batch_id === batchId && id.participant_id === participantId;
      });
      const hasVote = DatabaseService_.findOne_('VOTES', function(v) {
        return v.batch_id === batchId && v.participant_id === participantId && v.vote_status === 'active';
      });
      if (hasIdea || hasVote) {
        completedSet['ORGANISATIONAL_IDEA_WALL'] = true;
      }
    }

    const totalReq = requiredExercises.length;
    let doneCount = 0;
    for (let i = 0; i < requiredExercises.length; i++) {
      if (completedSet[requiredExercises[i].exercise_id]) doneCount++;
    }

    const pct = totalReq === 0 ? 100 : Math.round((doneCount / totalReq) * 100);
    const now = SecurityService_.nowIso_();
    const progId = batchId + '::' + participantId + '::' + sessionId;

    DatabaseService_.upsertRow_(
      'PROGRESS',
      function(r) { return r.progress_id === progId; },
      function(existing) {
        return {
          progress_id: progId,
          batch_id: batchId,
          participant_id: participantId,
          session_id: sessionId,
          required_activities: totalReq,
          completed_activities: doneCount,
          progress_percentage: pct,
          completed_at: pct >= 100 ? (existing && existing.completed_at ? existing.completed_at : now) : '',
          updated_at: now
        };
      }
    );

    return { requiredActivities: totalReq, completedActivities: doneCount, progressPercentage: pct };
  },

  getParticipantProgress_: function(batchId, participantId) {
    const sessions = DatabaseService_.findRows_('SESSIONS', function(s) {
      return DatabaseService_.toBool_(s.is_active);
    }).sort(function(a, b) { return Number(a.session_order) - Number(b.session_order); });

    const rows = DatabaseService_.findRows_('PROGRESS', function(r) {
      return r.batch_id === batchId && r.participant_id === participantId;
    });
    const map = {};
    for (let i = 0; i < rows.length; i++) {
      map[rows[i].session_id] = rows[i];
    }

    let totalReq = 0;
    let totalDone = 0;
    const perSession = [];

    for (let i = 0; i < sessions.length; i++) {
      const s = sessions[i];
      const rec = map[s.session_id];
      const exReq = DatabaseService_.findRows_('EXERCISES', function(e) {
        return e.session_id === s.session_id && DatabaseService_.toBool_(e.is_required);
      }).length;
      const req = rec ? Number(rec.required_activities) : exReq;
      const done = rec ? Number(rec.completed_activities) : 0;
      const pct = rec ? Number(rec.progress_percentage) : 0;
      totalReq += req;
      totalDone += done;
      perSession.push({
        sessionId: s.session_id,
        sessionTitle: s.session_title,
        requiredActivities: req,
        completedActivities: done,
        progressPercentage: pct,
        completedAt: rec ? (rec.completed_at || '') : ''
      });
    }

    return {
      totalRequired: totalReq,
      totalCompleted: totalDone,
      overallPercentage: totalReq > 0 ? Math.round((totalDone / totalReq) * 100) : 0,
      sessions: perSession
    };
  },

  /**
   * Sinkronisasi komitmen 30 hari peserta ke sheet COMMITMENTS.
   */
  syncCommitments_: function(batchId, participantId, commitmentsList) {
    const now = SecurityService_.nowIso_();
    const saved = [];
    for (let i = 0; i < commitmentsList.length; i++) {
      const item = commitmentsList[i];
      const cid = item.commitmentId || Utilities.getUuid();
      const row = DatabaseService_.upsertRow_(
        'COMMITMENTS',
        function(r) {
          return r.commitment_id === cid && r.batch_id === batchId && r.participant_id === participantId;
        },
        function(existing) {
          return {
            commitment_id: existing ? existing.commitment_id : cid,
            batch_id: batchId,
            participant_id: participantId,
            commitment_type: item.commitmentType,
            action_description: item.actionDescription,
            deadline: item.deadline || '',
            success_indicator: item.successIndicator || '',
            support_required: item.supportRequired || '',
            implementation_status: item.implementationStatus || (existing ? existing.implementation_status : 'belum_dimulai'),
            follow_up_note: item.followUpNote !== undefined ? item.followUpNote : (existing ? existing.follow_up_note : ''),
            updated_at: now
          };
        }
      );
      saved.push(row);
    }
    return saved;
  },

  getOwnCommitments_: function(batchId, participantId) {
    const rows = DatabaseService_.findRows_('COMMITMENTS', function(r) {
      return r.batch_id === batchId && r.participant_id === participantId;
    });
    return rows.map(function(r) {
      return {
        commitmentId: r.commitment_id,
        commitmentType: r.commitment_type,
        actionDescription: r.action_description,
        deadline: r.deadline,
        successIndicator: r.success_indicator,
        supportRequired: r.support_required,
        implementationStatus: r.implementation_status || 'belum_dimulai',
        followUpNote: r.follow_up_note || '',
        updatedAt: r.updated_at
      };
    });
  },

  updateCommitmentStatus_: function(session, commitmentId, status, followUpNote) {
    const allowed = ['belum_dimulai', 'sedang_dilakukan', 'selesai', 'tertunda', 'tidak_lagi_relevan'];
    if (allowed.indexOf(status) === -1) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Status tindak lanjut komitmen tidak valid.');
    }
    const existing = DatabaseService_.findOne_('COMMITMENTS', function(r) {
      return r.commitment_id === commitmentId &&
        r.batch_id === session.batchId &&
        r.participant_id === session.participantId;
    });
    if (!existing) {
      throw SecurityService_.createError_('NOT_FOUND', 'Komitmen tidak ditemukan atau bukan milik Anda.');
    }
    const cleanNote = SecurityService_.sanitizeText_(followUpNote || '', Config_.LIMITS.MAX_TEXT_LONG);
    const updated = DatabaseService_.updateRowByIndex_('COMMITMENTS', existing._rowIndex, Object.assign({}, existing, {
      implementation_status: status,
      follow_up_note: cleanNote,
      updated_at: SecurityService_.nowIso_()
    }));
    return {
      commitmentId: updated.commitment_id,
      implementationStatus: updated.implementation_status,
      followUpNote: updated.follow_up_note,
      updatedAt: updated.updated_at
    };
  }
};

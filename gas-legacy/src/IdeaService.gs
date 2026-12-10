/**
 * IdeaService.gs — Dinding Gagasan Perbaikan Organisasi (Sesi 5):
 * pengiriman anonim, moderasi fasilitator, penggabungan gagasan berjejak audit,
 * dan pemungutan suara (maksimal 3 suara per peserta, 1 suara per gagasan).
 */

const IdeaService_ = {
  _getIdeaControl_: function(batchId) {
    return ExerciseService_.getExerciseControl_(batchId, 'SES_05', 'ORGANISATIONAL_IDEA_WALL');
  },

  submitIdea_: function(session, payload) {
    const batchId = session.batchId;
    const participantId = session.participantId;
    const ctrl = this._getIdeaControl_(batchId);

    if (ctrl.accessStatus !== 'open') {
      throw SecurityService_.createError_('EXERCISE_CLOSED', 'Pengiriman gagasan sedang ditutup oleh fasilitator.');
    }

    const category = SecurityService_.sanitizeText_((payload && payload.category) || 'Lainnya', 80);
    const ideaText = SecurityService_.sanitizeText_((payload && payload.ideaText) || '', Config_.LIMITS.MAX_TEXT_MEDIUM);

    if (Config_.IDEA_CATEGORIES.indexOf(category) === -1) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Pilih kategori gagasan yang valid.');
    }
    if (!ideaText || ideaText.length < 5) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Tuliskan gagasan Anda secara jelas (minimal 5 karakter).');
    }

    const existingOwn = DatabaseService_.findRows_('IDEAS', function(r) {
      return r.batch_id === batchId && r.participant_id === participantId;
    });
    if (existingOwn.length >= Config_.LIMITS.MAX_IDEAS_PER_PARTICIPANT) {
      throw SecurityService_.createError_(
        'LIMIT_EXCEEDED',
        'Anda telah mencapai batas maksimal ' + Config_.LIMITS.MAX_IDEAS_PER_PARTICIPANT + ' gagasan per pelatihan.'
      );
    }

    const now = SecurityService_.nowIso_();
    const row = {
      idea_id: Utilities.getUuid(),
      batch_id: batchId,
      participant_id: participantId,
      category: category,
      idea_text: ideaText,
      moderation_status: 'pending',
      merged_into_idea_id: '',
      created_at: now,
      updated_at: now
    };

    DatabaseService_.appendRow_('IDEAS', row);
    ResponseService_.recalculateSessionProgress_(batchId, participantId, 'SES_05');
    DatabaseService_.bumpBatchCacheVersion_(batchId);

    return {
      ideaId: row.idea_id,
      category: row.category,
      ideaText: row.idea_text,
      moderationStatus: row.moderation_status,
      createdAt: row.created_at
    };
  },

  moderateIdea_: function(batchId, ideaId, status, actorId) {
    const allowed = ['pending', 'approved', 'rejected'];
    if (allowed.indexOf(status) === -1) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Status moderasi tidak valid.');
    }
    const idea = DatabaseService_.findOne_('IDEAS', function(r) {
      return r.idea_id === ideaId && r.batch_id === batchId;
    });
    if (!idea) {
      throw SecurityService_.createError_('NOT_FOUND', 'Gagasan tidak ditemukan.');
    }

    DatabaseService_.updateRowByIndex_('IDEAS', idea._rowIndex, Object.assign({}, idea, {
      moderation_status: status,
      updated_at: SecurityService_.nowIso_()
    }));

    DatabaseService_.bumpBatchCacheVersion_(batchId);
    DatabaseService_.logAudit_(batchId, 'facilitator', actorId, 'IDEA_MODERATED', 'idea', ideaId, {
      moderationStatus: status
    });

    return { ideaId: ideaId, moderationStatus: status };
  },

  /**
   * Menggabungkan gagasan serupa ke satu gagasan induk dengan memindahkan suara unik
   * dan mencatat jejak audit perubahan.
   */
  mergeIdeas_: function(batchId, sourceIdeaId, targetIdeaId, updatedTargetText, actorId) {
    if (!sourceIdeaId || !targetIdeaId || sourceIdeaId === targetIdeaId) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Pilih dua gagasan berbeda untuk digabungkan.');
    }

    return DatabaseService_.withLock_(function() {
      const source = DatabaseService_.findOne_('IDEAS', function(r) {
        return r.idea_id === sourceIdeaId && r.batch_id === batchId;
      });
      const target = DatabaseService_.findOne_('IDEAS', function(r) {
        return r.idea_id === targetIdeaId && r.batch_id === batchId;
      });
      if (!source || !target) {
        throw SecurityService_.createError_('NOT_FOUND', 'Gagasan sumber atau tujuan tidak ditemukan.');
      }

      const now = SecurityService_.nowIso_();
      const nextText = updatedTargetText
        ? SecurityService_.sanitizeText_(updatedTargetText, Config_.LIMITS.MAX_TEXT_MEDIUM)
        : target.idea_text;

      DatabaseService_.updateRowByIndex_('IDEAS', target._rowIndex, Object.assign({}, target, {
        idea_text: nextText,
        moderation_status: 'approved',
        updated_at: now
      }), true);

      DatabaseService_.updateRowByIndex_('IDEAS', source._rowIndex, Object.assign({}, source, {
        moderation_status: 'merged',
        merged_into_idea_id: targetIdeaId,
        updated_at: now
      }), true);

      // Pindahkan suara aktif dari source ke target tanpa menggandakan suara peserta yang sama
      const allVotes = DatabaseService_.findRows_('VOTES', function(v) {
        return v.batch_id === batchId && v.vote_status === 'active';
      });
      const targetVoters = {};
      for (let i = 0; i < allVotes.length; i++) {
        if (allVotes[i].idea_id === targetIdeaId) targetVoters[allVotes[i].participant_id] = true;
      }
      for (let i = 0; i < allVotes.length; i++) {
        const v = allVotes[i];
        if (v.idea_id !== sourceIdeaId) continue;
        if (targetVoters[v.participant_id]) {
          // Sudah memilih target, cabut suara duplikat pada source
          DatabaseService_.updateRowByIndex_('VOTES', v._rowIndex, Object.assign({}, v, {
            vote_status: 'withdrawn',
            updated_at: now
          }), true);
        } else {
          DatabaseService_.updateRowByIndex_('VOTES', v._rowIndex, Object.assign({}, v, {
            idea_id: targetIdeaId,
            updated_at: now
          }), true);
          targetVoters[v.participant_id] = true;
        }
      }

      DatabaseService_.bumpBatchCacheVersion_(batchId);
      DatabaseService_.logAudit_(batchId, 'facilitator', actorId, 'IDEA_MERGED', 'idea', targetIdeaId, {
        sourceIdeaId: sourceIdeaId,
        targetIdeaId: targetIdeaId
      });

      return { merged: true, sourceIdeaId: sourceIdeaId, targetIdeaId: targetIdeaId, targetText: nextText };
    });
  },

  /**
   * Memberikan atau mencabut suara pada suatu gagasan yang disetujui.
   * Aturan: voting harus terbuka, maks 3 suara aktif per peserta, maks 1 suara per gagasan.
   */
  voteForIdea_: function(session, ideaId, action) {
    const batchId = session.batchId;
    const participantId = session.participantId;
    const desiredAction = action === 'withdraw' ? 'withdraw' : 'vote';

    const ctrl = this._getIdeaControl_(batchId);
    const votingOpen = Boolean(ctrl.extraConfig && ctrl.extraConfig.votingOpen);
    if (!votingOpen) {
      throw SecurityService_.createError_('VOTING_CLOSED', 'Pemilihan gagasan saat ini belum dibuka atau sudah ditutup oleh fasilitator.');
    }

    const idea = DatabaseService_.findOne_('IDEAS', function(r) {
      return r.idea_id === ideaId && r.batch_id === batchId;
    });
    if (!idea || idea.moderation_status !== 'approved') {
      throw SecurityService_.createError_('IDEA_NOT_ELIGIBLE', 'Gagasan tidak ditemukan atau belum disetujui untuk dipilih.');
    }

    const result = DatabaseService_.withLock_(function() {
      const myVotes = DatabaseService_.findRows_('VOTES', function(v) {
        return v.batch_id === batchId && v.participant_id === participantId;
      });
      const activeVotes = myVotes.filter(function(v) { return v.vote_status === 'active'; });
      const existingOnIdea = myVotes.find(function(v) { return v.idea_id === ideaId; });
      const now = SecurityService_.nowIso_();

      if (desiredAction === 'withdraw') {
        if (existingOnIdea && existingOnIdea.vote_status === 'active') {
          DatabaseService_.updateRowByIndex_('VOTES', existingOnIdea._rowIndex, Object.assign({}, existingOnIdea, {
            vote_status: 'withdrawn',
            updated_at: now
          }), true);
        }
        return {
          ideaId: ideaId,
          voted: false,
          activeVoteCount: activeVotes.filter(function(v) { return v.idea_id !== ideaId; }).length
        };
      }

      // desiredAction === 'vote'
      if (existingOnIdea && existingOnIdea.vote_status === 'active') {
        throw SecurityService_.createError_('DUPLICATE_VOTE', 'Anda sudah memberikan suara pada gagasan ini.');
      }
      if (activeVotes.length >= Config_.LIMITS.MAX_VOTES_PER_PARTICIPANT) {
        throw SecurityService_.createError_(
          'MAX_VOTES_REACHED',
          'Maksimal ' + Config_.LIMITS.MAX_VOTES_PER_PARTICIPANT + ' gagasan dapat dipilih. Cabut salah satu pilihan Anda terlebih dahulu untuk mengganti suara.'
        );
      }

      if (existingOnIdea) {
        DatabaseService_.updateRowByIndex_('VOTES', existingOnIdea._rowIndex, Object.assign({}, existingOnIdea, {
          vote_status: 'active',
          updated_at: now
        }), true);
      } else {
        DatabaseService_.appendRow_('VOTES', {
          vote_id: Utilities.getUuid(),
          batch_id: batchId,
          idea_id: ideaId,
          participant_id: participantId,
          vote_status: 'active',
          created_at: now,
          updated_at: now
        }, true);
      }

      return {
        ideaId: ideaId,
        voted: true,
        activeVoteCount: activeVotes.length + 1
      };
    });

    ResponseService_.recalculateSessionProgress_(batchId, participantId, 'SES_05');
    DatabaseService_.bumpBatchCacheVersion_(batchId);
    return result;
  },

  /**
   * Mengambil daftar gagasan, distribusi kategori, dan peringkat suara.
   * Identitas pengirim tidak pernah disertakan untuk peserta maupun proyektor.
   */
  getIdeaResults_: function(batchId, role, participantId) {
    const ctrl = this._getIdeaControl_(batchId);
    const votingOpen = Boolean(ctrl.extraConfig && ctrl.extraConfig.votingOpen);
    const allIdeas = DatabaseService_.findRows_('IDEAS', function(r) { return r.batch_id === batchId; });
    const allVotes = DatabaseService_.findRows_('VOTES', function(v) {
      return v.batch_id === batchId && v.vote_status === 'active';
    });

    const voteCounts = {};
    const myVotedIds = {};
    const participantsSet = {};

    for (let i = 0; i < allIdeas.length; i++) {
      if (allIdeas[i].participant_id) participantsSet[allIdeas[i].participant_id] = true;
    }
    for (let i = 0; i < allVotes.length; i++) {
      const v = allVotes[i];
      voteCounts[v.idea_id] = (voteCounts[v.idea_id] || 0) + 1;
      if (v.participant_id) participantsSet[v.participant_id] = true;
      if (participantId && v.participant_id === participantId) {
        myVotedIds[v.idea_id] = true;
      }
    }

    const mergedChildrenMap = {};
    for (let i = 0; i < allIdeas.length; i++) {
      const id = allIdeas[i];
      if (id.moderation_status === 'merged' && id.merged_into_idea_id) {
        if (!mergedChildrenMap[id.merged_into_idea_id]) mergedChildrenMap[id.merged_into_idea_id] = 0;
        mergedChildrenMap[id.merged_into_idea_id]++;
      }
    }

    const mapIdea = function(r) {
      return {
        ideaId: r.idea_id,
        category: r.category,
        ideaText: r.idea_text,
        moderationStatus: r.moderation_status,
        mergedIntoIdeaId: r.merged_into_idea_id || '',
        mergedCount: mergedChildrenMap[r.idea_id] || 0,
        voteCount: voteCounts[r.idea_id] || 0,
        votedByMe: Boolean(myVotedIds[r.idea_id]),
        isMine: Boolean(participantId && r.participant_id === participantId),
        createdAt: r.created_at
      };
    };

    const approved = allIdeas
      .filter(function(r) { return r.moderation_status === 'approved'; })
      .map(mapIdea)
      .sort(function(a, b) {
        if (b.voteCount !== a.voteCount) return b.voteCount - a.voteCount;
        return String(b.createdAt).localeCompare(String(a.createdAt));
      });

    const categoryCounts = {};
    for (let i = 0; i < approved.length; i++) {
      const c = approved[i].category;
      categoryCounts[c] = (categoryCounts[c] || 0) + 1;
    }
    const categoryDistribution = Object.keys(categoryCounts).map(function(c) {
      return {
        label: c,
        count: categoryCounts[c],
        percentage: approved.length > 0 ? AnalyticsService_.round1_((categoryCounts[c] / approved.length) * 100) : 0
      };
    }).sort(function(a, b) { return b.count - a.count; });

    const out = {
      accessStatus: ctrl.accessStatus,
      votingOpen: votingOpen,
      maxVotesPerParticipant: Config_.LIMITS.MAX_VOTES_PER_PARTICIPANT,
      myActiveVotes: Object.keys(myVotedIds),
      totalApprovedIdeas: approved.length,
      totalParticipantsEngaged: Object.keys(participantsSet).length,
      totalActiveVotes: allVotes.length,
      categoryDistribution: categoryDistribution,
      topFiveIdeas: approved.slice(0, 5),
      approvedIdeas: approved
    };

    if (role === 'participant' && participantId) {
      out.myPendingIdeas = allIdeas
        .filter(function(r) { return r.participant_id === participantId && r.moderation_status === 'pending'; })
        .map(mapIdea);
    }

    if (role === 'facilitator') {
      out.pendingIdeas = allIdeas.filter(function(r) { return r.moderation_status === 'pending'; }).map(mapIdea);
      out.rejectedIdeas = allIdeas.filter(function(r) { return r.moderation_status === 'rejected'; }).map(mapIdea);
      out.mergedIdeas = allIdeas.filter(function(r) { return r.moderation_status === 'merged'; }).map(mapIdea);
    }

    return out;
  }
};

/**
 * LiveDeckService.gs — Mesin Presentasi Interaktif 2-Halaman Berkecepatan Tinggi.
 * - Menggunakan CacheService fast-path (zero Google Sheets read pada polling peserta saat status tidak berubah).
 * - Halaman Peserta fokus memunculkan Latihan Aktif saat dibuka fasilitator; materi disimak di proyektor
 *   (dan tetap dapat dibaca ulang di tab Materi & Latihan).
 * - Urutan slide Sesi 0: Sambutan (1) -> Pengantar Mengapa RUANG PM Hadir (2) -> Sesi 0 & Pemantik Alokasi Waktu (3) -> Latihan Alokasi Waktu (4).
 */

const LiveDeckService_ = {
  _cacheKeyLiveEx_: function(batchId) {
    return 'live_ex_v2_' + batchId;
  },

  _writeLiveExCache_: function(batchId, obj) {
    try {
      CacheService.getScriptCache().put(this._cacheKeyLiveEx_(batchId), JSON.stringify(obj), 21600);
    } catch (e) {}
  },

  _readLiveExCache_: function(batchId) {
    try {
      const raw = CacheService.getScriptCache().get(this._cacheKeyLiveEx_(batchId));
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },

  /**
   * Menyusun urutan slide dari SESSIONS, MATERIALS, dan EXERCISES.
   * Khusus Sesi 0: Materi konteks ("Mengapa RUANG PM Hadir Hari Ini?") tampil pada Slide 2
   * sebelum Slide 3 (Sesi 0 & Pertanyaan Pemantik Alokasi Waktu) agar langsung nyambung ke Slide 4 (Latihan Alokasi Waktu).
   */
  buildDeckSlides_: function(includeFacilitatorNotes) {
    const sessions = DatabaseService_.findRows_('SESSIONS', function(s) {
      return DatabaseService_.toBool_(s.is_active);
    }).sort(function(a, b) { return Number(a.session_order) - Number(b.session_order); });

    const materials = DatabaseService_.getAllRows_('MATERIALS');
    const exercises = DatabaseService_.getAllRows_('EXERCISES');

    const slides = [];

    // Slide 1: Layar Sambutan & Kode Bergabung
    slides.push({
      slideId: 'welcome',
      slideIndex: 0,
      slideType: 'welcome',
      sessionId: 'SES_00',
      sessionOrder: -1,
      sessionTitle: 'Selamat Datang',
      title: Config_.APP_NAME + ' — ' + Config_.TAGLINE,
      subtitle: Config_.SUBTITLE
    });

    for (let i = 0; i < sessions.length; i++) {
      const s = sessions[i];
      const order = Number(s.session_order);
      const objMeta = DatabaseService_.parseJsonSafe_(s.learning_objectives_json, {});
      const fNotes = includeFacilitatorNotes ? DatabaseService_.parseJsonSafe_(s.facilitator_notes_json, {}) : null;

      const sessMats = materials
        .filter(function(m) { return m.session_id === s.session_id; })
        .sort(function(a, b) { return Number(a.material_order) - Number(b.material_order); });

      const pushIntro = function() {
        slides.push({
          slideId: 'intro_' + s.session_id,
          slideIndex: slides.length,
          slideType: 'session_intro',
          sessionId: s.session_id,
          sessionOrder: order,
          sessionTitle: s.session_title,
          title: 'Sesi ' + order + ' — ' + s.session_title,
          description: s.description,
          materialDuration: Number(s.material_duration),
          practiceDuration: Number(s.practice_duration),
          totalDuration: Number(s.total_duration),
          sparkQuestion: objMeta.sparkQuestion || '',
          objectives: objMeta.objectives || [],
          facilitatorNotes: fNotes
        });
      };

      const pushMaterials = function() {
        for (let m = 0; m < sessMats.length; m++) {
          const mat = sessMats[m];
          slides.push({
            slideId: 'mat_' + mat.material_id,
            slideIndex: slides.length,
            slideType: 'material',
            sessionId: s.session_id,
            sessionOrder: order,
            sessionTitle: s.session_title,
            materialId: mat.material_id,
            materialOrder: Number(mat.material_order),
            materialTotalInSession: sessMats.length,
            title: mat.title,
            contentType: mat.content_type,
            content: DatabaseService_.parseJsonSafe_(mat.content_json, {}),
            facilitatorNotes: fNotes
          });
        }
      };

      if (s.session_id === 'SES_00') {
        // Slide 2: Pengantar konteks RUANG PM -> Slide 3: Sesi 0 & Pemantik Alokasi Waktu -> Slide 4: Latihan Alokasi Waktu
        pushMaterials();
        pushIntro();
      } else {
        pushIntro();
        pushMaterials();
      }

      // Slide Latihan Interaktif
      const sessExs = exercises
        .filter(function(e) { return e.session_id === s.session_id; })
        .sort(function(a, b) { return Number(a.exercise_order) - Number(b.exercise_order); });

      for (let e = 0; e < sessExs.length; e++) {
        const ex = sessExs[e];
        const cfg = DatabaseService_.parseJsonSafe_(ex.configuration_json, {});
        slides.push({
          slideId: 'ex_' + ex.exercise_id,
          slideIndex: slides.length,
          slideType: 'exercise',
          sessionId: s.session_id,
          sessionOrder: order,
          sessionTitle: s.session_title,
          exerciseId: ex.exercise_id,
          exerciseType: ex.exercise_type,
          responseScope: ex.response_scope,
          privacyLevel: ex.privacy_level,
          title: ex.exercise_title,
          instructions: ex.instructions,
          facilitatorDiscussion: cfg.facilitatorDiscussion || null,
          hasProgressiveCase: ex.exercise_id === 'PROJECT_HEALTH_SIMULATOR',
          isIdeaWall: ex.exercise_id === 'ORGANISATIONAL_IDEA_WALL',
          facilitatorNotes: fNotes
        });
      }

      // Slide Kesimpulan & Diskusi Sesi
      slides.push({
        slideId: 'sum_' + s.session_id,
        slideIndex: slides.length,
        slideType: 'session_summary',
        sessionId: s.session_id,
        sessionOrder: order,
        sessionTitle: s.session_title,
        title: 'Kesimpulan Sesi ' + order + ' — ' + s.session_title,
        discussionQuestions: objMeta.discussionQuestions || [],
        keyTakeaways: objMeta.keyTakeaways || [],
        workplaceApplication: objMeta.workplaceApplication || '',
        facilitatorNotes: fNotes
      });
    }

    return slides;
  },

  /**
   * Mendapatkan pointer latihan aktif dari CacheService (super cepat ~15ms)
   * dengan fallback ke PROJECTOR_CONTROL / SESSION_CONTROL jika cache dingin.
   */
  _getActiveExercisePointer_: function(batchId) {
    const cached = this._readLiveExCache_(batchId);
    if (cached) return cached;

    const pc = ProjectorService_.getProjectorControl_(batchId);
    const controlMap = SessionService_.getControlMap_(batchId);
    const activeExId = pc.selectedExerciseId || '';
    const activeSessId = pc.selectedSessionId || '';

    const ctrl = activeExId ? (controlMap[activeSessId + '::' + activeExId] || null) : null;
    const pointer = {
      rev: DatabaseService_.getBatchCacheVersion_(batchId),
      activeExerciseId: (ctrl && ctrl.accessStatus !== 'locked') ? activeExId : '',
      sessionId: activeSessId,
      accessStatus: ctrl ? ctrl.accessStatus : 'locked',
      discussionVisible: ctrl ? Boolean(ctrl.discussionVisible) : false,
      aggregateVisible: ctrl ? Boolean(ctrl.aggregateVisible) : false,
      timerEndAt: ctrl ? (ctrl.timerEndAt || '') : '',
      extraConfig: ctrl ? (ctrl.extraConfig || {}) : {},
      updatedAt: SecurityService_.nowIso_()
    };
    this._writeLiveExCache_(batchId, pointer);
    return pointer;
  },

  /**
   * Menghitung metrik ringan untuk slide fasilitator (hanya untuk exerciseId yang diminta).
   */
  _buildMetricsForExercise_: function(batchId, exerciseId) {
    const participants = DatabaseService_.findRows_('PARTICIPANTS', function(p) {
      return p.batch_id === batchId && p.participant_status === 'active';
    });
    const groups = DatabaseService_.findRows_('GROUPS', function(g) {
      return g.batch_id === batchId;
    });
    const responses = DatabaseService_.findRows_('RESPONSES', function(r) {
      return r.batch_id === batchId && r.response_status === 'submitted';
    });
    const controlMap = SessionService_.getControlMap_(batchId);

    const submittedCountByExercise = {};
    for (let i = 0; i < responses.length; i++) {
      const exId = responses[i].exercise_id;
      submittedCountByExercise[exId] = (submittedCountByExercise[exId] || 0) + 1;
    }

    const allIdeas = DatabaseService_.findRows_('IDEAS', function(id) {
      return id.batch_id === batchId;
    });
    let pendingIdeasCount = 0;
    for (let i = 0; i < allIdeas.length; i++) {
      if (allIdeas[i].moderation_status === 'pending') pendingIdeasCount++;
    }

    let activeAggregate = null;
    let activeIdeaResults = null;
    let activeExerciseControl = null;

    if (exerciseId) {
      const exRow = ExerciseService_.getExerciseById_(exerciseId);
      activeExerciseControl = controlMap[exRow.session_id + '::' + exerciseId] || {
        accessStatus: 'locked',
        discussionVisible: false,
        aggregateVisible: false,
        timerEndAt: '',
        extraConfig: {}
      };
      if (exerciseId === 'ORGANISATIONAL_IDEA_WALL') {
        activeIdeaResults = IdeaService_.getIdeaResults_(batchId, 'facilitator', null);
      } else if (activeExerciseControl.aggregateVisible) {
        activeAggregate = AnalyticsService_.getAggregateResults_(batchId, exerciseId, { forProjector: true });
      }
    }

    return {
      exerciseId: exerciseId || '',
      participantCount: participants.length,
      groupCount: groups.length,
      totalSubmittedResponses: responses.length,
      submittedCountByExercise: submittedCountByExercise,
      pendingIdeasCount: pendingIdeasCount,
      controlMap: controlMap,
      activeExerciseControl: activeExerciseControl,
      activeAggregate: activeAggregate,
      activeIdeaResults: activeIdeaResults,
      serverNow: SecurityService_.nowIso_()
    };
  },

  /**
   * Bootstrap 1-panggilan untuk Layar Presentasi Fasilitator & Proyektor.
   */
  getFacilitatorDeckBootstrap_: function(batchIdOptional) {
    const batches = TrainingService_.listBatches_();
    let targetBatchId = batchIdOptional;
    if (!targetBatchId || !batches.find(function(b) { return b.batchId === targetBatchId; })) {
      const active = batches.find(function(b) { return b.status === 'active'; }) || batches[0];
      targetBatchId = active ? active.batchId : null;
    }

    if (!targetBatchId) {
      return {
        batches: [],
        batch: null,
        slides: [],
        live: null,
        settings: FacilitatorService_.getEditableSettings_(),
        serverNow: SecurityService_.nowIso_()
      };
    }

    const batchRow = TrainingService_.getBatchById_(targetBatchId);
    const slides = this.buildDeckSlides_(true);
    const live = this._buildMetricsForExercise_(targetBatchId, '');
    live.activeSlideId = 'welcome';
    live.activeSlideIndex = 0;

    return {
      batches: batches,
      batch: {
        batchId: batchRow.batch_id,
        batchCode: batchRow.batch_code,
        batchName: batchRow.batch_name,
        trainingDate: batchRow.training_date,
        trainingDateFormatted: SecurityService_.formatDateId_(batchRow.training_date),
        status: batchRow.status,
        mode: batchRow.mode || 'production'
      },
      slides: slides,
      live: live,
      settings: FacilitatorService_.getEditableSettings_(),
      serverNow: SecurityService_.nowIso_()
    };
  },

  /**
   * Polling ringan fasilitator: hanya mengambil angka & hasil agregat untuk exerciseId yang sedang dibuka
   * (TIDAK pernah memindahkan slide fasilitator).
   */
  pollFacilitatorSlideLive_: function(batchId, exerciseIdOptional) {
    return this._buildMetricsForExercise_(batchId, exerciseIdOptional || '');
  },

  /**
   * Kendali cepat slide latihan fasilitator (1 panggilan atomik):
   * membuka/menutup pengisian, timer, hasil agregat & pembahasan, lalu langsung menulis fast-path CacheService
   * agar halaman peserta langsung menerima pembaruan dalam hitungan milidetik.
   */
  setLiveDeckSlide_: function(batchId, payload, actorId) {
    TrainingService_.getBatchById_(batchId);
    const p = payload || {};
    const slides = this.buildDeckSlides_(false);
    let targetSlide = slides[0];
    if (p.slideId) {
      const found = slides.find(function(s) { return s.slideId === p.slideId; });
      if (found) targetSlide = found;
    }

    // Jika bukan slide latihan, cukup perbarui cache ringan (tanpa membebani Google Sheets)
    if (targetSlide.slideType !== 'exercise') {
      if (targetSlide.sessionId && targetSlide.slideType !== 'welcome') {
        const ctrlMap = SessionService_.getControlMap_(batchId);
        const sessCtrl = ctrlMap[targetSlide.sessionId + '::'];
        if (!sessCtrl || sessCtrl.accessStatus === 'locked') {
          FacilitatorService_.updateSessionControl_(batchId, {
            sessionId: targetSlide.sessionId,
            exerciseId: '',
            accessStatus: 'open'
          }, actorId);
        }
      }
      const metrics = this._buildMetricsForExercise_(batchId, '');
      metrics.activeSlideId = targetSlide.slideId;
      metrics.activeSlideIndex = targetSlide.slideIndex;
      return metrics;
    }

    // Pastikan sesi terkait terbuka
    const ctrlMapBefore = SessionService_.getControlMap_(batchId);
    const sessCtrl = ctrlMapBefore[targetSlide.sessionId + '::'];
    if (!sessCtrl || sessCtrl.accessStatus === 'locked') {
      FacilitatorService_.updateSessionControl_(batchId, {
        sessionId: targetSlide.sessionId,
        exerciseId: '',
        accessStatus: 'open'
      }, actorId);
    }

    // Perbarui kendali latihan bila ada perubahan aksi
    const exUpdates = {};
    let hasExUpdate = false;
    if (p.accessStatus !== undefined) { exUpdates.accessStatus = p.accessStatus; hasExUpdate = true; }
    if (p.aggregateVisible !== undefined) { exUpdates.aggregateVisible = Boolean(p.aggregateVisible); hasExUpdate = true; }
    if (p.discussionVisible !== undefined) { exUpdates.discussionVisible = Boolean(p.discussionVisible); hasExUpdate = true; }
    if (p.timerMinutes !== undefined) { exUpdates.timerMinutes = Number(p.timerMinutes); hasExUpdate = true; }
    if (p.clearTimer) { exUpdates.clearTimer = true; hasExUpdate = true; }
    if (p.extraConfig) { exUpdates.extraConfig = p.extraConfig; hasExUpdate = true; }

    let updatedCtrl = null;
    if (hasExUpdate) {
      updatedCtrl = FacilitatorService_.updateSessionControl_(batchId, Object.assign({
        sessionId: targetSlide.sessionId,
        exerciseId: targetSlide.exerciseId
      }, exUpdates), actorId);
    } else {
      updatedCtrl = ExerciseService_.getExerciseControl_(batchId, targetSlide.sessionId, targetSlide.exerciseId);
    }

    // Simpan selectedExerciseId pada PROJECTOR_CONTROL agar tahan saat cache dingin
    ProjectorService_.updateProjectorControl_(batchId, {
      displayMode: updatedCtrl.aggregateVisible ? 'aggregate_result' : 'exercise_instruction',
      selectedSessionId: targetSlide.sessionId,
      selectedExerciseId: targetSlide.exerciseId,
      selectedMaterialId: '',
      displayConfiguration: { activeSlideId: targetSlide.slideId }
    }, actorId);

    // Tulis pointer latihan aktif ke CacheService (15ms) agar polling peserta langsung tahu!
    const rev = Utilities.getUuid().slice(0, 12);
    this._writeLiveExCache_(batchId, {
      rev: rev,
      activeExerciseId: updatedCtrl.accessStatus !== 'locked' ? targetSlide.exerciseId : '',
      sessionId: targetSlide.sessionId,
      accessStatus: updatedCtrl.accessStatus,
      discussionVisible: Boolean(updatedCtrl.discussionVisible),
      aggregateVisible: Boolean(updatedCtrl.aggregateVisible),
      timerEndAt: updatedCtrl.timerEndAt || '',
      extraConfig: updatedCtrl.extraConfig || {},
      updatedAt: SecurityService_.nowIso_()
    });

    const metrics = this._buildMetricsForExercise_(batchId, targetSlide.exerciseId);
    metrics.activeSlideId = targetSlide.slideId;
    metrics.activeSlideIndex = targetSlide.slideIndex;
    return metrics;
  },

  /**
   * Polling ULTRA-CEPAT untuk peserta:
   * Hanya baca 1 key CacheService (~15ms, NOL pembacaan Google Sheets) apabila rev tidak berubah!
   * Hanya memuat penuh jika fasilitator baru saja membuka/menutup/memperbarui latihan.
   */
  pollParticipantExercise_: function(session, lastKnownRev) {
    const batchId = session.batchId;
    const pointer = this._getActiveExercisePointer_(batchId);
    const cacheVer = DatabaseService_.getBatchCacheVersion_(batchId);
    const combinedRev = pointer.rev + ':' + (pointer.activeExerciseId || 'none') + ':' + pointer.accessStatus + ':' + (pointer.discussionVisible ? '1' : '0') + ':' + (pointer.timerEndAt || '') + ':' + cacheVer;

    if (lastKnownRev && lastKnownRev === combinedRev) {
      return {
        unchanged: true,
        rev: combinedRev,
        serverNow: SecurityService_.nowIso_()
      };
    }

    const full = this.getParticipantLiveSync_(session);
    full.unchanged = false;
    full.rev = combinedRev;
    return full;
  },

  /**
   * Sinkronisasi peserta: fokus menampilkan Latihan Aktif (jika dibuka atau sedang dibahas fasilitator),
   * sedangkan materi disimak di proyektor dan tetap tersedia di tab Materi & Latihan untuk dibaca ulang.
   */
  getParticipantLiveSync_: function(session) {
    const batchId = session.batchId;
    const participantId = session.participantId;

    const context = ParticipantService_.getParticipantContext_(participantId, batchId);
    const pointer = this._getActiveExercisePointer_(batchId);
    const sessions = SessionService_.getAvailableSessions_(batchId, participantId, false);
    const cacheVer = DatabaseService_.getBatchCacheVersion_(batchId);
    const combinedRev = pointer.rev + ':' + (pointer.activeExerciseId || 'none') + ':' + pointer.accessStatus + ':' + (pointer.discussionVisible ? '1' : '0') + ':' + (pointer.timerEndAt || '') + ':' + cacheVer;

    let activeExercise = null;
    let activeOwnResponse = null;
    let activeIdeaResults = null;

    // Tampilkan form latihan di layar peserta hanya apabila latihan sudah dibuka (open) atau sudah selesai/dibahas (closed)
    if (pointer.activeExerciseId && pointer.accessStatus !== 'locked') {
      const exRow = ExerciseService_.getExerciseById_(pointer.activeExerciseId);
      const exCtrl = ExerciseService_.getExerciseControl_(batchId, exRow.session_id, exRow.exercise_id);
      if (exCtrl.accessStatus !== 'locked') {
        activeExercise = ExerciseService_.formatExerciseForClient_(exRow, exCtrl, 'participant');
        if (pointer.activeExerciseId === 'ORGANISATIONAL_IDEA_WALL') {
          activeIdeaResults = IdeaService_.getIdeaResults_(batchId, 'participant', participantId);
        } else {
          activeOwnResponse = ResponseService_.getOwnResponse_(session, pointer.activeExerciseId);
        }
      }
    }

    return {
      unchanged: false,
      rev: combinedRev,
      context: context,
      activeExercise: activeExercise,
      activeOwnResponse: activeOwnResponse,
      activeIdeaResults: activeIdeaResults,
      sessions: sessions,
      serverNow: SecurityService_.nowIso_()
    };
  }
};

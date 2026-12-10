/**
 * TrainingService.gs — Pengelolaan angkatan pelatihan (produksi & demo),
 * inisialisasi kontrol sesi default, pengarsipan, dan kebijakan retensi data.
 */

const TrainingService_ = {
  listBatches_: function() {
    const batches = DatabaseService_.getAllRows_('TRAINING_BATCHES');
    batches.sort(function(a, b) {
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
    return batches.map(function(b) {
      return {
        batchId: b.batch_id,
        batchCode: b.batch_code,
        batchName: b.batch_name,
        trainingDate: b.training_date,
        trainingDateFormatted: SecurityService_.formatDateId_(b.training_date),
        status: b.status,
        mode: b.mode || 'production',
        createdAt: b.created_at,
        updatedAt: b.updated_at,
        archivedAt: b.archived_at || ''
      };
    });
  },

  getBatchById_: function(batchId) {
    const b = DatabaseService_.findOne_('TRAINING_BATCHES', function(r) {
      return r.batch_id === batchId;
    });
    if (!b) {
      throw SecurityService_.createError_('BATCH_NOT_FOUND', 'Angkatan pelatihan tidak ditemukan.');
    }
    return b;
  },

  getBatchByCode_: function(batchCode, skipAutoCreate) {
    const cleanCode = String(batchCode || '').trim().replace(/^["']+|["']+$/g, '').toUpperCase();
    if (!cleanCode) return null;
    let found = DatabaseService_.findOne_('TRAINING_BATCHES', function(r) {
      return String(r.batch_code || '').trim().toUpperCase() === cleanCode;
    });
    // Inisialisasi otomatis angkatan produksi kosong 'batch_1' jika database baru saja di-setup dan belum ada angkatan produksi sama sekali
    if (!found && !skipAutoCreate && cleanCode === 'BATCH_1') {
      const hasAnyProduction = DatabaseService_.findOne_('TRAINING_BATCHES', function(r) {
        return (r.mode || 'production') === 'production';
      });
      if (!hasAnyProduction) {
        this.ensureDefaultBatch1_('auto_init');
        found = DatabaseService_.findOne_('TRAINING_BATCHES', function(r) {
          return String(r.batch_code || '').trim().toUpperCase() === cleanCode;
        });
      }
    }
    return found;
  },

  /**
   * Membuat angkatan pelatihan baru beserta kontrol awal sesi & layar proyektor.
   */
  createBatch_: function(payload, actorId) {
    const p = payload || {};
    const batchName = SecurityService_.sanitizeText_(p.batchName || '', Config_.LIMITS.MAX_TEXT_SHORT);
    if (!batchName) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Nama angkatan pelatihan wajib diisi.');
    }

    const rawCode = SecurityService_.sanitizeText_(p.batchCode || '', 40).replace(/[^A-Za-z0-9\-_]/g, '');
    const batchCode = rawCode || SecurityService_.generateShortCode_('batch', 3).toLowerCase();
    const mode = p.mode === 'demo' ? 'demo' : 'production';
    const trainingDate = SecurityService_.sanitizeText_(p.trainingDate || SecurityService_.nowIso_().slice(0, 10), 20);
    const status = ['draft', 'active'].indexOf(p.status) !== -1 ? p.status : 'active';

    const existing = this.getBatchByCode_(batchCode, true);
    if (existing) {
      throw SecurityService_.createError_(
        'DUPLICATE_BATCH_CODE',
        'Kode pelatihan "' + batchCode + '" sudah digunakan. Pilih kode lain.'
      );
    }

    const now = SecurityService_.nowIso_();
    const batchId = Utilities.getUuid();
    const batchRow = {
      batch_id: batchId,
      batch_code: batchCode,
      batch_name: batchName,
      training_date: trainingDate,
      status: status,
      created_at: now,
      updated_at: now,
      archived_at: '',
      mode: mode
    };

    DatabaseService_.appendRow_('TRAINING_BATCHES', batchRow);
    AuthService_.registerBatchAccessCodes_(batchId, batchCode);

    // Inisialisasi SESSION_CONTROL default: Sesi 0 terbuka, sesi lain terkunci (kecuali opsi openAll)
    this._initSessionControlsForBatch_(batchId, actorId || 'system', Boolean(p.openAllSessions));

    // Inisialisasi PROJECTOR_CONTROL default
    DatabaseService_.upsertRow_(
      'PROJECTOR_CONTROL',
      function(r) { return r.batch_id === batchId; },
      function() {
        return {
          batch_id: batchId,
          display_mode: 'welcome',
          selected_session_id: 'SES_00',
          selected_exercise_id: '',
          selected_material_id: '',
          display_configuration_json: JSON.stringify({ showTimer: false }),
          updated_at: now
        };
      }
    );

    DatabaseService_.logAudit_(batchId, 'facilitator', actorId || 'system', 'BATCH_CREATED', 'batch', batchId, {
      batchCode: batchCode,
      mode: mode,
      status: status
    });

    return {
      batchId: batchId,
      batchCode: batchCode,
      batchName: batchName,
      trainingDate: trainingDate,
      status: status,
      mode: mode,
      createdAt: now
    };
  },

  _initSessionControlsForBatch_: function(batchId, actorId, openAll) {
    const sessions = DatabaseService_.getAllRows_('SESSIONS');
    const exercises = DatabaseService_.getAllRows_('EXERCISES');
    const now = SecurityService_.nowIso_();
    const rows = [];

    for (let i = 0; i < sessions.length; i++) {
      const s = sessions[i];
      const isInitialOpen = openAll || Number(s.session_order) === 0;
      rows.push({
        batch_id: batchId,
        session_id: s.session_id,
        exercise_id: '',
        access_status: isInitialOpen ? 'open' : 'locked',
        discussion_visible: false,
        aggregate_visible: false,
        timer_end_at: '',
        updated_at: now,
        updated_by: actorId,
        extra_config_json: JSON.stringify({})
      });
    }

    for (let i = 0; i < exercises.length; i++) {
      const ex = exercises[i];
      const extra = {};
      if (ex.exercise_id === 'PROJECT_HEALTH_SIMULATOR') {
        extra.revealedStages = ['base'];
      }
      if (ex.exercise_id === 'ORGANISATIONAL_IDEA_WALL') {
        extra.votingOpen = false;
      }
      rows.push({
        batch_id: batchId,
        session_id: ex.session_id,
        exercise_id: ex.exercise_id,
        access_status: openAll ? 'open' : 'locked',
        discussion_visible: false,
        aggregate_visible: false,
        timer_end_at: '',
        updated_at: now,
        updated_by: actorId,
        extra_config_json: JSON.stringify(extra)
      });
    }

    if (rows.length > 0) {
      DatabaseService_.appendRows_('SESSION_CONTROL', rows);
    }
  },

  updateBatch_: function(batchId, updates, actorId) {
    const now = SecurityService_.nowIso_();
    const batch = this.getBatchById_(batchId);
    const nextName = updates.batchName !== undefined
      ? SecurityService_.sanitizeText_(updates.batchName, Config_.LIMITS.MAX_TEXT_SHORT)
      : batch.batch_name;
    const nextStatus = updates.status && ['draft', 'active', 'completed', 'archived'].indexOf(updates.status) !== -1
      ? updates.status
      : batch.status;
    let nextCode = batch.batch_code;
    if (updates.batchCode) {
      const candidate = SecurityService_.sanitizeText_(updates.batchCode, 40).replace(/[^A-Za-z0-9\-_]/g, '');
      if (candidate && candidate.toLowerCase() !== String(batch.batch_code).toLowerCase()) {
        const dup = this.getBatchByCode_(candidate);
        if (dup && dup.batch_id !== batchId) {
          throw SecurityService_.createError_('DUPLICATE_BATCH_CODE', 'Kode pelatihan tersebut sudah dipakai angkatan lain.');
        }
        nextCode = candidate;
      }
    }

    const updated = DatabaseService_.updateRowByIndex_('TRAINING_BATCHES', batch._rowIndex, {
      batch_id: batch.batch_id,
      batch_code: nextCode,
      batch_name: nextName || batch.batch_name,
      training_date: updates.trainingDate || batch.training_date,
      status: nextStatus,
      created_at: batch.created_at,
      updated_at: now,
      archived_at: nextStatus === 'archived' ? (batch.archived_at || now) : '',
      mode: batch.mode || 'production'
    });
    AuthService_.registerBatchAccessCodes_(batchId, nextCode);

    DatabaseService_.bumpBatchCacheVersion_(batchId);
    DatabaseService_.logAudit_(batchId, 'facilitator', actorId, 'BATCH_UPDATED', 'batch', batchId, {
      status: nextStatus,
      batchCode: nextCode
    });

    return {
      batchId: updated.batch_id,
      batchCode: updated.batch_code,
      batchName: updated.batch_name,
      status: updated.status,
      mode: updated.mode
    };
  },

  archiveBatch_: function(batchId, actorId) {
    return this.updateBatch_(batchId, { status: 'archived' }, actorId);
  },

  /**
   * Menghapus data satu angkatan berdasarkan kebijakan retensi (memerlukan konfirmasi eksplisit).
   */
  purgeBatchData_: function(batchId, confirmationCode, actorId) {
    const batch = this.getBatchById_(batchId);
    if (String(confirmationCode || '').trim().toUpperCase() !== String(batch.batch_code).toUpperCase()) {
      throw SecurityService_.createError_(
        'CONFIRMATION_MISMATCH',
        'Konfirmasi penghapusan gagal. Ketik kode angkatan yang sesuai untuk mengonfirmasi.'
      );
    }
    const tables = [
      'PARTICIPANTS', 'GROUPS', 'RESPONSES', 'SESSION_CONTROL',
      'IDEAS', 'VOTES', 'PROGRESS', 'COMMITMENTS', 'PROJECTOR_CONTROL'
    ];
    let deletedTotal = 0;
    for (let i = 0; i < tables.length; i++) {
      deletedTotal += DatabaseService_.deleteRows_(tables[i], function(r) {
        return r.batch_id === batchId;
      });
    }
    DatabaseService_.deleteRows_('TRAINING_BATCHES', function(r) {
      return r.batch_id === batchId;
    });
    DatabaseService_.logAudit_(batchId, 'facilitator', actorId, 'BATCH_PURGED_RETENTION', 'batch', batchId, {
      batchCode: batch.batch_code,
      deletedRows: deletedTotal
    });
    return { purged: true, deletedRows: deletedTotal };
  },

  /**
   * Mereset seluruh data operasional (peserta, kelompok, jawaban, gagasan, suara, progres, komitmen)
   * pada SATU angkatan tertentu (memerlukan otorisasi fasilitator & konfirmasi kode angkatan),
   * serta mengembalikan seluruh latihan ke status terkunci dan layar ke Slide 1 (Welcome).
   */
  resetBatchData_: function(batchId, confirmationCode, actorId) {
    const batch = this.getBatchById_(batchId);
    if (String(confirmationCode || '').trim().toUpperCase() !== String(batch.batch_code).toUpperCase()) {
      throw SecurityService_.createError_(
        'CONFIRMATION_MISMATCH',
        'Konfirmasi reset gagal. Ketik kode angkatan (' + batch.batch_code + ') secara tepat.'
      );
    }

    const tables = [
      'PARTICIPANTS', 'GROUPS', 'RESPONSES', 'SESSION_CONTROL',
      'IDEAS', 'VOTES', 'PROGRESS', 'COMMITMENTS', 'PROJECTOR_CONTROL'
    ];
    let deletedTotal = 0;
    for (let i = 0; i < tables.length; i++) {
      deletedTotal += DatabaseService_.deleteRows_(tables[i], function(r) {
        return r.batch_id === batchId;
      });
    }

    // Inisialisasi ulang kontrol sesi (semua latihan terkunci, hasil disembunyikan) & proyektor ke Welcome
    this._initSessionControlsForBatch_(batchId, actorId || 'facilitator', false);
    const now = SecurityService_.nowIso_();
    DatabaseService_.upsertRow_(
      'PROJECTOR_CONTROL',
      function(r) { return r.batch_id === batchId; },
      function() {
        return {
          batch_id: batchId,
          display_mode: 'welcome',
          selected_session_id: 'SES_00',
          selected_exercise_id: '',
          selected_material_id: '',
          display_configuration_json: JSON.stringify({ activeSlideId: 'welcome' }),
          updated_at: now
        };
      }
    );

    // Bersihkan cache live exercise & naikkan versi cache agar klien lama langsung tahu
    try {
      CacheService.getScriptCache().remove(LiveDeckService_._cacheKeyLiveEx_(batchId));
    } catch (e) {}
    DatabaseService_.bumpBatchCacheVersion_(batchId);

    DatabaseService_.logAudit_(batchId, 'facilitator', actorId || 'facilitator', 'BATCH_RESET_CONFIRMED', 'batch', batchId, {
      batchCode: batch.batch_code,
      deletedRows: deletedTotal
    });

    return {
      reset: true,
      batchId: batchId,
      batchCode: batch.batch_code,
      deletedRows: deletedTotal
    };
  },

  /**
   * Memastikan angkatan produksi 'batch_1' tersedia (idempotent, tanpa data dummy)
   * dengan kode peserta 'batch_1', fasilitator 'batch_1_fasilitator', dan proyektor 'batch_1_proyektor'.
   */
  ensureDefaultBatch1_: function(actorId) {
    const existing = this.getBatchByCode_('batch_1', true);
    if (existing) {
      AuthService_.registerBatchAccessCodes_(existing.batch_id, existing.batch_code);
      return {
        created: false,
        batchId: existing.batch_id,
        participantCode: existing.batch_code,
        facilitatorCode: existing.batch_code + '_fasilitator',
        projectorCode: existing.batch_code + '_proyektor'
      };
    }
    const created = this.createBatch_({
      batchName: 'Pelatihan Manajer Proyek Penabulu — Batch 1',
      batchCode: 'batch_1',
      trainingDate: SecurityService_.nowIso_().slice(0, 10),
      status: 'active',
      mode: 'production',
      openAllSessions: false
    }, actorId || 'system');
    return {
      created: true,
      batchId: created.batchId,
      participantCode: created.batchCode,
      facilitatorCode: created.batchCode + '_fasilitator',
      projectorCode: created.batchCode + '_proyektor'
    };
  }
};

/**
 * Code.gs — Entry point Google Apps Script Web App (doGet) dan seluruh endpoint API publik
 * yang terverifikasi hak aksesnya pada backend.
 */

/**
 * Entry point Web App.
 * Parameter URL (?view=participant|facilitator|projector&code=XXX) hanya mengarahkan tampilan awal
 * dan TIDAK pernah memberikan hak akses.
 */
function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const allowedViews = ['participant', 'facilitator', 'projector'];
  const requestedView = allowedViews.indexOf(params.view) !== -1 ? params.view : 'participant';

  const tpl = HtmlService.createTemplateFromFile('Index');
  tpl.initialView = requestedView;
  tpl.initialBatchCode = SecurityService_.sanitizeText_(params.code || '', 40);
  tpl.appName = Config_.APP_NAME;
  tpl.appTagline = Config_.TAGLINE;

  return tpl.evaluate()
    .setTitle(Config_.APP_NAME + ' — ' + Config_.ORG_NAME)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
}

/**
 * Helper template HTML untuk menyisipkan file parsial (Styles, Views, Components, dll.).
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Pembungkus eksekusi API terstandar: mencegah kebocoran stack trace ke frontend.
 */
function executeApi_(fn, successMessage) {
  try {
    const data = fn();
    const safePayload = {
      ok: true,
      data: data === undefined ? null : data,
      message: successMessage || ''
    };
    // Pastikan 100% plain JSON (tanpa objek Date/fungsi) agar google.script.run tidak pernah mengembalikan null
    return JSON.parse(JSON.stringify(safePayload));
  } catch (err) {
    if (err && err.isAppError) {
      return {
        ok: false,
        errorCode: err.errorCode || 'APP_ERROR',
        message: err.message || 'Permintaan tidak dapat diproses.'
      };
    }
    try {
      console.error('[RUANG PM Server Error]', err && err.stack ? err.stack : String(err));
    } catch (logErr) {}
    return {
      ok: false,
      errorCode: 'INTERNAL_ERROR',
      message: 'Terjadi gangguan teknis pada server. Silakan coba kembali beberapa saat lagi.'
    };
  }
}

// ============================================================================
// FUNGSI ADMINISTRASI EDITOR GOOGLE APPS SCRIPT (SETUP & SEED)
// ============================================================================

/**
 * Jalankan SEKALI dari editor Google Apps Script untuk inisialisasi lengkap otomatis:
 * 1) Membuat 15 worksheet & Script Properties (idempotent)
 * 2) Mengisi seluruh materi Sesi 0-6 & 15 latihan (idempotent)
 * 3) Membuat 1 Angkatan DEMO terpisah jika belum ada angkatan sama sekali
 * Lihat Execution Log untuk URL Spreadsheet & kode akses fasilitator awal.
 * Opsional: kirim ID Spreadsheet eksisting -> initializeRuangPM('SPREADSHEET_ID')
 */
function initializeRuangPM(spreadsheetIdOptional) {
  const dbRes = SetupService_.setupDatabase_(spreadsheetIdOptional);
  const seedRes = SeedContent_.seedAll_(false);
  const batch1Res = TrainingService_.ensureDefaultBatch1_('admin_editor');
  let demoRes = null;
  const hasDemo = DatabaseService_.findOne_('TRAINING_BATCHES', function(b) { return b.mode === 'demo'; });
  if (!hasDemo) {
    demoRes = SeedContent_.createDemoBatchWithData_('admin_editor');
  }
  const summary = {
    ok: true,
    database: dbRes,
    seed: seedRes,
    batch1: batch1Res,
    demoBatch: demoRes || 'Angkatan DEMO sudah tersedia.'
  };
  Logger.log(JSON.stringify(summary, null, 2));
  return summary;
}

/**
 * Jalankan dari editor Google Apps Script untuk memastikan angkatan produksi 'batch_1'
 * siap dipakai (Peserta: batch_1, Fasilitator: batch_1_fasilitator, Proyektor: batch_1_proyektor).
 */
function setupBatch1() {
  const res = TrainingService_.ensureDefaultBatch1_('admin_editor');
  Logger.log(JSON.stringify(res, null, 2));
  return res;
}

/**
 * Jalankan dari editor Google Apps Script untuk mereset bersih seluruh data uji coba pada 'batch_1'
 * (menghapus peserta/jawaban/kelompok uji coba di batch_1 saja & mengunci ulang seluruh latihan).
 */
function resetBatch1() {
  const b = TrainingService_.getBatchByCode_('batch_1', true);
  if (!b) {
    const created = TrainingService_.ensureDefaultBatch1_('admin_editor');
    Logger.log(JSON.stringify(created, null, 2));
    return created;
  }
  const res = TrainingService_.resetBatchData_(b.batch_id, b.batch_code, 'admin_editor');
  Logger.log(JSON.stringify(res, null, 2));
  return res;
}

/**
 * Jalankan dari editor Google Apps Script untuk menginisialisasi 15 sheet secara idempotent.
 */
function setupDatabase(spreadsheetIdOptional) {
  return executeApi_(function() {
    return SetupService_.setupDatabase_(spreadsheetIdOptional);
  }, 'Basis data RUANG PM berhasil diinisialisasi.');
}

/**
 * Jalankan dari editor Google Apps Script untuk mengisi materi Sesi 0–6 secara idempotent.
 */
function seedTrainingContent(forceUpdate) {
  return executeApi_(function() {
    return SeedContent_.seedAll_(Boolean(forceUpdate));
  }, 'Materi dan latihan RUANG PM berhasil dimuat.');
}

/**
 * Mengatur kode akses fasilitator pada Script Properties (jalankan dari editor GAS).
 */
function setFacilitatorPasscode(newPasscode) {
  return executeApi_(function() {
    return SetupService_.setFacilitatorPasscode_(newPasscode);
  }, 'Kode akses fasilitator berhasil diperbarui di Script Properties.');
}

/**
 * Mengatur daftar email Google fasilitator terotorisasi (pisahkan dengan koma).
 */
function setAllowedFacilitatorEmails(emailsCsv) {
  return executeApi_(function() {
    return SetupService_.setAllowedFacilitatorEmails_(emailsCsv);
  }, 'Daftar email fasilitator terotorisasi berhasil disimpan.');
}

/**
 * Membuat angkatan DEMO terpisah beserta data simulasi fiktif lengkap untuk uji coba fasilitator.
 */
function createDemoBatch(token) {
  return executeApi_(function() {
    // Izinkan dari editor GAS (tanpa token) atau oleh fasilitator terautentikasi
    let actorId = 'admin_editor';
    if (token !== undefined) {
      const sess = AuthService_.requireFacilitator_(token);
      actorId = sess.actorId;
    }
    return SeedContent_.createDemoBatchWithData_(actorId);
  }, 'Angkatan DEMO berhasil dibuat secara terpisah dari data produksi.');
}

// ============================================================================
// ENDPOINT PUBLIK — BOOTSTRAP & AUTENTIKASI
// ============================================================================

function getAppPublicInfo() {
  return executeApi_(function() {
    const email = AuthService_.getActiveGoogleEmail_();
    const canGoogleAuth = Boolean(email && AuthService_.isAuthorizedGoogleFacilitator_(email));
    return {
      appName: Config_.APP_NAME,
      appFullName: Config_.APP_FULL_NAME,
      tagline: Config_.TAGLINE,
      subtitle: Config_.SUBTITLE,
      privacyNotice: Config_.PRIVACY_NOTICE,
      pollingMs: Config_.POLLING_MS,
      challengeCategories: Config_.CHALLENGE_CATEGORIES,
      ideaCategories: Config_.IDEA_CATEGORIES,
      canGoogleFacilitatorLogin: canGoogleAuth,
      activeGoogleEmailHint: canGoogleAuth ? email : '',
      serverNow: SecurityService_.nowIso_()
    };
  });
}

function joinTrainingBatch(payload) {
  return executeApi_(function() {
    return ParticipantService_.joinBatch_(payload);
  }, 'Berhasil bergabung ke ruang pelatihan.');
}

function restoreParticipantSession(payload) {
  return executeApi_(function() {
    return ParticipantService_.restoreSession_(payload);
  }, 'Sesi belajar berhasil dipulihkan.');
}

function authenticateFacilitator(payload) {
  return executeApi_(function() {
    return AuthService_.authenticateFacilitator_(payload);
  }, 'Berhasil masuk ke dashboard fasilitator.');
}

function logoutSession(token) {
  return executeApi_(function() {
    return AuthService_.logout_(token);
  }, 'Anda telah keluar dari sesi.');
}

function issueProjectorAccess(token, batchId) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    const batch = TrainingService_.getBatchById_(batchId);
    const issued = AuthService_.issueProjectorToken_(batch.batch_id, batch.batch_code, sess.actorId);
    return {
      projectorToken: issued.token,
      expiresAt: issued.expiresAt,
      batchId: batch.batch_id,
      batchCode: batch.batch_code
    };
  }, 'Token layar proyektor berhasil diterbitkan.');
}

function connectProjectorWithCode(payload) {
  return executeApi_(function() {
    return AuthService_.authenticateProjector_(payload);
  }, 'Layar proyektor terhubung.');
}

// ============================================================================
// ENDPOINT PESERTA
// ============================================================================

function getParticipantContext(token) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    return ParticipantService_.getParticipantContext_(sess.participantId, sess.batchId);
  });
}

function getAvailableSessions(token, batchIdForFacilitator) {
  return executeApi_(function() {
    const sess = AuthService_.requireRole_(token, ['participant', 'facilitator']);
    if (sess.role === 'facilitator') {
      if (!batchIdForFacilitator) throw SecurityService_.createError_('VALIDATION_ERROR', 'Pilih angkatan pelatihan terlebih dahulu.');
      return SessionService_.getAvailableSessions_(batchIdForFacilitator, null, true);
    }
    return SessionService_.getAvailableSessions_(sess.batchId, sess.participantId, false);
  });
}

function getSessionContent(token, sessionId, batchIdForFacilitator) {
  return executeApi_(function() {
    const sess = AuthService_.requireRole_(token, ['participant', 'facilitator']);
    if (sess.role === 'facilitator') {
      return SessionService_.getSessionContent_(batchIdForFacilitator, sessionId, 'facilitator', null);
    }
    return SessionService_.getSessionContent_(sess.batchId, sessionId, 'participant', sess.participantId);
  });
}

function getExerciseConfiguration(token, exerciseId, batchIdForFacilitator) {
  return executeApi_(function() {
    const sess = AuthService_.requireRole_(token, ['participant', 'facilitator']);
    const batchId = sess.role === 'facilitator' ? batchIdForFacilitator : sess.batchId;
    const ex = ExerciseService_.getExerciseById_(exerciseId);
    const ctrl = ExerciseService_.getExerciseControl_(batchId, ex.session_id, ex.exercise_id);
    if (sess.role === 'participant' && ctrl.accessStatus === 'locked') {
      throw SecurityService_.createError_('EXERCISE_LOCKED', 'Latihan ini belum dibuka oleh fasilitator.');
    }
    return ExerciseService_.formatExerciseForClient_(ex, ctrl, sess.role);
  });
}

function getExerciseState(token, exerciseId, batchIdForFacilitator) {
  return executeApi_(function() {
    const sess = AuthService_.requireRole_(token, ['participant', 'facilitator']);
    const batchId = sess.role === 'facilitator' ? batchIdForFacilitator : sess.batchId;
    return ExerciseService_.getExerciseState_(batchId, exerciseId, sess.role);
  });
}

function saveDraft(token, exerciseId, payload) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    return ResponseService_.saveOrSubmitResponse_(sess, exerciseId, payload, true);
  }, 'Draf tersimpan.');
}

function submitResponse(token, exerciseId, payload) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    return ResponseService_.saveOrSubmitResponse_(sess, exerciseId, payload, false);
  }, 'Jawaban berhasil disimpan.');
}

function getOwnResponse(token, exerciseId) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    return ResponseService_.getOwnResponse_(sess, exerciseId);
  });
}

function getOwnAnalysis(token, exerciseId) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    const own = ResponseService_.getOwnResponse_(sess, exerciseId);
    if (!own || own.responseStatus !== 'submitted') return null;
    return own.analysis;
  });
}

function getParticipantProgress(token) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    return ResponseService_.getParticipantProgress_(sess.batchId, sess.participantId);
  });
}

function saveCommitment(token, payload) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    return ResponseService_.saveOrSubmitResponse_(sess, 'ACTION_COMMITMENT', payload, false);
  }, 'Komitmen 30 hari berhasil disimpan.');
}

function getOwnCommitments(token) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    return ResponseService_.getOwnCommitments_(sess.batchId, sess.participantId);
  });
}

function updateCommitmentStatus(token, commitmentId, status, followUpNote) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    return ResponseService_.updateCommitmentStatus_(sess, commitmentId, status, followUpNote);
  }, 'Status tindak lanjut komitmen diperbarui.');
}

function generateParticipantReport(token) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    return ReportService_.generateParticipantReport_(sess);
  });
}

// ============================================================================
// ENDPOINT DINDING GAGASAN & PEMILIHAN
// ============================================================================

function submitIdea(token, payload) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    return IdeaService_.submitIdea_(sess, payload);
  }, 'Gagasan Anda terkirim dan menunggu persetujuan fasilitator sebelum ditampilkan.');
}

function voteForIdea(token, ideaId, action) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    return IdeaService_.voteForIdea_(sess, ideaId, action);
  }, action === 'withdraw' ? 'Suara dicabut.' : 'Suara Anda berhasil dicatat.');
}

function getIdeaResults(token, batchIdForFacilitator) {
  return executeApi_(function() {
    const sess = AuthService_.requireRole_(token, ['participant', 'facilitator', 'projector']);
    const batchId = sess.role === 'facilitator' ? batchIdForFacilitator : sess.batchId;
    return IdeaService_.getIdeaResults_(batchId, sess.role, sess.participantId || null);
  });
}

function moderateIdea(token, batchId, ideaId, status) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return IdeaService_.moderateIdea_(batchId, ideaId, status, sess.actorId);
  }, 'Status moderasi gagasan diperbarui.');
}

function mergeIdeas(token, batchId, sourceIdeaId, targetIdeaId, updatedTargetText) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return IdeaService_.mergeIdeas_(batchId, sourceIdeaId, targetIdeaId, updatedTargetText, sess.actorId);
  }, 'Gagasan berhasil digabungkan beserta suara uniknya.');
}

// ============================================================================
// ENDPOINT FASILITATOR & AGREGASI
// ============================================================================

function listTrainingBatches(token) {
  return executeApi_(function() {
    AuthService_.requireFacilitator_(token);
    return TrainingService_.listBatches_();
  });
}

function createTrainingBatch(token, payload) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return TrainingService_.createBatch_(payload, sess.actorId);
  }, 'Angkatan pelatihan baru berhasil dibuat.');
}

function updateTrainingBatch(token, batchId, updates) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return TrainingService_.updateBatch_(batchId, updates, sess.actorId);
  }, 'Data angkatan diperbarui.');
}

function archiveTrainingBatch(token, batchId) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return TrainingService_.archiveBatch_(batchId, sess.actorId);
  }, 'Angkatan pelatihan berhasil diarsipkan.');
}

function purgeTrainingBatch(token, batchId, confirmationCode) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return TrainingService_.purgeBatchData_(batchId, confirmationCode, sess.actorId);
  }, 'Data angkatan telah dihapus sesuai kebijakan retensi.');
}

function resetTrainingBatch(token, batchId, confirmationCode) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return TrainingService_.resetBatchData_(batchId, confirmationCode, sess.actorId);
  }, 'Data uji coba angkatan berhasil direset bersih ke kondisi awal (0 peserta, semua latihan terkunci).');
}

function getFacilitatorDashboard(token, batchId) {
  return executeApi_(function() {
    AuthService_.requireFacilitator_(token);
    return FacilitatorService_.getDashboard_(batchId);
  });
}

function getParticipantsAndGroups(token, batchId) {
  return executeApi_(function() {
    AuthService_.requireFacilitator_(token);
    return ParticipantService_.listParticipantsAndGroups_(batchId);
  });
}

function createGroup(token, batchId, groupName) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return ParticipantService_.createGroup_(batchId, groupName, sess.actorId);
  }, 'Kelompok baru berhasil dibuat.');
}

function renameGroup(token, batchId, groupId, newName) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return ParticipantService_.renameGroup_(batchId, groupId, newName, sess.actorId);
  }, 'Nama kelompok diperbarui.');
}

function assignParticipantToGroup(token, batchId, participantId, groupId) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return ParticipantService_.assignParticipantToGroup_(batchId, participantId, groupId, sess.actorId);
  }, 'Penempatan peserta diperbarui.');
}

function setGroupRecorder(token, batchId, groupId, participantId) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return ParticipantService_.setGroupRecorder_(batchId, groupId, participantId, sess.actorId);
  }, 'Pencatat kelompok diperbarui.');
}

function updateSessionControl(token, batchId, payload) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return FacilitatorService_.updateSessionControl_(batchId, payload, sess.actorId);
  }, 'Kendali sesi/latihan diperbarui.');
}

function setActiveExercise(token, batchId, sessionId, exerciseId, timerMinutes) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return FacilitatorService_.setActiveExercise_(batchId, sessionId, exerciseId, timerMinutes, sess.actorId);
  }, 'Latihan dibuka.');
}

function revealDiscussion(token, batchId, sessionId, exerciseId, visible) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return FacilitatorService_.revealDiscussion_(batchId, sessionId, exerciseId, visible, sess.actorId);
  }, visible ? 'Pembahasan ditampilkan kepada peserta.' : 'Pembahasan disembunyikan.');
}

function getAggregateResults(token, batchId, exerciseId) {
  return executeApi_(function() {
    const sess = AuthService_.requireRole_(token, ['facilitator', 'participant', 'projector']);
    const targetBatch = sess.role === 'facilitator' ? batchId : sess.batchId;
    if (sess.role === 'participant') {
      const ex = ExerciseService_.getExerciseById_(exerciseId);
      const ctrl = ExerciseService_.getExerciseControl_(targetBatch, ex.session_id, ex.exercise_id);
      if (!ctrl.aggregateVisible) {
        throw SecurityService_.createError_('AGGREGATE_HIDDEN', 'Hasil gabungan belum dibuka oleh fasilitator.');
      }
      return AnalyticsService_.getAggregateResults_(targetBatch, exerciseId, { forProjector: true });
    }
    return AnalyticsService_.getAggregateResults_(targetBatch, exerciseId, { forProjector: sess.role === 'projector' });
  });
}

function getGroupResponses(token, batchId, exerciseId) {
  return executeApi_(function() {
    AuthService_.requireFacilitator_(token);
    return AnalyticsService_.getAggregateResults_(batchId, exerciseId, { forProjector: false });
  });
}

function updateFacilitatorSettings(token, payload) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return FacilitatorService_.updateSettings_(payload, sess.actorId);
  }, 'Pengaturan berhasil disimpan.');
}

function generateTrainingReport(token, batchId) {
  return executeApi_(function() {
    AuthService_.requireFacilitator_(token);
    return ReportService_.generateTrainingReport_(batchId);
  });
}

function exportTrainingData(token, batchId, exportType) {
  return executeApi_(function() {
    AuthService_.requireFacilitator_(token);
    return ReportService_.exportTrainingDataCsv_(batchId, exportType);
  }, 'Berkas CSV berhasil disiapkan.');
}

// ============================================================================
// ENDPOINT PROYEKTOR
// ============================================================================

function updateProjectorControl(token, batchId, payload) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return ProjectorService_.updateProjectorControl_(batchId, payload, sess.actorId);
  }, 'Tampilan layar proyektor diperbarui.');
}

function getProjectorData(token, batchIdForFacilitator) {
  return executeApi_(function() {
    const sess = AuthService_.requireProjectorOrFacilitator_(token);
    const targetBatch = sess.role === 'facilitator' ? batchIdForFacilitator : sess.batchId;
    return ProjectorService_.getProjectorData_(targetBatch);
  });
}

// ============================================================================
// ENDPOINT LIVE DECK (MODE PRESENTASI 2-HALAMAN TERPADU & CEPAT)
// ============================================================================

function getFacilitatorDeckBootstrap(token, batchIdOptional) {
  return executeApi_(function() {
    AuthService_.requireFacilitator_(token);
    return LiveDeckService_.getFacilitatorDeckBootstrap_(batchIdOptional);
  });
}

function pollFacilitatorSlideLive(token, batchId, exerciseIdOptional) {
  return executeApi_(function() {
    AuthService_.requireFacilitator_(token);
    return LiveDeckService_.pollFacilitatorSlideLive_(batchId, exerciseIdOptional);
  });
}

function setLiveDeckSlide(token, batchId, payload) {
  return executeApi_(function() {
    const sess = AuthService_.requireFacilitator_(token);
    return LiveDeckService_.setLiveDeckSlide_(batchId, payload, sess.actorId);
  }, 'Slide diperbarui.');
}

function getParticipantLiveSync(token) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    return LiveDeckService_.getParticipantLiveSync_(sess);
  });
}

function pollParticipantExercise(token, lastKnownRev) {
  return executeApi_(function() {
    const sess = AuthService_.requireParticipant_(token);
    return LiveDeckService_.pollParticipantExercise_(sess, lastKnownRev);
  });
}

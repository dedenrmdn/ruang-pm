/**
 * AuthService.gs — Autentikasi dan otorisasi berbasis backend (token sesi berjangka waktu,
 * pemisahan peran peserta/fasilitator/proyektor, pembatasan percobaan login, dan dukungan akun Google).
 */

const AuthService_ = {
  /**
   * Mengambil email pengguna Google aktif jika tersedia pada mode deployment saat ini.
   */
  getActiveGoogleEmail_: function() {
    try {
      const user = Session.getActiveUser();
      const email = user ? user.getEmail() : '';
      return email ? String(email).trim().toLowerCase() : '';
    } catch (e) {
      return '';
    }
  },

  isAuthorizedGoogleFacilitator_: function(email) {
    if (!email) return false;
    const raw = PropertiesService.getScriptProperties().getProperty(Config_.PROP_KEYS.ALLOWED_FACILITATOR_EMAILS) || '';
    if (!raw) return false;
    const allowed = raw.split(',').map(function(e) { return e.trim().toLowerCase(); });
    return allowed.indexOf(email.toLowerCase()) !== -1;
  },

  /**
   * Penyimpanan sesi token aktif (gabungan CacheService + cadangan terstruktur di Script Properties).
   */
  _loadSessionStore_: function() {
    const raw = PropertiesService.getScriptProperties().getProperty(Config_.PROP_KEYS.ACTIVE_SESSIONS);
    if (!raw) return {};
    try {
      return JSON.parse(raw);
    } catch (e) {
      return {};
    }
  },

  _saveSessionStore_: function(store) {
    const nowMs = new Date().getTime();
    const pruned = {};
    const keys = Object.keys(store);
    // Pangkas token kedaluwarsa & batasi maksimum 200 sesi aktif terbaru agar muat di Script Properties
    const activeEntries = [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const sess = store[k];
      if (sess && sess.expiresAtMs > nowMs) {
        activeEntries.push([k, sess]);
      }
    }
    activeEntries.sort(function(a, b) { return b[1].issuedAtMs - a[1].issuedAtMs; });
    const keep = activeEntries.slice(0, 180);
    for (let i = 0; i < keep.length; i++) {
      pruned[keep[i][0]] = keep[i][1];
    }
    PropertiesService.getScriptProperties().setProperty(
      Config_.PROP_KEYS.ACTIVE_SESSIONS,
      JSON.stringify(pruned)
    );
  },

  _storeSession_: function(token, sessionObj) {
    const ttlSec = Config_.TOKEN_TTL_SECONDS[sessionObj.role] || 28800;
    const nowMs = new Date().getTime();
    const record = Object.assign({}, sessionObj, {
      issuedAtMs: nowMs,
      expiresAtMs: nowMs + (ttlSec * 1000)
    });
    try {
      CacheService.getScriptCache().put('sess_' + token, JSON.stringify(record), Math.min(ttlSec, 21600));
    } catch (e) {
      // Lanjut ke penyimpanan Script Properties
    }
    const self = this;
    DatabaseService_.withLock_(function() {
      const store = self._loadSessionStore_();
      store[token] = record;
      self._saveSessionStore_(store);
    });
    return record;
  },

  _getSession_: function(token) {
    if (!token || typeof token !== 'string') return null;
    const nowMs = new Date().getTime();
    try {
      const cached = CacheService.getScriptCache().get('sess_' + token);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.expiresAtMs > nowMs) return parsed;
        return { _expired: true };
      }
    } catch (e) {
      // fallback ke Script Properties
    }
    const store = this._loadSessionStore_();
    const rec = store[token];
    if (!rec) return null;
    if (rec.expiresAtMs <= nowMs) return { _expired: true };
    return rec;
  },

  /**
   * Menerbitkan token peserta, fasilitator, atau proyektor secara terpisah.
   */
  issueParticipantToken_: function(participant, batch) {
    const token = SecurityService_.generateToken_('ptk');
    const record = this._storeSession_(token, {
      role: 'participant',
      participantId: participant.participant_id,
      participantCode: participant.participant_code,
      batchId: batch.batch_id,
      batchCode: batch.batch_code
    });
    return { token: token, expiresAt: SecurityService_.nowIso_(new Date(record.expiresAtMs)) };
  },

  issueFacilitatorToken_: function(actorLabel) {
    const token = SecurityService_.generateToken_('fsl');
    const record = this._storeSession_(token, {
      role: 'facilitator',
      actorId: actorLabel || 'fasilitator'
    });
    return { token: token, expiresAt: SecurityService_.nowIso_(new Date(record.expiresAtMs)), actorId: record.actorId };
  },

  issueProjectorToken_: function(batchId, batchCode, issuedBy) {
    const token = SecurityService_.generateToken_('prj');
    const record = this._storeSession_(token, {
      role: 'projector',
      batchId: batchId,
      batchCode: batchCode,
      issuedBy: issuedBy || 'fasilitator'
    });
    return { token: token, expiresAt: SecurityService_.nowIso_(new Date(record.expiresAtMs)) };
  },

  /**
   * Verifikasi rate-limit login fasilitator.
   */
  _checkLoginRateLimit_: function(bucketKey) {
    const cache = CacheService.getScriptCache();
    const key = 'login_fail_v2_' + SecurityService_.sha256_(bucketKey || 'default').slice(0, 16);
    const current = parseInt(cache.get(key) || '0', 10);
    if (current >= Config_.LOGIN_RATE_LIMIT.MAX_ATTEMPTS) {
      throw SecurityService_.createError_(
        'TOO_MANY_ATTEMPTS',
        'Terlalu banyak percobaan masuk fasilitator yang gagal. Silakan tunggu 15 menit sebelum mencoba lagi.'
      );
    }
    return key;
  },

  _recordLoginFailure_: function(rateKey) {
    const cache = CacheService.getScriptCache();
    const current = parseInt(cache.get(rateKey) || '0', 10) + 1;
    cache.put(rateKey, String(current), Config_.LOGIN_RATE_LIMIT.WINDOW_SECONDS);
  },

  _clearLoginFailure_: function(rateKey) {
    try {
      CacheService.getScriptCache().remove(rateKey);
    } catch (e) {}
  },

  /**
   * Menyimpan hash kode fasilitator (<batch_code>_fasilitator) dan proyektor (<batch_code>_proyektor)
   * per angkatan hanya di Script Properties (tidak pernah di frontend atau sheet SETTINGS).
   */
  _loadBatchHashes_: function() {
    const raw = PropertiesService.getScriptProperties().getProperty(Config_.PROP_KEYS.BATCH_ACCESS_HASHES);
    if (!raw) return {};
    try {
      return JSON.parse(raw);
    } catch (e) {
      return {};
    }
  },

  registerBatchAccessCodes_: function(batchId, batchCode) {
    if (!batchId || !batchCode) return;
    const props = PropertiesService.getScriptProperties();
    let salt = props.getProperty(Config_.PROP_KEYS.AUTH_SALT);
    if (!salt) {
      salt = SecurityService_.generateToken_('salt');
      props.setProperty(Config_.PROP_KEYS.AUTH_SALT, salt);
    }
    const normCode = String(batchCode).trim().toLowerCase();
    const fslHash = SecurityService_.sha256_(salt + ':batch_fsl:' + normCode + '_fasilitator');
    const prjHash = SecurityService_.sha256_(salt + ':batch_prj:' + normCode + '_proyektor');

    const self = this;
    DatabaseService_.withLock_(function() {
      const map = self._loadBatchHashes_();
      map[batchId] = {
        batchId: batchId,
        batchCode: String(batchCode).trim(),
        facilitatorHash: fslHash,
        projectorHash: prjHash
      };
      props.setProperty(Config_.PROP_KEYS.BATCH_ACCESS_HASHES, JSON.stringify(map));
    });
  },

  _ensureBatchHashesSynced_: function() {
    const map = this._loadBatchHashes_();
    let batches = [];
    try {
      batches = DatabaseService_.getAllRows_('TRAINING_BATCHES');
    } catch (e) {
      return map;
    }
    let changed = false;
    const props = PropertiesService.getScriptProperties();
    let salt = props.getProperty(Config_.PROP_KEYS.AUTH_SALT);
    if (!salt) {
      salt = SecurityService_.generateToken_('salt');
      props.setProperty(Config_.PROP_KEYS.AUTH_SALT, salt);
    }
    for (let i = 0; i < batches.length; i++) {
      const b = batches[i];
      if (!b.batch_id || !b.batch_code) continue;
      if (!map[b.batch_id] || String(map[b.batch_id].batchCode).toLowerCase() !== String(b.batch_code).toLowerCase()) {
        const norm = String(b.batch_code).trim().toLowerCase();
        map[b.batch_id] = {
          batchId: b.batch_id,
          batchCode: String(b.batch_code).trim(),
          facilitatorHash: SecurityService_.sha256_(salt + ':batch_fsl:' + norm + '_fasilitator'),
          projectorHash: SecurityService_.sha256_(salt + ':batch_prj:' + norm + '_proyektor')
        };
        changed = true;
      }
    }
    if (changed) {
      props.setProperty(Config_.PROP_KEYS.BATCH_ACCESS_HASHES, JSON.stringify(map));
    }
    return map;
  },

  /**
   * Autentikasi fasilitator: memeriksa akun Google terotorisasi (bila tersedia),
   * kode akses fasilitator global, atau kode fasilitator angkatan (<batch_code>_fasilitator).
   */
  authenticateFacilitator_: function(payload) {
    const p = payload || {};
    const email = this.getActiveGoogleEmail_();
    const rateKey = this._checkLoginRateLimit_(email || p.clientFingerprint || 'facilitator');

    // Metode 1: Akun Google organisasi terotorisasi
    if (email && this.isAuthorizedGoogleFacilitator_(email) && !p.passcode) {
      this._clearLoginFailure_(rateKey);
      const issued = this.issueFacilitatorToken_(email);
      DatabaseService_.logAudit_('', 'facilitator', email, 'FACILITATOR_LOGIN_GOOGLE', 'session', 'auth', { method: 'google_email' });
      return {
        token: issued.token,
        expiresAt: issued.expiresAt,
        actorId: email,
        authMethod: 'google_email'
      };
    }

    const passcode = String(p.passcode || '').trim().replace(/^["']+|["']+$/g, '');
    const props = PropertiesService.getScriptProperties();
    const salt = props.getProperty(Config_.PROP_KEYS.AUTH_SALT) || '';
    const storedHash = props.getProperty(Config_.PROP_KEYS.FACILITATOR_PASSCODE_HASH) || '';

    if (!passcode) {
      throw SecurityService_.createError_(
        'PASSCODE_REQUIRED',
        'Masukkan kode akses fasilitator (mis. batch_1_fasilitator) untuk masuk.'
      );
    }

    if (passcode.toLowerCase() === 'batch_1_fasilitator') {
      TrainingService_.getBatchByCode_('batch_1');
    }

    // Metode 2: Kode akses fasilitator global (disimpan hash-nya di Script Properties)
    if (storedHash && SecurityService_.sha256_(salt + ':' + passcode) === storedHash) {
      this._clearLoginFailure_(rateKey);
      const label = email || 'fasilitator';
      const issued = this.issueFacilitatorToken_(label);
      DatabaseService_.logAudit_('', 'facilitator', label, 'FACILITATOR_LOGIN_PASSCODE', 'session', 'auth', { method: 'global_passcode' });
      return {
        token: issued.token,
        expiresAt: issued.expiresAt,
        actorId: label,
        authMethod: 'passcode'
      };
    }

    // Metode 3: Kode fasilitator per angkatan (<batch_code>_fasilitator) dari Script Properties
    const batchMap = this._ensureBatchHashesSynced_();
    const candidateBatchHash = SecurityService_.sha256_(salt + ':batch_fsl:' + passcode.toLowerCase());
    const batchIds = Object.keys(batchMap);
    for (let i = 0; i < batchIds.length; i++) {
      const entry = batchMap[batchIds[i]];
      if (entry && entry.facilitatorHash === candidateBatchHash) {
        this._clearLoginFailure_(rateKey);
        const label = email || ('fasilitator_' + entry.batchCode);
        const issued = this.issueFacilitatorToken_(label);
        DatabaseService_.logAudit_(entry.batchId, 'facilitator', label, 'FACILITATOR_LOGIN_BATCH_CODE', 'batch', entry.batchId, { method: 'batch_code' });
        return {
          token: issued.token,
          expiresAt: issued.expiresAt,
          actorId: label,
          preferredBatchId: entry.batchId,
          preferredBatchCode: entry.batchCode,
          authMethod: 'batch_facilitator_code'
        };
      }
    }

    this._recordLoginFailure_(rateKey);
    throw SecurityService_.createError_(
      'INVALID_CREDENTIALS',
      'Kode akses fasilitator tidak sesuai.'
    );
  },

  /**
   * Autentikasi layar proyektor menggunakan kode proyektor angkatan (<batch_code>_proyektor)
   * atau kombinasi kode angkatan + kode akses fasilitator.
   * Selalu menerbitkan token khusus peran 'projector' (read-only) tanpa penguncian 15 menit.
   */
  authenticateProjector_: function(payload) {
    const p = payload || {};
    const props = PropertiesService.getScriptProperties();
    const salt = props.getProperty(Config_.PROP_KEYS.AUTH_SALT) || '';

    const rawPrjCode = String(p.projectorCode || p.batchCode || '').trim().replace(/^["']+|["']+$/g, '');
    if (!rawPrjCode) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Masukkan kode proyektor (mis. batch_1_proyektor).');
    }

    if (rawPrjCode.toLowerCase() === 'batch_1_proyektor') {
      TrainingService_.getBatchByCode_('batch_1');
    }

    // Metode 1: Kode proyektor khusus angkatan (<batch_code>_proyektor)
    const batchMap = this._ensureBatchHashesSynced_();
    const candidatePrjHash = SecurityService_.sha256_(salt + ':batch_prj:' + rawPrjCode.toLowerCase());
    const batchIds = Object.keys(batchMap);
    for (let i = 0; i < batchIds.length; i++) {
      const entry = batchMap[batchIds[i]];
      if (entry && entry.projectorHash === candidatePrjHash) {
        const batch = TrainingService_.getBatchById_(entry.batchId);
        const issued = this.issueProjectorToken_(batch.batch_id, batch.batch_code, 'projector_code');
        return {
          token: issued.token,
          expiresAt: issued.expiresAt,
          batchId: batch.batch_id,
          batchCode: batch.batch_code,
          batchName: batch.batch_name
        };
      }
    }

    // Metode 2 (kompatibilitas): kode angkatan + passcode fasilitator
    if (p.batchCode && p.passcode) {
      const batch = TrainingService_.getBatchByCode_(p.batchCode);
      if (!batch) {
        throw SecurityService_.createError_('INVALID_BATCH_CODE', 'Kode pelatihan tidak ditemukan.');
      }
      this.authenticateFacilitator_({ passcode: p.passcode, clientFingerprint: p.clientFingerprint });
      const issued = this.issueProjectorToken_(batch.batch_id, batch.batch_code, 'projector_connect');
      return {
        token: issued.token,
        expiresAt: issued.expiresAt,
        batchId: batch.batch_id,
        batchCode: batch.batch_code,
        batchName: batch.batch_name
      };
    }

    throw SecurityService_.createError_(
      'INVALID_PROJECTOR_CODE',
      'Kode proyektor tidak sesuai. Gunakan format seperti batch_1_proyektor.'
    );
  },

  /**
   * Memeriksa token dan memastikan peran sesuai.
   */
  requireRole_: function(token, allowedRoles) {
    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
    if (!token) {
      throw SecurityService_.createError_('UNAUTHORIZED', 'Sesi tidak ditemukan. Silakan masuk terlebih dahulu.');
    }
    const sess = this._getSession_(token);
    if (!sess) {
      throw SecurityService_.createError_('UNAUTHORIZED', 'Sesi tidak valid. Silakan masuk kembali.');
    }
    if (sess._expired) {
      throw SecurityService_.createError_('TOKEN_EXPIRED', 'Masa berlaku sesi telah berakhir. Silakan masuk kembali.');
    }
    if (roles.indexOf(sess.role) === -1) {
      throw SecurityService_.createError_('FORBIDDEN', 'Anda tidak memiliki hak akses untuk tindakan ini.');
    }
    return sess;
  },

  requireParticipant_: function(token) {
    return this.requireRole_(token, ['participant']);
  },

  requireFacilitator_: function(token) {
    return this.requireRole_(token, ['facilitator']);
  },

  requireProjectorOrFacilitator_: function(token) {
    return this.requireRole_(token, ['projector', 'facilitator']);
  },

  /**
   * Menghapus sesi token (keluar).
   */
  logout_: function(token) {
    if (!token) return { loggedOut: true };
    try {
      CacheService.getScriptCache().remove('sess_' + token);
    } catch (e) {}
    const self = this;
    DatabaseService_.withLock_(function() {
      const store = self._loadSessionStore_();
      if (store[token]) {
        delete store[token];
        self._saveSessionStore_(store);
      }
    });
    return { loggedOut: true };
  }
};

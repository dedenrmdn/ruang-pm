/**
 * DatabaseService.gs — Lapisan akses data Google Sheets (batch read/write, upsert,
 * pengendalian konkurensi dengan LockService, cache agregasi dengan CacheService).
 */

const DatabaseService_ = {
  _ssCache: null,
  _tableCache: {},
  STATIC_CURRICULUM_SHEETS: ['SESSIONS', 'MATERIALS', 'EXERCISES'],

  invalidateTableCache_: function(sheetName) {
    if (sheetName) {
      delete this._tableCache[sheetName];
      if (this.STATIC_CURRICULUM_SHEETS.indexOf(sheetName) !== -1) {
        try { CacheService.getScriptCache().remove('curr_sheet_' + sheetName); } catch (e) {}
      }
    } else {
      this._tableCache = {};
    }
  },

  getSpreadsheet_: function() {
    if (this._ssCache) return this._ssCache;
    const props = PropertiesService.getScriptProperties();
    const id = props.getProperty(Config_.PROP_KEYS.DB_SPREADSHEET_ID);
    let ss = null;
    if (id) {
      try {
        ss = SpreadsheetApp.openById(id);
      } catch (e) {
        throw SecurityService_.createError_(
          'DB_NOT_FOUND',
          'Spreadsheet basis data tidak dapat diakses. Periksa konfigurasi DATABASE_SPREADSHEET_ID di Script Properties.'
        );
      }
    } else {
      try {
        ss = SpreadsheetApp.getActiveSpreadsheet();
      } catch (e) {
        ss = null;
      }
      if (ss) {
        props.setProperty(Config_.PROP_KEYS.DB_SPREADSHEET_ID, ss.getId());
      }
    }
    if (!ss) {
      throw SecurityService_.createError_(
        'DB_NOT_CONFIGURED',
        'Basis data belum dikonfigurasi. Jalankan setupDatabase() pada editor Google Apps Script terlebih dahulu.'
      );
    }
    this._ssCache = ss;
    return ss;
  },

  resetSpreadsheetCache_: function() {
    this._ssCache = null;
    this._tableCache = {};
  },

  getSheet_: function(sheetName) {
    const ss = this.getSpreadsheet_();
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      throw SecurityService_.createError_(
        'SHEET_MISSING',
        'Worksheet "' + sheetName + '" belum tersedia. Jalankan setupDatabase().'
      );
    }
    return sheet;
  },

  /**
   * Eksekusi dengan LockService untuk mencegah konflik penulisan serentak.
   */
  withLock_: function(fn, timeoutMs) {
    const lock = LockService.getScriptLock();
    const acquired = lock.tryLock(timeoutMs || 15000);
    if (!acquired) {
      throw SecurityService_.createError_(
        'LOCK_TIMEOUT',
        'Sistem sedang sibuk memproses pengiriman peserta lain. Silakan coba kirim ulang beberapa detik lagi.'
      );
    }
    try {
      return fn();
    } finally {
      lock.releaseLock();
    }
  },

  /**
   * Membaca seluruh baris sheet dalam satu pemanggilan getValues() dengan cache per-eksekusi
   * (dan CacheService untuk tabel kurikulum statis SESSIONS/MATERIALS/EXERCISES).
   */
  getAllRows_: function(sheetName) {
    if (this._tableCache[sheetName]) {
      return this._tableCache[sheetName];
    }
    const isStaticCurr = this.STATIC_CURRICULUM_SHEETS.indexOf(sheetName) !== -1;
    if (isStaticCurr) {
      const cachedCurr = this.getCachedJson_('curr_sheet_' + sheetName);
      if (Array.isArray(cachedCurr) && cachedCurr.length > 0) {
        this._tableCache[sheetName] = cachedCurr;
        return cachedCurr;
      }
    }
    const sheet = this.getSheet_(sheetName);
    const lastRow = sheet.getLastRow();
    const headers = Config_.SHEETS[sheetName];
    if (!headers) {
      throw SecurityService_.createError_('UNKNOWN_SHEET', 'Skema sheet tidak dikenal: ' + sheetName);
    }
    if (lastRow <= 1) {
      this._tableCache[sheetName] = [];
      return [];
    }
    const numCols = headers.length;
    const values = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
    const rows = [];
    for (let i = 0; i < values.length; i++) {
      const rowArr = values[i];
      // Lewati baris kosong sepenuhnya
      let hasAny = false;
      for (let c = 0; c < numCols; c++) {
        if (rowArr[c] !== '' && rowArr[c] !== null && rowArr[c] !== undefined) {
          hasAny = true;
          break;
        }
      }
      if (!hasAny) continue;
      const obj = { _rowIndex: i + 2 };
      for (let c = 0; c < numCols; c++) {
        let cellVal = rowArr[c];
        if (cellVal instanceof Date) {
          cellVal = headers[c] === 'training_date'
            ? Utilities.formatDate(cellVal, Config_.TIMEZONE, 'yyyy-MM-dd')
            : SecurityService_.nowIso_(cellVal);
        }
        obj[headers[c]] = cellVal;
      }
      rows.push(obj);
    }
    this._tableCache[sheetName] = rows;
    if (isStaticCurr && rows.length > 0) {
      this.setCachedJson_('curr_sheet_' + sheetName, rows, 600);
    }
    return rows;
  },

  findRows_: function(sheetName, predicate) {
    const rows = this.getAllRows_(sheetName);
    if (!predicate) return rows;
    return rows.filter(predicate);
  },

  findOne_: function(sheetName, predicate) {
    const rows = this.getAllRows_(sheetName);
    for (let i = 0; i < rows.length; i++) {
      if (predicate(rows[i])) return rows[i];
    }
    return null;
  },

  _serializeRow_: function(sheetName, obj) {
    const headers = Config_.SHEETS[sheetName];
    const safeFields = Config_.SHEET_TEXT_SAFE_FIELDS[sheetName] || [];
    const arr = [];
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      let val = obj[key];
      if (val === undefined || val === null) {
        val = '';
      } else if (typeof val === 'object') {
        val = JSON.stringify(val);
      } else if (safeFields.indexOf(key) !== -1 && typeof val === 'string') {
        val = SecurityService_.sanitizeForSheet_(val);
      }
      arr.push(val);
    }
    return arr;
  },

  appendRow_: function(sheetName, obj, alreadyLocked) {
    const self = this;
    const exec = function() {
      const sheet = self.getSheet_(sheetName);
      const rowArr = self._serializeRow_(sheetName, obj);
      const nextRow = Math.max(sheet.getLastRow() + 1, 2);
      sheet.getRange(nextRow, 1, 1, rowArr.length).setValues([rowArr]);
      self.invalidateTableCache_(sheetName);
      const saved = Object.assign({}, obj, { _rowIndex: nextRow });
      return saved;
    };
    return alreadyLocked ? exec() : this.withLock_(exec);
  },

  appendRows_: function(sheetName, objs, alreadyLocked) {
    if (!objs || objs.length === 0) return [];
    const self = this;
    const exec = function() {
      const sheet = self.getSheet_(sheetName);
      const matrix = objs.map(function(o) {
        return self._serializeRow_(sheetName, o);
      });
      const startRow = Math.max(sheet.getLastRow() + 1, 2);
      sheet.getRange(startRow, 1, matrix.length, matrix[0].length).setValues(matrix);
      self.invalidateTableCache_(sheetName);
      return objs;
    };
    return alreadyLocked ? exec() : this.withLock_(exec);
  },

  updateRowByIndex_: function(sheetName, rowIndex, obj, alreadyLocked) {
    const self = this;
    const exec = function() {
      const sheet = self.getSheet_(sheetName);
      const rowArr = self._serializeRow_(sheetName, obj);
      sheet.getRange(rowIndex, 1, 1, rowArr.length).setValues([rowArr]);
      self.invalidateTableCache_(sheetName);
      return Object.assign({}, obj, { _rowIndex: rowIndex });
    };
    return alreadyLocked ? exec() : this.withLock_(exec);
  },

  /**
   * Upsert atomik: mencari baris cocok di dalam LockService, lalu memperbarui atau menambah.
   */
  upsertRow_: function(sheetName, matchFn, buildObjFn) {
    const self = this;
    return this.withLock_(function() {
      self.invalidateTableCache_(sheetName);
      const existing = self.findOne_(sheetName, matchFn);
      const nextObj = buildObjFn(existing);
      if (existing && existing._rowIndex) {
        return self.updateRowByIndex_(sheetName, existing._rowIndex, nextObj, true);
      }
      return self.appendRow_(sheetName, nextObj, true);
    });
  },

  /**
   * Menghapus baris yang cocok (dari bawah ke atas agar indeks tidak bergeser).
   */
  deleteRows_: function(sheetName, predicate) {
    const self = this;
    return this.withLock_(function() {
      self.invalidateTableCache_(sheetName);
      const sheet = self.getSheet_(sheetName);
      const rows = self.getAllRows_(sheetName);
      const toDelete = [];
      for (let i = 0; i < rows.length; i++) {
        if (predicate(rows[i])) toDelete.push(rows[i]._rowIndex);
      }
      toDelete.sort(function(a, b) { return b - a; });
      for (let i = 0; i < toDelete.length; i++) {
        sheet.deleteRow(toDelete[i]);
      }
      self.invalidateTableCache_(sheetName);
      return toDelete.length;
    });
  },

  /**
   * Pengelolaan SETTINGS non-rahasia.
   */
  getSetting_: function(key, fallbackValue) {
    const row = this.findOne_('SETTINGS', function(r) { return r.key === key; });
    if (!row || row.value === '' || row.value === undefined) return fallbackValue;
    return row.value;
  },

  getSettingJson_: function(key, fallbackObj) {
    const raw = this.getSetting_(key, null);
    if (!raw) return fallbackObj;
    try {
      return typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch (e) {
      return fallbackObj;
    }
  },

  setSetting_: function(key, value, description) {
    const now = SecurityService_.nowIso_();
    const serialized = (typeof value === 'object' && value !== null) ? JSON.stringify(value) : String(value);
    return this.upsertRow_(
      'SETTINGS',
      function(r) { return r.key === key; },
      function(existing) {
        return {
          key: key,
          value: serialized,
          description: description || (existing ? existing.description : ''),
          updated_at: now
        };
      }
    );
  },

  /**
   * Cache agregasi berbasis versi per angkatan agar invalidasi cepat dan atomik.
   */
  getBatchCacheVersion_: function(batchId) {
    try {
      const cache = CacheService.getScriptCache();
      const v = cache.get('ver_' + batchId);
      return v || '1';
    } catch (e) {
      return '1';
    }
  },

  bumpBatchCacheVersion_: function(batchId) {
    if (!batchId) return;
    try {
      const cache = CacheService.getScriptCache();
      const next = Utilities.getUuid().slice(0, 12);
      cache.put('ver_' + batchId, next, 21600);
    } catch (e) {
      // Abaikan jika cache sementara tidak tersedia
    }
  },

  getCachedJson_: function(key) {
    try {
      const raw = CacheService.getScriptCache().get(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },

  setCachedJson_: function(key, obj, ttlSeconds) {
    try {
      const raw = JSON.stringify(obj);
      if (raw.length < 95000) {
        CacheService.getScriptCache().put(key, raw, ttlSeconds || 45);
      }
    } catch (e) {
      // Abaikan apabila melebihi batas ukuran entri cache GAS (100KB)
    }
  },

  /**
   * Mencatat jejak audit administratif secara aman.
   */
  logAudit_: function(batchId, actorType, actorId, actionType, targetType, targetId, metadataObj) {
    try {
      const cleanMeta = SecurityService_.scrubAuditMetadata_(metadataObj || {});
      this.appendRow_('AUDIT_LOG', {
        log_id: Utilities.getUuid(),
        batch_id: batchId || '',
        actor_type: actorType || 'system',
        actor_id: actorId || 'system',
        action_type: actionType || 'UNKNOWN',
        target_type: targetType || '',
        target_id: targetId || '',
        metadata_json: JSON.stringify(cleanMeta),
        created_at: SecurityService_.nowIso_()
      });
    } catch (e) {
      // Jangan menggagalkan transaksi utama hanya karena pencatatan audit
    }
  },

  parseJsonSafe_: function(val, fallback) {
    if (val === null || val === undefined || val === '') return fallback;
    if (typeof val === 'object') return val;
    try {
      return JSON.parse(String(val));
    } catch (e) {
      return fallback;
    }
  },

  toBool_: function(val) {
    if (val === true || val === 'TRUE' || val === 'true' || val === 1 || val === '1') return true;
    return false;
  }
};

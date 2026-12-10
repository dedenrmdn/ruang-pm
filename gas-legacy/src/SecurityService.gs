/**
 * SecurityService.gs — Sanitasi input/output, pencegahan XSS & formula injection,
 * hashing SHA-256, pembuatan kode unik, dan utilitas format Bahasa Indonesia.
 */

const SecurityService_ = {
  /**
   * Menghasilkan timestamp ISO-8601 pada zona waktu Asia/Jakarta.
   */
  nowIso_: function(dateObj) {
    const d = dateObj || new Date();
    return Utilities.formatDate(d, Config_.TIMEZONE, "yyyy-MM-dd'T'HH:mm:ss'+07:00'");
  },

  /**
   * Format tanggal Bahasa Indonesia: DD MMMM YYYY (mis. 09 Desember 2026).
   */
  formatDateId_: function(dateStrOrObj) {
    if (!dateStrOrObj) return '-';
    let d;
    if (dateStrOrObj instanceof Date) {
      d = dateStrOrObj;
    } else {
      const parsed = new Date(dateStrOrObj);
      if (isNaN(parsed.getTime())) return String(dateStrOrObj);
      d = parsed;
    }
    const day = Utilities.formatDate(d, Config_.TIMEZONE, 'dd');
    const monthIdx = parseInt(Utilities.formatDate(d, Config_.TIMEZONE, 'MM'), 10) - 1;
    const year = Utilities.formatDate(d, Config_.TIMEZONE, 'yyyy');
    return day + ' ' + (Config_.MONTHS_ID[monthIdx] || '') + ' ' + year;
  },

  /**
   * Format angka menjadi Rupiah Indonesia tanpa desimal (mis. Rp4.000.000.000).
   */
  formatRupiah_: function(num) {
    const n = Number(num);
    if (isNaN(n)) return 'Rp0';
    const negative = n < 0;
    const absStr = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (negative ? '-Rp' : 'Rp') + absStr;
  },

  /**
   * Hash SHA-256 mengembalikan string heksadesimal.
   */
  sha256_: function(input) {
    const raw = Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      String(input),
      Utilities.Charset.UTF_8
    );
    return raw.map(function(b) {
      const v = (b < 0) ? b + 256 : b;
      return ('0' + v.toString(16)).slice(-2);
    }).join('');
  },

  /**
   * Membuat token acak yang tidak mudah ditebak.
   */
  generateToken_: function(prefix) {
    const seed = Utilities.getUuid() + ':' + new Date().getTime() + ':' + Math.random() + ':' + Utilities.getUuid();
    return (prefix || 'tk') + '_' + this.sha256_(seed).slice(0, 40);
  },

  /**
   * Membuat kode singkat mudah dibaca (tanpa huruf ambigu O/0/I/1/L).
   */
  generateShortCode_: function(prefix, length) {
    const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const len = length || 4;
    let code = '';
    for (let i = 0; i < len; i++) {
      const idx = Math.floor(Math.random() * alphabet.length);
      code += alphabet.charAt(idx);
    }
    return prefix ? (prefix + '-' + code) : code;
  },

  /**
   * Escape HTML untuk mencegah XSS ketika merender teks pengguna.
   */
  escapeHtml_: function(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  /**
   * Membersihkan tag script dan HTML berbahaya serta karakter kontrol dari teks input.
   */
  sanitizeText_: function(value, maxLength) {
    if (value === null || value === undefined) return '';
    let s = String(value);
    // Hilangkan blok script/style beserta isinya
    s = s.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
    s = s.replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '');
    // Hilangkan tag HTML
    s = s.replace(/<\/?[a-z][^>]*>/gi, '');
    // Hilangkan skema berbahaya
    s = s.replace(/javascript\s*:/gi, '');
    s = s.replace(/on\w+\s*=/gi, '');
    // Hilangkan karakter kontrol kecuali newline dan tab
    s = s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
    s = s.trim();
    const limit = maxLength || Config_.LIMITS.MAX_TEXT_MEDIUM;
    if (s.length > limit) {
      s = s.slice(0, limit);
    }
    return s;
  },

  /**
   * Sanitasi rekursif untuk struktur JSON input dari pengguna.
   */
  sanitizeDeep_: function(value, maxLength) {
    if (value === null || value === undefined) return value;
    if (typeof value === 'string') {
      return this.sanitizeText_(value, maxLength || Config_.LIMITS.MAX_TEXT_LONG);
    }
    if (Array.isArray(value)) {
      const self = this;
      return value.map(function(item) {
        return self.sanitizeDeep_(item, maxLength);
      });
    }
    if (typeof value === 'object') {
      const out = {};
      const keys = Object.keys(value);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
        out[k] = this.sanitizeDeep_(value[k], maxLength);
      }
      return out;
    }
    return value;
  },

  /**
   * Mencegah spreadsheet formula injection (karakter awal =, +, -, @, tab, CR).
   */
  sanitizeForSheet_: function(value) {
    if (typeof value !== 'string') return value;
    if (value.length === 0) return '';
    if (/^[=+\-@\t\r]/.test(value)) {
      return "'" + value;
    }
    return value;
  },

  /**
   * Mencegah CSV formula injection dan melakukan quoting RFC 4180.
   */
  sanitizeForCsv_: function(value) {
    if (value === null || value === undefined) return '""';
    let s = String(value);
    if (/^[=+\-@\t\r]/.test(s)) {
      s = "'" + s;
    }
    s = s.replace(/"/g, '""');
    return '"' + s + '"';
  },

  /**
   * Menyaring kunci sensitif sebelum menulis metadata ke AUDIT_LOG.
   */
  scrubAuditMetadata_: function(obj) {
    if (!obj || typeof obj !== 'object') return {};
    const forbidden = /token|pass|secret|hash|pin|reflection|private|answer|response_json/i;
    const out = {};
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (forbidden.test(k)) continue;
      const v = obj[k];
      if (typeof v === 'string') {
        out[k] = this.sanitizeText_(v, 180);
      } else if (typeof v === 'number' || typeof v === 'boolean') {
        out[k] = v;
      } else if (Array.isArray(v)) {
        out[k] = v.slice(0, 10);
      }
    }
    return out;
  },

  /**
   * Membuat objek error terstruktur untuk ditangkap oleh pembungkus API.
   */
  createError_: function(errorCode, message) {
    const err = new Error(message || 'Terjadi kesalahan pada sistem.');
    err.errorCode = errorCode || 'INTERNAL_ERROR';
    err.isAppError = true;
    return err;
  }
};

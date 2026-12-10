/**
 * tests/gasMock.js — Simulator runtime Google Apps Script (V8) di Node.js
 * untuk menjalankan dan memverifikasi file .gs produksi secara lokal tanpa akun Google.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class MockRange {
  constructor(sheet, row, col, numRows, numCols) {
    this.sheet = sheet;
    this.row = row;
    this.col = col;
    this.numRows = numRows;
    this.numCols = numCols;
  }

  getValues() {
    const out = [];
    for (let r = 0; r < this.numRows; r++) {
      const rowData = this.sheet._data[this.row - 1 + r] || [];
      const rowOut = [];
      for (let c = 0; c < this.numCols; c++) {
        const val = rowData[this.col - 1 + c];
        rowOut.push(val === undefined ? '' : val);
      }
      out.push(rowOut);
    }
    return out;
  }

  setValues(matrix) {
    for (let r = 0; r < matrix.length; r++) {
      const targetR = this.row - 1 + r;
      if (!this.sheet._data[targetR]) this.sheet._data[targetR] = [];
      for (let c = 0; c < matrix[r].length; c++) {
        this.sheet._data[targetR][this.col - 1 + c] = matrix[r][c];
      }
    }
    return this;
  }
}

class MockSheet {
  constructor(name) {
    this.name = name;
    this._data = [];
    this._frozenRows = 0;
  }

  getName() { return this.name; }
  setFrozenRows(n) { this._frozenRows = n; }
  getLastRow() { return this._data.length; }
  getLastColumn() {
    let max = 0;
    for (const r of this._data) {
      if (r && r.length > max) max = r.length;
    }
    return max;
  }
  getRange(row, col, numRows = 1, numCols = 1) {
    return new MockRange(this, row, col, numRows, numCols);
  }
  deleteRow(rowIndex) {
    this._data.splice(rowIndex - 1, 1);
  }
}

class MockSpreadsheet {
  constructor(id, name) {
    this.id = id;
    this.name = name;
    this._sheets = new Map();
  }
  getId() { return this.id; }
  getUrl() { return 'https://docs.google.com/spreadsheets/d/' + this.id; }
  getSheetByName(name) { return this._sheets.get(name) || null; }
  insertSheet(name) {
    const s = new MockSheet(name);
    this._sheets.set(name, s);
    return s;
  }
}

function createGasContext(srcDir) {
  const spreadsheets = new Map();
  let activeSpreadsheet = null;
  const scriptProps = new Map();
  const scriptCache = new Map();
  let activeEmail = '';

  const SpreadsheetApp = {
    create(name) {
      const id = 'mock_ss_' + crypto.randomUUID().slice(0, 8);
      const ss = new MockSpreadsheet(id, name);
      spreadsheets.set(id, ss);
      activeSpreadsheet = ss;
      return ss;
    },
    openById(id) {
      const ss = spreadsheets.get(id);
      if (!ss) throw new Error('Spreadsheet not found: ' + id);
      return ss;
    },
    getActiveSpreadsheet() {
      return activeSpreadsheet;
    }
  };

  const PropertiesService = {
    getScriptProperties() {
      return {
        getProperty(k) { return scriptProps.has(k) ? scriptProps.get(k) : null; },
        setProperty(k, v) { scriptProps.set(k, String(v)); },
        deleteProperty(k) { scriptProps.delete(k); }
      };
    }
  };

  const CacheService = {
    getScriptCache() {
      return {
        get(k) {
          const item = scriptCache.get(k);
          if (!item) return null;
          if (item.exp < Date.now()) { scriptCache.delete(k); return null; }
          return item.val;
        },
        put(k, val, ttlSec) {
          scriptCache.set(k, { val: String(val), exp: Date.now() + (ttlSec || 600) * 1000 });
        },
        remove(k) { scriptCache.delete(k); }
      };
    }
  };

  const LockService = {
    getScriptLock() {
      return {
        tryLock() { return true; },
        waitLock() { return true; },
        releaseLock() {}
      };
    }
  };

  const Utilities = {
    DigestAlgorithm: { SHA_256: 'sha256' },
    Charset: { UTF_8: 'utf8' },
    getUuid() { return crypto.randomUUID(); },
    computeDigest(alg, input) {
      const buf = crypto.createHash('sha256').update(String(input), 'utf8').digest();
      return Array.from(buf).map((b) => (b > 127 ? b - 256 : b));
    },
    formatDate(dateObj, tz, pattern) {
      const d = new Date(dateObj.getTime() + 7 * 3600 * 1000); // Asia/Jakarta UTC+7
      const pad = (n) => String(n).padStart(2, '0');
      const yyyy = d.getUTCFullYear();
      const MM = pad(d.getUTCMonth() + 1);
      const dd = pad(d.getUTCDate());
      const HH = pad(d.getUTCHours());
      const mm = pad(d.getUTCMinutes());
      const ss = pad(d.getUTCSeconds());
      return pattern
        .replace(/yyyy/g, yyyy)
        .replace(/MM/g, MM)
        .replace(/dd/g, dd)
        .replace(/HH/g, HH)
        .replace(/mm/g, mm)
        .replace(/ss/g, ss)
        .replace(/'T'/g, 'T')
        .replace(/'\+07:00'/g, '+07:00');
    }
  };

  const Session = {
    getActiveUser() {
      return { getEmail: () => activeEmail };
    }
  };

  const HtmlService = {
    XFrameOptionsMode: { ALLOWALL: 'ALLOWALL' },
    createHtmlOutputFromFile(name) {
      const filePath = path.join(srcDir, name + '.html');
      const content = fs.readFileSync(filePath, 'utf8');
      return { getContent: () => content };
    },
    createTemplateFromFile(name) {
      const filePath = path.join(srcDir, name + '.html');
      const tpl = {
        _raw: fs.readFileSync(filePath, 'utf8'),
        evaluate() {
          return {
            setTitle() { return this; },
            setXFrameOptionsMode() { return this; },
            addMetaTag() { return this; },
            getContent: () => tpl._raw
          };
        }
      };
      return tpl;
    }
  };

  return {
    SpreadsheetApp,
    PropertiesService,
    CacheService,
    LockService,
    Utilities,
    Session,
    HtmlService,
    Logger: { log() {} },
    _setActiveEmail(email) { activeEmail = email; },
    console
  };
}

module.exports = { createGasContext };

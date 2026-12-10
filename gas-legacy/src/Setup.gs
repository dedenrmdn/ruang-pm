/**
 * Setup.gs — Inisialisasi basis data Google Sheets secara idempotent dan konfigurasi awal.
 */

const SetupService_ = {
  /**
   * Membuat seluruh 15 worksheet dan header jika belum ada tanpa menghapus data lama.
   */
  setupDatabase_: function(spreadsheetIdOptional) {
    const props = PropertiesService.getScriptProperties();
    let ss = null;

    if (spreadsheetIdOptional && typeof spreadsheetIdOptional === 'string' && spreadsheetIdOptional.trim()) {
      ss = SpreadsheetApp.openById(spreadsheetIdOptional.trim());
      props.setProperty(Config_.PROP_KEYS.DB_SPREADSHEET_ID, ss.getId());
    } else {
      const existingId = props.getProperty(Config_.PROP_KEYS.DB_SPREADSHEET_ID);
      if (existingId) {
        ss = SpreadsheetApp.openById(existingId);
      } else {
        try {
          ss = SpreadsheetApp.getActiveSpreadsheet();
        } catch (e) {
          ss = null;
        }
        if (!ss) {
          ss = SpreadsheetApp.create('RUANG PM — Basis Data Penabulu');
        }
        props.setProperty(Config_.PROP_KEYS.DB_SPREADSHEET_ID, ss.getId());
      }
    }

    DatabaseService_.resetSpreadsheetCache_();

    const sheetNames = Object.keys(Config_.SHEETS);
    const createdSheets = [];
    const verifiedSheets = [];

    for (let i = 0; i < sheetNames.length; i++) {
      const name = sheetNames[i];
      const headers = Config_.SHEETS[name];
      let sheet = ss.getSheetByName(name);
      if (!sheet) {
        sheet = ss.insertSheet(name);
        sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
        if (sheet.setFrozenRows) sheet.setFrozenRows(1);
        createdSheets.push(name);
      } else {
        // Pastikan header ada pada baris 1 tanpa menghapus baris data yang sudah ada
        if (sheet.getLastRow() === 0) {
          sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
          if (sheet.setFrozenRows) sheet.setFrozenRows(1);
        } else {
          const existingHeader = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), headers.length)).getValues()[0];
          let needsHeaderSync = false;
          for (let c = 0; c < headers.length; c++) {
            if (existingHeader[c] !== headers[c]) {
              needsHeaderSync = true;
              break;
            }
          }
          if (needsHeaderSync) {
            sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
          }
        }
        verifiedSheets.push(name);
      }
    }

    // Pastikan SALT dan kode akses fasilitator awal terkonfigurasi di Script Properties (tidak di Sheet)
    let authSalt = props.getProperty(Config_.PROP_KEYS.AUTH_SALT);
    if (!authSalt) {
      authSalt = SecurityService_.generateToken_('salt');
      props.setProperty(Config_.PROP_KEYS.AUTH_SALT, authSalt);
    }

    let generatedInitialPasscode = null;
    if (!props.getProperty(Config_.PROP_KEYS.FACILITATOR_PASSCODE_HASH)) {
      generatedInitialPasscode = 'PM-' + SecurityService_.generateShortCode_('FSL', 6);
      const hash = SecurityService_.sha256_(authSalt + ':' + generatedInitialPasscode);
      props.setProperty(Config_.PROP_KEYS.FACILITATOR_PASSCODE_HASH, hash);
    }

    // Inisialisasi SETTINGS default secara idempotent
    const defaultSettings = [
      {
        key: 'min_aggregate_responses',
        value: String(Config_.LIMITS.DEFAULT_MIN_AGGREGATE_RESPONSES),
        description: 'Jumlah minimal respons valid sebelum statistik agregat ditampilkan di proyektor.'
      },
      {
        key: 'risk_thresholds_json',
        value: JSON.stringify(Config_.DEFAULT_RISK_THRESHOLDS),
        description: 'Ambang kategori risiko simulasi pembelajaran (dapat dikonfigurasi).'
      },
      {
        key: 'org_parties_json',
        value: JSON.stringify(Config_.DEFAULT_ORG_PARTIES),
        description: 'Daftar pihak organisasi pada Matriks Pembagian Peran Sesi 5 (dapat diedit).'
      },
      {
        key: 'content_version',
        value: Config_.CONTENT_VERSION,
        description: 'Versi kurikulum aktif RUANG PM.'
      },
      {
        key: 'retention_policy_note',
        value: 'Periode retensi data mengikuti kebijakan resmi Yayasan Penabulu. Admin dapat mengarsipkan atau menghapus angkatan sesuai keputusan organisasi.',
        description: 'Catatan kebijakan retensi data (tidak bersifat permanen tanpa konfigurasi).'
      }
    ];

    for (let i = 0; i < defaultSettings.length; i++) {
      const s = defaultSettings[i];
      const existing = DatabaseService_.findOne_('SETTINGS', function(r) { return r.key === s.key; });
      if (!existing) {
        DatabaseService_.appendRow_('SETTINGS', {
          key: s.key,
          value: s.value,
          description: s.description,
          updated_at: SecurityService_.nowIso_()
        });
      }
    }

    return {
      spreadsheetId: ss.getId(),
      spreadsheetUrl: ss.getUrl ? ss.getUrl() : '',
      createdSheets: createdSheets,
      verifiedSheets: verifiedSheets,
      totalSheets: sheetNames.length,
      initialFacilitatorPasscode: generatedInitialPasscode,
      note: generatedInitialPasscode
        ? 'Catat kode akses fasilitator awal ini atau ganti melalui setFacilitatorPasscode("kode-baru") di editor GAS.'
        : 'Kode akses fasilitator sudah terkonfigurasi di Script Properties.'
    };
  },

  setFacilitatorPasscode_: function(newPasscode) {
    const clean = String(newPasscode || '').trim();
    if (clean.length < 8) {
      throw SecurityService_.createError_('WEAK_PASSCODE', 'Kode akses fasilitator minimal 8 karakter.');
    }
    const props = PropertiesService.getScriptProperties();
    let salt = props.getProperty(Config_.PROP_KEYS.AUTH_SALT);
    if (!salt) {
      salt = SecurityService_.generateToken_('salt');
      props.setProperty(Config_.PROP_KEYS.AUTH_SALT, salt);
    }
    const hash = SecurityService_.sha256_(salt + ':' + clean);
    props.setProperty(Config_.PROP_KEYS.FACILITATOR_PASSCODE_HASH, hash);
    return { updated: true };
  },

  setAllowedFacilitatorEmails_: function(emailsCsv) {
    const props = PropertiesService.getScriptProperties();
    const cleaned = String(emailsCsv || '')
      .split(',')
      .map(function(e) { return e.trim().toLowerCase(); })
      .filter(function(e) { return e.indexOf('@') > 0; })
      .join(',');
    props.setProperty(Config_.PROP_KEYS.ALLOWED_FACILITATOR_EMAILS, cleaned);
    return { emails: cleaned ? cleaned.split(',') : [] };
  }
};

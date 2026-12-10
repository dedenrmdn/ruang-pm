/**
 * Config.gs — Konfigurasi inti, skema 15 sheet, dan konstanta RUANG PM.
 * Modul internal (diakhiri _) tidak dapat dipanggil langsung via google.script.run.
 */

const Config_ = {
  APP_NAME: 'RUANG PM',
  APP_FULL_NAME: 'Ruang Belajar dan Penguatan Kapasitas Manajer Proyek Penabulu',
  TAGLINE: 'Dari Menjalankan Kegiatan Menuju Mengelola Proyek.',
  SUBTITLE: 'Ruang pembelajaran, refleksi, simulasi, dan penguatan praktik manajemen proyek Yayasan Penabulu.',
  ORG_NAME: 'Yayasan Penabulu',
  TIMEZONE: 'Asia/Jakarta',
  CONTENT_VERSION: '1.0.0',

  PRIVACY_NOTICE:
    'Data pengisian digunakan untuk mendukung proses pembelajaran dan pengembangan praktik manajemen proyek. Hasil yang ditampilkan kepada peserta lain merupakan hasil gabungan atau jawaban yang telah disetujui untuk dibagikan.',

  PROP_KEYS: {
    DB_SPREADSHEET_ID: 'DATABASE_SPREADSHEET_ID',
    AUTH_SALT: 'AUTH_SALT',
    FACILITATOR_PASSCODE_HASH: 'FACILITATOR_PASSCODE_HASH',
    BATCH_ACCESS_HASHES: 'BATCH_ACCESS_HASHES_JSON',
    ALLOWED_FACILITATOR_EMAILS: 'ALLOWED_FACILITATOR_EMAILS',
    ACTIVE_SESSIONS: 'ACTIVE_SESSIONS_JSON',
    RETENTION_DAYS: 'DATA_RETENTION_DAYS'
  },

  TOKEN_TTL_SECONDS: {
    participant: 12 * 3600,
    facilitator: 8 * 3600,
    projector: 12 * 3600
  },

  LOGIN_RATE_LIMIT: {
    MAX_ATTEMPTS: 5,
    WINDOW_SECONDS: 900
  },

  POLLING_MS: {
    projector: 5000,
    facilitator: 5000,
    participant: 10000
  },

  LIMITS: {
    MAX_VOTES_PER_PARTICIPANT: 3,
    DEFAULT_MIN_AGGREGATE_RESPONSES: 1,
    MAX_TEXT_SHORT: 200,
    MAX_TEXT_MEDIUM: 1000,
    MAX_TEXT_LONG: 3000,
    MAX_IDEAS_PER_PARTICIPANT: 15,
    MAX_CAP_ROWS: 12
  },

  DEFAULT_RISK_THRESHOLDS: {
    lowMax: 4,
    mediumMax: 14,
    highMin: 15,
    note: 'Ambang kategori risiko ini merupakan ambang simulasi pembelajaran, bukan kebijakan risiko resmi Yayasan Penabulu.'
  },

  CHALLENGE_CATEGORIES: [
    'Perencanaan',
    'Keuangan',
    'Pengelolaan tim',
    'Kemitraan',
    'Pengendalian proyek',
    'Pengelolaan risiko',
    'Kewenangan',
    'Koordinasi organisasi',
    'Lainnya'
  ],

  IDEA_CATEGORIES: [
    'Kebijakan dan prosedur',
    'Pembagian kewenangan',
    'Proses administrasi',
    'Pengelolaan tim',
    'Koordinasi antarunit',
    'Pengelolaan keuangan',
    'Sistem informasi',
    'Pengembangan kapasitas',
    'Lainnya'
  ],

  DEFAULT_ORG_PARTIES: [
    'Manajer Proyek',
    'Direktur Program',
    'Direktur Eksekutif',
    'Direktur Operasional',
    'Unit Keuangan',
    'Unit SDM',
    'Unit Pendukung Bisnis atau Operasional',
    'Unit MEAL & KM',
    'Focal Point Safeguarding',
    'Tim Proyek',
    'Mitra Pelaksana',
    'Donor',
    'Pihak lain',
    'Belum jelas'
  ],

  SHEETS: {
    SETTINGS: [
      'key',
      'value',
      'description',
      'updated_at'
    ],
    TRAINING_BATCHES: [
      'batch_id',
      'batch_code',
      'batch_name',
      'training_date',
      'status',
      'created_at',
      'updated_at',
      'archived_at',
      'mode'
    ],
    PARTICIPANTS: [
      'participant_id',
      'batch_id',
      'participant_code',
      'display_name_optional',
      'group_id',
      'participant_status',
      'joined_at',
      'last_active_at',
      'recovery_hash'
    ],
    GROUPS: [
      'group_id',
      'batch_id',
      'group_name',
      'recorder_participant_id',
      'created_at',
      'updated_at'
    ],
    SESSIONS: [
      'session_id',
      'session_order',
      'session_title',
      'description',
      'material_duration',
      'practice_duration',
      'total_duration',
      'learning_objectives_json',
      'facilitator_notes_json',
      'content_version',
      'is_active'
    ],
    MATERIALS: [
      'material_id',
      'session_id',
      'material_order',
      'title',
      'content_type',
      'content_json',
      'is_required',
      'content_version',
      'updated_at'
    ],
    EXERCISES: [
      'exercise_id',
      'session_id',
      'exercise_order',
      'exercise_title',
      'exercise_type',
      'response_scope',
      'instructions',
      'configuration_json',
      'analysis_rule_id',
      'privacy_level',
      'is_required',
      'content_version',
      'updated_at'
    ],
    RESPONSES: [
      'response_id',
      'batch_id',
      'session_id',
      'exercise_id',
      'participant_id',
      'group_id',
      'response_scope',
      'response_key',
      'response_json',
      'computed_result_json',
      'response_status',
      'content_version',
      'revision_number',
      'created_at',
      'updated_at',
      'submitted_at'
    ],
    SESSION_CONTROL: [
      'batch_id',
      'session_id',
      'exercise_id',
      'access_status',
      'discussion_visible',
      'aggregate_visible',
      'timer_end_at',
      'updated_at',
      'updated_by',
      'extra_config_json'
    ],
    IDEAS: [
      'idea_id',
      'batch_id',
      'participant_id',
      'category',
      'idea_text',
      'moderation_status',
      'merged_into_idea_id',
      'created_at',
      'updated_at'
    ],
    VOTES: [
      'vote_id',
      'batch_id',
      'idea_id',
      'participant_id',
      'vote_status',
      'created_at',
      'updated_at'
    ],
    PROGRESS: [
      'progress_id',
      'batch_id',
      'participant_id',
      'session_id',
      'required_activities',
      'completed_activities',
      'progress_percentage',
      'completed_at',
      'updated_at'
    ],
    COMMITMENTS: [
      'commitment_id',
      'batch_id',
      'participant_id',
      'commitment_type',
      'action_description',
      'deadline',
      'success_indicator',
      'support_required',
      'implementation_status',
      'follow_up_note',
      'updated_at'
    ],
    PROJECTOR_CONTROL: [
      'batch_id',
      'display_mode',
      'selected_session_id',
      'selected_exercise_id',
      'selected_material_id',
      'display_configuration_json',
      'updated_at'
    ],
    AUDIT_LOG: [
      'log_id',
      'batch_id',
      'actor_type',
      'actor_id',
      'action_type',
      'target_type',
      'target_id',
      'metadata_json',
      'created_at'
    ]
  },

  /**
   * Kolom teks bebas yang harus selalu disanitasi terhadap formula injection
   * sebelum ditulis ke Google Sheets.
   */
  SHEET_TEXT_SAFE_FIELDS: {
    TRAINING_BATCHES: ['batch_name', 'batch_code'],
    PARTICIPANTS: ['display_name_optional'],
    GROUPS: ['group_name'],
    IDEAS: ['idea_text', 'category'],
    COMMITMENTS: ['action_description', 'deadline', 'success_indicator', 'support_required', 'follow_up_note'],
    AUDIT_LOG: ['actor_id', 'action_type', 'target_id']
  },

  MONTHS_ID: [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ]
};

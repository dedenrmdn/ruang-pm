/**
 * ParticipantService.gs — Pengelolaan peserta (gabung angkatan, pemulihan sesi lintas perangkat)
 * dan pengelolaan kelompok diskusi beserta pencatat resmi.
 */

const ParticipantService_ = {
  joinBatch_: function(payload) {
    const p = payload || {};
    const batchCode = SecurityService_.sanitizeText_(p.batchCode || '', 40).replace(/^["']+|["']+$/g, '');
    if (!batchCode) {
      throw SecurityService_.createError_('BATCH_CODE_REQUIRED', 'Masukkan kode pelatihan untuk bergabung.');
    }
    if (!p.acceptedPrivacyNotice) {
      throw SecurityService_.createError_(
        'PRIVACY_ACK_REQUIRED',
        'Harap konfirmasi bahwa Anda telah membaca pemberitahuan privasi pembelajaran sebelum bergabung.'
      );
    }

    const batch = TrainingService_.getBatchByCode_(batchCode);
    if (!batch) {
      throw SecurityService_.createError_(
        'INVALID_BATCH_CODE',
        'Kode pelatihan "' + batchCode + '" tidak ditemukan. Periksa kembali kode dari fasilitator.'
      );
    }
    if (batch.status !== 'active') {
      throw SecurityService_.createError_(
        'BATCH_NOT_ACTIVE',
        'Angkatan pelatihan ini sedang tidak aktif atau sudah diarsipkan.'
      );
    }

    const displayName = SecurityService_.sanitizeText_(p.displayName || '', 80);
    const props = PropertiesService.getScriptProperties();
    const salt = props.getProperty(Config_.PROP_KEYS.AUTH_SALT) || 'ruangpm';

    // Pastikan participant_code unik pada angkatan ini
    const existingCodes = {};
    const existingRows = DatabaseService_.findRows_('PARTICIPANTS', function(r) {
      return r.batch_id === batch.batch_id;
    });
    for (let i = 0; i < existingRows.length; i++) {
      existingCodes[existingRows[i].participant_code] = true;
    }

    let participantCode = SecurityService_.generateShortCode_('PM', 4);
    let guard = 0;
    while (existingCodes[participantCode] && guard < 20) {
      participantCode = SecurityService_.generateShortCode_('PM', 4);
      guard++;
    }

    const recoveryPin = SecurityService_.generateShortCode_('', 6);
    const recoveryHash = SecurityService_.sha256_(salt + ':' + batch.batch_id + ':' + participantCode + ':' + recoveryPin);
    const now = SecurityService_.nowIso_();
    const participantId = Utilities.getUuid();

    const row = {
      participant_id: participantId,
      batch_id: batch.batch_id,
      participant_code: participantCode,
      display_name_optional: displayName,
      group_id: '',
      participant_status: 'active',
      joined_at: now,
      last_active_at: now,
      recovery_hash: recoveryHash
    };

    DatabaseService_.appendRow_('PARTICIPANTS', row);
    DatabaseService_.bumpBatchCacheVersion_(batch.batch_id);

    const tokenInfo = AuthService_.issueParticipantToken_(row, batch);

    return {
      token: tokenInfo.token,
      expiresAt: tokenInfo.expiresAt,
      participant: {
        participantId: participantId,
        participantCode: participantCode,
        displayName: displayName,
        groupId: '',
        groupName: '',
        isGroupRecorder: false
      },
      recoveryPin: recoveryPin,
      batch: {
        batchId: batch.batch_id,
        batchCode: batch.batch_code,
        batchName: batch.batch_name,
        trainingDate: batch.training_date,
        trainingDateFormatted: SecurityService_.formatDateId_(batch.training_date),
        mode: batch.mode || 'production'
      }
    };
  },

  /**
   * Memulihkan sesi peserta lintas perangkat menggunakan batchCode + participantCode + recoveryPin.
   */
  restoreSession_: function(payload) {
    const p = payload || {};
    const batchCode = SecurityService_.sanitizeText_(p.batchCode || '', 40).toUpperCase();
    const participantCode = SecurityService_.sanitizeText_(p.participantCode || '', 20).toUpperCase();
    const recoveryPin = SecurityService_.sanitizeText_(p.recoveryPin || '', 20).toUpperCase();

    if (!batchCode || !participantCode || !recoveryPin) {
      throw SecurityService_.createError_(
        'VALIDATION_ERROR',
        'Masukkan kode pelatihan, kode peserta, dan kode pemulihan untuk melanjutkan sesi.'
      );
    }

    const batch = TrainingService_.getBatchByCode_(batchCode);
    if (!batch) {
      throw SecurityService_.createError_('INVALID_BATCH_CODE', 'Kode pelatihan tidak ditemukan.');
    }

    const participant = DatabaseService_.findOne_('PARTICIPANTS', function(r) {
      return r.batch_id === batch.batch_id &&
        String(r.participant_code || '').toUpperCase() === participantCode &&
        r.participant_status === 'active';
    });

    if (!participant) {
      throw SecurityService_.createError_('PARTICIPANT_NOT_FOUND', 'Kode peserta tidak ditemukan pada angkatan ini.');
    }

    const salt = PropertiesService.getScriptProperties().getProperty(Config_.PROP_KEYS.AUTH_SALT) || 'ruangpm';
    const expectedHash = SecurityService_.sha256_(salt + ':' + batch.batch_id + ':' + participantCode + ':' + recoveryPin);
    if (expectedHash !== participant.recovery_hash) {
      throw SecurityService_.createError_('INVALID_RECOVERY_PIN', 'Kode pemulihan tidak sesuai.');
    }

    this.touchLastActive_(participant.participant_id);
    const tokenInfo = AuthService_.issueParticipantToken_(participant, batch);
    const context = this.getParticipantContext_(participant.participant_id, batch.batch_id);

    return Object.assign({
      token: tokenInfo.token,
      expiresAt: tokenInfo.expiresAt
    }, context);
  },

  touchLastActive_: function(participantId) {
    try {
      const p = DatabaseService_.findOne_('PARTICIPANTS', function(r) {
        return r.participant_id === participantId;
      });
      if (!p) return;
      DatabaseService_.updateRowByIndex_('PARTICIPANTS', p._rowIndex, Object.assign({}, p, {
        last_active_at: SecurityService_.nowIso_()
      }));
    } catch (e) {
      // Non-fatal
    }
  },

  getParticipantContext_: function(participantId, batchId) {
    const participant = DatabaseService_.findOne_('PARTICIPANTS', function(r) {
      return r.participant_id === participantId && r.batch_id === batchId;
    });
    if (!participant) {
      throw SecurityService_.createError_('PARTICIPANT_NOT_FOUND', 'Data peserta tidak ditemukan.');
    }
    const batch = TrainingService_.getBatchById_(batchId);
    let groupInfo = null;
    if (participant.group_id) {
      const grp = DatabaseService_.findOne_('GROUPS', function(g) {
        return g.group_id === participant.group_id && g.batch_id === batchId;
      });
      if (grp) {
        const members = DatabaseService_.findRows_('PARTICIPANTS', function(m) {
          return m.batch_id === batchId && m.group_id === grp.group_id && m.participant_status === 'active';
        });
        groupInfo = {
          groupId: grp.group_id,
          groupName: grp.group_name,
          recorderParticipantId: grp.recorder_participant_id || '',
          isRecorder: grp.recorder_participant_id === participantId,
          members: members.map(function(m) {
            return {
              participantId: m.participant_id,
              participantCode: m.participant_code,
              displayName: m.display_name_optional || m.participant_code,
              isRecorder: grp.recorder_participant_id === m.participant_id
            };
          })
        };
      }
    }

    const progress = ResponseService_.getParticipantProgress_(batchId, participantId);

    return {
      participant: {
        participantId: participant.participant_id,
        participantCode: participant.participant_code,
        displayName: participant.display_name_optional || '',
        groupId: participant.group_id || '',
        groupName: groupInfo ? groupInfo.groupName : '',
        isGroupRecorder: groupInfo ? groupInfo.isRecorder : false,
        joinedAt: participant.joined_at
      },
      group: groupInfo,
      batch: {
        batchId: batch.batch_id,
        batchCode: batch.batch_code,
        batchName: batch.batch_name,
        trainingDate: batch.training_date,
        trainingDateFormatted: SecurityService_.formatDateId_(batch.training_date),
        status: batch.status,
        mode: batch.mode || 'production'
      },
      progress: progress,
      serverNow: SecurityService_.nowIso_()
    };
  },

  listParticipantsAndGroups_: function(batchId) {
    const participants = DatabaseService_.findRows_('PARTICIPANTS', function(r) {
      return r.batch_id === batchId && r.participant_status !== 'removed';
    });
    const groups = DatabaseService_.findRows_('GROUPS', function(g) {
      return g.batch_id === batchId;
    });
    const groupMap = {};
    for (let i = 0; i < groups.length; i++) {
      groupMap[groups[i].group_id] = groups[i];
    }

    return {
      participants: participants.map(function(p) {
        const g = p.group_id ? groupMap[p.group_id] : null;
        return {
          participantId: p.participant_id,
          participantCode: p.participant_code,
          displayName: p.display_name_optional || '',
          groupId: p.group_id || '',
          groupName: g ? g.group_name : '',
          isRecorder: g ? (g.recorder_participant_id === p.participant_id) : false,
          status: p.participant_status,
          joinedAt: p.joined_at,
          lastActiveAt: p.last_active_at
        };
      }),
      groups: groups.map(function(g) {
        const members = participants.filter(function(p) { return p.group_id === g.group_id; });
        return {
          groupId: g.group_id,
          groupName: g.group_name,
          recorderParticipantId: g.recorder_participant_id || '',
          memberCount: members.length,
          members: members.map(function(m) {
            return {
              participantId: m.participant_id,
              participantCode: m.participant_code,
              displayName: m.display_name_optional || m.participant_code,
              isRecorder: g.recorder_participant_id === m.participant_id
            };
          })
        };
      })
    };
  },

  createGroup_: function(batchId, groupName, actorId) {
    TrainingService_.getBatchById_(batchId);
    const cleanName = SecurityService_.sanitizeText_(groupName || '', 80);
    if (!cleanName) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Nama kelompok wajib diisi.');
    }
    const now = SecurityService_.nowIso_();
    const row = {
      group_id: Utilities.getUuid(),
      batch_id: batchId,
      group_name: cleanName,
      recorder_participant_id: '',
      created_at: now,
      updated_at: now
    };
    DatabaseService_.appendRow_('GROUPS', row);
    DatabaseService_.bumpBatchCacheVersion_(batchId);
    DatabaseService_.logAudit_(batchId, 'facilitator', actorId, 'GROUP_CREATED', 'group', row.group_id, {
      groupName: cleanName
    });
    return { groupId: row.group_id, groupName: row.group_name, recorderParticipantId: '' };
  },

  renameGroup_: function(batchId, groupId, newName, actorId) {
    const cleanName = SecurityService_.sanitizeText_(newName || '', 80);
    if (!cleanName) {
      throw SecurityService_.createError_('VALIDATION_ERROR', 'Nama kelompok tidak boleh kosong.');
    }
    const grp = DatabaseService_.findOne_('GROUPS', function(g) {
      return g.group_id === groupId && g.batch_id === batchId;
    });
    if (!grp) {
      throw SecurityService_.createError_('GROUP_NOT_FOUND', 'Kelompok tidak ditemukan.');
    }
    DatabaseService_.updateRowByIndex_('GROUPS', grp._rowIndex, Object.assign({}, grp, {
      group_name: cleanName,
      updated_at: SecurityService_.nowIso_()
    }));
    DatabaseService_.bumpBatchCacheVersion_(batchId);
    DatabaseService_.logAudit_(batchId, 'facilitator', actorId, 'GROUP_RENAMED', 'group', groupId, {
      groupName: cleanName
    });
    return { groupId: groupId, groupName: cleanName };
  },

  assignParticipantToGroup_: function(batchId, participantId, groupId, actorId) {
    const participant = DatabaseService_.findOne_('PARTICIPANTS', function(p) {
      return p.participant_id === participantId && p.batch_id === batchId;
    });
    if (!participant) {
      throw SecurityService_.createError_('PARTICIPANT_NOT_FOUND', 'Peserta tidak ditemukan.');
    }

    const oldGroupId = participant.group_id;
    let targetGroup = null;
    if (groupId) {
      targetGroup = DatabaseService_.findOne_('GROUPS', function(g) {
        return g.group_id === groupId && g.batch_id === batchId;
      });
      if (!targetGroup) {
        throw SecurityService_.createError_('GROUP_NOT_FOUND', 'Kelompok tujuan tidak ditemukan.');
      }
    }

    // Jika peserta sebelumnya pencatat kelompok lama dan dipindahkan, kosongkan pencatat kelompok lama
    if (oldGroupId && oldGroupId !== groupId) {
      const oldGroup = DatabaseService_.findOne_('GROUPS', function(g) {
        return g.group_id === oldGroupId && g.batch_id === batchId;
      });
      if (oldGroup && oldGroup.recorder_participant_id === participantId) {
        DatabaseService_.updateRowByIndex_('GROUPS', oldGroup._rowIndex, Object.assign({}, oldGroup, {
          recorder_participant_id: '',
          updated_at: SecurityService_.nowIso_()
        }));
      }
    }

    DatabaseService_.updateRowByIndex_('PARTICIPANTS', participant._rowIndex, Object.assign({}, participant, {
      group_id: groupId || ''
    }));

    DatabaseService_.bumpBatchCacheVersion_(batchId);
    DatabaseService_.logAudit_(batchId, 'facilitator', actorId, 'PARTICIPANT_GROUP_ASSIGNED', 'participant', participantId, {
      groupId: groupId || ''
    });

    return {
      participantId: participantId,
      groupId: groupId || '',
      groupName: targetGroup ? targetGroup.group_name : ''
    };
  },

  setGroupRecorder_: function(batchId, groupId, participantId, actorId) {
    const grp = DatabaseService_.findOne_('GROUPS', function(g) {
      return g.group_id === groupId && g.batch_id === batchId;
    });
    if (!grp) {
      throw SecurityService_.createError_('GROUP_NOT_FOUND', 'Kelompok tidak ditemukan.');
    }

    if (participantId) {
      const p = DatabaseService_.findOne_('PARTICIPANTS', function(r) {
        return r.participant_id === participantId && r.batch_id === batchId;
      });
      if (!p) {
        throw SecurityService_.createError_('PARTICIPANT_NOT_FOUND', 'Peserta tidak ditemukan.');
      }
      // Otomatis pastikan peserta menjadi anggota kelompok tersebut
      if (p.group_id !== groupId) {
        DatabaseService_.updateRowByIndex_('PARTICIPANTS', p._rowIndex, Object.assign({}, p, {
          group_id: groupId
        }));
      }
    }

    DatabaseService_.updateRowByIndex_('GROUPS', grp._rowIndex, Object.assign({}, grp, {
      recorder_participant_id: participantId || '',
      updated_at: SecurityService_.nowIso_()
    }));

    DatabaseService_.bumpBatchCacheVersion_(batchId);
    DatabaseService_.logAudit_(batchId, 'facilitator', actorId, 'GROUP_RECORDER_SET', 'group', groupId, {
      recorderParticipantId: participantId || ''
    });

    return { groupId: groupId, recorderParticipantId: participantId || '' };
  }
};

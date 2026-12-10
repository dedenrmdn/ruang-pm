import { AppError, sanitizeText } from '@/lib/security';
import { logAudit, okResponse, requireAuth, withApiHandler } from '@/lib/server-api';
import { bumpBatchLiveRev, getSupabaseAdmin } from '@/lib/supabase';

export async function GET(req: Request) {
  return withApiHandler(async () => {
    requireAuth(req, ['facilitator']);
    const url = new URL(req.url);
    const batchId = sanitizeText(url.searchParams.get('batchId') || '', 80);
    if (!batchId) throw new AppError('INVALID_INPUT', 'batchId diperlukan.', 400);

    const sb = getSupabaseAdmin();
    const [{ data: groups }, { data: participants }] = await Promise.all([
      sb.from('groups').select('*').eq('batch_id', batchId).order('created_at', { ascending: true }),
      sb
        .from('participants')
        .select('participant_id, participant_code, display_name_optional, group_id, participant_status, joined_at, last_active_at')
        .eq('batch_id', batchId)
        .eq('participant_status', 'active')
        .order('joined_at', { ascending: true }),
    ]);

    return okResponse({
      groups: (groups || []).map((g) => ({
        groupId: g.group_id,
        groupName: g.group_name,
        recorderParticipantId: g.recorder_participant_id,
      })),
      participants: (participants || []).map((p) => ({
        participantId: p.participant_id,
        participantCode: p.participant_code,
        displayName: p.display_name_optional || '',
        groupId: p.group_id,
        joinedAt: p.joined_at,
        lastActiveAt: p.last_active_at,
      })),
    });
  });
}

export async function POST(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['facilitator']);
    const body = await req.json().catch(() => ({}));
    const batchId = sanitizeText(body.batchId || '', 80);
    const groupName = sanitizeText(body.groupName || '', 80);

    if (!batchId || !groupName) {
      throw new AppError('VALIDATION_ERROR', 'Nama kelompok wajib diisi.', 400);
    }

    const sb = getSupabaseAdmin();
    const { data: group, error } = await sb
      .from('groups')
      .insert({ batch_id: batchId, group_name: groupName })
      .select()
      .single();

    if (error || !group) throw new AppError('DB_ERROR', 'Gagal membuat kelompok.', 500);

    await bumpBatchLiveRev(batchId);
    await logAudit(batchId, 'facilitator', auth.actorId || 'facilitator', 'CREATE_GROUP', 'group', group.group_id, { groupName });

    return okResponse(
      { groupId: group.group_id, groupName: group.group_name, recorderParticipantId: null },
      `Kelompok "${groupName}" berhasil dibuat.`
    );
  });
}

export async function PATCH(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['facilitator']);
    const body = await req.json().catch(() => ({}));
    const action = sanitizeText(body.action || '', 40);
    const batchId = sanitizeText(body.batchId || '', 80);
    const sb = getSupabaseAdmin();
    const now = new Date().toISOString();

    if (!batchId) throw new AppError('INVALID_INPUT', 'batchId diperlukan.', 400);

    if (action === 'rename') {
      const groupId = sanitizeText(body.groupId || '', 80);
      const groupName = sanitizeText(body.groupName || '', 80);
      if (!groupId || !groupName) throw new AppError('VALIDATION_ERROR', 'Nama kelompok baru wajib diisi.', 400);
      await sb.from('groups').update({ group_name: groupName, updated_at: now }).eq('group_id', groupId).eq('batch_id', batchId);
      await bumpBatchLiveRev(batchId);
      await logAudit(batchId, 'facilitator', auth.actorId || 'facilitator', 'RENAME_GROUP', 'group', groupId, { groupName });
      return okResponse({ groupId, groupName }, 'Nama kelompok diperbarui.');
    }

    if (action === 'assign') {
      const participantId = sanitizeText(body.participantId || '', 80);
      const groupId = sanitizeText(body.groupId || '', 80) || null;
      if (!participantId) throw new AppError('VALIDATION_ERROR', 'ID peserta diperlukan.', 400);

      // Jika peserta sebelumnya adalah pencatat di kelompok lama, lepaskan jabatan pencatat di kelompok lama
      await sb
        .from('groups')
        .update({ recorder_participant_id: null, updated_at: now })
        .eq('batch_id', batchId)
        .eq('recorder_participant_id', participantId);

      await sb
        .from('participants')
        .update({ group_id: groupId })
        .eq('batch_id', batchId)
        .eq('participant_id', participantId);

      await bumpBatchLiveRev(batchId);
      await logAudit(batchId, 'facilitator', auth.actorId || 'facilitator', 'ASSIGN_GROUP', 'participant', participantId, { groupId });
      return okResponse({ participantId, groupId }, 'Penempatan kelompok peserta diperbarui.');
    }

    if (action === 'set_recorder') {
      const groupId = sanitizeText(body.groupId || '', 80);
      const participantId = sanitizeText(body.participantId || '', 80) || null;
      if (!groupId) throw new AppError('VALIDATION_ERROR', 'ID kelompok diperlukan.', 400);

      if (participantId) {
        // Pastikan peserta berada di kelompok ini
        await sb
          .from('participants')
          .update({ group_id: groupId })
          .eq('batch_id', batchId)
          .eq('participant_id', participantId);
      }

      await sb
        .from('groups')
        .update({ recorder_participant_id: participantId, updated_at: now })
        .eq('batch_id', batchId)
        .eq('group_id', groupId);

      await bumpBatchLiveRev(batchId);
      await logAudit(batchId, 'facilitator', auth.actorId || 'facilitator', 'SET_RECORDER', 'group', groupId, {
        recorderParticipantId: participantId,
      });
      return okResponse({ groupId, recorderParticipantId: participantId }, 'Pencatat kelompok diperbarui.');
    }

    throw new AppError('INVALID_ACTION', 'Aksi pengelolaan kelompok tidak dikenali.', 400);
  });
}

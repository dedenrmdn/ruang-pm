import { AppError } from '@/lib/security';
import {
  computeParticipantProgress,
  EXERCISES,
  formatExerciseForClient,
  getControlsMapForBatch,
  getDynamicSettings,
  getExerciseById,
  getIdeaResultsForBatch,
  getLiveState,
  MATERIALS,
  okResponse,
  requireAuth,
  SESSIONS,
  withApiHandler,
} from '@/lib/server-api';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['participant']);
    const batchId = auth.batchId!;
    const participantId = auth.participantId!;
    const sb = getSupabaseAdmin();

    const [{ data: batch }, { data: participant }, liveState, controlsMap, settings, progress] = await Promise.all([
      sb.from('training_batches').select('*').eq('batch_id', batchId).single(),
      sb.from('participants').select('*').eq('participant_id', participantId).maybeSingle(),
      getLiveState(batchId),
      getControlsMapForBatch(batchId),
      getDynamicSettings(),
      computeParticipantProgress(batchId, participantId),
    ]);

    if (!batch || !participant || participant.participant_status === 'removed') {
      throw new AppError('SESSION_INVALID', 'Data peserta tidak lagi aktif pada angkatan ini (mungkin angkatan telah direset). Silakan bergabung ulang.', 401);
    }

    // Update last_active_at tanpa memblokir
    sb.from('participants')
      .update({ last_active_at: new Date().toISOString() })
      .eq('participant_id', participantId)
      .then(() => {});

    let group: any = null;
    if (participant.group_id) {
      const [{ data: grp }, { data: members }] = await Promise.all([
        sb.from('groups').select('*').eq('group_id', participant.group_id).maybeSingle(),
        sb
          .from('participants')
          .select('participant_id, participant_code, display_name_optional')
          .eq('group_id', participant.group_id)
          .eq('participant_status', 'active'),
      ]);
      if (grp) {
        group = {
          groupId: grp.group_id,
          groupName: grp.group_name,
          recorderParticipantId: grp.recorder_participant_id,
          isRecorder: grp.recorder_participant_id === participantId,
          members: (members || []).map((m) => ({
            participantId: m.participant_id,
            participantCode: m.participant_code,
            displayName: m.display_name_optional || m.participant_code,
            isRecorder: grp.recorder_participant_id === m.participant_id,
          })),
        };
      }
    }

    // Cek apakah saat ini ada latihan aktif yang terbuka atau baru ditutup pada slide live
    let activeExercise: any = null;
    let activeResponse: any = null;
    let activeIdeaWall: any = null;

    if (liveState.active_exercise_id) {
      const exDef = getExerciseById(liveState.active_exercise_id);
      const ctrl = controlsMap[liveState.active_exercise_id];
      if (exDef && ctrl && (ctrl.accessStatus === 'open' || ctrl.accessStatus === 'closed')) {
        activeExercise = formatExerciseForClient(exDef, ctrl, 'participant', settings);
        if (exDef.exerciseId === 'ORGANISATIONAL_IDEA_WALL') {
          activeIdeaWall = await getIdeaResultsForBatch(batchId, participantId, false);
        } else {
          const responseKey =
            exDef.responseScope === 'group'
              ? participant.group_id
                ? `${batchId}::${exDef.exerciseId}::${participant.group_id}`
                : ''
              : `${batchId}::${exDef.exerciseId}::${participantId}`;

          if (responseKey) {
            const { data: resp } = await sb
              .from('responses')
              .select('response_json, computed_result_json, response_status, revision_number, submitted_at, updated_at')
              .eq('response_key', responseKey)
              .maybeSingle();
            if (resp) {
              activeResponse = {
                response: resp.response_json,
                analysis: resp.computed_result_json,
                status: resp.response_status,
                revisionNumber: resp.revision_number,
                submittedAt: resp.submitted_at,
                updatedAt: resp.updated_at,
              };
            }
          }
        }
      }
    }

    const allSessionsCompleted =
      progress.totalRequired > 0 && progress.completedCount >= progress.totalRequired;

    // Tentukan sesi yang sudah terbuka (minimal 1 latihan di sesi itu open/closed, atau sesi <= activeSessionOrder)
    const activeSessionObj = SESSIONS.find((s) => s.sessionId === liveState.active_session_id) || SESSIONS[0];
    const sessionsList = SESSIONS.map((s) => {
      const sessExs = EXERCISES.filter((e) => e.sessionId === s.sessionId).map((e) => {
        const ctrl = controlsMap[e.exerciseId];
        return {
          exerciseId: e.exerciseId,
          exerciseTitle: e.exerciseTitle,
          exerciseType: e.exerciseType,
          responseScope: e.responseScope,
          accessStatus: ctrl.accessStatus,
          completed: progress.completedExerciseIds.includes(e.exerciseId),
        };
      });
      const sessMats = MATERIALS.filter((m) => m.sessionId === s.sessionId).map((m) => ({
        materialId: m.materialId,
        title: m.title,
        content: m.content,
      }));
      const unlocked = s.sessionOrder <= activeSessionObj.sessionOrder || sessExs.some((e) => e.accessStatus !== 'locked');
      return {
        sessionId: s.sessionId,
        sessionOrder: s.sessionOrder,
        sessionTitle: s.sessionTitle,
        description: s.description,
        totalDuration: s.totalDuration,
        sparkQuestion: s.sparkQuestion,
        objectives: s.objectives,
        keyTakeaways: s.keyTakeaways,
        workplaceApplication: s.workplaceApplication,
        unlocked,
        materials: allSessionsCompleted ? sessMats : [],
        exercises: sessExs,
      };
    });

    return okResponse({
      serverTime: new Date().toISOString(),
      rev: liveState.rev,
      canDownloadMaterials: allSessionsCompleted,
      batch: {
        batchId: batch.batch_id,
        batchCode: batch.batch_code,
        batchName: batch.batch_name,
        mode: batch.mode,
      },
      participant: {
        participantId: participant.participant_id,
        participantCode: participant.participant_code,
        displayName: participant.display_name_optional || '',
        groupId: participant.group_id,
      },
      group,
      progress,
      live: {
        activeSlideId: liveState.active_slide_id,
        activeSessionId: liveState.active_session_id,
        activeExerciseId: liveState.active_exercise_id,
        accessStatus: liveState.access_status,
        timerEndAt: liveState.timer_end_at,
      },
      activeExercise,
      activeResponse,
      activeIdeaWall,
      sessions: sessionsList,
    });
  });
}

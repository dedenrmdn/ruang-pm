import { AppError, sanitizeText } from '@/lib/security';
import {
  buildDeckSlides,
  computeAggregateForExercise,
  getControlsMapForBatch,
  getDynamicSettings,
  getExerciseById,
  getExerciseControl,
  getIdeaResultsForBatch,
  getLiveState,
  logAudit,
  okResponse,
  requireAuth,
  withApiHandler,
} from '@/lib/server-api';
import { bumpBatchLiveRev, getSupabaseAdmin } from '@/lib/supabase';

export async function GET(req: Request) {
  return withApiHandler(async () => {
    requireAuth(req, ['facilitator']);
    const url = new URL(req.url);
    const requestedBatchId = sanitizeText(url.searchParams.get('batchId') || '', 80);
    const requestedExerciseId = sanitizeText(url.searchParams.get('exerciseId') || '', 80);
    const includeSlides = url.searchParams.get('includeSlides') !== '0';

    const sb = getSupabaseAdmin();
    const { data: batches } = await sb
      .from('training_batches')
      .select('*')
      .order('created_at', { ascending: false });

    const batchList = batches || [];
    const activeBatch =
      batchList.find((b) => b.batch_id === requestedBatchId) ||
      batchList.find((b) => b.status === 'active') ||
      batchList[0] ||
      null;

    if (!activeBatch) {
      return okResponse({
        serverTime: new Date().toISOString(),
        batches: [],
        activeBatch: null,
        slides: includeSlides ? buildDeckSlides(true) : undefined,
        settings: await getDynamicSettings(),
      });
    }

    const batchId = activeBatch.batch_id;
    const [liveState, controlsMap, settings, { data: participants }, { data: groups }, { data: submittedRows }, ideaRes] =
      await Promise.all([
        getLiveState(batchId),
        getControlsMapForBatch(batchId),
        getDynamicSettings(),
        sb.from('participants').select('participant_id, participant_status').eq('batch_id', batchId),
        sb.from('groups').select('group_id, group_name').eq('batch_id', batchId),
        sb
          .from('responses')
          .select('exercise_id, participant_id, group_id, response_scope')
          .eq('batch_id', batchId)
          .eq('response_status', 'submitted'),
        getIdeaResultsForBatch(batchId, null, true),
      ]);

    const activeParticipants = (participants || []).filter((p) => p.participant_status === 'active');
    const submittedCountByExercise: Record<string, number> = {};
    for (const r of submittedRows || []) {
      submittedCountByExercise[r.exercise_id] = (submittedCountByExercise[r.exercise_id] || 0) + 1;
    }
    submittedCountByExercise.ORGANISATIONAL_IDEA_WALL = ideaRes.totalApproved + ideaRes.totalPending;

    const targetExerciseId = requestedExerciseId || liveState.active_exercise_id || '';
    let activeAggregate: any = null;
    if (targetExerciseId && getExerciseById(targetExerciseId)) {
      activeAggregate = await computeAggregateForExercise(batchId, targetExerciseId, settings.minAggregateResponses);
    }

    return okResponse({
      serverTime: new Date().toISOString(),
      batches: batchList.map((b) => ({
        batchId: b.batch_id,
        batchCode: b.batch_code,
        batchName: b.batch_name,
        trainingDate: b.training_date,
        status: b.status,
        mode: b.mode,
        createdAt: b.created_at,
      })),
      activeBatch: {
        batchId: activeBatch.batch_id,
        batchCode: activeBatch.batch_code,
        batchName: activeBatch.batch_name,
        trainingDate: activeBatch.training_date,
        status: activeBatch.status,
        mode: activeBatch.mode,
      },
      summary: {
        participantCount: activeParticipants.length,
        groupCount: (groups || []).length,
        totalSubmitted: (submittedRows || []).length,
        pendingIdeasCount: ideaRes.totalPending,
        approvedIdeasCount: ideaRes.totalApproved,
      },
      liveState: {
        activeSlideId: liveState.active_slide_id,
        activeSessionId: liveState.active_session_id,
        activeExerciseId: liveState.active_exercise_id,
        accessStatus: liveState.access_status,
        aggregateVisible: Boolean(liveState.aggregate_visible),
        discussionVisible: Boolean(liveState.discussion_visible),
        timerEndAt: liveState.timer_end_at,
        rev: liveState.rev,
      },
      controlsMap,
      submittedCountByExercise,
      activeAggregate,
      slides: includeSlides ? buildDeckSlides(true) : undefined,
      settings,
    });
  });
}

export async function POST(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['facilitator']);
    const body = await req.json().catch(() => ({}));
    const batchId = sanitizeText(body.batchId || '', 80);
    const slideId = sanitizeText(body.slideId || 'welcome', 80);
    const action = sanitizeText(body.action || 'navigate', 40);
    const timerMinutes = Number(body.timerMinutes);

    if (!batchId) throw new AppError('INVALID_INPUT', 'ID angkatan diperlukan.', 400);

    const slides = buildDeckSlides(false);
    const slide = slides.find((s) => s.slideId === slideId) || slides[0];
    const sb = getSupabaseAdmin();
    const nowIso = new Date().toISOString();

    let nextAccessStatus: 'locked' | 'open' | 'closed' = 'locked';
    let nextAggVisible = false;
    let nextDiscVisible = false;
    let nextTimerEnd: string | null = null;
    let nextExtraConfig: Record<string, any> = {};

    if (slide.slideType === 'coffee_break') {
      if (action === 'start_break_timer') {
        const mins = !Number.isNaN(timerMinutes) && timerMinutes > 0 ? Math.min(timerMinutes, 30) : slide.breakMinutes || 10;
        nextTimerEnd = new Date(Date.now() + mins * 60 * 1000).toISOString();
      } else if (action === 'stop_break_timer') {
        nextTimerEnd = null;
      } else {
        const existingLive = await getLiveState(batchId);
        if (existingLive.active_slide_id === slide.slideId) {
          nextTimerEnd = existingLive.timer_end_at;
        }
      }
    } else if (slide.slideType === 'exercise' && slide.exerciseId) {
      const current = await getExerciseControl(batchId, slide.exerciseId);
      nextAccessStatus = current.accessStatus;
      nextAggVisible = current.aggregateVisible;
      nextDiscVisible = current.discussionVisible;
      nextTimerEnd = current.timerEndAt;
      nextExtraConfig = { ...(current.extraConfig || {}) };

      if (action === 'open_exercise') {
        // 1-klik Buka Pengisian: buka form peserta, sembunyikan hasil, jalankan timer otomatis
        nextAccessStatus = 'open';
        nextAggVisible = false;
        nextDiscVisible = false;
        const mins = !Number.isNaN(timerMinutes) && timerMinutes > 0 ? Math.min(timerMinutes, 90) : slide.defaultTimerMinutes || 5;
        nextTimerEnd = new Date(Date.now() + mins * 60 * 1000).toISOString();
      } else if (action === 'close_and_show_results') {
        // 1-klik Tutup Pengisian: tutup form, matikan timer, OTOMATIS tampilkan hasil + pembahasan bersama
        nextAccessStatus = 'closed';
        nextAggVisible = true;
        nextDiscVisible = true;
        nextTimerEnd = null;
      } else if (action === 'toggle_results') {
        const show = body.visible !== undefined ? Boolean(body.visible) : !current.aggregateVisible;
        nextAggVisible = show;
        nextDiscVisible = show;
      } else if (action === 'start_timer') {
        const mins = !Number.isNaN(timerMinutes) && timerMinutes > 0 ? Math.min(timerMinutes, 90) : 5;
        nextTimerEnd = new Date(Date.now() + mins * 60 * 1000).toISOString();
      } else if (action === 'stop_timer') {
        nextTimerEnd = null;
      } else if (action === 'set_progressive_stage') {
        const stage = sanitizeText(body.stage || 'base', 40);
        if (stage === 'stage3') nextExtraConfig.revealedStages = ['base', 'stage_2_partner_team', 'stage_3_community_donor'];
        else if (stage === 'stage2') nextExtraConfig.revealedStages = ['base', 'stage_2_partner_team'];
        else nextExtraConfig.revealedStages = ['base'];
      } else if (action === 'toggle_voting') {
        nextExtraConfig.votingOpen = body.votingOpen !== undefined ? Boolean(body.votingOpen) : !nextExtraConfig.votingOpen;
      }

      if (action !== 'navigate') {
        await sb.from('session_control').upsert(
          {
            batch_id: batchId,
            session_id: slide.sessionId,
            exercise_id: slide.exerciseId,
            access_status: nextAccessStatus,
            aggregate_visible: nextAggVisible,
            discussion_visible: nextDiscVisible,
            timer_end_at: nextTimerEnd,
            extra_config: nextExtraConfig,
            updated_at: nowIso,
            updated_by: auth.actorId || 'facilitator',
          },
          { onConflict: 'batch_id,session_id,exercise_id' }
        );

        await logAudit(batchId, 'facilitator', auth.actorId || 'facilitator', `DECK_${action.toUpperCase()}`, 'exercise', slide.exerciseId, {
          accessStatus: nextAccessStatus,
          aggregateVisible: nextAggVisible,
        });
      }
    }

    await bumpBatchLiveRev(batchId, {
      active_slide_id: slide.slideId,
      active_session_id: slide.sessionId,
      active_exercise_id: slide.slideType === 'exercise' ? slide.exerciseId || '' : '',
      access_status: nextAccessStatus,
      aggregate_visible: nextAggVisible,
      discussion_visible: nextDiscVisible,
      timer_end_at: nextTimerEnd,
      extra_config: nextExtraConfig,
    });

    const settings = await getDynamicSettings();
    const activeAggregate =
      slide.slideType === 'exercise' && slide.exerciseId
        ? await computeAggregateForExercise(batchId, slide.exerciseId, settings.minAggregateResponses)
        : null;

    return okResponse({
      slideId: slide.slideId,
      timerEndAt: nextTimerEnd,
      exerciseControl:
        slide.slideType === 'exercise' && slide.exerciseId
          ? {
              sessionId: slide.sessionId,
              exerciseId: slide.exerciseId,
              accessStatus: nextAccessStatus,
              aggregateVisible: nextAggVisible,
              discussionVisible: nextDiscVisible,
              timerEndAt: nextTimerEnd,
              extraConfig: nextExtraConfig,
            }
          : null,
      activeAggregate,
    });
  });
}

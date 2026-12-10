import { AppError, sanitizeText } from '@/lib/security';
import {
  formatExerciseForClient,
  getDynamicSettings,
  getExerciseById,
  getExerciseControl,
  getIdeaResultsForBatch,
  okResponse,
  requireAuth,
  withApiHandler,
} from '@/lib/server-api';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['participant']);
    const url = new URL(req.url);
    const exerciseId = sanitizeText(url.searchParams.get('exerciseId') || '', 80);

    const ex = getExerciseById(exerciseId);
    if (!ex) throw new AppError('NOT_FOUND', 'Latihan tidak ditemukan.', 404);

    const [control, settings] = await Promise.all([
      getExerciseControl(auth.batchId!, exerciseId),
      getDynamicSettings(),
    ]);

    if (control.accessStatus === 'locked') {
      throw new AppError('EXERCISE_LOCKED', 'Latihan ini belum dibuka oleh fasilitator.', 403);
    }

    const sb = getSupabaseAdmin();
    const { data: participant } = await sb
      .from('participants')
      .select('group_id')
      .eq('participant_id', auth.participantId!)
      .maybeSingle();

    let ownResponse: any = null;
    let ideaWall: any = null;

    if (ex.exerciseId === 'ORGANISATIONAL_IDEA_WALL') {
      ideaWall = await getIdeaResultsForBatch(auth.batchId!, auth.participantId!, false);
    } else {
      const responseKey =
        ex.responseScope === 'group'
          ? participant?.group_id
            ? `${auth.batchId}::${exerciseId}::${participant.group_id}`
            : ''
          : `${auth.batchId}::${exerciseId}::${auth.participantId}`;
      if (responseKey) {
        const { data: resp } = await sb
          .from('responses')
          .select('response_json, computed_result_json, response_status, revision_number, submitted_at, updated_at')
          .eq('response_key', responseKey)
          .maybeSingle();
        if (resp) {
          ownResponse = {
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

    return okResponse({
      exercise: formatExerciseForClient(ex, control, 'participant', settings),
      ownResponse,
      ideaWall,
    });
  });
}

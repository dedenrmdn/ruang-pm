import { computeIndividualAnalysis } from '@/lib/analytics';
import { APP_CONFIG, AppError, sanitizeText } from '@/lib/security';
import {
  getDynamicSettings,
  getExerciseById,
  getExerciseControl,
  okResponse,
  requireAuth,
  withApiHandler,
} from '@/lib/server-api';
import { bumpBatchLiveRev, getSupabaseAdmin } from '@/lib/supabase';
import { validateExerciseResponse } from '@/lib/validation';

export async function POST(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['participant']);
    const batchId = auth.batchId!;
    const participantId = auth.participantId!;

    const body = await req.json().catch(() => ({}));
    const exerciseId = sanitizeText(body.exerciseId || '', 80);
    const isDraft = Boolean(body.isDraft);
    const rawPayload = body.payload || {};

    const exercise = getExerciseById(exerciseId);
    if (!exercise) {
      throw new AppError('NOT_FOUND', 'Latihan tidak ditemukan.', 404);
    }

    const [control, settings] = await Promise.all([
      getExerciseControl(batchId, exerciseId),
      getDynamicSettings(),
    ]);

    if (!isDraft && control.accessStatus !== 'open') {
      throw new AppError(
        'EXERCISE_CLOSED',
        control.accessStatus === 'locked'
          ? 'Latihan ini belum dibuka oleh fasilitator.'
          : 'Pengisian untuk latihan ini telah ditutup oleh fasilitator.',
        403
      );
    }

    const sb = getSupabaseAdmin();
    const { data: participant } = await sb
      .from('participants')
      .select('participant_id, group_id, participant_status')
      .eq('participant_id', participantId)
      .maybeSingle();

    if (!participant || participant.participant_status === 'removed') {
      throw new AppError('UNAUTHORIZED', 'Sesi peserta tidak lagi aktif.', 401);
    }

    let ownerGroupId: string | null = participant.group_id || null;
    if (exercise.responseScope === 'group') {
      if (!ownerGroupId) {
        throw new AppError(
          'NO_GROUP',
          'Anda belum ditempatkan ke dalam kelompok. Mohon hubungi fasilitator untuk penempatan kelompok.',
          400
        );
      }
      const { data: grp } = await sb.from('groups').select('recorder_participant_id').eq('group_id', ownerGroupId).single();
      if (!grp || grp.recorder_participant_id !== participantId) {
        throw new AppError(
          'NOT_GROUP_RECORDER',
          'Hanya pencatat kelompok yang ditunjuk fasilitator yang dapat menyimpan atau mengirim jawaban resmi kelompok.',
          403
        );
      }
    }

    const validatedPayload = validateExerciseResponse(exercise, rawPayload, isDraft, settings.orgParties);
    const computedAnalysis = isDraft
      ? {}
      : computeIndividualAnalysis(exercise, validatedPayload, settings.riskThresholds);

    const responseKey =
      exercise.responseScope === 'group'
        ? `${batchId}::${exerciseId}::${ownerGroupId}`
        : `${batchId}::${exerciseId}::${participantId}`;

    const { data: existing } = await sb
      .from('responses')
      .select('revision_number, response_status, submitted_at')
      .eq('response_key', responseKey)
      .maybeSingle();

    const now = new Date().toISOString();
    const nextRevision = isDraft ? existing?.revision_number || 0 : (existing?.revision_number || 0) + 1;
    const nextStatus = isDraft ? (existing?.response_status === 'submitted' ? 'submitted' : 'draft') : 'submitted';

    const { data: saved, error } = await sb
      .from('responses')
      .upsert(
        {
          batch_id: batchId,
          session_id: exercise.sessionId,
          exercise_id: exerciseId,
          participant_id: participantId,
          group_id: ownerGroupId,
          response_scope: exercise.responseScope,
          response_key: responseKey,
          response_json: validatedPayload,
          computed_result_json: isDraft ? existing?.response_status === 'submitted' ? undefined : {} : computedAnalysis,
          response_status: nextStatus,
          content_version: APP_CONFIG.CONTENT_VERSION,
          revision_number: nextRevision,
          updated_at: now,
          submitted_at: isDraft ? existing?.submitted_at || null : now,
        },
        { onConflict: 'response_key' }
      )
      .select()
      .single();

    if (error || !saved) {
      throw new AppError('DB_ERROR', 'Gagal menyimpan jawaban. Silakan coba lagi.', 500);
    }

    // Jika ACTION_COMMITMENT dikirim, sinkronkan ke tabel commitments untuk halaman tindak lanjut 30 hari
    if (!isDraft && exerciseId === 'ACTION_COMMITMENT' && Array.isArray(validatedPayload.commitments)) {
      const { data: existingComms } = await sb
        .from('commitments')
        .select('commitment_id, commitment_type, implementation_status, follow_up_note')
        .eq('batch_id', batchId)
        .eq('participant_id', participantId);

      const oldByType: Record<string, any> = {};
      for (const c of existingComms || []) oldByType[c.commitment_type] = c;

      for (const c of validatedPayload.commitments) {
        const old = oldByType[c.commitmentType];
        if (old) {
          await sb
            .from('commitments')
            .update({
              action_description: c.actionDescription,
              deadline: c.deadline || '',
              success_indicator: c.successIndicator || '',
              support_required: c.supportRequired || '',
              updated_at: now,
            })
            .eq('commitment_id', old.commitment_id);
        } else {
          await sb.from('commitments').insert({
            batch_id: batchId,
            participant_id: participantId,
            commitment_type: c.commitmentType,
            action_description: c.actionDescription,
            deadline: c.deadline || '',
            success_indicator: c.successIndicator || '',
            support_required: c.supportRequired || '',
            implementation_status: 'belum_dimulai',
            follow_up_note: '',
            updated_at: now,
          });
        }
      }
    }

    if (!isDraft) {
      await bumpBatchLiveRev(batchId);
    }

    return okResponse(
      {
        status: saved.response_status,
        revisionNumber: saved.revision_number,
        submittedAt: saved.submitted_at,
        response: saved.response_json,
        analysis: isDraft ? null : computedAnalysis,
      },
      isDraft ? 'Draf tersimpan.' : 'Jawaban berhasil dikirim dan analisis pribadi diperbarui.'
    );
  });
}

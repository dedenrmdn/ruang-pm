import { NextResponse } from 'next/server';
import { computeAggregateAnalysis, computeIndividualAnalysis, round1 } from './analytics';
import { buildDeckSlides, EXERCISES, formatExerciseForClient, getExerciseById, getSessionById, MATERIALS, SESSIONS } from './curriculum';
import {
  APP_CONFIG,
  AppError,
  extractBearerToken,
  formatDateId,
  generateShortCode,
  hashWithSecret,
  sanitizeForCsv,
  sanitizeText,
  verifySessionToken,
} from './security';
import { bumpBatchLiveRev, getSupabaseAdmin } from './supabase';
import {
  buildStructuredParticipantReport,
  buildStructuredResponsesCsv,
  formatParticipantRoster,
} from './report-formatter';
import { buildManagementReport } from './management-report';
import type { ExerciseControlState, RiskThresholds, SessionTokenPayload, UserRole } from './types';

export function okResponse<T>(data: T, message = '', status = 200) {
  return NextResponse.json({ ok: true, data, message }, { status });
}

export function errorResponse(err: unknown) {
  if (err instanceof AppError) {
    return NextResponse.json(
      { ok: false, errorCode: err.errorCode, message: err.message },
      { status: err.status }
    );
  }
  console.error('[RUANG PM API ERROR]', err);
  return NextResponse.json(
    {
      ok: false,
      errorCode: 'INTERNAL_ERROR',
      message: 'Terjadi gangguan teknis pada server. Silakan coba kembali beberapa saat lagi.',
    },
    { status: 500 }
  );
}

export async function withApiHandler(fn: () => Promise<NextResponse> | NextResponse) {
  try {
    return await fn();
  } catch (err) {
    return errorResponse(err);
  }
}

export function requireAuth(req: Request, allowedRoles: UserRole[]): SessionTokenPayload {
  const token = extractBearerToken(req);
  return verifySessionToken(token, allowedRoles);
}

export async function logAudit(
  batchId: string | null,
  actorType: string,
  actorId: string,
  actionType: string,
  targetType = '',
  targetId = '',
  metadata: Record<string, any> = {}
) {
  try {
    const sb = getSupabaseAdmin();
    await sb.from('audit_log').insert({
      batch_id: batchId || null,
      actor_type: actorType,
      actor_id: sanitizeText(actorId, 120),
      action_type: actionType,
      target_type: targetType,
      target_id: targetId,
      metadata_json: metadata,
    });
  } catch (e) {
    console.warn('[AUDIT WARN]', e);
  }
}

export interface DynamicSettings {
  minAggregateResponses: number;
  riskThresholds: RiskThresholds;
  orgParties: string[];
}

export async function getDynamicSettings(): Promise<DynamicSettings> {
  const sb = getSupabaseAdmin();
  const { data } = await sb.from('settings').select('key, value');
  const map: Record<string, any> = {};
  for (const row of data || []) {
    map[row.key] = row.value;
  }
  const minVal = Number(map.min_aggregate_responses);
  const riskThresholds: RiskThresholds =
    map.risk_thresholds_json && typeof map.risk_thresholds_json === 'object'
      ? { ...APP_CONFIG.DEFAULT_RISK_THRESHOLDS, ...map.risk_thresholds_json }
      : APP_CONFIG.DEFAULT_RISK_THRESHOLDS;
  const orgParties: string[] = Array.isArray(map.org_parties_json) && map.org_parties_json.length > 0
    ? map.org_parties_json
    : APP_CONFIG.DEFAULT_ORG_PARTIES;

  return {
    minAggregateResponses: !Number.isNaN(minVal) && minVal >= 1 ? Math.floor(minVal) : 1,
    riskThresholds,
    orgParties,
  };
}

export function defaultExerciseControl(sessionId: string, exerciseId: string): ExerciseControlState {
  return {
    sessionId,
    exerciseId,
    accessStatus: 'locked',
    discussionVisible: false,
    aggregateVisible: false,
    timerEndAt: null,
    extraConfig:
      exerciseId === 'PROJECT_HEALTH_SIMULATOR'
        ? { revealedStages: ['base'] }
        : exerciseId === 'ORGANISATIONAL_IDEA_WALL'
          ? { votingOpen: false }
          : {},
  };
}

export async function getControlsMapForBatch(batchId: string): Promise<Record<string, ExerciseControlState>> {
  const sb = getSupabaseAdmin();
  const { data } = await sb.from('session_control').select('*').eq('batch_id', batchId);
  const map: Record<string, ExerciseControlState> = {};
  for (const ex of EXERCISES) {
    map[ex.exerciseId] = defaultExerciseControl(ex.sessionId, ex.exerciseId);
  }
  for (const row of data || []) {
    if (!row.exercise_id) continue;
    map[row.exercise_id] = {
      sessionId: row.session_id,
      exerciseId: row.exercise_id,
      accessStatus: row.access_status || 'locked',
      discussionVisible: Boolean(row.discussion_visible),
      aggregateVisible: Boolean(row.aggregate_visible),
      timerEndAt: row.timer_end_at || null,
      extraConfig: row.extra_config && typeof row.extra_config === 'object' ? row.extra_config : {},
    };
  }
  return map;
}

export async function getExerciseControl(batchId: string, exerciseId: string): Promise<ExerciseControlState> {
  const ex = getExerciseById(exerciseId);
  if (!ex) throw new AppError('NOT_FOUND', 'Latihan tidak ditemukan.', 404);
  const sb = getSupabaseAdmin();
  const { data } = await sb
    .from('session_control')
    .select('*')
    .eq('batch_id', batchId)
    .eq('exercise_id', exerciseId)
    .maybeSingle();

  if (!data) return defaultExerciseControl(ex.sessionId, ex.exerciseId);
  return {
    sessionId: data.session_id,
    exerciseId: data.exercise_id,
    accessStatus: data.access_status || 'locked',
    discussionVisible: Boolean(data.discussion_visible),
    aggregateVisible: Boolean(data.aggregate_visible),
    timerEndAt: data.timer_end_at || null,
    extraConfig: data.extra_config && typeof data.extra_config === 'object' ? data.extra_config : {},
  };
}

export async function getLiveState(batchId: string) {
  const sb = getSupabaseAdmin();
  const { data } = await sb.from('batch_live_state').select('*').eq('batch_id', batchId).maybeSingle();
  if (data) return data;
  const fresh = {
    batch_id: batchId,
    active_slide_id: 'welcome',
    active_session_id: 'SES_00',
    active_exercise_id: '',
    access_status: 'locked',
    aggregate_visible: false,
    discussion_visible: false,
    timer_end_at: null,
    extra_config: {},
    rev: crypto.randomUUID().slice(0, 12),
    updated_at: new Date().toISOString(),
  };
  await sb.from('batch_live_state').upsert(fresh, { onConflict: 'batch_id' });
  return fresh;
}

export async function findBatchByCode(code: string) {
  const clean = sanitizeText(code, 60).trim().toLowerCase();
  if (!clean) return null;
  const sb = getSupabaseAdmin();
  const { data } = await sb.from('training_batches').select('*');
  const match = (data || []).find((b) => String(b.batch_code || '').trim().toLowerCase() === clean);
  if (match) return match;

  // Auto-init default batch_1 jika tabel masih kosong & user mencoba masuk dengan batch_1
  if (clean === 'batch_1' && (!data || data.length === 0)) {
    const { data: created, error } = await sb
      .from('training_batches')
      .insert({
        batch_code: 'batch_1',
        batch_name: 'Pelatihan Manajer Proyek Penabulu — Batch 1',
        status: 'active',
        mode: 'production',
      })
      .select()
      .single();
    if (!error && created) {
      await getLiveState(created.batch_id);
      return created;
    }
  }
  return null;
}

export async function getIdeaResultsForBatch(batchId: string, participantId?: string | null, forFacilitator = false) {
  const sb = getSupabaseAdmin();
  const [{ data: ideas }, { data: votes }, control] = await Promise.all([
    sb.from('ideas').select('*').eq('batch_id', batchId).order('created_at', { ascending: false }),
    sb.from('votes').select('*').eq('batch_id', batchId).eq('vote_status', 'active'),
    getExerciseControl(batchId, 'ORGANISATIONAL_IDEA_WALL'),
  ]);

  const voteCounts: Record<string, number> = {};
  const myVotes = new Set<string>();
  const uniqueVoters = new Set<string>();
  for (const v of votes || []) {
    voteCounts[v.idea_id] = (voteCounts[v.idea_id] || 0) + 1;
    uniqueVoters.add(v.participant_id);
    if (participantId && v.participant_id === participantId) {
      myVotes.add(v.idea_id);
    }
  }

  const allIdeas = (ideas || []).map((idea) => ({
    ideaId: idea.idea_id,
    category: idea.category,
    ideaText: idea.idea_text,
    moderationStatus: idea.moderation_status,
    mergedIntoIdeaId: idea.merged_into_idea_id,
    voteCount: voteCounts[idea.idea_id] || 0,
    votedByMe: myVotes.has(idea.idea_id),
    isMine: participantId ? idea.participant_id === participantId : false,
    createdAt: idea.created_at,
  }));

  const approved = allIdeas
    .filter((i) => i.moderationStatus === 'approved')
    .sort((a, b) => b.voteCount - a.voteCount || a.createdAt.localeCompare(b.createdAt));

  const catCounts: Record<string, number> = {};
  const uniqueAuthors = new Set<string>();
  for (const raw of ideas || []) {
    if (raw.moderation_status === 'approved') {
      catCounts[raw.category] = (catCounts[raw.category] || 0) + 1;
      uniqueAuthors.add(raw.participant_id);
    }
  }

  const categoryDistribution = Object.entries(catCounts)
    .map(([category, count]) => ({
      category,
      count,
      percentage: approved.length ? round1((count / approved.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    votingOpen: Boolean(control.extraConfig?.votingOpen),
    maxVotes: APP_CONFIG.MAX_VOTES_PER_PARTICIPANT,
    myVoteCount: myVotes.size,
    totalApproved: approved.length,
    totalPending: allIdeas.filter((i) => i.moderationStatus === 'pending').length,
    participantAuthorCount: uniqueAuthors.size,
    voterCount: uniqueVoters.size,
    categoryDistribution,
    topIdeas: approved.slice(0, 5),
    approvedIdeas: approved,
    myPendingIdeas: participantId ? allIdeas.filter((i) => i.isMine && i.moderationStatus === 'pending') : [],
    allIdeas: forFacilitator ? allIdeas : undefined,
  };
}

export async function computeAggregateForExercise(batchId: string, exerciseId: string, minResponsesOverride?: number) {
  const ex = getExerciseById(exerciseId);
  if (!ex) throw new AppError('NOT_FOUND', 'Latihan tidak ditemukan.', 404);

  const settings = await getDynamicSettings();
  const minResp = minResponsesOverride ?? settings.minAggregateResponses;

  if (ex.exerciseId === 'ORGANISATIONAL_IDEA_WALL') {
    const ideaRes = await getIdeaResultsForBatch(batchId, null, false);
    return {
      exerciseId: ex.exerciseId,
      exerciseTitle: ex.exerciseTitle,
      exerciseType: ex.exerciseType,
      validCount: ideaRes.totalApproved,
      hasEnoughData: ideaRes.totalApproved >= minResp,
      minResponses: minResp,
      ideaWall: ideaRes,
      narrative:
        ideaRes.totalApproved > 0
          ? `Terdapat ${ideaRes.totalApproved} gagasan yang telah disetujui dari ${ideaRes.participantAuthorCount} peserta dan ${ideaRes.voterCount} pemilih.`
          : 'Menunggu gagasan yang disetujui fasilitator...',
    };
  }

  const sb = getSupabaseAdmin();
  const [{ data: responses }, { data: groups }] = await Promise.all([
    sb
      .from('responses')
      .select('response_id, participant_id, group_id, response_json, computed_result_json, response_status')
      .eq('batch_id', batchId)
      .eq('exercise_id', exerciseId)
      .eq('response_status', 'submitted'),
    sb.from('groups').select('group_id, group_name').eq('batch_id', batchId),
  ]);

  const groupNames: Record<string, string> = {};
  for (const g of groups || []) {
    groupNames[g.group_id] = g.group_name;
  }

  return computeAggregateAnalysis(ex, (responses || []) as any[], {
    forProjector: true,
    minAggregateResponses: minResp,
    thresholds: settings.riskThresholds,
    groupNameMap: groupNames,
  });
}

export async function computeParticipantProgress(batchId: string, participantId: string) {
  const sb = getSupabaseAdmin();
  const [{ data: participant }, { data: responses }] = await Promise.all([
    sb.from('participants').select('group_id').eq('participant_id', participantId).maybeSingle(),
    sb
      .from('responses')
      .select('exercise_id, participant_id, group_id, response_scope, response_status')
      .eq('batch_id', batchId)
      .eq('response_status', 'submitted'),
  ]);

  const completedSet = new Set<string>();
  for (const r of responses || []) {
    if (r.response_scope === 'individual' && r.participant_id === participantId) {
      completedSet.add(r.exercise_id);
    } else if (r.response_scope === 'group' && participant?.group_id && r.group_id === participant.group_id) {
      completedSet.add(r.exercise_id);
    }
  }

  // Idea wall dihitung selesai bila peserta mengirim minimal 1 gagasan
  const { count: ideaCount } = await sb
    .from('ideas')
    .select('idea_id', { count: 'exact', head: true })
    .eq('batch_id', batchId)
    .eq('participant_id', participantId);
  if ((ideaCount || 0) > 0) completedSet.add('ORGANISATIONAL_IDEA_WALL');

  const requiredExercises = EXERCISES.filter((e) => e.isRequired);
  const completedCount = requiredExercises.filter((e) => completedSet.has(e.exerciseId)).length;
  const overallPct = requiredExercises.length ? Math.round((completedCount / requiredExercises.length) * 100) : 0;

  const perSession = SESSIONS.map((s) => {
    const req = requiredExercises.filter((e) => e.sessionId === s.sessionId);
    const done = req.filter((e) => completedSet.has(e.exerciseId)).length;
    return {
      sessionId: s.sessionId,
      sessionOrder: s.sessionOrder,
      sessionTitle: s.sessionTitle,
      required: req.length,
      completed: done,
      percentage: req.length ? Math.round((done / req.length) * 100) : 100,
    };
  });

  return {
    totalRequired: requiredExercises.length,
    completedCount,
    overallPercentage: overallPct,
    completedExerciseIds: Array.from(completedSet),
    perSession,
  };
}

export async function buildParticipantReport(batchId: string, participantId: string) {
  const sb = getSupabaseAdmin();
  const [{ data: batch }, { data: participant }, { data: responses }, { data: commitments }] = await Promise.all([
    sb.from('training_batches').select('*').eq('batch_id', batchId).single(),
    sb.from('participants').select('*').eq('participant_id', participantId).single(),
    sb
      .from('responses')
      .select('*')
      .eq('batch_id', batchId)
      .eq('response_status', 'submitted'),
    sb
      .from('commitments')
      .select('*')
      .eq('batch_id', batchId)
      .eq('participant_id', participantId)
      .order('updated_at', { ascending: true }),
  ]);

  let groupName = '';
  if (participant?.group_id) {
    const { data: grp } = await sb.from('groups').select('group_name').eq('group_id', participant.group_id).maybeSingle();
    groupName = grp?.group_name || '';
  }

  const myResponses = (responses || []).filter(
    (r) =>
      (r.response_scope === 'individual' && r.participant_id === participantId) ||
      (r.response_scope === 'group' && participant?.group_id && r.group_id === participant.group_id)
  );

  const byExercise: Record<string, any> = {};
  for (const r of myResponses) {
    byExercise[r.exercise_id] = {
      exerciseId: r.exercise_id,
      scope: r.response_scope,
      submittedAt: r.submitted_at,
      response: r.response_json,
      analysis: r.computed_result_json,
    };
  }

  const progress = await computeParticipantProgress(batchId, participantId);

  return {
    generatedAt: formatDateId(new Date()),
    batch: {
      batchCode: batch?.batch_code || '',
      batchName: batch?.batch_name || '',
      trainingDate: formatDateId(batch?.training_date),
      mode: batch?.mode || 'production',
    },
    participant: {
      participantCode: participant?.participant_code || '',
      displayName: participant?.display_name_optional || 'Peserta Tanpa Nama',
      groupName,
    },
    progress,
    exercises: EXERCISES.map((ex) => ({
      exerciseId: ex.exerciseId,
      sessionId: ex.sessionId,
      exerciseTitle: ex.exerciseTitle,
      responseScope: ex.responseScope,
      completed: Boolean(byExercise[ex.exerciseId]),
      record: byExercise[ex.exerciseId] || null,
    })),
    commitments: commitments || [],
  };
}

export async function buildOrganizationalReport(batchId: string) {
  const sb = getSupabaseAdmin();
  const [
    { data: batch },
    { data: participants },
    { data: groups },
    { data: responses },
    { data: ideas },
    { data: votes },
    { data: commitments },
    settings,
  ] = await Promise.all([
    sb.from('training_batches').select('*').eq('batch_id', batchId).single(),
    sb
      .from('participants')
      .select('participant_id, participant_code, display_name_optional, participant_status, group_id, joined_at')
      .eq('batch_id', batchId)
      .order('joined_at', { ascending: true }),
    sb.from('groups').select('group_id, group_name').eq('batch_id', batchId),
    sb
      .from('responses')
      .select('exercise_id, participant_id, response_scope, response_status, response_json, computed_result_json, submitted_at')
      .eq('batch_id', batchId)
      .eq('response_status', 'submitted'),
    sb.from('ideas').select('*').eq('batch_id', batchId).order('created_at', { ascending: true }),
    sb.from('votes').select('*').eq('batch_id', batchId).eq('vote_status', 'active'),
    sb.from('commitments').select('*').eq('batch_id', batchId).order('updated_at', { ascending: true }),
    getDynamicSettings(),
  ]);

  if (!batch) throw new AppError('NOT_FOUND', 'Angkatan tidak ditemukan.', 404);

  const activeParticipants = (participants || []).filter((p) => p.participant_status === 'active');
  const aggregates: Record<string, any> = {};
  for (const ex of EXERCISES) {
    aggregates[ex.exerciseId] = await computeAggregateForExercise(batchId, ex.exerciseId, settings.minAggregateResponses);
  }

  const ideaWall = await getIdeaResultsForBatch(batchId, null, false);
  const { sections: structuredSections } = buildStructuredParticipantReport({
    participants: activeParticipants,
    responses: responses || [],
    ideas: ideas || [],
    votes: votes || [],
    commitments: commitments || [],
  });
  const managementReport = buildManagementReport({
    aggregates,
    responses: responses || [],
    ideaWall,
    commitments: commitments || [],
  });

  return {
    generatedAt: formatDateId(new Date()),
    batch: {
      batchId: batch.batch_id,
      batchCode: batch.batch_code,
      batchName: batch.batch_name,
      trainingDate: formatDateId(batch.training_date),
      status: batch.status,
      mode: batch.mode,
    },
    overview: {
      participantCount: activeParticipants.length,
      groupCount: (groups || []).length,
      totalSubmittedResponses: (responses || []).length,
      approvedIdeasCount: ideaWall.totalApproved,
    },
    participants: formatParticipantRoster(activeParticipants),
    aggregates,
    structuredSections,
    managementReport,
    ideaWall,
    disclaimer:
      'Laporan komprehensif pelatihan ini disusun secara deterministik berdasarkan data agregat dan masukan anonim peserta untuk bahan pembelajaran serta pengambilan keputusan manajemen Yayasan Penabulu. Temuan tidak dimaksudkan sebagai evaluasi kinerja individu ataupun penetapan kebijakan resmi organisasi tanpa validasi manajemen.',
  };
}

export async function exportBatchCsv(batchId: string, exportType: 'summary' | 'responses' | 'groups' | 'ideas') {
  const sb = getSupabaseAdmin();
  const { data: batch } = await sb.from('training_batches').select('batch_code').eq('batch_id', batchId).single();
  const safeCode = sanitizeText(batch?.batch_code || 'batch', 40).replace(/[^a-zA-Z0-9_-]/g, '_');

  if (exportType === 'responses') {
    const [{ data: participants }, { data: responses }, { data: ideas }, { data: votes }, { data: commitments }] =
      await Promise.all([
        sb
          .from('participants')
          .select('participant_id, participant_code, display_name_optional, participant_status, joined_at')
          .eq('batch_id', batchId)
          .order('joined_at', { ascending: true }),
        sb
          .from('responses')
          .select('exercise_id, participant_id, response_scope, response_status, response_json, computed_result_json, submitted_at')
          .eq('batch_id', batchId)
          .eq('response_status', 'submitted'),
        sb.from('ideas').select('*').eq('batch_id', batchId).order('created_at', { ascending: true }),
        sb.from('votes').select('*').eq('batch_id', batchId).eq('vote_status', 'active'),
        sb.from('commitments').select('*').eq('batch_id', batchId).order('updated_at', { ascending: true }),
      ]);

    const { flatRows } = buildStructuredParticipantReport({
      participants: participants || [],
      responses: responses || [],
      ideas: ideas || [],
      votes: votes || [],
      commitments: commitments || [],
    });

    return {
      filename: `ruang-pm_${safeCode}_rekap_lengkap_isian_peserta.csv`,
      csv: buildStructuredResponsesCsv(flatRows),
    };
  }

  if (exportType === 'ideas') {
    const ideaWall = await getIdeaResultsForBatch(batchId, null, false);
    const header = ['Peringkat', 'Kategori', 'Gagasan (Anonim)', 'Jumlah Suara'].map(sanitizeForCsv).join(',');
    const rows = ideaWall.approvedIdeas.map((item, idx) =>
      [idx + 1, item.category, item.ideaText, item.voteCount].map(sanitizeForCsv).join(',')
    );
    return {
      filename: `ruang-pm_${safeCode}_gagasan.csv`,
      csv: [header, ...rows].join('\r\n'),
    };
  }

  if (exportType === 'groups') {
    const [{ data: groups }, { data: responses }] = await Promise.all([
      sb.from('groups').select('group_id, group_name').eq('batch_id', batchId),
      sb
        .from('responses')
        .select('exercise_id, group_id, response_json, submitted_at')
        .eq('batch_id', batchId)
        .eq('response_scope', 'group')
        .eq('response_status', 'submitted'),
    ]);
    const gMap: Record<string, string> = {};
    for (const g of groups || []) gMap[g.group_id] = g.group_name;

    const header = ['Kelompok', 'Latihan', 'Waktu Kirim', 'Ringkasan Jawaban'].map(sanitizeForCsv).join(',');
    const rows = (responses || []).map((r) => {
      const ex = getExerciseById(r.exercise_id);
      return [
        gMap[r.group_id] || 'Kelompok',
        ex?.exerciseTitle || r.exercise_id,
        r.submitted_at || '',
        JSON.stringify(r.response_json || {}),
      ]
        .map(sanitizeForCsv)
        .join(',');
    });
    return {
      filename: `ruang-pm_${safeCode}_kelompok.csv`,
      csv: [header, ...rows].join('\r\n'),
    };
  }

  // Default: summary agregat per latihan
  const report = await buildOrganizationalReport(batchId);
  const header = ['Sesi', 'Latihan', 'Lingkup', 'Jumlah Jawaban Valid', 'Ringkasan Narasi Agregat'].map(sanitizeForCsv).join(',');
  const rows = EXERCISES.map((ex) => {
    const agg = report.aggregates[ex.exerciseId];
    return [
      `Sesi ${getSessionById(ex.sessionId)?.sessionOrder ?? ''}`,
      ex.exerciseTitle,
      ex.responseScope,
      agg?.validCount ?? 0,
      agg?.narrative ?? '',
    ]
      .map(sanitizeForCsv)
      .join(',');
  });
  return {
    filename: `ruang-pm_${safeCode}_ringkasan_agregat.csv`,
    csv: [header, ...rows].join('\r\n'),
  };
}

export async function createDemoBatchWithSampleData(actorId: string) {
  const sb = getSupabaseAdmin();
  const suffix = generateShortCode('', 4);
  const batchCode = `DEMO-${suffix}`;
  const { data: batch, error } = await sb
    .from('training_batches')
    .insert({
      batch_code: batchCode,
      batch_name: `[DEMO] Simulasi Pelatihan PM Penabulu (${suffix})`,
      status: 'active',
      mode: 'demo',
    })
    .select()
    .single();
  if (error || !batch) throw new AppError('DB_ERROR', 'Gagal membuat angkatan DEMO.', 500);

  await getLiveState(batch.batch_id);

  // Buat 2 kelompok demo
  const { data: groups } = await sb
    .from('groups')
    .insert([
      { batch_id: batch.batch_id, group_name: 'Kelompok 1 (Demo)' },
      { batch_id: batch.batch_id, group_name: 'Kelompok 2 (Demo)' },
    ])
    .select();
  const g1 = groups?.[0];
  const g2 = groups?.[1];

  // Buat 4 peserta demo
  const demoNames = ['PM Demo A', 'PM Demo B', 'PM Demo C', 'PM Demo D'];
  const pinHash = hashWithSecret('recovery', 'DEMO00');
  const { data: ptks } = await sb
    .from('participants')
    .insert(
      demoNames.map((name, idx) => ({
        batch_id: batch.batch_id,
        participant_code: `DEMO-PM${idx + 1}`,
        display_name_optional: name,
        group_id: idx < 2 ? g1?.group_id : g2?.group_id,
        participant_status: 'active',
        recovery_hash: pinHash,
      }))
    )
    .select();

  if (ptks && ptks.length >= 4 && g1 && g2) {
    await sb.from('groups').update({ recorder_participant_id: ptks[0].participant_id }).eq('group_id', g1.group_id);
    await sb.from('groups').update({ recorder_participant_id: ptks[2].participant_id }).eq('group_id', g2.group_id);

    // Seed jawaban contoh untuk TIME_ALLOCATION & CAPACITY_SELF_ASSESSMENT (sesuai acceptance test)
    const timeEx = getExerciseById('TIME_ALLOCATION')!;
    const capEx = getExerciseById('CAPACITY_SELF_ASSESSMENT')!;
    const timePayloads = [
      { values: [20, 10, 10, 10, 5, 0, 45], note: 'Contoh demo A' },
      { values: [35, 25, 15, 10, 5, 5, 5], note: 'Contoh demo B' },
      { values: [30, 20, 15, 10, 10, 5, 10], note: 'Contoh demo C' },
      { values: [25, 20, 15, 15, 10, 5, 10], note: 'Contoh demo D' },
    ];
    const capPayloads = [
      { scores: { perencanaan: 4, keuangan: 3, tim: 4, kemitraan: 3, pemantauan: 2, risiko: 2, keputusan: 3, akuntabilitas: 4 } },
      { scores: { perencanaan: 3, keuangan: 2, tim: 3, kemitraan: 4, pemantauan: 2, risiko: 2, keputusan: 3, akuntabilitas: 3 } },
      { scores: { perencanaan: 4, keuangan: 3, tim: 3, kemitraan: 3, pemantauan: 3, risiko: 3, keputusan: 4, akuntabilitas: 4 } },
      { scores: { perencanaan: 2, keuangan: 2, tim: 3, kemitraan: 3, pemantauan: 2, risiko: 1, keputusan: 2, akuntabilitas: 3 } },
    ];

    const now = new Date().toISOString();
    const responseRows: any[] = [];
    ptks.forEach((p, idx) => {
      responseRows.push({
        batch_id: batch.batch_id,
        session_id: 'SES_00',
        exercise_id: 'TIME_ALLOCATION',
        participant_id: p.participant_id,
        group_id: p.group_id,
        response_scope: 'individual',
        response_key: `${batch.batch_id}::TIME_ALLOCATION::${p.participant_id}`,
        response_json: timePayloads[idx],
        computed_result_json: computeIndividualAnalysis(timeEx, timePayloads[idx]),
        response_status: 'submitted',
        content_version: APP_CONFIG.CONTENT_VERSION,
        revision_number: 1,
        submitted_at: now,
      });
      responseRows.push({
        batch_id: batch.batch_id,
        session_id: 'SES_00',
        exercise_id: 'CAPACITY_SELF_ASSESSMENT',
        participant_id: p.participant_id,
        group_id: p.group_id,
        response_scope: 'individual',
        response_key: `${batch.batch_id}::CAPACITY_SELF_ASSESSMENT::${p.participant_id}`,
        response_json: capPayloads[idx],
        computed_result_json: computeIndividualAnalysis(capEx, capPayloads[idx]),
        response_status: 'submitted',
        content_version: APP_CONFIG.CONTENT_VERSION,
        revision_number: 1,
        submitted_at: now,
      });
    });

    await sb.from('responses').insert(responseRows);

    // Seed 2 gagasan demo
    await sb.from('ideas').insert([
      {
        batch_id: batch.batch_id,
        participant_id: ptks[0].participant_id,
        category: 'Pembagian kewenangan',
        idea_text: 'Menyusun matriks delegasi kewenangan tertulis antara PM, Direktur Program, dan Unit Keuangan.',
        moderation_status: 'approved',
      },
      {
        batch_id: batch.batch_id,
        participant_id: ptks[1].participant_id,
        category: 'Sistem informasi',
        idea_text: 'Menyelaraskan jadwal tinjauan bulanan indikator TILIK dengan laporan proyeksi kas keuangan.',
        moderation_status: 'approved',
      },
    ]);
  }

  await logAudit(batch.batch_id, 'facilitator', actorId, 'CREATE_DEMO_BATCH', 'batch', batch.batch_id, { batchCode });
  return batch;
}

export async function resetBatchData(batchId: string, confirmBatchCode: string, actorId: string) {
  const sb = getSupabaseAdmin();
  const { data: batch } = await sb.from('training_batches').select('*').eq('batch_id', batchId).single();
  if (!batch) throw new AppError('NOT_FOUND', 'Angkatan tidak ditemukan.', 404);

  if (String(confirmBatchCode || '').trim().toLowerCase() !== String(batch.batch_code).trim().toLowerCase()) {
    throw new AppError('CONFIRMATION_MISMATCH', `Ketik kode angkatan "${batch.batch_code}" dengan benar untuk konfirmasi reset.`, 400);
  }

  await Promise.all([
    sb.from('votes').delete().eq('batch_id', batchId),
    sb.from('ideas').delete().eq('batch_id', batchId),
    sb.from('commitments').delete().eq('batch_id', batchId),
    sb.from('responses').delete().eq('batch_id', batchId),
    sb.from('session_control').delete().eq('batch_id', batchId),
  ]);
  await sb.from('participants').delete().eq('batch_id', batchId);
  await sb.from('groups').delete().eq('batch_id', batchId);

  await bumpBatchLiveRev(batchId, {
    active_slide_id: 'welcome',
    active_session_id: 'SES_00',
    active_exercise_id: '',
    access_status: 'locked',
    aggregate_visible: false,
    discussion_visible: false,
    timer_end_at: null,
    extra_config: {},
  });

  await logAudit(batchId, 'facilitator', actorId, 'RESET_BATCH_DATA', 'batch', batchId, { batchCode: batch.batch_code });
  return { batchId, batchCode: batch.batch_code };
}

export { buildDeckSlides, EXERCISES, formatExerciseForClient, getExerciseById, getSessionById, MATERIALS, SESSIONS };

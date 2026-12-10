import { EXERCISES, getSessionById } from './curriculum';
import { formatDateId, sanitizeForCsv } from './security';

export interface StructuredRow {
  sessionOrder: number;
  sessionTitle: string;
  exerciseId: string;
  exerciseTitle: string;
  participantCode: string;
  participantName: string;
  submittedAt: string;
  itemLabel: string;
  answerValue: string;
  detailNote: string;
  summaryMetric: string;
}

export interface StructuredExerciseSection {
  sessionOrder: number;
  sessionTitle: string;
  exerciseId: string;
  exerciseTitle: string;
  submissionCount: number;
  columns: string[];
  rows: string[][];
}

function fmtTimestamp(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

function fmtChoiceField(val: any): string {
  if (!val) return '-';
  if (typeof val === 'string') return val;
  const sel: string[] = Array.isArray(val.selected) ? val.selected : [];
  const oth: string = typeof val.other === 'string' && val.other.trim() ? val.other.trim() : '';
  const parts = [...sel];
  if (oth) parts.push(`Lainnya: ${oth}`);
  return parts.length ? parts.join('; ') : '-';
}

export function buildStructuredParticipantReport(params: {
  participants: any[];
  responses: any[];
  ideas: any[];
  votes: any[];
  commitments: any[];
}): {
  flatRows: StructuredRow[];
  sections: StructuredExerciseSection[];
} {
  const { participants, responses, ideas, votes, commitments } = params;
  const pMap: Record<string, { code: string; name: string }> = {};
  for (const p of participants || []) {
    pMap[p.participant_id] = {
      code: p.participant_code || 'PM',
      name: p.display_name_optional || '-',
    };
  }

  const submittedByEx: Record<string, any[]> = {};
  for (const r of responses || []) {
    if (r.response_status !== 'submitted') continue;
    if (!submittedByEx[r.exercise_id]) submittedByEx[r.exercise_id] = [];
    submittedByEx[r.exercise_id].push(r);
  }

  const voteCounts: Record<string, number> = {};
  for (const v of votes || []) {
    if (v.vote_status === 'active') {
      voteCounts[v.idea_id] = (voteCounts[v.idea_id] || 0) + 1;
    }
  }

  const flatRows: StructuredRow[] = [];
  const sections: StructuredExerciseSection[] = [];

  for (const ex of EXERCISES) {
    const sess = getSessionById(ex.sessionId);
    const sOrder = sess?.sessionOrder ?? 0;
    const sTitle = sess?.sessionTitle || ex.sessionId;
    const config = ex.configuration || {};
    const exRows = (submittedByEx[ex.exerciseId] || []).sort((a, b) =>
      String(a.submitted_at || '').localeCompare(String(b.submitted_at || ''))
    );

    const pushFlat = (
      ptkId: string,
      submittedAt: string,
      itemLabel: string,
      answerValue: string,
      detailNote = '',
      summaryMetric = ''
    ) => {
      const p = pMap[ptkId] || { code: 'Anonim', name: '-' };
      flatRows.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        participantCode: p.code,
        participantName: p.name,
        submittedAt: fmtTimestamp(submittedAt),
        itemLabel,
        answerValue,
        detailNote,
        summaryMetric,
      });
    };

    // 1. TIME_ALLOCATION
    if (ex.exerciseId === 'TIME_ALLOCATION') {
      const cats = config.categories || [];
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const vals: number[] = Array.isArray(r.response_json?.values) ? r.response_json.values : [];
        const a = (Number(vals[0]) || 0) + (Number(vals[1]) || 0);
        const b = Number(vals[2]) || 0;
        const c = (Number(vals[3]) || 0) + (Number(vals[4]) || 0) + (Number(vals[5]) || 0) + (Number(vals[6]) || 0);
        const detail = cats.map((cat: any, idx: number) => `${cat.label}: ${vals[idx] ?? 0}%`).join(' | ');
        tableRows.push([
          `${p.code}${p.name !== '-' ? ` (${p.name})` : ''}`,
          `${a}%`,
          `${b}%`,
          `${c}%`,
          detail,
        ]);
        cats.forEach((cat: any, idx: number) => {
          pushFlat(r.participant_id, r.submitted_at, cat.label, `${vals[idx] ?? 0}%`, `Kelompok ${cat.group}`, `A=${a}% | B=${b}% | C=${c}%`);
        });
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta', 'Pelaksanaan & Admin (A)', 'Koordinasi Eksternal (B)', 'Manajerial Lainnya (C)', 'Rincian 7 Aktivitas'],
        rows: tableRows,
      });
      continue;
    }

    // 2. CAPACITY_SELF_ASSESSMENT
    if (ex.exerciseId === 'CAPACITY_SELF_ASSESSMENT') {
      const dims = config.dimensions || [];
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const scores = r.response_json?.scores || {};
        const avg = r.computed_result_json?.average ?? '-';
        const prio = r.response_json?.priorityDimension || '-';
        const detail = dims.map((d: any) => `${d.label}: ${scores[d.id] ?? '-'}/5`).join(' | ');
        tableRows.push([
          `${p.code}${p.name !== '-' ? ` (${p.name})` : ''}`,
          `${avg}/5`,
          prio,
          detail,
        ]);
        for (const d of dims) {
          pushFlat(r.participant_id, r.submitted_at, d.label, `${scores[d.id] ?? '-'}/5`, prio !== '-' ? `Prioritas penguatan: ${prio}` : '', `Rata-rata ${avg}/5`);
        }
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta', 'Rata-rata', 'Area Prioritas Penguatan', 'Skor 8 Dimensi (1–5)'],
        rows: tableRows,
      });
      continue;
    }

    // 3. LEARNING_EXPECTATIONS
    if (ex.exerciseId === 'LEARNING_EXPECTATIONS') {
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const cat = r.response_json?.category || '-';
        const ans = r.response_json?.answers || {};
        tableRows.push([
          `${p.code}${p.name !== '-' ? ` (${p.name})` : ''}`,
          cat,
          ans.biggest_challenge || '-',
          ans.skill_to_strengthen || '-',
          ans.org_system_issue || '-',
        ]);
        pushFlat(r.participant_id, r.submitted_at, 'Tantangan Terbesar', ans.biggest_challenge || '-', `Kategori: ${cat}`);
        pushFlat(r.participant_id, r.submitted_at, 'Kemampuan Ingin Diperkuat', ans.skill_to_strengthen || '-', `Kategori: ${cat}`);
        if (ans.org_system_issue) {
          pushFlat(r.participant_id, r.submitted_at, 'Persoalan Sistem Organisasi', ans.org_system_issue, `Kategori: ${cat}`);
        }
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta', 'Kategori Utama', 'Tantangan Terbesar', 'Kemampuan Ingin Diperkuat', 'Persoalan Sistem Organisasi'],
        rows: tableRows,
      });
      continue;
    }

    // 4. PM_ROLE_CLASSIFICATION & RESULTS_CHAIN_CLASSIFICATION
    if (ex.exerciseId === 'PM_ROLE_CLASSIFICATION' || ex.exerciseId === 'RESULTS_CHAIN_CLASSIFICATION') {
      const sits = config.situations || [];
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const sel = r.response_json?.selections || {};
        const acc = ex.exerciseId === 'RESULTS_CHAIN_CLASSIFICATION' ? `${r.computed_result_json?.correctCount ?? 0}/${sits.length} tepat (${r.computed_result_json?.accuracyPct ?? 0}%)` : `${Object.keys(sel).length}/${sits.length} situasi`;
        const summary = sits
          .map((s: any, idx: number) => {
            const ch = sel[s.id] || '-';
            const mark = ex.exerciseId === 'RESULTS_CHAIN_CLASSIFICATION' ? (ch === s.recommendedApproach ? '✓' : '✗') : '';
            return `${idx + 1}. ${s.title} → ${ch}${mark ? ` (${mark})` : ''}`;
          })
          .join(' | ');
        tableRows.push([`${p.code}${p.name !== '-' ? ` (${p.name})` : ''}`, acc, summary]);
        for (const s of sits) {
          const ch = sel[s.id] || '-';
          const isOk = ch === s.recommendedApproach;
          pushFlat(
            r.participant_id,
            r.submitted_at,
            s.title,
            ch,
            `Disarankan/Tepat: ${s.recommendedApproach || '-'}`,
            ex.exerciseId === 'RESULTS_CHAIN_CLASSIFICATION' ? (isOk ? 'Tepat' : 'Perlu Ditinjau') : ''
          );
        }
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta', 'Ringkasan', 'Rincian Jawaban'],
        rows: tableRows,
      });
      continue;
    }

    // 5. PM_DEPENDENCY_REFLECTION
    if (ex.exerciseId === 'PM_DEPENDENCY_REFLECTION') {
      const optMap: Record<string, string> = {};
      for (const o of config.options || []) optMap[o.id] = o.label;
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const choiceLbl = optMap[r.response_json?.choice] || r.response_json?.choice || '-';
        const reason = r.response_json?.reason || '-';
        tableRows.push([`${p.code}${p.name !== '-' ? ` (${p.name})` : ''}`, choiceLbl, reason]);
        pushFlat(r.participant_id, r.submitted_at, 'Proyek tetap berjalan jika 2 minggu tidak di kantor?', choiceLbl, reason);
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta', 'Pilihan', 'Alasan / Refleksi'],
        rows: tableRows,
      });
      continue;
    }

    // 6. PROJECT_READINESS_CHECK
    if (ex.exerciseId === 'PROJECT_READINESS_CHECK') {
      const dims = config.dimensions || [];
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const score = r.computed_result_json?.calculable ? `${r.computed_result_json?.overallPercentage}%` : 'N/A';
        const notAvail = (r.computed_result_json?.notAvailable || []).map((x: any) => x.label || x).join(', ') || '-';
        const inc = (r.computed_result_json?.inconsistent || []).map((x: any) => x.label || x).join(', ') || '-';
        tableRows.push([`${p.code}${p.name !== '-' ? ` (${p.name})` : ''}`, score, notAvail, inc]);
        const ratings = r.response_json?.ratings || {};
        for (const d of dims) {
          for (const ind of d.indicators || []) {
            const v = ratings[ind.id];
            const lbl = v === 0 ? '0 - Belum tersedia' : v === 1 ? '1 - Belum konsisten' : v === 2 ? '2 - Mutakhir & dipakai' : 'N/A';
            pushFlat(r.participant_id, r.submitted_at, `[${d.label}] ${ind.label}`, lbl, '', `Skor total ${score}`);
          }
        }
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta', 'Skor Kelengkapan', 'Belum Tersedia (0)', 'Belum Konsisten (1)'],
        rows: tableRows,
      });
      continue;
    }

    // 7. MINIMUM_PROJECT_STANDARD
    if (ex.exerciseId === 'MINIMUM_PROJECT_STANDARD') {
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const ans = r.response_json?.answers || {};
        const v1 = fmtChoiceField(ans.minimum_standard);
        const v2 = fmtChoiceField(ans.scalable_instruments);
        const v3 = fmtChoiceField(ans.org_to_develop);
        const v4 = fmtChoiceField(ans.unit_support_needed);
        tableRows.push([`${p.code}${p.name !== '-' ? ` (${p.name})` : ''}`, v1, v2, v3, v4]);
        pushFlat(r.participant_id, r.submitted_at, 'Standar Minimum Setiap Proyek', v1);
        pushFlat(r.participant_id, r.submitted_at, 'Disesuaikan Skala Proyek', v2);
        pushFlat(r.participant_id, r.submitted_at, 'Perlu Dikembangkan Organisasi', v3);
        pushFlat(r.participant_id, r.submitted_at, 'Dukungan Unit Lain', v4);
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta', 'Standar Minimum', 'Disesuaikan Skala', 'Perlu Dikembangkan Organisasi', 'Dukungan Unit Lain'],
        rows: tableRows,
      });
      continue;
    }

    // 8. PROJECT_HEALTH_SIMULATOR
    if (ex.exerciseId === 'PROJECT_HEALTH_SIMULATOR') {
      const dims = config.dimensions || [];
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const ass = r.response_json?.assessments || {};
        for (const d of dims) {
          const a = ass[d.id] || {};
          if (!a.status) continue;
          const stLabel = a.status === 'hijau' ? 'Hijau' : a.status === 'kuning' ? 'Kuning' : a.status === 'merah' ? 'Merah' : 'Abu-abu (Belum cukup data)';
          tableRows.push([
            `${p.code}${p.name !== '-' ? ` (${p.name})` : ''}`,
            d.label,
            stLabel,
            a.evidence || '-',
            a.neededInfo || '-',
            a.recommendedAction || '-',
          ]);
          pushFlat(
            r.participant_id,
            r.submitted_at,
            d.label,
            stLabel,
            `Bukti: ${a.evidence || '-'} | Info tambahan: ${a.neededInfo || '-'} | Dampak/Penjaga: ${a.potentialImpact || '-'} | Tindakan: ${a.recommendedAction || '-'}`
          );
        }
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta', 'Dimensi', 'Status', 'Bukti / Alasan', 'Info Tambahan', 'Tindakan / Pemeliharaan'],
        rows: tableRows,
      });
      continue;
    }

    // 9. CORRECTIVE_ACTION_PLAN
    if (ex.exerciseId === 'CORRECTIVE_ACTION_PLAN') {
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const rows = Array.isArray(r.response_json?.rows) ? r.response_json.rows : [];
        for (const row of rows) {
          tableRows.push([
            `${p.code}${p.name !== '-' ? ` (${p.name})` : ''}${row.isPriority ? ' ★' : ''}`,
            row.issue || '-',
            row.rootCause || '-',
            row.action || '-',
            `${row.owner || '-'} (${row.deadline || '-'})`,
            row.escalation || '-',
          ]);
          pushFlat(
            r.participant_id,
            r.submitted_at,
            row.issue || 'Tindakan Korektif',
            row.action || '-',
            `Akar: ${row.rootCause || '-'} | PIC: ${row.owner || '-'} | Tenggat: ${row.deadline || '-'} | Indikator: ${row.indicator || '-'} | Eskalasi: ${row.escalation || '-'}`,
            row.isPriority ? 'Prioritas' : 'Tambahan'
          );
        }
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta (★ Prioritas)', 'Persoalan', 'Akar Persoalan', 'Tindakan Korektif', 'PIC & Tenggat', 'Eskalasi / Persetujuan'],
        rows: tableRows,
      });
      continue;
    }

    // 10. DECISION_SIMULATOR
    if (ex.exerciseId === 'DECISION_SIMULATOR') {
      const scMap: Record<string, any> = {};
      for (const sc of config.scenarios || []) scMap[sc.id] = sc;
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const comp = r.response_json?.completedScenarios || {};
        for (const [sid, entry] of Object.entries<any>(comp)) {
          const sc = scMap[sid];
          const path = Array.isArray(entry?.path) ? entry.path : [];
          const st1Choice = sc?.stages?.[0]?.choices?.find((c: any) => c.choiceId === path[0]?.choiceId);
          const st2Obj = sc?.stages?.find((st: any) => st.stageId === path[1]?.stageId);
          const st2Choice = st2Obj?.choices?.find((c: any) => c.choiceId === path[1]?.choiceId);
          const s1Text = st1Choice ? `${st1Choice.choiceId}. ${st1Choice.approachTag || st1Choice.label}` : path[0]?.choiceId || '-';
          const s2Text = st2Choice ? `${st2Choice.choiceId}. ${st2Choice.approachTag || st2Choice.label}` : path[1]?.choiceId || '-';
          tableRows.push([
            `${p.code}${p.name !== '-' ? ` (${p.name})` : ''}`,
            sc?.title || sid,
            s1Text,
            s2Text,
            sc?.isSafeguarding ? '(Refleksi dirahasiakan - safeguarding)' : entry?.reflection || '-',
          ]);
          pushFlat(
            r.participant_id,
            r.submitted_at,
            sc?.title || sid,
            `Tahap 1: ${s1Text} → Tahap 2: ${s2Text}`,
            sc?.isSafeguarding ? '(Dirahasiakan - safeguarding)' : entry?.reflection || ''
          );
        }
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta', 'Skenario', 'Keputusan Tahap 1', 'Keputusan Tahap 2', 'Refleksi'],
        rows: tableRows,
      });
      continue;
    }

    // 11. RISK_MATRIX
    if (ex.exerciseId === 'RISK_MATRIX') {
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const risks = Array.isArray(r.response_json?.risks) ? r.response_json.risks : [];
        const evals = Array.isArray(r.computed_result_json?.risks) ? r.computed_result_json.risks : [];
        risks.forEach((rk: any, idx: number) => {
          const ev = evals[idx] || {};
          const before = `${rk.probBefore}×${rk.impactBefore}=${ev.scoreBefore ?? rk.probBefore * rk.impactBefore} (${ev.categoryBefore?.label || '-'})`;
          const after = `${rk.probAfter}×${rk.impactAfter}=${ev.scoreAfter ?? rk.probAfter * rk.impactAfter} (${ev.categoryAfter?.label || '-'})`;
          tableRows.push([
            `${p.code}${p.name !== '-' ? ` (${p.name})` : ''}`,
            rk.description || '-',
            before,
            rk.mitigation || '-',
            after,
            rk.earlyWarning || '-',
          ]);
          pushFlat(
            r.participant_id,
            r.submitted_at,
            rk.description || 'Risiko',
            `${before} → ${after}`,
            `Mitigasi: ${rk.mitigation || '-'} | Sinyal dini: ${rk.earlyWarning || '-'} | PIC: ${rk.owner || '-'}`,
            ev.changeText || ''
          );
        });
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta', 'Deskripsi Risiko', 'Skor Awal', 'Mitigasi', 'Skor Setelah Mitigasi', 'Sinyal Dini'],
        rows: tableRows,
      });
      continue;
    }

    // 12. ORGANISATIONAL_ROLE_MATRIX (RACI)
    if (ex.exerciseId === 'ORGANISATIONAL_ROLE_MATRIX') {
      const sitMap: Record<string, string> = {};
      for (const s of config.situations || []) sitMap[s.id] = s.title;
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const sits = r.response_json?.situations || {};
        for (const [sid, raw] of Object.entries<any>(sits)) {
          const entry = raw?.current || raw || {};
          const rVal = entry.executor || '-';
          const aVal = entry.decider || entry.accountable || '-';
          const cVal = Array.isArray(entry.consulted) && entry.consulted.length ? entry.consulted.join(', ') : '-';
          const iVal = Array.isArray(entry.informed) && entry.informed.length ? entry.informed.join(', ') : '-';
          tableRows.push([`${p.code}${p.name !== '-' ? ` (${p.name})` : ''}`, sitMap[sid] || sid, rVal, aVal, cVal, iVal]);
          pushFlat(r.participant_id, r.submitted_at, sitMap[sid] || sid, `R: ${rVal} | A: ${aVal}`, `C: ${cVal} | I: ${iVal}`);
        }
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta', 'Situasi Organisasi', 'R (Pelaksana)', 'A (Accountable)', 'C (Dikonsultasikan)', 'I (Diinformasikan)'],
        rows: tableRows,
      });
      continue;
    }

    // 13. ORGANISATIONAL_IDEA_WALL
    if (ex.exerciseId === 'ORGANISATIONAL_IDEA_WALL') {
      const activeIdeas = (ideas || [])
        .filter((i) => i.moderation_status === 'approved')
        .sort((a, b) => (voteCounts[b.idea_id] || 0) - (voteCounts[a.idea_id] || 0));
      const tableRows: string[][] = activeIdeas.map((idea, idx) => {
        const vCount = voteCounts[idea.idea_id] || 0;
        flatRows.push({
          sessionOrder: sOrder,
          sessionTitle: sTitle,
          exerciseId: ex.exerciseId,
          exerciseTitle: ex.exerciseTitle,
          participantCode: 'Anonim',
          participantName: '-',
          submittedAt: fmtTimestamp(idea.created_at),
          itemLabel: idea.category,
          answerValue: idea.idea_text,
          detailNote: 'Dinding Gagasan Anonim',
          summaryMetric: `${vCount} suara`,
        });
        return [`#${idx + 1}`, idea.category, idea.idea_text, `${vCount} suara`];
      });
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: activeIdeas.length,
        columns: ['Peringkat', 'Kategori', 'Gagasan Perbaikan (Anonim)', 'Jumlah Suara'],
        rows: tableRows,
      });
      continue;
    }

    // 14. ACTION_COMMITMENT
    if (ex.exerciseId === 'ACTION_COMMITMENT') {
      const commMap: Record<string, any[]> = {};
      for (const c of commitments || []) {
        if (!commMap[c.participant_id]) commMap[c.participant_id] = [];
        commMap[c.participant_id].push(c);
      }
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const list = commMap[r.participant_id]?.length
          ? commMap[r.participant_id].map((c) => ({
              commitmentType: c.commitment_type,
              actionDescription: c.action_description,
              deadline: c.deadline,
              successIndicator: c.success_indicator,
              supportRequired: c.support_required,
              status: c.implementation_status,
            }))
          : Array.isArray(r.response_json?.commitments)
            ? r.response_json.commitments
            : [];
        for (const c of list) {
          tableRows.push([
            `${p.code}${p.name !== '-' ? ` (${p.name})` : ''}`,
            c.commitmentType || '-',
            c.actionDescription || '-',
            c.deadline || '-',
            c.successIndicator || '-',
            c.status || 'belum_dimulai',
          ]);
          pushFlat(
            r.participant_id,
            r.submitted_at,
            `Komitmen ${c.commitmentType}`,
            c.actionDescription || '-',
            `Tenggat: ${c.deadline || '-'} | Indikator: ${c.successIndicator || '-'} | Dukungan: ${c.supportRequired || '-'}`,
            c.status || 'belum_dimulai'
          );
        }
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta', 'Kategori', 'Rencana Tindakan 30 Hari', 'Tenggat', 'Indikator Keberhasilan', 'Status'],
        rows: tableRows,
      });
      continue;
    }

    // 15. TRAINING_EVALUATION
    if (ex.exerciseId === 'TRAINING_EVALUATION') {
      const items = config.items || [];
      const tableRows: string[][] = [];
      for (const r of exRows) {
        const p = pMap[r.participant_id] || { code: 'PM', name: '-' };
        const scores = r.response_json?.scores || {};
        const open = r.response_json?.openAnswers || {};
        const avg = r.computed_result_json?.average ?? '-';
        const scoreStr = items.map((it: any, idx: number) => `Q${idx + 1}: ${scores[it.id] ?? '-'}/5`).join(' · ');
        tableRows.push([
          `${p.code}${p.name !== '-' ? ` (${p.name})` : ''}`,
          `${avg}/5 (${scoreStr})`,
          open.key_learning || '-',
          open.need_strengthening || '-',
          open.suggestions || '-',
        ]);
        for (const it of items) {
          pushFlat(r.participant_id, r.submitted_at, it.label, `${scores[it.id] ?? '-'}/5`, '', `Rata-rata ${avg}/5`);
        }
        if (open.key_learning) pushFlat(r.participant_id, r.submitted_at, 'Pembelajaran Paling Penting', open.key_learning);
        if (open.need_strengthening) pushFlat(r.participant_id, r.submitted_at, 'Materi Perlu Penguatan', open.need_strengthening);
        if (open.suggestions) pushFlat(r.participant_id, r.submitted_at, 'Saran Pengembangan Pelatihan', open.suggestions);
      }
      sections.push({
        sessionOrder: sOrder,
        sessionTitle: sTitle,
        exerciseId: ex.exerciseId,
        exerciseTitle: ex.exerciseTitle,
        submissionCount: exRows.length,
        columns: ['Peserta', 'Skor Evaluasi (1–5)', 'Pembelajaran Paling Penting', 'Materi Perlu Penguatan', 'Saran Pengembangan'],
        rows: tableRows,
      });
    }
  }

  return { flatRows, sections };
}

export function buildStructuredResponsesCsv(rows: StructuredRow[]): string {
  const header = [
    'Sesi',
    'Judul Sesi',
    'Nama Latihan',
    'Kode Peserta',
    'Nama Peserta (Opsional)',
    'Waktu Kirim (WIB)',
    'Item / Pertanyaan / Dimensi',
    'Jawaban / Pilihan',
    'Detail / Alasan / Keterangan',
    'Ringkasan / Skor',
  ]
    .map(sanitizeForCsv)
    .join(',');

  const body = rows.map((r) =>
    [
      `Sesi ${r.sessionOrder}`,
      r.sessionTitle,
      r.exerciseTitle,
      r.participantCode,
      r.participantName,
      r.submittedAt,
      r.itemLabel,
      r.answerValue,
      r.detailNote,
      r.summaryMetric,
    ]
      .map(sanitizeForCsv)
      .join(',')
  );

  return [header, ...body].join('\r\n');
}

export function formatParticipantRoster(participants: any[]) {
  return (participants || []).map((p) => ({
    participantCode: p.participant_code || '',
    displayName: p.display_name_optional || '-',
    joinedAt: formatDateId(p.joined_at),
  }));
}

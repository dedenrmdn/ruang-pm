import { APP_CONFIG, AppError, sanitizeDeep, sanitizeText } from './security';
import type { ExerciseDef } from './types';

export function validateExerciseResponse(
  exercise: ExerciseDef,
  rawPayload: any,
  isDraft: boolean,
  allowedParties: string[] = APP_CONFIG.DEFAULT_ORG_PARTIES
): Record<string, any> {
  const payload = sanitizeDeep(rawPayload || {});
  if (isDraft) return payload;
  const config = exercise.configuration || {};

  switch (exercise.exerciseType) {
    case 'percentage_allocation': {
      const categories = config.categories || [];
      const values = payload.values;
      if (!Array.isArray(values) || values.length !== categories.length) {
        throw new AppError('VALIDATION_ERROR', `Jumlah kategori alokasi waktu tidak sesuai (${categories.length} kategori diperlukan).`);
      }
      const clean: number[] = [];
      let sum = 0;
      for (const raw of values) {
        const n = Number(raw);
        if (Number.isNaN(n) || !Number.isFinite(n) || n < 0 || n > 100) {
          throw new AppError('VALIDATION_ERROR', 'Setiap alokasi persentase harus berupa angka antara 0% sampai 100%.');
        }
        clean.push(n);
        sum += n;
      }
      if (Math.abs(sum - 100) > 0.0001) {
        const diff = 100 - sum;
        const msg =
          diff > 0
            ? `Total alokasi waktu saat ini ${sum}%. Masih kurang ${diff}% agar tepat 100%.`
            : `Total alokasi waktu saat ini ${sum}%. Kurangi ${Math.abs(diff)}% agar tepat 100%.`;
        throw new AppError('TOTAL_NOT_100', msg);
      }
      return { values: clean, note: sanitizeText(payload.note || '', 1000) };
    }

    case 'rating_scale': {
      const items = config.dimensions || config.items || [];
      const scores = payload.scores || {};
      const min = config.min || 1;
      const max = config.max || 5;
      const cleanScores: Record<string, number> = {};
      for (const item of items) {
        const raw = scores[item.id];
        const num = Number(raw);
        if (raw === undefined || raw === null || raw === '' || !Number.isInteger(num) || num < min || num > max) {
          throw new AppError('VALIDATION_ERROR', `Seluruh pernyataan wajib diisi skala bulat ${min}–${max} (belum lengkap: ${item.label}).`);
        }
        cleanScores[item.id] = num;
      }
      const out: Record<string, any> = { scores: cleanScores };
      if (config.allowPrioritySelection) {
        out.priorityDimension = sanitizeText(payload.priorityDimension || '', 100);
      }
      if (Array.isArray(config.openQuestions)) {
        out.openAnswers = {};
        for (const q of config.openQuestions) {
          const ans = sanitizeText(payload.openAnswers?.[q.id] || '', 3000);
          if (q.required && !ans) {
            throw new AppError('VALIDATION_ERROR', `Pertanyaan "${q.label}" wajib diisi.`);
          }
          out.openAnswers[q.id] = ans;
        }
      }
      return out;
    }

    case 'text_reflection': {
      const fields = config.fields || [];
      const answers = payload.answers || {};
      const clean: Record<string, any> = {};
      for (const f of fields) {
        if (Array.isArray(f.options) && f.options.length > 0) {
          const rawEntry = answers[f.id];
          let selected: string[] = [];
          let other = '';
          if (rawEntry && typeof rawEntry === 'object' && !Array.isArray(rawEntry)) {
            selected = (Array.isArray(rawEntry.selected) ? rawEntry.selected : []).filter((s: string) =>
              f.options.includes(s)
            );
            other = sanitizeText(rawEntry.other || '', 800);
          } else if (typeof rawEntry === 'string') {
            other = sanitizeText(rawEntry, 800);
          }
          if (f.required && selected.length === 0 && !other) {
            throw new AppError('VALIDATION_ERROR', `Pilih minimal satu opsi atau isi kolom Lainnya untuk "${f.label}".`);
          }
          clean[f.id] = { selected, other };
        } else {
          const val = sanitizeText(answers[f.id] || '', 3000);
          if (f.required && !val) {
            throw new AppError('VALIDATION_ERROR', `Isian "${f.label}" wajib dilengkapi.`);
          }
          clean[f.id] = val;
        }
      }
      const out: Record<string, any> = { answers: clean };
      if (config.categoryOptions) {
        const cat = sanitizeText(payload.category || '', 100);
        if (config.categoryRequired && !config.categoryOptions.includes(cat)) {
          throw new AppError('VALIDATION_ERROR', 'Pilih kategori tantangan yang tersedia.');
        }
        out.category = cat;
      }
      return out;
    }

    case 'classification': {
      const situations = config.situations || [];
      const options = config.options || [];
      const selections = payload.selections || {};
      const clean: Record<string, string> = {};
      situations.forEach((sit: any, idx: number) => {
        const chosen = selections[sit.id];
        if (!chosen || !options.includes(chosen)) {
          throw new AppError('VALIDATION_ERROR', `Seluruh situasi wajib diklasifikasikan (belum dipilih: situasi #${idx + 1}).`);
        }
        clean[sit.id] = chosen;
      });
      return { selections: clean };
    }

    case 'single_choice': {
      const options = config.options || [];
      const validIds = options.map((o: any) => (typeof o === 'string' ? o : o.id));
      if (!payload.choice || !validIds.includes(payload.choice)) {
        throw new AppError('VALIDATION_ERROR', 'Pilih salah satu opsi yang tersedia.');
      }
      const reason = sanitizeText(payload.reason || '', 3000);
      if (config.requireReason && !reason) {
        throw new AppError('VALIDATION_ERROR', 'Alasan jawaban wajib diisi.');
      }
      return { choice: payload.choice, reason };
    }

    case 'multiple_choice': {
      const options = config.options || [];
      const validIds = options.map((o: any) => (typeof o === 'string' ? o : o.id));
      const clean = (Array.isArray(payload.choices) ? payload.choices : []).filter((c: string) => validIds.includes(c));
      if (clean.length === 0) throw new AppError('VALIDATION_ERROR', 'Pilih minimal satu opsi.');
      return { choices: clean, reason: sanitizeText(payload.reason || '', 3000) };
    }

    case 'readiness_checklist': {
      const dimensions = config.dimensions || [];
      const ratings = payload.ratings || {};
      const clean: Record<string, number | 'NA'> = {};
      for (const dim of dimensions) {
        for (const ind of dim.indicators || []) {
          const raw = ratings[ind.id];
          let val: any = raw;
          if (raw === '0' || raw === '1' || raw === '2') val = Number(raw);
          if (raw === 'N/A' || raw === 'na') val = 'NA';
          if (![0, 1, 2, 'NA'].includes(val)) {
            throw new AppError('VALIDATION_ERROR', `Seluruh indikator wajib diisi 0, 1, 2, atau N/A (belum diisi: ${ind.label}).`);
          }
          clean[ind.id] = val;
        }
      }
      return { ratings: clean };
    }

    case 'case_simulation': {
      const dimensions = config.dimensions || [];
      const assessments = payload.assessments || {};
      const validStatuses = ['hijau', 'kuning', 'merah', 'abu_abu'];
      const clean: Record<string, any> = {};
      for (const dim of dimensions) {
        const item = assessments[dim.id] || {};
        if (!validStatuses.includes(item.status)) {
          throw new AppError('VALIDATION_ERROR', `Pilih status kesehatan untuk dimensi "${dim.label}".`);
        }
        const evidence = sanitizeText(item.evidence || '', 3000);
        const neededInfo = sanitizeText(item.neededInfo || '', 1500);
        const potentialImpact = sanitizeText(item.potentialImpact || '', 1500);
        const recommendedAction = sanitizeText(item.recommendedAction || '', 3000);
        if (!evidence) throw new AppError('VALIDATION_ERROR', `Bukti penilaian wajib diisi untuk dimensi "${dim.label}".`);
        if (item.status === 'merah' && !recommendedAction) {
          throw new AppError('VALIDATION_ERROR', `Dimensi "${dim.label}" berstatus Merah wajib menyertakan tindakan prioritas.`);
        }
        if (item.status === 'abu_abu' && !neededInfo) {
          throw new AppError('VALIDATION_ERROR', `Dimensi "${dim.label}" berstatus Belum Cukup Data wajib menyebutkan informasi yang dibutuhkan.`);
        }
        clean[dim.id] = { status: item.status, evidence, neededInfo, potentialImpact, recommendedAction };
      }
      return { assessments: clean };
    }

    case 'dynamic_table': {
      const rows = Array.isArray(payload.rows) ? payload.rows : [];
      const minRows = config.minRows || 1;
      if (rows.length < minRows) throw new AppError('VALIDATION_ERROR', `Tambahkan minimal ${minRows} baris rencana tindakan.`);
      if (rows.length > APP_CONFIG.MAX_CAP_ROWS) throw new AppError('VALIDATION_ERROR', `Maksimal ${APP_CONFIG.MAX_CAP_ROWS} baris.`);
      const cols = config.columns || [];
      const cleanRows = rows.map((r: any, idx: number) => {
        const cleanR: Record<string, any> = { id: r?.id || `row_${idx + 1}`, isPriority: Boolean(r?.isPriority) };
        for (const col of cols) {
          const val = sanitizeText(r?.[col.id] || '', 1000);
          if (col.required && !val) {
            throw new AppError('VALIDATION_ERROR', `Baris #${idx + 1}: kolom "${col.label}" wajib diisi.`);
          }
          cleanR[col.id] = val;
        }
        return cleanR;
      });
      if (config.requirePriorities) {
        const prioCount = cleanRows.filter((r: any) => r.isPriority).length;
        if (prioCount === 0 || prioCount > config.requirePriorities) {
          throw new AppError('VALIDATION_ERROR', `Pilih 1 hingga ${config.requirePriorities} tindakan prioritas kelompok.`);
        }
      }
      return { rows: cleanRows };
    }

    case 'branching_scenario': {
      const scenarios = config.scenarios || [];
      const scMap = new Map(scenarios.map((s: any) => [s.id, s]));
      const completed = payload.completedScenarios || {};
      const ids = Object.keys(completed);
      if (ids.length === 0) throw new AppError('VALIDATION_ERROR', 'Selesaikan minimal satu skenario simulasi keputusan.');
      const clean: Record<string, any> = {};
      for (const sid of ids) {
        const sc: any = scMap.get(sid);
        if (!sc) continue;
        const entry = completed[sid] || {};
        const path = Array.isArray(entry.path) ? entry.path : [];
        if (path.length < 2) throw new AppError('VALIDATION_ERROR', `Skenario "${sc.title}" harus diselesaikan minimal 2 tahap.`);
        clean[sid] = {
          path: path.map((step: any) => ({
            stageId: sanitizeText(step.stageId || '', 60),
            choiceId: sanitizeText(step.choiceId || '', 60),
          })),
          reflection: sanitizeText(entry.reflection || '', 3000),
        };
      }
      return { completedScenarios: clean };
    }

    case 'risk_matrix': {
      const entries = Array.isArray(payload.risks) ? payload.risks : [payload];
      if (entries.length === 0) throw new AppError('VALIDATION_ERROR', 'Tambahkan minimal satu entri risiko.');
      const cleanRisks = entries.map((r: any, idx: number) => {
        const description = sanitizeText(r?.description || '', 1000);
        const mitigation = sanitizeText(r?.mitigation || '', 3000);
        if (!description || !mitigation) throw new AppError('VALIDATION_ERROR', 'Deskripsi risiko dan rencana mitigasi wajib diisi.');
        const p1 = Number(r?.probBefore);
        const i1 = Number(r?.impactBefore);
        const p2 = Number(r?.probAfter);
        const i2 = Number(r?.impactAfter);
        for (const n of [p1, i1, p2, i2]) {
          if (!Number.isInteger(n) || n < 1 || n > 5) {
            throw new AppError('VALIDATION_ERROR', 'Nilai kemungkinan dan dampak risiko harus bilangan bulat 1–5.');
          }
        }
        return {
          id: r?.id || `risk_${idx + 1}`,
          description,
          cause: sanitizeText(r?.cause || '', 1000),
          impactDescription: sanitizeText(r?.impactDescription || '', 1000),
          probBefore: p1,
          impactBefore: i1,
          mitigation,
          probAfter: p2,
          impactAfter: i2,
          owner: sanitizeText(r?.owner || '', 200),
          earlyWarning: sanitizeText(r?.earlyWarning || '', 1000),
          isEscalationMandatory: Boolean(r?.isEscalationMandatory),
          increaseExplanation: sanitizeText(r?.increaseExplanation || '', 1000),
        };
      });
      return { risks: cleanRisks };
    }

    case 'role_matrix': {
      const situations = config.situations || [];
      const items = payload.situations || {};
      const clean: Record<string, any> = {};
      let answeredCount = 0;
      const cleanTab = (tabObj: any, sitTitle: string) => {
        const t = tabObj || {};
        const decider = sanitizeText(t.decider || '', 120);
        if (decider && !allowedParties.includes(decider)) {
          throw new AppError('VALIDATION_ERROR', `Pihak pemegang keputusan tidak valid pada situasi: ${sitTitle}`);
        }
        return {
          executor: sanitizeText(t.executor || '', 120),
          accountable: sanitizeText(t.accountable || '', 120),
          decider,
          consulted: (Array.isArray(t.consulted) ? t.consulted : []).filter((p: string) => allowedParties.includes(p)),
          informed: (Array.isArray(t.informed) ? t.informed : []).filter((p: string) => allowedParties.includes(p)),
          authorityBasis: sanitizeText(t.authorityBasis || '', 1000),
        };
      };
      for (const sit of situations) {
        const entry = items[sit.id];
        if (!entry) continue;
        const curr = cleanTab(entry.current, sit.title);
        const exp = cleanTab(entry.expected, sit.title);
        if (curr.decider || exp.decider) answeredCount++;
        clean[sit.id] = {
          current: curr,
          expected: exp,
          commonIssue: sanitizeText(entry.commonIssue || '', 1000),
          proposedChange: sanitizeText(entry.proposedChange || '', 1000),
        };
      }
      if (answeredCount === 0) throw new AppError('VALIDATION_ERROR', 'Isi minimal satu situasi pada Matriks Pembagian Peran.');
      return { situations: clean };
    }

    case 'commitment_form': {
      const allowedTypes = ['HENTIKAN', 'PERBAIKI', 'MULAI', 'DUKUNGAN'];
      const clean = (Array.isArray(payload.commitments) ? payload.commitments : [])
        .filter((c: any) => allowedTypes.includes(c?.commitmentType) && sanitizeText(c?.actionDescription || '', 3000))
        .map((c: any) => ({
          commitmentId: c.commitmentId || '',
          commitmentType: c.commitmentType,
          actionDescription: sanitizeText(c.actionDescription, 3000),
          deadline: sanitizeText(c.deadline || '', 60),
          successIndicator: sanitizeText(c.successIndicator || '', 1000),
          supportRequired: sanitizeText(c.supportRequired || '', 1000),
          implementationStatus: c.implementationStatus || 'belum_dimulai',
          followUpNote: sanitizeText(c.followUpNote || '', 3000),
        }));
      if (clean.length === 0) throw new AppError('VALIDATION_ERROR', 'Isi minimal satu komitmen perbaikan 30 hari.');
      return { commitments: clean };
    }

    default:
      return payload;
  }
}

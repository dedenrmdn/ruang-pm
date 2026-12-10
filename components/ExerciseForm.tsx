'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiRequest, clearLocalDraft, loadLocalDraft, saveLocalDraft } from '@/lib/client-api';
import { APP_CONFIG, formatRupiah } from '@/lib/security';
import { GroupedTargetActualChart } from './Charts';
import { IndividualAnalysisView } from './AnalysisView';

interface ExerciseFormProps {
  token: string;
  batchId: string;
  exercise: any;
  initialResponse?: any;
  initialIdeaWall?: any;
  groupInfo?: { groupId: string; groupName: string; isRecorder: boolean } | null;
  onSubmitted?: (res: any) => void;
  onToast?: (msg: string, isError?: boolean) => void;
}

export function ExerciseForm({
  token,
  batchId,
  exercise,
  initialResponse,
  initialIdeaWall,
  groupInfo,
  onSubmitted,
  onToast,
}: ExerciseFormProps) {
  const draftKey = `${batchId}_${exercise.exerciseId}`;
  const config = exercise.configuration || {};
  const isClosed = exercise.control?.accessStatus !== 'open';
  const isGroupExercise = exercise.responseScope === 'group';
  const canEditGroup = !isGroupExercise || Boolean(groupInfo?.isRecorder);
  const readOnly = isClosed || !canEditGroup;

  const [payload, setPayload] = useState<Record<string, any>>({});
  const [analysis, setAnalysis] = useState<Record<string, any> | null>(initialResponse?.analysis || null);
  const [statusLabel, setStatusLabel] = useState<string>(initialResponse?.status || '');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [caseTab, setCaseTab] = useState('umum');
  const [roleTab, setRoleTab] = useState<'current' | 'expected'>('current');
  const [activeScenarioIdx, setActiveScenarioIdx] = useState(0);

  // Idea Wall state
  const [ideaWall, setIdeaWall] = useState<any>(initialIdeaWall || null);
  const [ideaCat, setIdeaCat] = useState(APP_CONFIG.IDEA_CATEGORIES[0]);
  const [ideaText, setIdeaText] = useState('');

  useEffect(() => {
    setErrorMsg('');
    setAnalysis(initialResponse?.analysis || null);
    setStatusLabel(initialResponse?.status || '');
    setIdeaWall(initialIdeaWall || null);

    const serverResp = initialResponse?.response;
    const localDraft = loadLocalDraft(draftKey);
    const seed = serverResp && Object.keys(serverResp).length > 0 ? serverResp : localDraft;

    if (seed) {
      setPayload(seed);
      return;
    }

    // Default initial empty state (NO dummy answers pre-filled!)
    switch (exercise.exerciseType) {
      case 'percentage_allocation':
        setPayload({ values: (config.categories || []).map(() => 0), note: '' });
        break;
      case 'rating_scale':
        setPayload({ scores: {}, openAnswers: {}, priorityDimension: '' });
        break;
      case 'text_reflection':
        setPayload({ answers: {}, category: '' });
        break;
      case 'classification':
        setPayload({ selections: {} });
        break;
      case 'single_choice':
        setPayload({ choice: '', reason: '' });
        break;
      case 'readiness_checklist':
        setPayload({ ratings: {} });
        break;
      case 'case_simulation':
        setPayload({ assessments: {} });
        break;
      case 'dynamic_table':
        setPayload({
          rows: [
            { issue: '', rootCause: '', action: '', owner: '', stakeholders: '', deadline: '', indicator: '', escalation: '', isPriority: true },
          ],
        });
        break;
      case 'branching_scenario':
        setPayload({ completedScenarios: {} });
        break;
      case 'risk_matrix':
        setPayload({
          risks: [
            {
              description: '',
              cause: '',
              impactDescription: '',
              probBefore: 0,
              impactBefore: 0,
              mitigation: '',
              probAfter: 0,
              impactAfter: 0,
              owner: '',
              earlyWarning: '',
              isEscalationMandatory: false,
              increaseExplanation: '',
            },
          ],
        });
        break;
      case 'role_matrix':
        setPayload({ situations: {} });
        break;
      case 'commitment_form':
        setPayload({
          commitments: ['HENTIKAN', 'PERBAIKI', 'MULAI', 'DUKUNGAN'].map((type) => ({
            commitmentType: type,
            actionDescription: '',
            deadline: '',
            successIndicator: '',
            supportRequired: '',
          })),
        });
        break;
      default:
        setPayload({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise.exerciseId, initialResponse?.submittedAt]);

  const updatePayload = (next: Record<string, any>) => {
    setPayload(next);
    saveLocalDraft(draftKey, next);
  };

  const handleSave = async (isDraft: boolean) => {
    if (submitting || readOnly) return;
    setSubmitting(true);
    setErrorMsg('');
    const res = await apiRequest('/api/participant/response', {
      method: 'POST',
      token,
      body: {
        exerciseId: exercise.exerciseId,
        isDraft,
        payload,
      },
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.message || 'Gagal menyimpan jawaban.');
      onToast?.(res.message || 'Gagal menyimpan jawaban.', true);
      return;
    }

    if (!isDraft) {
      clearLocalDraft(draftKey);
      setAnalysis(res.data?.analysis || null);
    }
    setStatusLabel(res.data?.status || (isDraft ? 'draft' : 'submitted'));
    onToast?.(res.message || (isDraft ? 'Draf tersimpan.' : 'Jawaban berhasil dikirim!'));
    onSubmitted?.(res.data);
  };

  // --- IDEA WALL HANDLERS ---
  const handleSendIdea = async () => {
    if (submitting || isClosed) return;
    setSubmitting(true);
    setErrorMsg('');
    const res = await apiRequest('/api/participant/ideas', {
      method: 'POST',
      token,
      body: { category: ideaCat, ideaText },
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.message || 'Gagal mengirim gagasan.');
      return;
    }
    setIdeaText('');
    setIdeaWall(res.data);
    onToast?.(res.message || 'Gagasan terkirim untuk moderasi.');
  };

  const handleToggleVote = async (ideaId: string) => {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg('');
    const res = await apiRequest('/api/participant/ideas', {
      method: 'PUT',
      token,
      body: { ideaId },
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.message || 'Gagal menyimpan pilihan suara.');
      onToast?.(res.message || 'Gagal menyimpan pilihan suara.', true);
      return;
    }
    setIdeaWall(res.data);
  };

  const timeTotal = useMemo(() => {
    if (exercise.exerciseType !== 'percentage_allocation') return 0;
    return (payload.values || []).reduce((acc: number, v: any) => acc + (Number(v) || 0), 0);
  }, [exercise.exerciseType, payload.values]);

  return (
    <div className="stack-md">
      <div className="card stack-md">
        <div className="row-between">
          <div>
            <div className="row" style={{ gap: '0.45rem', marginBottom: '0.25rem' }}>
              <span className={`badge ${isGroupExercise ? 'badge-blue' : 'badge-green'}`}>
                {isGroupExercise ? 'Latihan Kelompok' : 'Latihan Individu'}
              </span>
              {isClosed ? (
                <span className="badge badge-gray">Pengisian Ditutup</span>
              ) : (
                <span className="badge badge-green">● Terbuka</span>
              )}
              {statusLabel === 'submitted' && <span className="badge badge-green">✓ Sudah Terkirim</span>}
            </div>
            <h2 style={{ margin: 0 }}>{exercise.exerciseTitle}</h2>
          </div>
        </div>

        <p style={{ margin: 0 }}>{exercise.instructions}</p>

        {isGroupExercise && (
          <div className={`callout ${canEditGroup ? 'callout-info' : 'callout-warning'}`}>
            {!groupInfo ? (
              <span>Anda belum ditempatkan di kelompok. Tunggu fasilitator menempatkan Anda ke kelompok diskusi.</span>
            ) : canEditGroup ? (
              <span>
                Anda adalah <strong>Pencatat Resmi {groupInfo.groupName}</strong>. Jawaban yang Anda kirim mewakili seluruh kelompok Anda.
              </span>
            ) : (
              <span>
                Anda anggota <strong>{groupInfo.groupName}</strong> (mode baca). Hanya Pencatat Kelompok yang dapat mengirim atau memperbarui jawaban resmi kelompok.
              </span>
            )}
          </div>
        )}

        {/* 1. PERCENTAGE ALLOCATION */}
        {exercise.exerciseType === 'percentage_allocation' && (
          <div className="stack-md">
            <div
              className={`callout ${
                timeTotal === 100 ? '' : timeTotal > 100 ? 'callout-danger' : 'callout-warning'
              } row-between`}
            >
              <div>
                <strong>Total Alokasi Saat Ini: {timeTotal}%</strong>
                <div className="text-sm">
                  {timeTotal === 100
                    ? 'Total tepat 100%. Jawaban siap dikirim!'
                    : timeTotal < 100
                      ? `Masih tersisa ${100 - timeTotal}% untuk dialokasikan agar tepat 100%.`
                      : `Kelebihan ${timeTotal - 100}%. Kurangi alokasi agar tepat 100%.`}
                </div>
              </div>
              {!readOnly && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => updatePayload({ ...payload, values: (config.categories || []).map(() => 0) })}
                >
                  Isi Ulang (0%)
                </button>
              )}
            </div>

            {(config.categories || []).map((cat: any, idx: number) => {
              const val = Number(payload.values?.[idx] || 0);
              return (
                <div key={cat.id} style={{ borderBottom: '1px solid #eef2ef', paddingBottom: '0.75rem' }}>
                  <div className="row-between" style={{ marginBottom: '0.35rem' }}>
                    <label htmlFor={`alloc_${idx}`} style={{ fontWeight: 600 }}>
                      {idx + 1}. {cat.label}
                    </label>
                    <div className="row" style={{ gap: '0.4rem' }}>
                      <input
                        id={`alloc_num_${idx}`}
                        type="number"
                        min={0}
                        max={100}
                        step={5}
                        disabled={readOnly}
                        value={val}
                        onChange={(e) => {
                          const next = [...(payload.values || [])];
                          next[idx] = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                          updatePayload({ ...payload, values: next });
                        }}
                        className="input"
                        style={{ width: 82, textAlign: 'right', minHeight: 36 }}
                      />
                      <strong>%</strong>
                    </div>
                  </div>
                  <input
                    id={`alloc_${idx}`}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    disabled={readOnly}
                    value={val}
                    onChange={(e) => {
                      const next = [...(payload.values || [])];
                      next[idx] = Number(e.target.value);
                      updatePayload({ ...payload, values: next });
                    }}
                    style={{ width: '100%', accentColor: '#397B69' }}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* 2. RATING SCALE (Capacity Self-Assessment & Training Evaluation) */}
        {exercise.exerciseType === 'rating_scale' && (
          <div className="stack-md">
            {config.scaleLabels && (
              <div className="callout callout-info text-sm">
                <strong>Keterangan Skala 1–5:</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1.25rem', marginTop: '0.3rem' }}>
                  {Object.entries(config.scaleLabels).map(([k, v]) => (
                    <span key={k}>
                      <strong>{k}</strong> = {String(v)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(config.dimensions || config.items || []).map((item: any, idx: number) => {
              const current = Number(payload.scores?.[item.id] || 0);
              return (
                <div key={item.id} className="stack-sm" style={{ borderBottom: '1px solid #eef2ef', paddingBottom: '0.8rem' }}>
                  <div style={{ fontWeight: 600 }}>
                    {idx + 1}. {item.label}
                  </div>
                  <div className="row" style={{ gap: '0.45rem' }}>
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        type="button"
                        disabled={readOnly}
                        onClick={() =>
                          updatePayload({
                            ...payload,
                            scores: { ...(payload.scores || {}), [item.id]: score },
                          })
                        }
                        className={`btn btn-sm ${current === score ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ minWidth: 46 }}
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            {config.allowPrioritySelection && (
              <div className="field">
                <label htmlFor="priority_dim">Satu area kapasitas yang paling ingin Anda perkuat (opsional)</label>
                <select
                  id="priority_dim"
                  className="select"
                  disabled={readOnly}
                  value={payload.priorityDimension || ''}
                  onChange={(e) => updatePayload({ ...payload, priorityDimension: e.target.value })}
                >
                  <option value="">— Pilih dimensi prioritas —</option>
                  {(config.dimensions || []).map((d: any) => (
                    <option key={d.id} value={d.label}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {Array.isArray(config.openQuestions) &&
              config.openQuestions.map((q: any) => (
                <div key={q.id} className="field">
                  <label htmlFor={`oq_${q.id}`}>
                    {q.label} {q.required ? '*' : ''}
                  </label>
                  <textarea
                    id={`oq_${q.id}`}
                    className="textarea"
                    disabled={readOnly}
                    value={payload.openAnswers?.[q.id] || ''}
                    onChange={(e) =>
                      updatePayload({
                        ...payload,
                        openAnswers: { ...(payload.openAnswers || {}), [q.id]: e.target.value },
                      })
                    }
                  />
                </div>
              ))}
          </div>
        )}

        {/* 3. TEXT REFLECTION (termasuk opsi tertutup multi-pilih + kolom Lainnya) */}
        {exercise.exerciseType === 'text_reflection' && (
          <div className="stack-md">
            {Array.isArray(config.categoryOptions) && (
              <div className="field">
                <label htmlFor="ref_cat">Kategori Tantangan Utama *</label>
                <select
                  id="ref_cat"
                  className="select"
                  disabled={readOnly}
                  value={payload.category || ''}
                  onChange={(e) => updatePayload({ ...payload, category: e.target.value })}
                >
                  <option value="">— Pilih kategori —</option>
                  {config.categoryOptions.map((c: string) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(config.fields || []).map((f: any, fIdx: number) => {
              if (Array.isArray(f.options) && f.options.length > 0) {
                const rawVal = payload.answers?.[f.id];
                const selected: string[] =
                  rawVal && typeof rawVal === 'object' && Array.isArray(rawVal.selected) ? rawVal.selected : [];
                const other: string =
                  rawVal && typeof rawVal === 'object'
                    ? rawVal.other || ''
                    : typeof rawVal === 'string'
                      ? rawVal
                      : '';
                const toggleOpt = (opt: string) => {
                  const nextSel = selected.includes(opt) ? selected.filter((x) => x !== opt) : [...selected, opt];
                  updatePayload({
                    ...payload,
                    answers: { ...(payload.answers || {}), [f.id]: { selected: nextSel, other } },
                  });
                };
                return (
                  <div key={f.id} className="card stack-sm" style={{ padding: '0.95rem 1.05rem', background: '#fafcfa' }}>
                    <div style={{ fontWeight: 700, color: 'var(--green-dark)' }}>
                      {fIdx + 1}. {f.label} {f.required ? '*' : ''}
                    </div>
                    <div className="muted text-sm">Pilih satu atau lebih opsi di bawah ini:</div>
                    <div className="stack-sm">
                      {f.options.map((opt: string) => {
                        const active = selected.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={readOnly}
                            onClick={() => toggleOpt(opt)}
                            className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                            style={{ justifyContent: 'flex-start', textAlign: 'left', height: 'auto', padding: '0.55rem 0.85rem' }}
                          >
                            {active ? '☑ ' : '☐ '}
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {f.allowOther && (
                      <div className="field" style={{ marginTop: '0.35rem' }}>
                        <label htmlFor={`tf_other_${f.id}`} className="text-sm">
                          Lainnya — tuliskan usulan tambahan bila belum ada di daftar (opsional):
                        </label>
                        <input
                          id={`tf_other_${f.id}`}
                          className="input"
                          disabled={readOnly}
                          placeholder="Tulis opsi lain di sini (opsional)..."
                          value={other}
                          onChange={(e) =>
                            updatePayload({
                              ...payload,
                              answers: { ...(payload.answers || {}), [f.id]: { selected, other: e.target.value } },
                            })
                          }
                        />
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div key={f.id} className="field">
                  <label htmlFor={`tf_${f.id}`}>
                    {f.label} {f.required ? '*' : ''}
                  </label>
                  <textarea
                    id={`tf_${f.id}`}
                    className="textarea"
                    disabled={readOnly}
                    placeholder={f.placeholder || ''}
                    value={typeof payload.answers?.[f.id] === 'string' ? payload.answers[f.id] : ''}
                    onChange={(e) =>
                      updatePayload({
                        ...payload,
                        answers: { ...(payload.answers || {}), [f.id]: e.target.value },
                      })
                    }
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* 4. CLASSIFICATION (Sesi 1: 12 Situasi MECE & Sesi 2: Rantai Perubahan 2 Kasus) */}
        {exercise.exerciseType === 'classification' && (
          <div className="stack-md">
            {(config.situations || []).map((sit: any, idx: number) => {
              const prevSit = idx > 0 ? config.situations[idx - 1] : null;
              const showCaseHeader = sit.caseTitle && (!prevSit || prevSit.caseTitle !== sit.caseTitle);
              const sel = payload.selections?.[sit.id] || '';
              return (
                <div key={sit.id} className="stack-sm">
                  {showCaseHeader && (
                    <div
                      className="callout callout-info"
                      style={{ marginTop: idx > 0 ? '0.75rem' : 0, fontWeight: 700, color: 'var(--green-dark)' }}
                    >
                      {sit.caseTitle}
                    </div>
                  )}
                  <div className="card stack-sm" style={{ padding: '0.9rem 1rem' }}>
                    <div style={{ fontWeight: 600 }}>
                      {idx + 1}. {sit.title}
                    </div>
                    <div className="row" style={{ gap: '0.4rem' }}>
                      {(config.options || []).map((opt: string) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={readOnly}
                          onClick={() =>
                            updatePayload({
                              ...payload,
                              selections: { ...(payload.selections || {}), [sit.id]: opt },
                            })
                          }
                          className={`btn btn-sm ${sel === opt ? 'btn-primary' : 'btn-secondary'}`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {sit.recommendedApproach && (
                      <div className="callout callout-info text-sm" style={{ marginTop: '0.35rem' }}>
                        <strong>Jawaban / Pendekatan Tepat: {sit.recommendedApproach}</strong> — {sit.explanation}
                        {sit.authorityNote ? ` (${sit.authorityNote})` : ''}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 5. SINGLE CHOICE (Refleksi 2 Minggu Tanpa PM) */}
        {exercise.exerciseType === 'single_choice' && (
          <div className="stack-md">
            <div className="stack-sm">
              {(config.options || []).map((opt: any) => {
                const selected = payload.choice === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={readOnly}
                    onClick={() => updatePayload({ ...payload, choice: opt.id })}
                    className={`btn ${selected ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  >
                    {selected ? '● ' : '○ '}
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <div className="field">
              <label htmlFor="sc_reason">{config.reasonLabel || 'Alasan singkat'} *</label>
              <textarea
                id="sc_reason"
                className="textarea"
                disabled={readOnly}
                value={payload.reason || ''}
                onChange={(e) => updatePayload({ ...payload, reason: e.target.value })}
              />
            </div>
          </div>
        )}

        {/* 6. READINESS CHECKLIST (24 Indikator Sesi 2) */}
        {exercise.exerciseType === 'readiness_checklist' && (
          <div className="stack-md">
            <div className="callout callout-info text-sm">
              Pilihan: <strong>0</strong> = Belum tersedia · <strong>1</strong> = Tersedia tetapi belum konsisten ·{' '}
              <strong>2</strong> = Tersedia, mutakhir & digunakan · <strong>N/A</strong> = Tidak relevan dengan proyek ini.
            </div>
            {(config.dimensions || []).map((dim: any) => (
              <div key={dim.id} className="card stack-sm" style={{ padding: '0.95rem 1.1rem' }}>
                <strong style={{ color: 'var(--green-dark)' }}>{dim.label}</strong>
                {(dim.indicators || []).map((ind: any) => {
                  const val = payload.ratings?.[ind.id] ?? '';
                  return (
                    <div
                      key={ind.id}
                      className="row-between"
                      style={{ borderTop: '1px solid #eef2ef', paddingTop: '0.5rem', gap: '0.5rem' }}
                    >
                      <span className="text-sm" style={{ flex: 1 }}>
                        {ind.label}
                      </span>
                      <div className="row" style={{ gap: '0.3rem' }}>
                        {['0', '1', '2', 'NA'].map((code) => (
                          <button
                            key={code}
                            type="button"
                            disabled={readOnly}
                            onClick={() =>
                              updatePayload({
                                ...payload,
                                ratings: { ...(payload.ratings || {}), [ind.id]: code },
                              })
                            }
                            className={`btn btn-sm ${String(val) === code ? 'btn-primary' : 'btn-secondary'}`}
                            style={{ minWidth: 44 }}
                          >
                            {code === 'NA' ? 'N/A' : code}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {/* 7. CASE SIMULATION (Sesi 3: Simulator Kesehatan Proyek) */}
        {exercise.exerciseType === 'case_simulation' && config.caseData && (
          <div className="stack-md">
            <div className="card stack-md" style={{ background: '#f8faf8' }}>
              <div className="row-between">
                <div>
                  <span className="badge badge-yellow">STUDI KASUS FIKTIF</span>
                  <h3 style={{ margin: '0.3rem 0 0' }}>{config.caseData.projectName}</h3>
                </div>
                <span className="badge badge-gray">
                  {config.caseData.overview.elapsed} dari {config.caseData.overview.duration}
                </span>
              </div>

              <div className="tabs">
                {[
                  ['umum', 'Informasi Umum'],
                  ['program', 'Program'],
                  ['keuangan', 'Keuangan'],
                  ['tim', 'Tim'],
                  ['kemitraan', 'Kemitraan'],
                  ['risiko', 'Risiko & Akuntabilitas'],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={`tab-btn ${caseTab === k ? 'active' : ''}`}
                    onClick={() => setCaseTab(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {caseTab === 'umum' && (
                <div className="stack-md">
                  {config.caseData.tabs?.overviewNarrative && (
                    <div className="callout callout-info text-sm">
                      <strong>Gambaran Cerita Proyek:</strong> {config.caseData.tabs.overviewNarrative}
                    </div>
                  )}
                  <div className="grid-3 text-sm">
                    <div>
                      <div className="muted">Anggaran Total</div>
                      <strong>{formatRupiah(config.caseData.overview.totalBudget)}</strong>
                    </div>
                    <div>
                      <div className="muted">Mitra & Wilayah</div>
                      <strong>
                        {config.caseData.overview.partnersCount} · {config.caseData.overview.interventionAreas}
                      </strong>
                    </div>
                    <div>
                      <div className="muted">Jumlah Staf Proyek</div>
                      <strong>{config.caseData.overview.staffCount}</strong>
                    </div>
                  </div>
                </div>
              )}

              {caseTab === 'program' && (
                <div className="stack-md">
                  {config.caseData.tabs?.programNarrative && (
                    <div className="callout callout-info text-sm">
                      <strong>Ringkasan Narasi Program (Mudah Dibaca):</strong> {config.caseData.tabs.programNarrative}
                    </div>
                  )}
                  <GroupedTargetActualChart
                    items={(config.caseData.performanceMetrics || []).map((m: any) => ({
                      aspect: m.label,
                      target: m.targetPct,
                      actual: m.actualPct,
                    }))}
                  />
                  <ul className="text-sm" style={{ margin: 0, paddingLeft: '1.2rem' }}>
                    {(config.caseData.tabs?.program || []).map((n: string, i: number) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}

              {caseTab === 'keuangan' && config.caseData.financial && (
                <div className="stack-md">
                  {config.caseData.tabs?.financialNarrative && (
                    <div className="callout callout-warning text-sm">
                      <strong>Ringkasan Narasi Keuangan:</strong> {config.caseData.tabs.financialNarrative}
                    </div>
                  )}
                  <div className="grid-2 text-sm">
                    <div className="card" style={{ padding: '0.75rem' }}>
                      <div className="muted">Rencana Pengeluaran Kumulatif (Target {config.caseData.financial.plannedPct}%)</div>
                      <strong>{formatRupiah(config.caseData.financial.plannedSpend)}</strong>
                    </div>
                    <div className="card" style={{ padding: '0.75rem' }}>
                      <div className="muted">Realisasi Pengeluaran ({config.caseData.financial.actualPct}%)</div>
                      <strong>{formatRupiah(config.caseData.financial.actualSpend)}</strong>
                    </div>
                    <div className="card" style={{ padding: '0.75rem' }}>
                      <div className="muted">Sisa Anggaran</div>
                      <strong>{formatRupiah(config.caseData.financial.remainingBudget)}</strong>
                    </div>
                    <div className="card" style={{ padding: '0.75rem', borderColor: '#D4A052' }}>
                      <div className="muted">Deviasi Anggaran (Realisasi − Rencana)</div>
                      <strong style={{ color: '#8c2323' }}>
                        +{formatRupiah(config.caseData.financial.actualSpend - config.caseData.financial.plannedSpend)} (
                        +{config.caseData.financial.actualPct - config.caseData.financial.plannedPct} poin %)
                      </strong>
                    </div>
                  </div>
                  <ul className="text-sm" style={{ margin: 0, paddingLeft: '1.2rem' }}>
                    {(config.caseData.tabs?.financial || []).map((n: string, i: number) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}

              {caseTab === 'tim' && (
                <div className="stack-sm">
                  {config.caseData.tabs?.teamNarrative && (
                    <div className="callout callout-info text-sm">
                      <strong>Cerita Kondisi Tim:</strong> {config.caseData.tabs.teamNarrative}
                    </div>
                  )}
                  <ul className="text-sm" style={{ margin: 0, paddingLeft: '1.2rem' }}>
                    {(config.caseData.tabs?.team || []).map((n: string, i: number) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}

              {caseTab === 'kemitraan' && (
                <div className="stack-sm">
                  {config.caseData.tabs?.partnershipNarrative && (
                    <div className="callout callout-info text-sm">
                      <strong>Cerita Kondisi Kemitraan:</strong> {config.caseData.tabs.partnershipNarrative}
                    </div>
                  )}
                  <ul className="text-sm" style={{ margin: 0, paddingLeft: '1.2rem' }}>
                    {(config.caseData.tabs?.partnership || []).map((n: string, i: number) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}

              {caseTab === 'risiko' && (
                <div className="stack-sm">
                  {config.caseData.tabs?.riskNarrative && (
                    <div className="callout callout-warning text-sm">
                      <strong>Cerita Kondisi Risiko & Akuntabilitas:</strong> {config.caseData.tabs.riskNarrative}
                    </div>
                  )}
                  <ul className="text-sm" style={{ margin: 0, paddingLeft: '1.2rem' }}>
                    {(config.caseData.tabs?.risk_accountability || []).map((n: string, i: number) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}

              {Array.isArray(config.progressiveUpdates) && config.progressiveUpdates.length > 0 && (
                <div className="callout callout-warning text-sm stack-sm">
                  <strong>Informasi Tambahan yang Dibuka Fasilitator:</strong>
                  {config.progressiveUpdates.map((u: any) => (
                    <div key={u.stageId}>
                      <strong>{u.label}:</strong>
                      <ul style={{ margin: '0.25rem 0 0', paddingLeft: '1.2rem' }}>
                        {(u.items || []).map((it: string, ii: number) => (
                          <li key={ii}>{it}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <h3 style={{ margin: '0.5rem 0 0' }}>Penilaian Kesehatan 7 Dimensi (Isi Mandiri Berbasis Bukti)</h3>
            {(config.dimensions || []).map((dim: any) => {
              const cur = payload.assessments?.[dim.id] || {};
              const setField = (k: string, v: string) =>
                updatePayload({
                  ...payload,
                  assessments: { ...(payload.assessments || {}), [dim.id]: { ...cur, [k]: v } },
                });
              const statuses = [
                { id: 'hijau', label: 'Hijau — Sesuai jalur' },
                { id: 'kuning', label: 'Kuning — Perlu perhatian' },
                { id: 'merah', label: 'Merah — Berisiko tinggi' },
                { id: 'abu_abu', label: 'Abu-abu — Belum cukup data' },
              ];
              return (
                <div key={dim.id} className="card stack-sm" style={{ padding: '1rem' }}>
                  <div className="row-between">
                    <strong>{dim.label}</strong>
                    <div className="row" style={{ gap: '0.35rem' }}>
                      {statuses.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          disabled={readOnly}
                          onClick={() => setField('status', st.id)}
                          className={`btn btn-sm ${cur.status === st.id ? 'btn-primary' : 'btn-secondary'}`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid-2">
                    <div className="field">
                      <label>Bukti / Alasan Penilaian *</label>
                      <textarea
                        className="textarea"
                        disabled={readOnly}
                        placeholder={
                          cur.status === 'hijau'
                            ? 'Bukti apa yang menunjukkan dimensi ini berjalan sesuai jalur?'
                            : 'Tuliskan bukti dari data/narasi kasus di atas...'
                        }
                        value={cur.evidence || ''}
                        onChange={(e) => setField('evidence', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label>
                        {cur.status === 'hijau'
                          ? 'Hal yang Tetap Perlu Dipantau (opsional)'
                          : `Informasi Tambahan yang Dibutuhkan ${cur.status === 'abu_abu' ? '*' : '(opsional)'}`}
                      </label>
                      <textarea
                        className="textarea"
                        disabled={readOnly}
                        placeholder={
                          cur.status === 'hijau'
                            ? 'Opsional: sinyal awal yang perlu tetap dijaga agar tidak menurun'
                            : 'Data tambahan apa yang Anda butuhkan sebelum mengambil kesimpulan?'
                        }
                        value={cur.neededInfo || ''}
                        onChange={(e) => setField('neededInfo', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label>
                        {cur.status === 'hijau' ? 'Faktor Penjaga Keberlanjutan (opsional)' : 'Potensi Dampak'}
                      </label>
                      <input
                        className="input"
                        disabled={readOnly}
                        placeholder={
                          cur.status === 'hijau'
                            ? 'Opsional: apa yang membuat dimensi ini kuat?'
                            : 'Apa dampaknya bila persoalan ini dibiarkan?'
                        }
                        value={cur.potentialImpact || ''}
                        onChange={(e) => setField('potentialImpact', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label>
                        {cur.status === 'hijau'
                          ? 'Langkah Pemeliharaan agar Tetap Sesuai Jalur (opsional)'
                          : `Tindakan yang Disarankan ${cur.status === 'merah' ? '(Prioritas *)' : ''}`}
                      </label>
                      <input
                        className="input"
                        disabled={readOnly}
                        placeholder={
                          cur.status === 'hijau'
                            ? 'Opsional: mis. pertahankan tinjauan rutin bulanan'
                            : 'Tindakan perbaikan konkret yang perlu dilakukan...'
                        }
                        value={cur.recommendedAction || ''}
                        onChange={(e) => setField('recommendedAction', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 8. DYNAMIC TABLE (Rencana Tindakan Korektif Sesi 3) */}
        {exercise.exerciseType === 'dynamic_table' && (
          <div className="stack-md">
            {(payload.rows || []).map((row: any, idx: number) => {
              const setRowField = (k: string, v: any) => {
                const nextRows = [...(payload.rows || [])];
                nextRows[idx] = { ...nextRows[idx], [k]: v };
                updatePayload({ ...payload, rows: nextRows });
              };
              return (
                <div key={idx} className="card stack-sm" style={{ padding: '0.95rem' }}>
                  <div className="row-between">
                    <strong>Baris Tindakan #{idx + 1}</strong>
                    <div className="row">
                      <label className="row text-sm" style={{ gap: '0.35rem', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          disabled={readOnly}
                          checked={Boolean(row.isPriority)}
                          onChange={(e) => setRowField('isPriority', e.target.checked)}
                        />
                        Pilih sebagai Prioritas (maks. 3)
                      </label>
                      {!readOnly && (payload.rows || []).length > 1 && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            updatePayload({
                              ...payload,
                              rows: (payload.rows || []).filter((_: any, i: number) => i !== idx),
                            })
                          }
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid-2">
                    <div className="field">
                      <label>Persoalan *</label>
                      <input className="input" disabled={readOnly} value={row.issue || ''} onChange={(e) => setRowField('issue', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Akar Persoalan *</label>
                      <input className="input" disabled={readOnly} value={row.rootCause || ''} onChange={(e) => setRowField('rootCause', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Tindakan Korektif *</label>
                      <input className="input" disabled={readOnly} value={row.action || ''} onChange={(e) => setRowField('action', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Penanggung Jawab (PIC) *</label>
                      <input className="input" disabled={readOnly} value={row.owner || ''} onChange={(e) => setRowField('owner', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Pihak yang Perlu Dilibatkan</label>
                      <input className="input" disabled={readOnly} value={row.stakeholders || ''} onChange={(e) => setRowField('stakeholders', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Tenggat Waktu *</label>
                      <input className="input" disabled={readOnly} placeholder="Contoh: Minggu ke-2" value={row.deadline || ''} onChange={(e) => setRowField('deadline', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Indikator Penyelesaian *</label>
                      <input className="input" disabled={readOnly} value={row.indicator || ''} onChange={(e) => setRowField('indicator', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Kebutuhan Persetujuan / Eskalasi *</label>
                      <input className="input" disabled={readOnly} value={row.escalation || ''} onChange={(e) => setRowField('escalation', e.target.value)} />
                    </div>
                  </div>
                </div>
              );
            })}
            {!readOnly && (payload.rows || []).length < APP_CONFIG.MAX_CAP_ROWS && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  updatePayload({
                    ...payload,
                    rows: [
                      ...(payload.rows || []),
                      { issue: '', rootCause: '', action: '', owner: '', stakeholders: '', deadline: '', indicator: '', escalation: '', isPriority: false },
                    ],
                  })
                }
              >
                + Tambah Baris Tindakan
              </button>
            )}
          </div>
        )}

        {/* 9. BRANCHING SCENARIO (Sesi 4: Stepper Bertahap Visual) */}
        {exercise.exerciseType === 'branching_scenario' && Array.isArray(config.scenarios) && (
          <div className="stack-md">
            {(() => {
              const completedCount = config.scenarios.filter(
                (s: any) => (payload.completedScenarios?.[s.id]?.path?.length || 0) >= 2
              ).length;
              return (
                <div className="callout callout-info row-between text-sm">
                  <span>
                    <strong>Progres Skenario Anda: {completedCount} dari {config.scenarios.length} selesai</strong>{' '}
                    (selesaikan minimal 1 skenario untuk mengirim; kerjakan lebih banyak bila waktu tersedia).
                  </span>
                </div>
              );
            })()}

            <div className="row" style={{ gap: '0.4rem' }}>
              {config.scenarios.map((sc: any, idx: number) => {
                const done = (payload.completedScenarios?.[sc.id]?.path?.length || 0) >= 2;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    className={`btn btn-sm ${activeScenarioIdx === idx ? 'btn-primary' : done ? 'btn-secondary' : 'btn-secondary'}`}
                    style={done && activeScenarioIdx !== idx ? { borderColor: 'var(--green-primary)', background: '#edf5f0' } : undefined}
                    onClick={() => setActiveScenarioIdx(idx)}
                  >
                    {done ? '✓ ' : ''}
                    Kasus {idx + 1}: {sc.title}
                  </button>
                );
              })}
            </div>

            {(() => {
              const sc = config.scenarios[activeScenarioIdx];
              if (!sc) return null;
              const entry = payload.completedScenarios?.[sc.id] || { path: [], reflection: '' };
              const path: { stageId: string; choiceId: string }[] = Array.isArray(entry.path) ? entry.path : [];
              const stage1 = sc.stages?.[0];
              const step1 = path[0];
              const choice1 = stage1?.choices?.find((c: any) => c.choiceId === step1?.choiceId);
              const stage2 = choice1?.nextStageId
                ? sc.stages?.find((st: any) => st.stageId === choice1.nextStageId)
                : null;
              const step2 = path[1];
              const choice2 = stage2?.choices?.find((c: any) => c.choiceId === step2?.choiceId);

              const updateScenario = (nextPath: { stageId: string; choiceId: string }[], nextReflection?: string) =>
                updatePayload({
                  ...payload,
                  completedScenarios: {
                    ...(payload.completedScenarios || {}),
                    [sc.id]: {
                      path: nextPath,
                      reflection: nextReflection !== undefined ? nextReflection : entry.reflection || '',
                    },
                  },
                });

              const currentStepNum = choice2 ? 3 : choice1 ? 2 : 1;

              return (
                <div className="stack-md">
                  {/* Visual Stepper Bar */}
                  <div
                    className="grid-3 text-sm"
                    style={{ background: '#f4f8f5', padding: '0.65rem 0.85rem', borderRadius: 10, border: '1px solid var(--border-subtle)' }}
                  >
                    <div style={{ fontWeight: currentStepNum >= 1 ? 700 : 500, color: currentStepNum >= 1 ? 'var(--green-dark)' : 'var(--text-secondary)' }}>
                      {choice1 ? '✓' : '1.'} Tahap 1: Keputusan Awal
                    </div>
                    <div style={{ fontWeight: currentStepNum >= 2 ? 700 : 500, color: currentStepNum >= 2 ? 'var(--green-dark)' : 'var(--text-secondary)' }}>
                      {choice2 ? '✓' : '2.'} Tahap 2: Respons Lanjutan
                    </div>
                    <div style={{ fontWeight: currentStepNum === 3 ? 700 : 500, color: currentStepNum === 3 ? 'var(--green-primary)' : 'var(--text-secondary)' }}>
                      {choice2 ? '✓ Kasus Selesai' : '3. Hasil & Refleksi'}
                    </div>
                  </div>

                  {sc.isSafeguarding && (
                    <div className="callout callout-danger text-sm">
                      <strong>Catatan Keamanan & Kerahasiaan (Kasus Fiktif):</strong> Skenario ini fiktif. Utamakan keselamatan & kerahasiaan, jangan menuliskan identitas korban atau pelaku nyata, dan jangan melakukan investigasi sendiri di luar mandat. Jawaban pribadi Anda tidak pernah tampil di layar bersama.
                    </div>
                  )}

                  {/* KARTU LANGKAH 1 */}
                  <div className="card stack-sm" style={{ borderLeft: '4px solid var(--green-primary)' }}>
                    <span className="badge badge-green" style={{ alignSelf: 'flex-start' }}>
                      LANGKAH 1 · PAHAMI SITUASI & AMBIL KEPUTUSAN AWAL
                    </span>
                    <div className="muted text-sm">{sc.context}</div>
                    <p style={{ margin: '0.2rem 0 0.4rem', fontWeight: 600, color: 'var(--green-dark)' }}>{sc.initialInfo}</p>

                    {stage1 && (
                      <div className="stack-sm">
                        <div style={{ fontWeight: 600 }}>{stage1.prompt}</div>
                        {(stage1.choices || []).map((opt: any) => (
                          <button
                            key={opt.choiceId}
                            type="button"
                            disabled={readOnly}
                            onClick={() => updateScenario([{ stageId: stage1.stageId, choiceId: opt.choiceId }])}
                            className={`btn ${step1?.choiceId === opt.choiceId ? 'btn-primary' : 'btn-secondary'}`}
                            style={{ justifyContent: 'flex-start', textAlign: 'left', height: 'auto', padding: '0.75rem 1rem' }}
                          >
                            <strong>{opt.choiceId}.</strong>&nbsp;{opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* KARTU LANGKAH 2 (MUNCUL OTOMATIS SESUDAH PILIH TAHAP 1) */}
                  {choice1 && stage2 && (
                    <div className="card stack-sm" style={{ borderLeft: '4px solid var(--yellow-reflection)', background: '#fffdf8' }}>
                      <span className="badge badge-yellow" style={{ alignSelf: 'flex-start' }}>
                        LANGKAH 2 · DAMPAK PILIHAN ANDA & KEPUTUSAN LANJUTAN
                      </span>
                      <div className="callout callout-warning text-sm">
                        <strong>Dampak Keputusan Tahap 1 ({choice1.approachTag}):</strong> {choice1.consequence}
                      </div>
                      <div style={{ fontWeight: 600, color: 'var(--green-dark)' }}>
                        {stage2.title} — {stage2.prompt}
                      </div>
                      <div className="stack-sm">
                        {(stage2.choices || []).map((opt: any) => (
                          <button
                            key={opt.choiceId}
                            type="button"
                            disabled={readOnly}
                            onClick={() =>
                              updateScenario([
                                { stageId: stage1.stageId, choiceId: step1.choiceId },
                                { stageId: stage2.stageId, choiceId: opt.choiceId },
                              ])
                            }
                            className={`btn ${step2?.choiceId === opt.choiceId ? 'btn-primary' : 'btn-secondary'}`}
                            style={{ justifyContent: 'flex-start', textAlign: 'left', height: 'auto', padding: '0.75rem 1rem' }}
                          >
                            <strong>{opt.choiceId}.</strong>&nbsp;{opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* KARTU LANGKAH 3 (HASIL & REFLEKSI) */}
                  {choice2 && (
                    <div className="card stack-sm" style={{ borderLeft: '4px solid var(--green-dark)', background: '#f2f8f4' }}>
                      <div className="row-between">
                        <span className="badge badge-green">✓ LANGKAH 3 · KONSEKUENSI AKHIR & REFLEKSI</span>
                        {activeScenarioIdx < config.scenarios.length - 1 && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setActiveScenarioIdx(activeScenarioIdx + 1)}
                          >
                            Lanjut ke Kasus {activeScenarioIdx + 2} →
                          </button>
                        )}
                      </div>
                      <div>
                        <strong>Konsekuensi Tahap 2 ({choice2.approachTag}):</strong> {choice2.consequence}
                      </div>
                      <div className="field">
                        <label>Catatan Refleksi Pribadi untuk Kasus Ini (opsional)</label>
                        <textarea
                          className="textarea"
                          disabled={readOnly}
                          value={entry.reflection || ''}
                          onChange={(e) => updateScenario(path, e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* 10. RISK MATRIX 5x5 (Sesi 4) */}
        {exercise.exerciseType === 'risk_matrix' && (
          <div className="stack-md">
            <div className="callout callout-danger text-sm">
              <strong>Pengingat Penting:</strong> Risiko keselamatan, safeguarding, dugaan fraud, atau risiko berat lainnya wajib mengikuti mekanisme eskalasi resmi organisasi terlepas dari skor matriks. Ambang kategori (1–4 Rendah, 5–14 Sedang, 15–25 Tinggi) adalah ambang simulasi pembelajaran.
            </div>
            {(payload.risks || []).map((r: any, idx: number) => {
              const setR = (k: string, v: any) => {
                const next = [...(payload.risks || [])];
                next[idx] = { ...next[idx], [k]: v };
                updatePayload({ ...payload, risks: next });
              };
              const initScore = (Number(r.probBefore) || 0) * (Number(r.impactBefore) || 0);
              const resScore = (Number(r.probAfter) || 0) * (Number(r.impactAfter) || 0);
              return (
                <div key={idx} className="card stack-sm">
                  <div className="row-between">
                    <strong>Risiko Proyek #{idx + 1}</strong>
                    {initScore > 0 && resScore > 0 && (
                      <span className={`badge ${resScore > initScore ? 'badge-red' : 'badge-green'}`}>
                        Skor {initScore} → {resScore}
                      </span>
                    )}
                  </div>
                  <div className="grid-2">
                    <div className="field">
                      <label>Deskripsi Risiko *</label>
                      <input className="input" disabled={readOnly} value={r.description || ''} onChange={(e) => setR('description', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Penyebab Risiko</label>
                      <input className="input" disabled={readOnly} value={r.cause || ''} onChange={(e) => setR('cause', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Dampak Potensial</label>
                      <input className="input" disabled={readOnly} value={r.impactDescription || ''} onChange={(e) => setR('impactDescription', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Sinyal Peringatan Dini</label>
                      <input className="input" disabled={readOnly} value={r.earlyWarning || ''} onChange={(e) => setR('earlyWarning', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Kemungkinan Awal (1–5) *</label>
                      <select className="select" disabled={readOnly} value={r.probBefore || ''} onChange={(e) => setR('probBefore', Number(e.target.value))}>
                        <option value="">— Pilih —</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>Dampak Awal (1–5) *</label>
                      <select className="select" disabled={readOnly} value={r.impactBefore || ''} onChange={(e) => setR('impactBefore', Number(e.target.value))}>
                        <option value="">— Pilih —</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>Rencana Mitigasi *</label>
                      <textarea className="textarea" disabled={readOnly} value={r.mitigation || ''} onChange={(e) => setR('mitigation', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Penanggung Jawab Mitigasi</label>
                      <input className="input" disabled={readOnly} value={r.owner || ''} onChange={(e) => setR('owner', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Kemungkinan Setelah Mitigasi (1–5) *</label>
                      <select className="select" disabled={readOnly} value={r.probAfter || ''} onChange={(e) => setR('probAfter', Number(e.target.value))}>
                        <option value="">— Pilih —</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>Dampak Setelah Mitigasi (1–5) *</label>
                      <select className="select" disabled={readOnly} value={r.impactAfter || ''} onChange={(e) => setR('impactAfter', Number(e.target.value))}>
                        <option value="">— Pilih —</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <label className="row text-sm" style={{ gap: '0.45rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      disabled={readOnly}
                      checked={Boolean(r.isEscalationMandatory)}
                      onChange={(e) => setR('isEscalationMandatory', e.target.checked)}
                    />
                    Terkait keselamatan, safeguarding, dugaan fraud, atau risiko berat (wajib eskalasi resmi terlepas dari skor).
                  </label>
                  {resScore > initScore && initScore > 0 && (
                    <div className="field">
                      <label>Penjelasan mengapa skor risiko meningkat setelah peninjauan</label>
                      <input className="input" disabled={readOnly} value={r.increaseExplanation || ''} onChange={(e) => setR('increaseExplanation', e.target.value)} />
                    </div>
                  )}
                </div>
              );
            })}
            {!readOnly && (payload.risks || []).length < 5 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  updatePayload({
                    ...payload,
                    risks: [
                      ...(payload.risks || []),
                      {
                        description: '',
                        cause: '',
                        impactDescription: '',
                        probBefore: 0,
                        impactBefore: 0,
                        mitigation: '',
                        probAfter: 0,
                        impactAfter: 0,
                        owner: '',
                        earlyWarning: '',
                        isEscalationMandatory: false,
                        increaseExplanation: '',
                      },
                    ],
                  })
                }
              >
                + Tambah Risiko Lain
              </button>
            )}
          </div>
        )}

        {/* 11. ROLE MATRIX (Sesi 5: Latihan Matriks RACI — Praktik Saat Ini vs Harapan) */}
        {exercise.exerciseType === 'role_matrix' && (
          <div className="stack-md">
            <div className="callout callout-info text-sm">
              <strong>Panduan Singkat RACI:</strong>{' '}
              <strong>R</strong> = Responsible (Pelaksana) · <strong>A</strong> = Accountable (Pemegang Keputusan Akhir — wajib tepat 1) ·{' '}
              <strong>C</strong> = Consulted (Dikonsultasikan, bisa &gt;1) · <strong>I</strong> = Informed (Diinformasikan, bisa &gt;1).
              <div className="muted" style={{ marginTop: '0.25rem' }}>
                Isi minimal 1 situasi yang paling relevan dengan proyek Anda pada Tab A dan Tab B (semakin lengkap semakin kaya bahan refleksi).
              </div>
            </div>

            <div className="tabs">
              <button type="button" className={`tab-btn ${roleTab === 'current' ? 'active' : ''}`} onClick={() => setRoleTab('current')}>
                Tab A — Praktik RACI Saat Ini
              </button>
              <button type="button" className={`tab-btn ${roleTab === 'expected' ? 'active' : ''}`} onClick={() => setRoleTab('expected')}>
                Tab B — RACI yang Diharapkan
              </button>
            </div>

            {(config.situations || []).map((sit: any, idx: number) => {
              const entry = payload.situations?.[sit.id] || { current: {}, expected: {} };
              const sub = entry[roleTab] || {};
              const parties: string[] = config.parties || APP_CONFIG.DEFAULT_ORG_PARTIES;
              const setRoleField = (k: string, v: any) =>
                updatePayload({
                  ...payload,
                  situations: {
                    ...(payload.situations || {}),
                    [sit.id]: { ...entry, [roleTab]: { ...sub, [k]: v } },
                  },
                });
              const setTopField = (k: string, v: string) =>
                updatePayload({
                  ...payload,
                  situations: { ...(payload.situations || {}), [sit.id]: { ...entry, [k]: v } },
                });

              const toggleMulti = (field: 'consulted' | 'informed', party: string) => {
                const list: string[] = Array.isArray(sub[field]) ? sub[field] : [];
                const next = list.includes(party) ? list.filter((p) => p !== party) : [...list, party];
                setRoleField(field, next);
              };

              return (
                <div key={sit.id} className="card stack-sm" style={{ padding: '0.95rem' }}>
                  <strong>
                    {idx + 1}. {sit.title} ({roleTab === 'current' ? 'Praktik Saat Ini' : 'RACI Diharapkan'})
                  </strong>
                  <div className="grid-2">
                    <div className="field">
                      <label>R — Responsible (Pelaksana)</label>
                      <select className="select" disabled={readOnly} value={sub.executor || ''} onChange={(e) => setRoleField('executor', e.target.value)}>
                        <option value="">— Pilih pihak R —</option>
                        {parties.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label>A — Accountable (Pemegang Keputusan Akhir — Tepat 1) *</label>
                      <select className="select" disabled={readOnly} value={sub.decider || ''} onChange={(e) => {
                        const val = e.target.value;
                        updatePayload({
                          ...payload,
                          situations: {
                            ...(payload.situations || {}),
                            [sit.id]: { ...entry, [roleTab]: { ...sub, decider: val, accountable: val } },
                          },
                        });
                      }}>
                        <option value="">— Pilih tepat 1 pihak A —</option>
                        {parties.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid-2 text-sm">
                    <details>
                      <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                        C — Consulted / Dikonsultasikan ({(sub.consulted || []).length} dipilih)
                      </summary>
                      <div className="row" style={{ gap: '0.35rem', marginTop: '0.4rem' }}>
                        {parties.map((p) => (
                          <button
                            key={p}
                            type="button"
                            disabled={readOnly}
                            onClick={() => toggleMulti('consulted', p)}
                            className={`btn btn-sm ${(sub.consulted || []).includes(p) ? 'btn-primary' : 'btn-secondary'}`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </details>
                    <details>
                      <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                        I — Informed / Diinformasikan ({(sub.informed || []).length} dipilih)
                      </summary>
                      <div className="row" style={{ gap: '0.35rem', marginTop: '0.4rem' }}>
                        {parties.map((p) => (
                          <button
                            key={p}
                            type="button"
                            disabled={readOnly}
                            onClick={() => toggleMulti('informed', p)}
                            className={`btn btn-sm ${(sub.informed || []).includes(p) ? 'btn-primary' : 'btn-secondary'}`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </details>
                  </div>
                  <div className="grid-3">
                    <input
                      className="input"
                      disabled={readOnly}
                      placeholder="Dasar kewenangan (SOP / kontrak / belum jelas)"
                      value={sub.authorityBasis || ''}
                      onChange={(e) => setRoleField('authorityBasis', e.target.value)}
                    />
                    <input
                      className="input"
                      disabled={readOnly}
                      placeholder="Persoalan yang sering terjadi"
                      value={entry.commonIssue || ''}
                      onChange={(e) => setTopField('commonIssue', e.target.value)}
                    />
                    <input
                      className="input"
                      disabled={readOnly}
                      placeholder="Perubahan RACI yang diusulkan"
                      value={entry.proposedChange || ''}
                      onChange={(e) => setTopField('proposedChange', e.target.value)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 12. IDEA WALL (Sesi 5: Kirim Gagasan & Voting Maks 3) */}
        {exercise.exerciseType === 'idea_wall' && (
          <div className="stack-md">
            {!isClosed && (
              <div className="card stack-sm" style={{ background: '#f8faf8' }}>
                <strong>Ruang Aman & Anonim — Kirim Gagasan Perbaikan</strong>
                <p className="muted text-sm" style={{ margin: 0 }}>
                  Gagasan Anda langsung tampil secara anonim (tanpa nama) di dinding bersama agar seluruh peserta dapat membaca dan memilih prioritas secara terbuka.
                </p>
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="idea_cat">Kategori Gagasan</label>
                    <select id="idea_cat" className="select" value={ideaCat} onChange={(e) => setIdeaCat(e.target.value)}>
                      {APP_CONFIG.IDEA_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="idea_text">Tuliskan gagasan perbaikan Anda</label>
                    <input
                      id="idea_text"
                      className="input"
                      placeholder="Minimal 10 karakter..."
                      value={ideaText}
                      onChange={(e) => setIdeaText(e.target.value)}
                    />
                  </div>
                </div>
                <div className="row">
                  <button type="button" className="btn btn-primary" disabled={submitting} onClick={handleSendIdea}>
                    {submitting ? 'Mengirim...' : 'Kirim Gagasan (Anonim)'}
                  </button>
                </div>
              </div>
            )}

            <div className="row-between">
              <strong>Dinding Gagasan Anonim ({ideaWall?.approvedIdeas?.length || 0})</strong>
              <span className={`badge ${ideaWall?.votingOpen ? 'badge-green' : 'badge-gray'}`}>
                {ideaWall?.votingOpen
                  ? `Pemilihan Dibuka · Suara Anda: ${ideaWall.myVoteCount}/${ideaWall.maxVotes}`
                  : 'Pemilihan Suara Belum Dibuka Fasilitator'}
              </span>
            </div>

            {(!ideaWall?.approvedIdeas || ideaWall.approvedIdeas.length === 0) ? (
              <div className="muted">Belum ada gagasan masuk. Jadilah yang pertama berbagi gagasan secara anonim!</div>
            ) : (
              <div className="stack-sm">
                {ideaWall.approvedIdeas.map((idea: any) => (
                  <div key={idea.ideaId} className="card row-between" style={{ padding: '0.8rem 1rem' }}>
                    <div style={{ flex: 1 }}>
                      <span className="badge badge-gray" style={{ marginBottom: '0.25rem' }}>{idea.category}</span>
                      <div>{idea.ideaText}</div>
                    </div>
                    <div className="row" style={{ gap: '0.5rem' }}>
                      <strong>{idea.voteCount} suara</strong>
                      {ideaWall.votingOpen && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleToggleVote(idea.ideaId)}
                          className={`btn btn-sm ${idea.votedByMe ? 'btn-primary' : 'btn-secondary'}`}
                        >
                          {idea.votedByMe ? '✓ Dipilih' : '+ Pilih'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 13. COMMITMENT FORM (Sesi 6: Hentikan / Perbaiki / Mulai / Dukungan) */}
        {exercise.exerciseType === 'commitment_form' && (
          <div className="stack-md">
            {(payload.commitments || []).map((c: any, idx: number) => {
              const setC = (k: string, v: string) => {
                const next = [...(payload.commitments || [])];
                next[idx] = { ...next[idx], [k]: v };
                updatePayload({ ...payload, commitments: next });
              };
              const descMap: Record<string, string> = {
                HENTIKAN: 'Praktik yang tidak lagi akan saya lakukan',
                PERBAIKI: 'Praktik yang perlu saya tingkatkan',
                MULAI: 'Praktik baru yang akan saya terapkan',
                DUKUNGAN: 'Dukungan organisasi yang saya butuhkan',
              };
              return (
                <div key={c.commitmentType} className="card stack-sm" style={{ padding: '0.95rem' }}>
                  <div className="row">
                    <span className="badge badge-green">{c.commitmentType}</span>
                    <span className="muted text-sm">{descMap[c.commitmentType]}</span>
                  </div>
                  <div className="field">
                    <label>Deskripsi Tindakan *</label>
                    <textarea className="textarea" disabled={readOnly} value={c.actionDescription || ''} onChange={(e) => setC('actionDescription', e.target.value)} />
                  </div>
                  <div className="grid-3">
                    <div className="field">
                      <label>Tenggat Waktu *</label>
                      <input className="input" disabled={readOnly} placeholder="Contoh: 14 hari / 30 hari" value={c.deadline || ''} onChange={(e) => setC('deadline', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Indikator Keberhasilan *</label>
                      <input className="input" disabled={readOnly} value={c.successIndicator || ''} onChange={(e) => setC('successIndicator', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Pihak yang Perlu Dilibatkan</label>
                      <input className="input" disabled={readOnly} value={c.supportRequired || ''} onChange={(e) => setC('supportRequired', e.target.value)} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {errorMsg && <div className="callout callout-danger">{errorMsg}</div>}

        {exercise.exerciseType !== 'idea_wall' && !readOnly && (
          <div className="row-between" style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
            <button type="button" className="btn btn-secondary" disabled={submitting} onClick={() => handleSave(true)}>
              Simpan Draf
            </button>
            <button type="button" className="btn btn-primary" disabled={submitting} onClick={() => handleSave(false)}>
              {submitting ? 'Menyimpan...' : statusLabel === 'submitted' ? 'Perbarui Jawaban' : 'Kirim Jawaban'}
            </button>
          </div>
        )}
      </div>

      {analysis && <IndividualAnalysisView exerciseId={exercise.exerciseId} analysis={analysis} />}
    </div>
  );
}

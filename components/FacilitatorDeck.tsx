'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { apiRequest, formatTimerRemaining } from '@/lib/client-api';
import { APP_CONFIG } from '@/lib/security';
import { getSupabaseBrowser } from '@/lib/supabase';
import type { DeckSlide } from '@/lib/types';
import { AggregateAnalysisView } from './AnalysisView';
import { MaterialContentView } from './MaterialContentView';
import { saveFullReportAsPdf } from '@/lib/pdf-report';

const FAC_STORAGE_KEY = 'ruangpm_facilitator_session_v3';

interface FacSession {
  token: string;
  actorId: string;
  batchId: string;
}

export function FacilitatorDeck() {
  const searchParams = useSearchParams();
  const urlCode = searchParams.get('code') || '';

  const [session, setSession] = useState<FacSession | null>(null);
  const [passcode, setPasscode] = useState(urlCode || 'batch_1_fasilitator');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Deck state
  const [batches, setBatches] = useState<any[]>([]);
  const [activeBatch, setActiveBatch] = useState<any>(null);
  const [slides, setSlides] = useState<DeckSlide[]>([]);
  const [currentSlideId, setCurrentSlideId] = useState<string>('welcome');
  const [controlsMap, setControlsMap] = useState<Record<string, any>>({});
  const [submittedCounts, setSubmittedCounts] = useState<Record<string, number>>({});
  const [summary, setSummary] = useState<any>({ participantCount: 0, groupCount: 0, totalSubmitted: 0, pendingIdeasCount: 0 });
  const [activeAggregate, setActiveAggregate] = useState<any>(null);
  const [liveTimerEndAt, setLiveTimerEndAt] = useState<string | null>(null);
  const [settings, setSettings] = useState<any>(null);
  const [timerMinutes, setTimerMinutes] = useState<number>(5);
  const [nowMs, setNowMs] = useState(Date.now());
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);

  // Overlays: Panduan Fasilitator & Panel Internal
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [showInternalPanel, setShowInternalPanel] = useState(false);
  const [internalTab, setInternalTab] = useState<'rekap' | 'groups' | 'ideas' | 'batches' | 'settings'>('rekap');

  // Internal panel data
  const [groupsData, setGroupsData] = useState<{ groups: any[]; participants: any[] }>({ groups: [], participants: [] });
  const [ideasData, setIdeasData] = useState<any>(null);
  const [mergeSource, setMergeSource] = useState('');
  const [mergeTarget, setMergeTarget] = useState('');
  const [orgReport, setOrgReport] = useState<any>(null);
  const [newBatchName, setNewBatchName] = useState('');
  const [newBatchCode, setNewBatchCode] = useState('');
  const [resetConfirmCode, setResetConfirmCode] = useState('');
  const [minRespInput, setMinRespInput] = useState<number>(1);
  const [partiesText, setPartiesText] = useState('');

  const navSeqRef = useRef(0);
  const currentSlideIdRef = useRef(currentSlideId);
  currentSlideIdRef.current = currentSlideId;

  const showToast = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 4200);
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FAC_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.token) setSession(parsed);
      }
    } catch {
      // Abaikan
    }
  }, []);

  useEffect(() => {
    if (urlCode) setPasscode(urlCode);
  }, [urlCode]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const currentSlide = useMemo(() => {
    return slides.find((s) => s.slideId === currentSlideId) || slides[0] || null;
  }, [slides, currentSlideId]);

  const currentSlideIdx = useMemo(() => {
    const idx = slides.findIndex((s) => s.slideId === currentSlideId);
    return idx >= 0 ? idx : 0;
  }, [slides, currentSlideId]);

  // Sinkronkan default timer saat berpindah slide latihan
  useEffect(() => {
    if (currentSlide?.slideType === 'exercise' && currentSlide.defaultTimerMinutes) {
      setTimerMinutes(currentSlide.defaultTimerMinutes);
    }
  }, [currentSlide?.slideId, currentSlide?.slideType, currentSlide?.defaultTimerMinutes]);

  const loadDeckState = useCallback(
    async (tok: string, batchId: string, includeSlides = false, overrideExerciseId?: string) => {
      const slideObj = slides.find((s) => s.slideId === currentSlideIdRef.current);
      const exId = overrideExerciseId ?? (slideObj?.slideType === 'exercise' ? slideObj.exerciseId || '' : '');
      const qs = new URLSearchParams();
      if (batchId) qs.set('batchId', batchId);
      if (exId) qs.set('exerciseId', exId);
      if (!includeSlides) qs.set('includeSlides', '0');

      const res = await apiRequest(`/api/facilitator/deck?${qs.toString()}`, { token: tok });
      if (!res.ok) {
        if (res.errorCode === 'UNAUTHORIZED' || res.errorCode === 'TOKEN_EXPIRED') {
          window.localStorage.removeItem(FAC_STORAGE_KEY);
          setSession(null);
          setAuthError('Sesi fasilitator berakhir. Silakan masuk kembali.');
        }
        return;
      }

      const d = res.data;
      setBatches(d.batches || []);
      setActiveBatch(d.activeBatch || null);
      if (d.slides) setSlides(d.slides);
      if (d.controlsMap) setControlsMap(d.controlsMap);
      if (d.submittedCountByExercise) setSubmittedCounts(d.submittedCountByExercise);
      if (d.summary) setSummary(d.summary);
      if (d.activeAggregate !== undefined) setActiveAggregate(d.activeAggregate);
      if (d.liveState) setLiveTimerEndAt(d.liveState.timerEndAt || null);
      if (d.settings) {
        setSettings(d.settings);
        setMinRespInput(d.settings.minAggregateResponses ?? 1);
        setPartiesText((d.settings.orgParties || []).join('\n'));
      }
      if (includeSlides && d.liveState?.activeSlideId) {
        setCurrentSlideId(d.liveState.activeSlideId);
      }
      if (d.activeBatch?.batchId && d.activeBatch.batchId !== batchId) {
        const updated = { token: tok, actorId: session?.actorId || 'facilitator', batchId: d.activeBatch.batchId };
        window.localStorage.setItem(FAC_STORAGE_KEY, JSON.stringify(updated));
        setSession(updated);
      }
    },
    [slides, session?.actorId]
  );

  // Initial load + Supabase Realtime WebSocket subscription
  useEffect(() => {
    if (!session?.token) return;
    loadDeckState(session.token, session.batchId, slides.length === 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token, session?.batchId]);

  useEffect(() => {
    if (!session?.token || !activeBatch?.batchId) return;
    const sb = getSupabaseBrowser();
    let channel: any = null;
    if (sb) {
      channel = sb
        .channel(`fac_live_${activeBatch.batchId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'batch_live_state',
            filter: `batch_id=eq.${activeBatch.batchId}`,
          },
          () => {
            loadDeckState(session.token, activeBatch.batchId, false);
          }
        )
        .subscribe((status) => {
          setRealtimeConnected(status === 'SUBSCRIBED');
        });
    }

    const fallback = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadDeckState(session.token, activeBatch.batchId, false);
      }
    }, 15000);

    return () => {
      clearInterval(fallback);
      if (sb && channel) sb.removeChannel(channel);
    };
  }, [session?.token, activeBatch?.batchId, loadDeckState]);

  const sendDeckCommand = useCallback(
    async (slideId: string, action: string, extra: Record<string, any> = {}) => {
      if (!session?.token || !activeBatch?.batchId) return;
      const seq = ++navSeqRef.current;
      if (action !== 'navigate') setActionBusy(true);

      const res = await apiRequest('/api/facilitator/deck', {
        method: 'POST',
        token: session.token,
        body: {
          batchId: activeBatch.batchId,
          slideId,
          action,
          ...extra,
        },
      });

      if (action !== 'navigate') setActionBusy(false);
      if (seq !== navSeqRef.current) return; // Abaikan respons usang jika fasilitator sudah klik slide lain

      if (!res.ok) {
        showToast(res.message || 'Gagal menjalankan aksi presentasi.', true);
        return;
      }

      if (res.data?.exerciseControl) {
        const ctrl = res.data.exerciseControl;
        setControlsMap((prev) => ({ ...prev, [ctrl.exerciseId]: ctrl }));
      }
      if (res.data?.timerEndAt !== undefined) {
        setLiveTimerEndAt(res.data.timerEndAt);
      }
      setActiveAggregate(res.data?.activeAggregate ?? null);
    },
    [session?.token, activeBatch?.batchId, showToast]
  );

  // Navigasi instan 0ms (tanpa menunggu server, tanpa snap-back!)
  const goToSlide = useCallback(
    (targetSlideId: string) => {
      const target = slides.find((s) => s.slideId === targetSlideId);
      if (!target) return;
      setCurrentSlideId(target.slideId);
      setActiveAggregate(null);
      sendDeckCommand(target.slideId, 'navigate');
    },
    [slides, sendDeckCommand]
  );

  const goStep = useCallback(
    (delta: number) => {
      if (!slides.length) return;
      const nextIdx = Math.max(0, Math.min(slides.length - 1, currentSlideIdx + delta));
      if (nextIdx !== currentSlideIdx) {
        goToSlide(slides[nextIdx].slideId);
      }
    },
    [slides, currentSlideIdx, goToSlide]
  );

  // Keyboard arrows ← / → untuk navigasi slide mulus
  useEffect(() => {
    if (!session || showInternalPanel || showNotesModal) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goStep(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goStep(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [session, showInternalPanel, showNotesModal, goStep]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    const res = await apiRequest('/api/auth/facilitator', {
      method: 'POST',
      body: { passcode: passcode.trim() },
    });
    setAuthLoading(false);
    if (!res.ok) {
      setAuthError(res.message || 'Kode fasilitator tidak sesuai.');
      return;
    }
    const next: FacSession = {
      token: res.data.token,
      actorId: res.data.actorId,
      batchId: res.data.preferredBatchId || '',
    };
    window.localStorage.setItem(FAC_STORAGE_KEY, JSON.stringify(next));
    setSession(next);
  };

  const handleLogout = () => {
    window.localStorage.removeItem(FAC_STORAGE_KEY);
    setSession(null);
    setSlides([]);
  };

  // --- INTERNAL PANEL LOADERS ---
  const loadGroups = useCallback(async () => {
    if (!session?.token || !activeBatch?.batchId) return;
    const res = await apiRequest(`/api/facilitator/groups?batchId=${encodeURIComponent(activeBatch.batchId)}`, {
      token: session.token,
    });
    if (res.ok) setGroupsData(res.data);
  }, [session?.token, activeBatch?.batchId]);

  const loadIdeas = useCallback(async () => {
    if (!session?.token || !activeBatch?.batchId) return;
    const res = await apiRequest(`/api/facilitator/ideas?batchId=${encodeURIComponent(activeBatch.batchId)}`, {
      token: session.token,
    });
    if (res.ok) setIdeasData(res.data);
  }, [session?.token, activeBatch?.batchId]);

  const loadOrgReport = useCallback(async () => {
    if (!session?.token || !activeBatch?.batchId) return;
    const res = await apiRequest(`/api/facilitator/report?batchId=${encodeURIComponent(activeBatch.batchId)}`, {
      token: session.token,
    });
    if (res.ok) setOrgReport(res.data);
  }, [session?.token, activeBatch?.batchId]);

  const openInternal = (tab: 'rekap' | 'groups' | 'ideas' | 'batches' | 'settings') => {
    setInternalTab(tab);
    setShowInternalPanel(true);
    if (tab === 'rekap') loadOrgReport();
    if (tab === 'groups') loadGroups();
    if (tab === 'ideas') loadIdeas();
  };

  const downloadCsv = async (type: 'summary' | 'responses' | 'groups' | 'ideas') => {
    if (!session?.token || !activeBatch?.batchId) return;
    try {
      const res = await fetch(
        `/api/facilitator/report?batchId=${encodeURIComponent(activeBatch.batchId)}&format=csv&type=${type}`,
        { headers: { Authorization: `Bearer ${session.token}` } }
      );
      if (!res.ok) {
        showToast('Gagal mengunduh ekspor CSV.', true);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        type === 'responses'
          ? `ruang-pm_${activeBatch.batchCode}_rekap_lengkap_isian_peserta.csv`
          : `ruang-pm_${activeBatch.batchCode}_${type}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('File CSV berhasil diunduh (siap dibuka di Microsoft Excel / Google Sheets).');
    } catch {
      showToast('Gagal mengunduh CSV.', true);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  // --- LOGIN VIEW ---
  if (!session) {
    return (
      <div className="container-narrow" style={{ paddingTop: '3rem' }}>
        <div className="card stack-md" style={{ padding: '2rem' }}>
          <div className="row-between">
            <span className="badge badge-green">Fasilitator & Layar Proyektor</span>
            <a href="/" className="text-sm" style={{ fontWeight: 600 }}>
              ← Halaman Peserta
            </a>
          </div>
          <h1 style={{ fontSize: '1.8rem' }}>Masuk Fasilitator RUANG PM</h1>
          <p className="muted" style={{ margin: 0 }}>
            Satu layar presentasi & proyektor interaktif untuk memandu materi, membuka latihan peserta, menampilkan hasil agregat live, dan mengunduh rekap pelatihan.
          </p>
          <form onSubmit={handleLogin} className="stack-md">
            <div className="field">
              <label htmlFor="fac_pass">Kode Akses Fasilitator</label>
              <input
                id="fac_pass"
                className="input"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Contoh: batch_1_fasilitator"
                required
              />
            </div>
            {authError && <div className="callout callout-danger">{authError}</div>}
            <button type="submit" className="btn btn-primary" disabled={authLoading}>
              {authLoading ? 'Memverifikasi...' : 'Buka Layar Presentasi Fasilitator'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const currentExControl =
    currentSlide?.slideType === 'exercise' && currentSlide.exerciseId
      ? controlsMap[currentSlide.exerciseId] || {
          accessStatus: 'locked',
          aggregateVisible: false,
          discussionVisible: false,
          timerEndAt: null,
          extraConfig: {},
        }
      : null;

  const currentExSubmitted =
    currentSlide?.slideType === 'exercise' && currentSlide.exerciseId
      ? submittedCounts[currentSlide.exerciseId] || 0
      : 0;

  const timer = formatTimerRemaining(
    currentSlide?.slideType === 'coffee_break' ? liveTimerEndAt : currentExControl?.timerEndAt,
    nowMs
  );
  const participantOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="deck-shell">
      {/* TOP DECK BAR */}
      <header className="deck-header no-print">
        <div className="row" style={{ gap: '0.65rem' }}>
          <span className="brand-title">{APP_CONFIG.APP_NAME}</span>
          {activeBatch?.mode === 'demo' && <span className="badge badge-demo">DEMO MODE</span>}
          <select
            aria-label="Pilih Angkatan Pelatihan"
            value={activeBatch?.batchId || ''}
            onChange={(e) => {
              const nextId = e.target.value;
              const nextSession = { ...session, batchId: nextId };
              window.localStorage.setItem(FAC_STORAGE_KEY, JSON.stringify(nextSession));
              setSession(nextSession);
            }}
            style={{
              background: 'rgba(255,255,255,0.14)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: 6,
              padding: '0.3rem 0.6rem',
              fontSize: '0.85rem',
            }}
          >
            {batches.map((b) => (
              <option key={b.batchId} value={b.batchId} style={{ color: '#25332D' }}>
                {b.mode === 'demo' ? '[DEMO] ' : ''}
                {b.batchCode} — {b.batchName}
              </option>
            ))}
          </select>
          <span className="row text-sm" style={{ gap: '0.35rem', color: 'rgba(255,255,255,0.88)' }}>
            <span className={`live-dot ${realtimeConnected ? '' : 'live-dot-off'}`} />
            {summary.participantCount} peserta aktif
          </span>
        </div>

        <div className="row" style={{ gap: '0.45rem' }}>
          {currentSlide?.facilitatorNotes && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowNotesModal(true)}>
              Catatan Fasilitator
            </button>
          )}
          <button type="button" className="btn btn-warning btn-sm" onClick={() => openInternal('rekap')}>
            Panel Internal & Rekap {summary.pendingIdeasCount > 0 ? `(${summary.pendingIdeasCount})` : ''}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={toggleFullscreen}>
            Layar Penuh
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
            Keluar
          </button>
        </div>
      </header>

      {/* MAIN PRESENTATION STAGE */}
      <main className="deck-stage">
        {!currentSlide ? (
          <div className="deck-slide-card" style={{ alignItems: 'center', justifyContent: 'center' }}>
            <p className="muted">Memuat dek presentasi RUANG PM...</p>
          </div>
        ) : (
          <div className="deck-slide-card">
            {/* SLIDE 1: WELCOME */}
            {currentSlide.slideType === 'welcome' && (
              <div className="stack-lg" style={{ margin: 'auto 0' }}>
                <div className="row">
                  <span className="badge badge-green">Yayasan Penabulu · Penguatan Kapasitas Manajer Proyek</span>
                  <span className="badge badge-gray">6 Jam Efektif · 7 Sesi · ☕ Coffee Break 10 mnt tiap 2 jam · Kerja Individu</span>
                </div>
                <h1 className="deck-title" style={{ fontSize: 'clamp(2.1rem, 4vw, 3.2rem)' }}>
                  {APP_CONFIG.TAGLINE}
                </h1>
                <p className="deck-lead">{APP_CONFIG.SUBTITLE}</p>

                <div
                  className="card"
                  style={{
                    background: '#f2f7f4',
                    borderColor: 'var(--green-primary)',
                    padding: '1.5rem 1.8rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <div className="muted text-sm">Peserta silakan buka tautan ini di HP / Laptop:</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--green-dark)', marginTop: '0.2rem' }}>
                      {participantOrigin || 'https://ruang-pm.vercel.app'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="muted text-sm">Masukkan Kode Pelatihan:</div>
                    <div
                      style={{
                        fontSize: '2.1rem',
                        fontWeight: 800,
                        letterSpacing: '0.04em',
                        color: 'var(--green-primary)',
                      }}
                    >
                      {activeBatch?.batchCode || 'batch_1'}
                    </div>
                  </div>
                </div>

                <div className="row-between muted text-sm">
                  <span>Peserta bergabung saat ini: <strong>{summary.participantCount} orang</strong></span>
                  <span>Tekan tombol panah kanan (→) untuk masuk ke materi pengantar.</span>
                </div>
              </div>
            )}

            {/* SLIDE TYPE: SESSION INTRO */}
            {currentSlide.slideType === 'session_intro' && (
              <div className="stack-lg" style={{ margin: 'auto 0' }}>
                <div className="row">
                  <span className="badge badge-green">SESI {currentSlide.sessionOrder}</span>
                  <span className="badge badge-gray">
                    {currentSlide.totalDuration} menit ({currentSlide.materialDuration}m materi · {currentSlide.practiceDuration}m praktik)
                  </span>
                </div>
                <h1 className="deck-title">{currentSlide.title}</h1>
                <p className="deck-lead">{currentSlide.description}</p>

                {currentSlide.sparkQuestion && (
                  <div className="callout callout-warning" style={{ padding: '1.2rem 1.4rem' }}>
                    <div className="text-sm" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#7a5417' }}>
                      Pertanyaan Pemantik
                    </div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--green-dark)', marginTop: '0.3rem' }}>
                      “{currentSlide.sparkQuestion}”
                    </div>
                  </div>
                )}

                {Array.isArray(currentSlide.objectives) && currentSlide.objectives.length > 0 && (
                  <div>
                    <strong style={{ color: 'var(--green-dark)' }}>Tujuan Pembelajaran:</strong>
                    <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.35rem', fontSize: '1.05rem' }}>
                      {currentSlide.objectives.map((o, i) => (
                        <li key={i} style={{ marginBottom: '0.3rem' }}>
                          {o}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {currentSlide.sessionId === 'SES_06' && (
                  <div className="callout callout-info row-between no-print">
                    <span className="text-sm">
                      <strong>Formulir Sesi 6 (Komitmen Perbaikan 30 Hari lalu Evaluasi Pembelajaran)</strong> tersedia langsung pada slide berikutnya — tekan → atau klik tombol di kanan.
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => goToSlide('ex_ACTION_COMMITMENT')}
                    >
                      Buka Form Komitmen &amp; Evaluasi →
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* SLIDE TYPE: MATERIAL */}
            {currentSlide.slideType === 'material' && (
              <div className="stack-md">
                <div className="row-between">
                  <span className="badge badge-green">
                    SESI {currentSlide.sessionOrder} · MATERI {currentSlide.materialOrder}/{currentSlide.materialTotalInSession}
                  </span>
                  <span className="muted text-sm">{currentSlide.sessionTitle}</span>
                </div>
                <h1 className="deck-title">{currentSlide.title}</h1>
                <MaterialContentView content={currentSlide.content} large />
              </div>
            )}

            {/* SLIDE TYPE: COFFEE BREAK (10 MENIT TIAP 2 JAM) */}
            {currentSlide.slideType === 'coffee_break' && (
              <div className="stack-lg" style={{ margin: 'auto 0', textAlign: 'center' }}>
                <div style={{ fontSize: '3.2rem', lineHeight: 1 }}>☕</div>
                <div className="row" style={{ justifyContent: 'center' }}>
                  <span className="badge badge-yellow">{currentSlide.blockLabel || 'Istirahat 10 Menit'}</span>
                </div>
                <h1 className="deck-title" style={{ margin: 0 }}>{currentSlide.title}</h1>
                {currentSlide.subtitle && <p className="deck-lead" style={{ margin: 0 }}>{currentSlide.subtitle}</p>}
                {currentSlide.description && (
                  <p className="muted" style={{ maxWidth: 680, margin: '0 auto', fontSize: '1.05rem' }}>
                    {currentSlide.description}
                  </p>
                )}

                <div
                  className="card stack-md"
                  style={{
                    maxWidth: 460,
                    margin: '0 auto',
                    width: '100%',
                    background: '#fcf8ec',
                    borderColor: 'var(--yellow-reflection)',
                    padding: '1.5rem',
                  }}
                >
                  <div className="muted text-sm">PENGHITUNG WAKTU ISTIRAHAT</div>
                  <div className="timer-giant">
                    {timer ? (timer.expired ? '00:00' : timer.text) : '10:00'}
                  </div>
                  {timer?.expired && (
                    <span className="badge badge-green" style={{ alignSelf: 'center' }}>
                      Waktu istirahat selesai — siap lanjut ke blok berikutnya!
                    </span>
                  )}
                  <div className="row no-print" style={{ justifyContent: 'center', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={actionBusy}
                      onClick={() =>
                        sendDeckCommand(currentSlide.slideId, 'start_break_timer', {
                          timerMinutes: currentSlide.breakMinutes || 10,
                        })
                      }
                    >
                      ▶ Mulai Timer 10 Menit
                    </button>
                    {timer && !timer.expired && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={actionBusy}
                        onClick={() => sendDeckCommand(currentSlide.slideId, 'stop_break_timer')}
                      >
                        ■ Hentikan
                      </button>
                    )}
                  </div>
                </div>

                {currentSlide.nextBlockLabel && (
                  <div className="callout callout-info text-sm" style={{ maxWidth: 700, margin: '0 auto' }}>
                    <strong>{currentSlide.nextBlockLabel}</strong>
                  </div>
                )}
              </div>
            )}

            {/* SLIDE TYPE: EXERCISE (1-CLICK LIVE FLOW) */}
            {currentSlide.slideType === 'exercise' && currentSlide.exerciseId && currentExControl && (
              <div className="stack-md">
                <div className="row-between">
                  <div className="row" style={{ gap: '0.5rem' }}>
                    <span className="badge badge-green">
                      SESI {currentSlide.sessionOrder} · LATIHAN INDIVIDU
                    </span>
                    <span
                      className={`badge ${
                        currentExControl.accessStatus === 'open'
                          ? 'badge-yellow'
                          : currentExControl.accessStatus === 'closed'
                            ? 'badge-blue'
                            : 'badge-gray'
                      }`}
                    >
                      {currentExControl.accessStatus === 'open'
                        ? '● Terbuka (Peserta Mengisi)'
                        : currentExControl.accessStatus === 'closed'
                          ? '■ Ditutup'
                          : 'Belum Dibuka'}
                    </span>
                  </div>
                  <strong style={{ color: 'var(--green-dark)', fontSize: '1.05rem' }}>
                    {currentExSubmitted} / {summary.participantCount} peserta terkirim
                  </strong>
                </div>

                <h1 className="deck-title" style={{ marginBottom: '0.2rem' }}>
                  {currentSlide.title}
                </h1>
                <p className="deck-lead" style={{ margin: 0 }}>
                  {currentSlide.instructions}
                </p>

                {/* BAR KENDALI 1-KLIK FASILITATOR */}
                <div
                  className="card row-between no-print"
                  style={{ background: '#f4f8f5', borderColor: 'var(--green-primary)', padding: '0.9rem 1.1rem' }}
                >
                  <div className="row" style={{ gap: '0.5rem' }}>
                    {currentExControl.accessStatus !== 'open' ? (
                      <>
                        <select
                          aria-label="Durasi timer pengisian"
                          className="select"
                          style={{ width: 118, minHeight: 38 }}
                          value={timerMinutes}
                          onChange={(e) => setTimerMinutes(Number(e.target.value))}
                        >
                          {[2, 3, 5, 7, 10, 15, 20, 25, 30].map((m) => (
                            <option key={m} value={m}>
                              {m} menit
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={actionBusy}
                          onClick={() =>
                            sendDeckCommand(currentSlide.slideId, 'open_exercise', { timerMinutes })
                          }
                        >
                          ▶ Buka Pengisian Peserta
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={actionBusy}
                        onClick={() => sendDeckCommand(currentSlide.slideId, 'close_and_show_results')}
                      >
                        ■ Tutup Pengisian & Tampilkan Hasil
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={actionBusy}
                      onClick={() =>
                        sendDeckCommand(currentSlide.slideId, 'toggle_results', {
                          visible: !currentExControl.aggregateVisible,
                        })
                      }
                    >
                      {currentExControl.aggregateVisible ? 'Sembunyikan Hasil' : 'Tampilkan Hasil Agregat'}
                    </button>
                  </div>

                  {/* Kontrol khusus Sesi 3 (Progressive Reveal) & Sesi 5 (Idea Wall Voting) */}
                  <div className="row" style={{ gap: '0.4rem' }}>
                    {currentSlide.hasProgressiveCase && (
                      <>
                        {(['base', 'stage2', 'stage3'] as const).map((st) => {
                          const revealed: string[] = currentExControl.extraConfig?.revealedStages || ['base'];
                          const active =
                            (st === 'base' && revealed.length === 1) ||
                            (st === 'stage2' && revealed.includes('stage_2_partner_team') && !revealed.includes('stage_3_community_donor')) ||
                            (st === 'stage3' && revealed.includes('stage_3_community_donor'));
                          const lbl =
                            st === 'base' ? 'Tahap 1' : st === 'stage2' ? '+ Tahap 2 Mitra/Tim' : '+ Tahap 3 Warga/Donor';
                          return (
                            <button
                              key={st}
                              type="button"
                              className={`btn btn-sm ${active ? 'btn-dark' : 'btn-secondary'}`}
                              onClick={() =>
                                sendDeckCommand(currentSlide.slideId, 'set_progressive_stage', { stage: st })
                              }
                            >
                              {lbl}
                            </button>
                          );
                        })}
                      </>
                    )}

                    {currentSlide.isIdeaWall && (
                      <>
                        <button
                          type="button"
                          className={`btn btn-sm ${currentExControl.extraConfig?.votingOpen ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() =>
                            sendDeckCommand(currentSlide.slideId, 'toggle_voting', {
                              votingOpen: !currentExControl.extraConfig?.votingOpen,
                            })
                          }
                        >
                          {currentExControl.extraConfig?.votingOpen ? '■ Tutup Pemilihan Suara' : '▶ Buka Pemilihan (Maks 3)'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openInternal('ideas')}
                        >
                          Gabung Gagasan Serupa
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* AREA VISUAL PROYEKTOR: SAAT MENGISI (TIMER + COUNTER) VS SAAT HASIL DIBUKA (GRAFIK + PEMBAHASAN) */}
                {!currentExControl.aggregateVisible ? (
                  <div
                    className="card"
                    style={{
                      background: '#fafcfa',
                      padding: '2.2rem 1.5rem',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                      gap: '1.5rem',
                      alignItems: 'center',
                      textAlign: 'center',
                    }}
                  >
                    <div>
                      <div className="muted text-sm" style={{ marginBottom: '0.4rem' }}>
                        {currentExControl.accessStatus === 'open'
                          ? 'WAKTU PENGISIAN TERSISA'
                          : 'STATUS PENGISIAN'}
                      </div>
                      <div className="timer-giant">
                        {timer ? (timer.expired ? '00:00' : timer.text) : currentExControl.accessStatus === 'open' ? 'AKTIF' : 'SIAP'}
                      </div>
                      {timer?.expired && (
                        <div className="badge badge-red" style={{ marginTop: '0.5rem' }}>
                          Waktu habis — klik Tutup Pengisian & Tampilkan Hasil
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="muted text-sm" style={{ marginBottom: '0.4rem' }}>
                        PROGRES PENGIRIMAN LIVE
                      </div>
                      <div className="counter-giant">
                        {currentExSubmitted} / {summary.participantCount}
                      </div>
                      <div className="muted text-sm" style={{ marginTop: '0.4rem' }}>
                        {currentExControl.accessStatus === 'open'
                          ? 'Hasil agregat disembunyikan sementara agar peserta mengisi secara mandiri.'
                          : 'Klik "▶ Buka Pengisian Peserta" untuk memunculkan formulir pada perangkat peserta.'}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="stack-md">
                    <AggregateAnalysisView
                      exerciseId={currentSlide.exerciseId}
                      aggregate={activeAggregate}
                      facilitatorDiscussion={currentSlide.facilitatorDiscussion}
                    />
                  </div>
                )}
              </div>
            )}

            {/* SLIDE TYPE: GRADUATION (SLIDE PENUTUP KELULUSAN) */}
            {currentSlide.slideType === 'graduation' && (
              <div className="stack-lg" style={{ margin: 'auto 0', textAlign: 'center' }}>
                <div style={{ fontSize: '3.6rem', lineHeight: 1 }}>🎓</div>
                <div className="row" style={{ justifyContent: 'center' }}>
                  <span className="badge badge-green">YAYASAN PENABULU · RUANG PM</span>
                </div>
                <h1 className="deck-title" style={{ fontSize: 'clamp(2.1rem, 4vw, 3.2rem)', margin: 0 }}>
                  {currentSlide.title}
                </h1>
                {currentSlide.subtitle && (
                  <p style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--green-primary)', margin: 0 }}>
                    {currentSlide.subtitle}
                  </p>
                )}
                {currentSlide.description && (
                  <p className="deck-lead" style={{ maxWidth: 760, margin: '0 auto', color: 'var(--text-secondary)' }}>
                    {currentSlide.description}
                  </p>
                )}
                <div
                  className="grid-2"
                  style={{ maxWidth: 820, margin: '0.5rem auto 0', width: '100%', textAlign: 'left' }}
                >
                  <div className="card" style={{ background: '#f2f7f4', borderColor: 'var(--green-primary)' }}>
                    <strong>1. Unduh Modul Materi Lengkap</strong>
                    <div className="muted text-sm" style={{ marginTop: '0.25rem' }}>
                      Peserta yang telah menyelesaikan seluruh sesi dapat membuka tab <strong>⬇ Unduh Materi</strong> di perangkat masing-masing untuk menyimpan seluruh penjelasan materi.
                    </div>
                  </div>
                  <div className="card" style={{ background: '#fcf8ec', borderColor: 'var(--yellow-reflection)' }}>
                    <strong>2. Simpan Ringkasan &amp; Komitmen 30 Hari</strong>
                    <div className="muted text-sm" style={{ marginTop: '0.25rem' }}>
                      Buka tab <strong>Komitmen &amp; Ringkasan</strong> untuk menyimpan PDF grafik pribadi serta menindaklanjuti komitmen di hari ke-30.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE TYPE: SESSION SUMMARY */}
            {currentSlide.slideType === 'session_summary' && (
              <div className="stack-lg" style={{ margin: 'auto 0' }}>
                <span className="badge badge-green" style={{ alignSelf: 'flex-start' }}>
                  KESIMPULAN SESI {currentSlide.sessionOrder}
                </span>
                <h1 className="deck-title">{currentSlide.title}</h1>

                {Array.isArray(currentSlide.keyTakeaways) && (
                  <div className="stack-sm">
                    <strong style={{ color: 'var(--green-dark)', fontSize: '1.1rem' }}>Poin Kunci Pembelajaran:</strong>
                    <ul style={{ margin: 0, paddingLeft: '1.4rem', fontSize: '1.12rem', lineHeight: 1.65 }}>
                      {currentSlide.keyTakeaways.map((k, i) => (
                        <li key={i}>{k}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {Array.isArray(currentSlide.discussionQuestions) && (
                  <div className="callout callout-info">
                    <strong>Pertanyaan Diskusi Kelas:</strong>
                    <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.3rem' }}>
                      {currentSlide.discussionQuestions.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {currentSlide.workplaceApplication && (
                  <div className="callout">
                    <strong>Penerapan dalam Pekerjaan:</strong> {currentSlide.workplaceApplication}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* BOTTOM SLIDE NAVIGATION BAR */}
      <footer className="deck-footer no-print">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={currentSlideIdx <= 0}
          onClick={() => goStep(-1)}
        >
          ← Sebelumnya
        </button>

        <div className="row" style={{ gap: '0.6rem' }}>
          <strong className="text-sm" style={{ color: 'var(--green-dark)' }}>
            Slide {currentSlideIdx + 1} / {slides.length || 1}
          </strong>
          <select
            aria-label="Lompat ke slide tertentu"
            className="select"
            style={{ maxWidth: 380, minHeight: 38 }}
            value={currentSlideId}
            onChange={(e) => goToSlide(e.target.value)}
          >
            {slides.map((s, idx) => (
              <option key={s.slideId} value={s.slideId}>
                {idx + 1}.{' '}
                {s.slideType === 'welcome'
                  ? 'Selamat Datang'
                  : s.slideType === 'coffee_break'
                    ? `☕ ${s.title}`
                    : s.slideType === 'graduation'
                      ? `🎓 ${s.title}`
                      : `Sesi ${s.sessionOrder} · ${s.title}`}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          disabled={currentSlideIdx >= slides.length - 1}
          onClick={() => goStep(1)}
        >
          Berikutnya →
        </button>
      </footer>

      {/* MODAL CATATAN FASILITATOR */}
      {showNotesModal && currentSlide?.facilitatorNotes && (
        <div className="modal-backdrop" onClick={() => setShowNotesModal(false)}>
          <div className="modal-panel" style={{ maxWidth: 740 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong>Panduan Fasilitator — Sesi {currentSlide.sessionOrder}: {currentSlide.sessionTitle}</strong>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowNotesModal(false)}>
                Tutup
              </button>
            </div>
            <div className="modal-body stack-md">
              <div><strong>Tujuan:</strong> {currentSlide.facilitatorNotes.tujuan}</div>
              <div><strong>Durasi:</strong> {currentSlide.facilitatorNotes.durasi}</div>
              <div>
                <strong>Alur Fasilitasi:</strong>
                <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.25rem' }}>
                  {currentSlide.facilitatorNotes.alurFasilitasi.map((a, i) => <li key={i}>{a}</li>)}
                </ul>
              </div>
              <div><strong>Instruksi Latihan:</strong> {currentSlide.facilitatorNotes.instruksiLatihan}</div>
              <div className="callout callout-warning">
                <strong>Hal yang Perlu Diperhatikan:</strong> {currentSlide.facilitatorNotes.halDiperhatikan}
              </div>
              <div className="callout">
                <strong>Pesan Utama:</strong> {currentSlide.facilitatorNotes.pesanUtama}
              </div>
              <div className="callout callout-info">
                <strong>Kaitan Praktik Penabulu:</strong> {currentSlide.facilitatorNotes.kaitanPenabulu}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OVERLAY DRAWER: PANEL INTERNAL & REKAP */}
      {showInternalPanel && (
        <div className="modal-backdrop" onClick={() => setShowInternalPanel(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <strong>Panel Internal & Rekap Fasilitator</strong>
                <div className="text-sm" style={{ opacity: 0.85 }}>
                  {activeBatch?.batchName} ({activeBatch?.batchCode}) — Hanya untuk pengelolaan internal fasilitator
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowInternalPanel(false)}>
                Kembali ke Presentasi
              </button>
            </div>

            <div className="modal-body stack-md">
              <div className="tabs no-print">
                <button type="button" className={`tab-btn ${internalTab === 'rekap' ? 'active' : ''}`} onClick={() => openInternal('rekap')}>
                  Laporan & Ekspor CSV
                </button>
                <button type="button" className={`tab-btn ${internalTab === 'groups' ? 'active' : ''}`} onClick={() => openInternal('groups')}>
                  Daftar Peserta ({summary.participantCount})
                </button>
                <button type="button" className={`tab-btn ${internalTab === 'ideas' ? 'active' : ''}`} onClick={() => openInternal('ideas')}>
                  Moderasi Gagasan ({summary.pendingIdeasCount})
                </button>
                <button type="button" className={`tab-btn ${internalTab === 'batches' ? 'active' : ''}`} onClick={() => openInternal('batches')}>
                  Angkatan, DEMO & Reset
                </button>
                <button type="button" className={`tab-btn ${internalTab === 'settings' ? 'active' : ''}`} onClick={() => openInternal('settings')}>
                  Pengaturan
                </button>
              </div>

              {/* TAB REKAP & LAPORAN ORGANISASI */}
              {internalTab === 'rekap' && (
                <div className="stack-md">
                  <div className="card stack-sm no-print" style={{ background: '#f2f7f4', borderColor: 'var(--green-primary)' }}>
                    <strong>Unduh Laporan Lengkap &amp; Rekap Isian Peserta ({activeBatch?.batchCode})</strong>
                    <p className="muted text-sm" style={{ margin: 0 }}>
                      Pilih <strong>Simpan PDF Laporan Lengkap</strong> untuk dokumen A4 rapi (ringkasan agregat + seluruh tabel isian peserta Sesi 0–6), atau <strong>Unduh CSV Lengkap</strong> untuk diolah di Excel / Google Sheets.
                    </p>
                    <div className="row" style={{ gap: '0.5rem', marginTop: '0.25rem' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={!orgReport}
                        onClick={() => {
                          saveFullReportAsPdf(orgReport);
                          showToast('Pilih "Simpan sebagai PDF / Save as PDF" pada jendela dialog untuk menyimpan laporan lengkap.');
                        }}
                      >
                        ⬇ Simpan PDF Laporan Lengkap (Agregat + Isian Peserta)
                      </button>
                      <button type="button" className="btn btn-dark btn-sm" onClick={() => downloadCsv('responses')}>
                        ⬇ Unduh CSV Lengkap (Seluruh Isian Peserta)
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => downloadCsv('summary')}>
                        Unduh CSV Ringkasan
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => downloadCsv('ideas')}>
                        Unduh CSV Gagasan
                      </button>
                    </div>
                  </div>

                  {!orgReport ? (
                    <p className="muted">Memuat laporan lengkap angkatan &amp; rekap isian peserta...</p>
                  ) : (
                    <div className="stack-md">
                      <div className="grid-3">
                        <div className="card" style={{ padding: '0.8rem' }}>
                          <div className="muted text-sm">Peserta Aktif</div>
                          <strong style={{ fontSize: '1.6rem' }}>{orgReport.overview.participantCount}</strong>
                        </div>
                        <div className="card" style={{ padding: '0.8rem' }}>
                          <div className="muted text-sm">Total Isian Terkirim</div>
                          <strong style={{ fontSize: '1.6rem' }}>{orgReport.overview.totalSubmittedResponses}</strong>
                        </div>
                        <div className="card" style={{ padding: '0.8rem' }}>
                          <div className="muted text-sm">Gagasan Perbaikan Masuk</div>
                          <strong style={{ fontSize: '1.6rem' }}>{orgReport.overview.approvedIdeasCount}</strong>
                        </div>
                      </div>

                      <div className="callout callout-info text-sm">{orgReport.disclaimer}</div>

                      {(orgReport.structuredSections || []).map((sec: any) => {
                        const agg = orgReport.aggregates?.[sec.exerciseId];
                        return (
                          <div key={sec.exerciseId} className="card stack-sm">
                            <div className="row-between">
                              <div>
                                <span className="badge badge-green">Sesi {sec.sessionOrder}</span>{' '}
                                <strong style={{ fontSize: '1.08rem', color: 'var(--green-dark)' }}>{sec.exerciseTitle}</strong>
                              </div>
                              <span className="badge badge-gray">{sec.submissionCount} isian terkirim</span>
                            </div>

                            {agg && <AggregateAnalysisView exerciseId={sec.exerciseId} aggregate={agg} compact />}

                            {Array.isArray(sec.rows) && sec.rows.length > 0 && (
                              <details style={{ marginTop: '0.35rem' }}>
                                <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--green-primary)' }}>
                                  Lihat Rincian Isian Peserta ({sec.rows.length} baris terstruktur)
                                </summary>
                                <div className="table-wrap" style={{ marginTop: '0.5rem' }}>
                                  <table className="data-table">
                                    <thead>
                                      <tr>
                                        {sec.columns.map((col: string, ci: number) => (
                                          <th key={ci}>{col}</th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {sec.rows.map((row: string[], ri: number) => (
                                        <tr key={ri}>
                                          {row.map((cell: string, ci: number) => (
                                            <td key={ci} style={ci === 0 ? { fontWeight: 600, whiteSpace: 'nowrap' } : undefined}>
                                              {cell}
                                            </td>
                                          ))}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </details>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB DAFTAR PESERTA (FOKUS KERJA INDIVIDU) */}
              {internalTab === 'groups' && (
                <div className="card stack-sm">
                  <strong>Daftar Peserta Aktif ({groupsData.participants.length})</strong>
                  <p className="muted text-sm" style={{ margin: 0 }}>
                    Seluruh latihan pada angkatan ini dijalankan secara individu (tanpa pembagian kelompok). Identitas pribadi peserta tidak pernah ditampilkan pada grafik proyektor.
                  </p>
                  {groupsData.participants.length === 0 ? (
                    <p className="muted">Belum ada peserta yang bergabung pada angkatan ini.</p>
                  ) : (
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Kode Peserta</th>
                            <th>Nama Panggilan (Opsional)</th>
                            <th>Waktu Bergabung</th>
                          </tr>
                        </thead>
                        <tbody>
                          {groupsData.participants.map((p) => (
                            <tr key={p.participantId}>
                              <td><strong>{p.participantCode}</strong></td>
                              <td>{p.displayName || '-'}</td>
                              <td className="text-sm muted">{p.joinedAt ? new Date(p.joinedAt).toLocaleString('id-ID') : '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* TAB MODERASI & GABUNG GAGASAN */}
              {internalTab === 'ideas' && (
                <div className="stack-md">
                  <div className="row-between">
                    <strong>Moderasi Dinding Gagasan Sesi 5 (Anonim)</strong>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={async () => {
                        const res = await apiRequest('/api/facilitator/ideas', {
                          method: 'PATCH',
                          token: session.token,
                          body: { batchId: activeBatch.batchId, action: 'approve_all_pending' },
                        });
                        if (res.ok) {
                          setIdeasData(res.data);
                          loadDeckState(session.token, activeBatch.batchId, false);
                          showToast(res.message || 'Disetujui.');
                        }
                      }}
                    >
                      Setujui Semua yang Menunggu
                    </button>
                  </div>

                  {(ideasData?.allIdeas || []).length === 0 ? (
                    <div className="callout callout-info">Belum ada gagasan masuk pada angkatan ini.</div>
                  ) : (
                    <div className="stack-sm">
                      {(ideasData.allIdeas || []).map((idea: any) => (
                        <div key={idea.ideaId} className="card row-between" style={{ padding: '0.8rem 1rem' }}>
                          <div style={{ flex: 1 }}>
                            <div className="row" style={{ gap: '0.4rem', marginBottom: '0.25rem' }}>
                              <span
                                className={`badge ${
                                  idea.moderationStatus === 'approved'
                                    ? 'badge-green'
                                    : idea.moderationStatus === 'pending'
                                      ? 'badge-yellow'
                                      : 'badge-gray'
                                }`}
                              >
                                {idea.moderationStatus}
                              </span>
                              <span className="badge badge-blue">{idea.category}</span>
                              <span className="muted text-sm">{idea.voteCount} suara</span>
                            </div>
                            <div>{idea.ideaText}</div>
                          </div>
                          <div className="row" style={{ gap: '0.35rem' }}>
                            {idea.moderationStatus !== 'approved' && idea.moderationStatus !== 'merged' && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={async () => {
                                  const res = await apiRequest('/api/facilitator/ideas', {
                                    method: 'PATCH',
                                    token: session.token,
                                    body: { batchId: activeBatch.batchId, action: 'approve', ideaId: idea.ideaId },
                                  });
                                  if (res.ok) {
                                    setIdeasData(res.data);
                                    loadDeckState(session.token, activeBatch.batchId, false);
                                  }
                                }}
                              >
                                Setujui
                              </button>
                            )}
                            {idea.moderationStatus !== 'rejected' && idea.moderationStatus !== 'merged' && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={async () => {
                                  const res = await apiRequest('/api/facilitator/ideas', {
                                    method: 'PATCH',
                                    token: session.token,
                                    body: { batchId: activeBatch.batchId, action: 'reject', ideaId: idea.ideaId },
                                  });
                                  if (res.ok) {
                                    setIdeasData(res.data);
                                    loadDeckState(session.token, activeBatch.batchId, false);
                                  }
                                }}
                              >
                                Sembunyikan
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Gabung dua gagasan serupa */}
                  {(ideasData?.approvedIdeas || []).length >= 2 && (
                    <div className="card stack-sm" style={{ background: '#f8faf8' }}>
                      <strong>Gabungkan Gagasan Serupa (dengan Jejak Audit & Pemindahan Suara)</strong>
                      <div className="grid-2">
                        <select className="select" value={mergeSource} onChange={(e) => setMergeSource(e.target.value)}>
                          <option value="">— Pilih gagasan sumber (akan digabung) —</option>
                          {ideasData.approvedIdeas.map((i: any) => (
                            <option key={i.ideaId} value={i.ideaId}>
                              [{i.category}] {i.ideaText.slice(0, 60)}
                            </option>
                          ))}
                        </select>
                        <select className="select" value={mergeTarget} onChange={(e) => setMergeTarget(e.target.value)}>
                          <option value="">— Pilih gagasan utama (dipertahankan) —</option>
                          {ideasData.approvedIdeas.map((i: any) => (
                            <option key={i.ideaId} value={i.ideaId}>
                              [{i.category}] {i.ideaText.slice(0, 60)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ alignSelf: 'flex-start' }}
                        onClick={async () => {
                          const res = await apiRequest('/api/facilitator/ideas', {
                            method: 'PATCH',
                            token: session.token,
                            body: {
                              batchId: activeBatch.batchId,
                              action: 'merge',
                              sourceIdeaId: mergeSource,
                              targetIdeaId: mergeTarget,
                            },
                          });
                          if (res.ok) {
                            setIdeasData(res.data);
                            setMergeSource('');
                            setMergeTarget('');
                            showToast(res.message || 'Gagasan digabungkan.');
                          } else showToast(res.message || 'Gagal menggabungkan.', true);
                        }}
                      >
                        Gabungkan Gagasan
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB ANGKATAN, DEMO & RESET */}
              {internalTab === 'batches' && (
                <div className="stack-md">
                  <div className="grid-2">
                    <div className="card stack-sm">
                      <strong>Buat Angkatan Produksi Baru (Kosong / 0 Data Dummy)</strong>
                      <input
                        className="input"
                        placeholder="Nama angkatan (mis. Batch 2 Jakarta)"
                        value={newBatchName}
                        onChange={(e) => setNewBatchName(e.target.value)}
                      />
                      <input
                        className="input"
                        placeholder="Kode peserta (mis. batch_2 — otomatis jadi batch_2_fasilitator)"
                        value={newBatchCode}
                        onChange={(e) => setNewBatchCode(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={async () => {
                          const res = await apiRequest('/api/facilitator/batches', {
                            method: 'POST',
                            token: session.token,
                            body: { mode: 'production', batchName: newBatchName, batchCode: newBatchCode },
                          });
                          if (res.ok) {
                            setNewBatchName('');
                            setNewBatchCode('');
                            const nextSess = { ...session, batchId: res.data.batchId };
                            window.localStorage.setItem(FAC_STORAGE_KEY, JSON.stringify(nextSess));
                            setSession(nextSess);
                            showToast(res.message || 'Angkatan baru dibuat.');
                          } else showToast(res.message || 'Gagal membuat angkatan.', true);
                        }}
                      >
                        + Buat Angkatan Produksi
                      </button>
                    </div>

                    <div className="card stack-sm" style={{ background: '#fcf8ec' }}>
                      <strong>Buat Angkatan DEMO Terpisah</strong>
                      <p className="text-sm muted" style={{ margin: 0 }}>
                        Membuat angkatan khusus berlabel DEMO berisi 4 peserta fiktif, 2 kelompok, dan contoh grafik agar fasilitator dapat berlatih tanpa mencemari data produksi.
                      </p>
                      <button
                        type="button"
                        className="btn btn-warning"
                        onClick={async () => {
                          const res = await apiRequest('/api/facilitator/batches', {
                            method: 'POST',
                            token: session.token,
                            body: { mode: 'demo' },
                          });
                          if (res.ok) {
                            const nextSess = { ...session, batchId: res.data.batchId };
                            window.localStorage.setItem(FAC_STORAGE_KEY, JSON.stringify(nextSess));
                            setSession(nextSess);
                            showToast(res.message || 'Angkatan DEMO dibuat.');
                          } else showToast(res.message || 'Gagal membuat DEMO.', true);
                        }}
                      >
                        + Buat Angkatan DEMO
                      </button>
                    </div>
                  </div>

                  {activeBatch && (
                    <div className="card stack-sm" style={{ borderColor: 'var(--red-risk)', background: '#fdf5f5' }}>
                      <strong style={{ color: '#8c2323' }}>
                        Reset Bersih Data Uji Coba pada Angkatan Aktif ({activeBatch.batchCode})
                      </strong>
                      <p className="text-sm" style={{ margin: 0 }}>
                        Menghapus seluruh peserta, kelompok, jawaban, gagasan, suara, dan mengunci ulang semua latihan pada{' '}
                        <strong>{activeBatch.batchCode}</strong> kembali ke Slide 1 (0 peserta). Angkatan lain tidak terpengaruh.
                      </p>
                      <div className="row">
                        <input
                          className="input"
                          style={{ maxWidth: 260 }}
                          placeholder={`Ketik "${activeBatch.batchCode}" untuk konfirmasi`}
                          value={resetConfirmCode}
                          onChange={(e) => setResetConfirmCode(e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={async () => {
                            const res = await apiRequest('/api/facilitator/batches', {
                              method: 'PATCH',
                              token: session.token,
                              body: {
                                action: 'reset',
                                batchId: activeBatch.batchId,
                                confirmBatchCode: resetConfirmCode,
                              },
                            });
                            if (res.ok) {
                              setResetConfirmCode('');
                              setCurrentSlideId('welcome');
                              loadDeckState(session.token, activeBatch.batchId, false);
                              showToast(res.message || 'Angkatan direset bersih.');
                            } else showToast(res.message || 'Gagal mereset.', true);
                          }}
                        >
                          Reset Data Batch Ini
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB PENGATURAN */}
              {internalTab === 'settings' && (
                <div className="card stack-md">
                  <div className="field">
                    <label>Jumlah minimal jawaban valid sebelum grafik agregat tampil (Default: 1)</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      className="input"
                      style={{ maxWidth: 140 }}
                      value={minRespInput}
                      onChange={(e) => setMinRespInput(Number(e.target.value))}
                    />
                  </div>
                  <div className="field">
                    <label>Daftar Pihak Organisasi Sesi 5 (satu pihak per baris)</label>
                    <textarea
                      className="textarea"
                      style={{ minHeight: 160 }}
                      value={partiesText}
                      onChange={(e) => setPartiesText(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={async () => {
                      const orgParties = partiesText
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      const res = await apiRequest('/api/facilitator/settings', {
                        method: 'PATCH',
                        token: session.token,
                        body: { minAggregateResponses: minRespInput, orgParties },
                      });
                      if (res.ok) {
                        setSettings(res.data);
                        showToast('Pengaturan disimpan.');
                      } else showToast(res.message || 'Gagal menyimpan pengaturan.', true);
                    }}
                  >
                    Simpan Pengaturan
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.isError ? 'toast-error' : ''}`}>{toast.msg}</div>}
    </div>
  );
}

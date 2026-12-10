'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiRequest, formatTimerRemaining } from '@/lib/client-api';
import { APP_CONFIG } from '@/lib/security';
import { getSupabaseBrowser } from '@/lib/supabase';
import { ExerciseForm } from './ExerciseForm';
import { IndividualAnalysisView } from './AnalysisView';
import { MaterialContentView } from './MaterialContentView';

const STORAGE_KEY = 'ruangpm_participant_session_v3';

interface StoredSession {
  token: string;
  batchId: string;
  batchCode: string;
  participantCode: string;
  recoveryPin?: string;
}

export function ParticipantWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCode = searchParams.get('code') || '';

  const [session, setSession] = useState<StoredSession | null>(null);
  const [liveData, setLiveData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);

  // Auth form states
  const [authMode, setAuthMode] = useState<'join' | 'restore'>('join');
  const [batchCodeInput, setBatchCodeInput] = useState(urlCode || 'batch_1');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(true);
  const [restorePtkCode, setRestorePtkCode] = useState('');
  const [restorePin, setRestorePin] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  // Tabs & Subviews (Fokus kerja individu — 4 tab bersih)
  const [activeTab, setActiveTab] = useState<'live' | 'catalog' | 'materials' | 'report'>('live');
  const [revisitExercise, setRevisitExercise] = useState<any>(null);
  const [revisitResponse, setRevisitResponse] = useState<any>(null);
  const [revisitIdeaWall, setRevisitIdeaWall] = useState<any>(null);
  const [commitments, setCommitments] = useState<any[]>([]);
  const [reportData, setReportData] = useState<any>(null);
  const [loadingSub, setLoadingSub] = useState(false);

  const fetchingRef = useRef(false);

  const showToast = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 4200);
  }, []);

  // Load saved session
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.token) setSession(parsed);
      }
    } catch {
      // Abaikan
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (urlCode) setBatchCodeInput(urlCode);
  }, [urlCode]);

  // Countdown tick setiap detik
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const fetchLive = useCallback(async (tok: string) => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    const res = await apiRequest('/api/participant/live', { token: tok });
    fetchingRef.current = false;

    if (!res.ok) {
      if (res.errorCode === 'UNAUTHORIZED' || res.errorCode === 'TOKEN_EXPIRED' || res.errorCode === 'SESSION_INVALID') {
        window.localStorage.removeItem(STORAGE_KEY);
        setSession(null);
        setLiveData(null);
        setAuthError(res.message || 'Sesi Anda telah berakhir. Silakan masuk kembali.');
      }
      return;
    }
    setLiveData(res.data);
  }, []);

  // Initial fetch + Supabase Realtime WebSocket subscription + 15s fallback heartbeat
  useEffect(() => {
    if (!session?.token || !session?.batchId) return;
    fetchLive(session.token);

    const sb = getSupabaseBrowser();
    let channel: any = null;
    if (sb) {
      channel = sb
        .channel(`ptk_live_${session.batchId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'batch_live_state',
            filter: `batch_id=eq.${session.batchId}`,
          },
          () => {
            fetchLive(session.token);
          }
        )
        .subscribe((status) => {
          setRealtimeConnected(status === 'SUBSCRIBED');
        });
    }

    const fallback = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchLive(session.token);
      }
    }, 15000);

    return () => {
      clearInterval(fallback);
      if (sb && channel) sb.removeChannel(channel);
    };
  }, [session?.token, session?.batchId, fetchLive]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = batchCodeInput.trim();
    if (trimmed.toLowerCase().endsWith('_fasilitator')) {
      router.push(`/fasilitator?code=${encodeURIComponent(trimmed)}`);
      return;
    }
    setAuthSubmitting(true);
    setAuthError('');
    const res = await apiRequest('/api/auth/join', {
      method: 'POST',
      body: {
        batchCode: trimmed,
        displayName: displayNameInput.trim(),
        privacyAccepted,
      },
    });
    setAuthSubmitting(false);
    if (!res.ok) {
      setAuthError(res.message || 'Gagal bergabung ke pelatihan.');
      return;
    }
    const nextSession: StoredSession = {
      token: res.data.token,
      batchId: res.data.batch.batchId,
      batchCode: res.data.batch.batchCode,
      participantCode: res.data.participant.participantCode,
      recoveryPin: res.data.recoveryPin,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    showToast(`Selamat datang! Kode Anda: ${nextSession.participantCode} · PIN: ${nextSession.recoveryPin}`);
  };

  const handleRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    setAuthError('');
    const res = await apiRequest('/api/auth/restore', {
      method: 'POST',
      body: {
        batchCode: batchCodeInput.trim(),
        participantCode: restorePtkCode.trim(),
        recoveryPin: restorePin.trim(),
      },
    });
    setAuthSubmitting(false);
    if (!res.ok) {
      setAuthError(res.message || 'Gagal memulihkan sesi.');
      return;
    }
    const nextSession: StoredSession = {
      token: res.data.token,
      batchId: res.data.batch.batchId,
      batchCode: res.data.batch.batchCode,
      participantCode: res.data.participant.participantCode,
      recoveryPin: restorePin.trim().toUpperCase(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    showToast('Sesi peserta berhasil dipulihkan.');
  };

  const handleLogout = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setSession(null);
    setLiveData(null);
    setRevisitExercise(null);
  };

  const openRevisitExercise = async (exerciseId: string) => {
    if (!session?.token) return;
    setLoadingSub(true);
    const res = await apiRequest(`/api/participant/exercise?exerciseId=${encodeURIComponent(exerciseId)}`, {
      token: session.token,
    });
    setLoadingSub(false);
    if (!res.ok) {
      showToast(res.message || 'Latihan belum dapat dibuka.', true);
      return;
    }
    setRevisitExercise(res.data.exercise);
    setRevisitResponse(res.data.ownResponse);
    setRevisitIdeaWall(res.data.ideaWall);
  };

  const loadReportAndCommitments = async () => {
    if (!session?.token) return;
    setLoadingSub(true);
    const [repRes, comRes] = await Promise.all([
      apiRequest('/api/participant/report', { token: session.token }),
      apiRequest('/api/participant/commitments', { token: session.token }),
    ]);
    setLoadingSub(false);
    if (repRes.ok) setReportData(repRes.data);
    if (comRes.ok) setCommitments(comRes.data.commitments || []);
  };

  const updateCommitmentFollowUp = async (commitmentId: string, implementationStatus: string, followUpNote: string) => {
    if (!session?.token) return;
    const res = await apiRequest('/api/participant/commitments', {
      method: 'PATCH',
      token: session.token,
      body: { commitmentId, implementationStatus, followUpNote },
    });
    if (!res.ok) {
      showToast(res.message || 'Gagal memperbarui komitmen.', true);
      return;
    }
    setCommitments((prev) => prev.map((c) => (c.commitment_id === commitmentId ? res.data.commitment : c)));
    showToast('Status komitmen 30 hari diperbarui.');
  };

  const downloadMaterialsHtml = () => {
    const sessions = liveData?.sessions || [];
    const esc = (s: string) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const renderContentHtml = (c: any) => {
      if (!c) return '';
      let out = '';
      if (c.lead) out += `<p style="font-weight:600;color:#244C40;font-size:1.05rem;">${esc(c.lead)}</p>`;
      if (Array.isArray(c.paragraphs)) out += c.paragraphs.map((p: string) => `<p>${esc(p)}</p>`).join('');
      if (Array.isArray(c.highlights)) out += `<ul>${c.highlights.map((h: string) => `<li>${esc(h)}</li>`).join('')}</ul>`;
      if (Array.isArray(c.steps)) {
        out += `<div class="grid">${c.steps
          .map((st: any) => `<div class="step"><strong>${esc(st.title)}</strong><div>${esc(st.text)}</div></div>`)
          .join('')}</div>`;
      }
      if (c.table) {
        out += `<table><thead><tr>${c.table.headers.map((h: string) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${c.table.rows
          .map((r: string[]) => `<tr>${r.map((cell: string) => `<td>${esc(cell)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table>`;
      }
      if (c.callout) {
        out += `<div class="callout"><strong>${esc(c.callout.title || '')}</strong><div>${esc(c.callout.text)}</div></div>`;
      }
      return out;
    };

    const bodyHtml = sessions
      .map(
        (s: any) => `
      <section class="session">
        <h2>Sesi ${s.sessionOrder} — ${esc(s.sessionTitle)} (${s.totalDuration} menit)</h2>
        <p class="desc">${esc(s.description)}</p>
        ${(s.materials || [])
          .map((m: any) => `<div class="mat"><h3>${esc(m.title)}</h3>${renderContentHtml(m.content)}</div>`)
          .join('')}
        ${
          Array.isArray(s.keyTakeaways) && s.keyTakeaways.length
            ? `<div class="takeaway"><strong>Poin Kunci Sesi ${s.sessionOrder}:</strong><ul>${s.keyTakeaways
                .map((k: string) => `<li>${esc(k)}</li>`)
                .join('')}</ul></div>`
            : ''
        }
      </section>`
      )
      .join('');

    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Materi Pelatihan RUANG PM — Yayasan Penabulu</title>
<style>
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#25332D;max-width:900px;margin:0 auto;padding:28px;line-height:1.6}
h1,h2,h3{color:#244C40} .session{border-top:2px solid #397B69;padding-top:18px;margin-top:26px;page-break-inside:avoid}
.mat{background:#f8faf8;border:1px solid #e1e7e2;border-radius:10px;padding:14px 18px;margin:12px 0}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0} .step{background:#fff;border:1px solid #e1e7e2;border-radius:8px;padding:10px}
table{width:100%;border-collapse:collapse;margin:10px 0;font-size:0.92rem} th,td{border:1px solid #d5dfd7;padding:8px;text-align:left;vertical-align:top} th{background:#edf4ef;color:#244C40}
.callout{background:#fcf6e8;border-left:4px solid #D4A052;padding:10px 14px;border-radius:6px;margin-top:10px}
.takeaway{background:#eef6f1;border-left:4px solid #397B69;padding:10px 14px;border-radius:6px;margin-top:12px}
@media print{body{padding:10px}}
</style></head><body>
<h1>RUANG PM — Modul Materi Pelatihan Manajer Proyek</h1>
<p><strong>Yayasan Penabulu</strong> · <em>Dari Menjalankan Kegiatan Menuju Mengelola Proyek.</em></p>
${bodyHtml}
</body></html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Materi_RUANG_PM_Yayasan_Penabulu.html';
    a.click();
    URL.revokeObjectURL(url);
    showToast('File materi berhasil diunduh (dapat dibuka offline atau dicetak menjadi PDF).');
  };

  if (loading) {
    return (
      <div className="container-narrow" style={{ paddingTop: '3rem', textAlign: 'center' }}>
        <p className="muted">Memuat RUANG PM...</p>
      </div>
    );
  }

  // --- JOIN / RESTORE SCREEN ---
  if (!session) {
    return (
      <div className="container-narrow" style={{ paddingTop: '2.25rem' }}>
        <div className="card stack-lg" style={{ padding: '2rem' }}>
          <div className="stack-sm">
            <div className="row-between">
              <span className="badge badge-green">Yayasan Penabulu · Ruang Peserta</span>
              <a href="/fasilitator" className="text-sm" style={{ fontWeight: 600 }}>
                Masuk Fasilitator →
              </a>
            </div>
            <h1 style={{ fontSize: '1.9rem', marginTop: '0.25rem' }}>{APP_CONFIG.APP_NAME}</h1>
            <p style={{ fontSize: '1.12rem', fontWeight: 700, color: 'var(--green-primary)', margin: 0 }}>
              {APP_CONFIG.TAGLINE}
            </p>
            <p className="muted" style={{ margin: 0 }}>
              {APP_CONFIG.SUBTITLE}
            </p>
            <div className="row" style={{ marginTop: '0.35rem' }}>
              <span className="badge badge-gray">6 Jam Efektif · 7 Sesi</span>
              <span className="badge badge-gray">☕ Coffee Break 10 mnt tiap 2 jam</span>
              <span className="badge badge-gray">Fokus Latihan Individu</span>
            </div>
          </div>

          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${authMode === 'join' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('join');
                setAuthError('');
              }}
            >
              Bergabung Baru
            </button>
            <button
              type="button"
              className={`tab-btn ${authMode === 'restore' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('restore');
                setAuthError('');
              }}
            >
              Lanjutkan Sesi (Ganti Perangkat)
            </button>
          </div>

          {authMode === 'join' ? (
            <form onSubmit={handleJoin} className="stack-md">
              <div className="field">
                <label htmlFor="join_code">Kode Pelatihan dari Fasilitator *</label>
                <input
                  id="join_code"
                  className="input"
                  value={batchCodeInput}
                  onChange={(e) => setBatchCodeInput(e.target.value)}
                  placeholder="Contoh: batch_1"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="join_name">Nama Panggilan (Opsional — Identitas tetap memakai kode unik)</label>
                <input
                  id="join_name"
                  className="input"
                  value={displayNameInput}
                  onChange={(e) => setDisplayNameInput(e.target.value)}
                  placeholder="Boleh dikosongkan"
                />
              </div>

              <div className="callout callout-info text-sm">
                <strong>Pemberitahuan Privasi Pembelajaran:</strong>
                <p style={{ margin: '0.35rem 0 0' }}>{APP_CONFIG.PRIVACY_NOTICE}</p>
                <label className="row" style={{ marginTop: '0.6rem', cursor: 'pointer', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    checked={privacyAccepted}
                    onChange={(e) => setPrivacyAccepted(e.target.checked)}
                  />
                  <span>Saya memahami bahwa RUANG PM digunakan untuk pembelajaran, bukan evaluasi kinerja formal.</span>
                </label>
              </div>

              {authError && <div className="callout callout-danger">{authError}</div>}

              <button type="submit" className="btn btn-primary" disabled={authSubmitting}>
                {authSubmitting ? 'Menghubungkan...' : 'Masuk ke Ruang Pelatihan'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRestore} className="stack-md">
              <div className="field">
                <label htmlFor="res_batch">Kode Pelatihan *</label>
                <input
                  id="res_batch"
                  className="input"
                  value={batchCodeInput}
                  onChange={(e) => setBatchCodeInput(e.target.value)}
                  required
                />
              </div>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="res_ptk">Kode Peserta (mis. PM-A1B2) *</label>
                  <input
                    id="res_ptk"
                    className="input"
                    value={restorePtkCode}
                    onChange={(e) => setRestorePtkCode(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="res_pin">PIN Pemulihan (6 karakter) *</label>
                  <input
                    id="res_pin"
                    className="input"
                    value={restorePin}
                    onChange={(e) => setRestorePin(e.target.value)}
                    required
                  />
                </div>
              </div>
              {authError && <div className="callout callout-danger">{authError}</div>}
              <button type="submit" className="btn btn-primary" disabled={authSubmitting}>
                {authSubmitting ? 'Memulihkan...' : 'Pulihkan Sesi & Progres Saya'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const timer = formatTimerRemaining(liveData?.live?.timerEndAt, nowMs);

  return (
    <div>
      <header className="topbar no-print">
        <div className="topbar-inner">
          <div>
            <div className="row" style={{ gap: '0.5rem' }}>
              <span className="brand-title">{APP_CONFIG.APP_NAME}</span>
              {liveData?.batch?.mode === 'demo' && <span className="badge badge-demo">DEMO MODE</span>}
              <span className="row text-sm" style={{ gap: '0.35rem', color: 'rgba(255,255,255,0.85)' }}>
                <span className={`live-dot ${realtimeConnected ? '' : 'live-dot-off'}`} />
                {realtimeConnected ? 'Terhubung Live' : 'Sinkronisasi'}
              </span>
            </div>
            <div className="brand-sub">
              {liveData?.batch?.batchName || session.batchCode} · Kode Anda: <strong>{session.participantCode}</strong>
              {session.recoveryPin ? ` · PIN: ${session.recoveryPin}` : ''}
            </div>
          </div>

          <div className="row" style={{ gap: '0.5rem' }}>
            {liveData?.progress && (
              <span className="badge badge-green">Progres {liveData.progress.overallPercentage}%</span>
            )}
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <div className="tabs no-print" style={{ marginBottom: '1.15rem' }}>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'live' ? 'active' : ''}`}
            onClick={() => setActiveTab('live')}
          >
            ● Latihan Aktif
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'catalog' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('catalog');
              setRevisitExercise(null);
            }}
          >
            Semua Latihan
          </button>
          {liveData?.canDownloadMaterials && (
            <button
              type="button"
              className={`tab-btn ${activeTab === 'materials' ? 'active' : ''}`}
              onClick={() => setActiveTab('materials')}
            >
              ⬇ Unduh Materi
            </button>
          )}
          <button
            type="button"
            className={`tab-btn ${activeTab === 'report' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('report');
              loadReportAndCommitments();
            }}
          >
            Komitmen & Ringkasan
          </button>
        </div>

        {/* TAB 1: LATIHAN AKTIF (FOKUS LIVE) */}
        {activeTab === 'live' && (
          <div className="stack-md">
            {liveData?.live?.activeSlideId === 'graduation' ? (
              <div className="card stack-md" style={{ textAlign: 'center', padding: '3rem 1.5rem', background: '#f2f7f4', borderColor: 'var(--green-primary)' }}>
                <div style={{ fontSize: '3rem' }}>🎓</div>
                <span className="badge badge-green" style={{ alignSelf: 'center' }}>YAYASAN PENABULU · RUANG PM</span>
                <h2 style={{ margin: 0, fontSize: '1.75rem' }}>Selamat! Anda Telah Lulus Project Management Training</h2>
                <p className="muted" style={{ maxWidth: 540, margin: '0 auto' }}>
                  Terima kasih atas partisipasi aktif Anda dalam pelatihan RUANG PM. Simpan ringkasan analisis pribadi, komitmen 30 hari, serta modul materi lengkap Anda di bawah ini.
                </p>
                <div className="row" style={{ justifyContent: 'center', marginTop: '0.5rem' }}>
                  {liveData?.canDownloadMaterials && (
                    <button type="button" className="btn btn-primary" onClick={() => setActiveTab('materials')}>
                      ⬇ Unduh Modul Materi Lengkap
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setActiveTab('report');
                      loadReportAndCommitments();
                    }}
                  >
                    Lihat Komitmen &amp; Ringkasan Pribadi
                  </button>
                </div>
              </div>
            ) : liveData?.live?.activeSlideId?.startsWith('break_') ? (
              <div className="card stack-md" style={{ textAlign: 'center', padding: '3rem 1.5rem', background: '#fcf8ec', borderColor: 'var(--yellow-reflection)' }}>
                <div style={{ fontSize: '2.6rem' }}>☕</div>
                <h2 style={{ margin: 0 }}>Coffee Break — Istirahat 10 Menit</h2>
                {timer && !timer.expired && (
                  <div className="timer-giant" style={{ color: 'var(--green-dark)' }}>
                    {timer.text}
                  </div>
                )}
                <p className="muted" style={{ maxWidth: 520, margin: '0 auto' }}>
                  Silakan menikmati minuman hangat dan beristirahat sejenak. Latihan berikutnya akan otomatis muncul kembali setelah istirahat selesai.
                </p>
              </div>
            ) : (
              <>
                {timer && liveData?.activeExercise?.control?.accessStatus === 'open' && (
                  <div className="callout callout-warning row-between">
                    <strong>
                      {timer.expired
                        ? 'Waktu pengingat selesai — Anda tetap dapat menyelesaikan & mengirim jawaban hingga fasilitator menutup pengisian.'
                        : 'Waktu Pengisian Tersisa:'}
                    </strong>
                    <span style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--green-dark)' }}>
                      {timer.expired ? '00:00' : timer.text}
                    </span>
                  </div>
                )}

                {liveData?.activeExercise ? (
                  <ExerciseForm
                    token={session.token}
                    batchId={session.batchId}
                    exercise={liveData.activeExercise}
                    initialResponse={liveData.activeResponse}
                    initialIdeaWall={liveData.activeIdeaWall}
                    groupInfo={null}
                    onSubmitted={() => fetchLive(session.token)}
                    onToast={showToast}
                  />
                ) : (
                  <div className="card stack-md" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
                    <div style={{ fontSize: '2.2rem' }}>🎯</div>
                    <h2 style={{ margin: 0 }}>Simak Pemaparan Materi di Layar Proyektor</h2>
                    <p className="muted" style={{ maxWidth: 520, margin: '0 auto' }}>
                      Formulir latihan individu akan muncul otomatis di halaman ini seketika saat fasilitator membuka pengisian latihan. Anda tidak perlu me-refresh halaman.
                    </p>
                    <div className="row" style={{ justifyContent: 'center', marginTop: '0.5rem' }}>
                      {liveData?.canDownloadMaterials && (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveTab('materials')}>
                          ⬇ Unduh Modul Materi
                        </button>
                      )}
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTab('catalog')}>
                        Lihat Daftar Latihan
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 2: SEMUA LATIHAN & MATERI */}
        {activeTab === 'catalog' && (
          <div className="stack-md">
            {revisitExercise ? (
              <div className="stack-md">
                <button type="button" className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setRevisitExercise(null)}>
                  ← Kembali ke Daftar Sesi
                </button>
                <ExerciseForm
                  token={session.token}
                  batchId={session.batchId}
                  exercise={revisitExercise}
                  initialResponse={revisitResponse}
                  initialIdeaWall={revisitIdeaWall}
                  groupInfo={liveData?.group}
                  onSubmitted={() => {
                    fetchLive(session.token);
                    openRevisitExercise(revisitExercise.exerciseId);
                  }}
                  onToast={showToast}
                />
              </div>
            ) : (
              (liveData?.sessions || []).map((s: any) => (
                <div key={s.sessionId} className="card stack-sm">
                  <div className="row-between">
                    <div>
                      <span className="badge badge-green">Sesi {s.sessionOrder}</span>{' '}
                      <strong style={{ fontSize: '1.08rem', color: 'var(--green-dark)' }}>{s.sessionTitle}</strong>
                    </div>
                    <span className="muted text-sm">{s.totalDuration} menit</span>
                  </div>
                  <p className="muted text-sm" style={{ margin: 0 }}>{s.description}</p>

                  {s.unlocked && s.materials?.length > 0 && (
                    <details style={{ marginTop: '0.35rem' }}>
                      <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--green-primary)' }}>
                        Baca Materi Sesi {s.sessionOrder} ({s.materials.length} bagian)
                      </summary>
                      <div className="stack-md" style={{ marginTop: '0.75rem' }}>
                        {s.materials.map((m: any) => (
                          <div key={m.materialId} className="card" style={{ background: '#fbfdfb' }}>
                            <h4 style={{ marginBottom: '0.5rem' }}>{m.title}</h4>
                            <MaterialContentView content={m.content} />
                          </div>
                        ))}
                      </div>
                    </details>
                  )}

                  <div className="stack-sm" style={{ marginTop: '0.4rem' }}>
                    {(s.exercises || []).map((ex: any) => (
                      <div key={ex.exerciseId} className="row-between" style={{ padding: '0.5rem 0.7rem', background: '#f7f9f7', borderRadius: 8 }}>
                        <div className="row" style={{ gap: '0.45rem' }}>
                          <span className={`badge ${ex.completed ? 'badge-green' : ex.accessStatus === 'open' ? 'badge-yellow' : 'badge-gray'}`}>
                            {ex.completed ? '✓ Selesai' : ex.accessStatus === 'open' ? 'Terbuka' : ex.accessStatus === 'closed' ? 'Ditutup' : 'Terkunci'}
                          </span>
                          <span style={{ fontWeight: 500 }}>{ex.exerciseTitle}</span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={ex.accessStatus === 'locked' || loadingSub}
                          onClick={() => openRevisitExercise(ex.exerciseId)}
                        >
                          {ex.accessStatus === 'locked' ? 'Belum Dibuka' : 'Buka'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: UNDUH MATERI (HANYA MUNCUL SETELAH SEMUA SESI SELESAI 100%) */}
        {activeTab === 'materials' && (
          !liveData?.canDownloadMaterials ? (
            <div className="card stack-sm" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
              <h2 style={{ margin: 0 }}>Fitur Unduh Materi Belum Terbuka</h2>
              <p className="muted" style={{ maxWidth: 520, margin: '0 auto' }}>
                Seluruh modul materi lengkap akan otomatis tersedia untuk diunduh setelah Anda menyelesaikan seluruh sesi pelatihan (progres saat ini: <strong>{liveData?.progress?.overallPercentage ?? 0}%</strong>).
              </p>
            </div>
          ) : (
            <div className="stack-lg">
              <div className="card row-between no-print" style={{ background: '#f2f7f4', borderColor: 'var(--green-primary)' }}>
                <div>
                  <h2 style={{ margin: 0 }}>Modul Materi Pelatihan RUANG PM</h2>
                  <p className="muted text-sm" style={{ margin: '0.2rem 0 0' }}>
                    Selamat! Anda telah menyelesaikan seluruh sesi. Unduh kumpulan lengkap penjelasan materi dari layar proyektor (non-latihan), termasuk QUILL, TILIK, Matriks Risiko 5×5, dan RACI.
                  </p>
                </div>
                <div className="row" style={{ gap: '0.5rem' }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={downloadMaterialsHtml}>
                    ⬇ Unduh File Materi
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
                    🖨 Cetak / Simpan PDF
                  </button>
                </div>
              </div>

              {(liveData?.sessions || []).map((s: any) => (
                <div key={s.sessionId} className="card stack-md">
                  <div className="row-between">
                    <div>
                      <span className="badge badge-green">Sesi {s.sessionOrder}</span>{' '}
                      <strong style={{ fontSize: '1.12rem', color: 'var(--green-dark)' }}>{s.sessionTitle}</strong>
                    </div>
                    <span className="muted text-sm">{s.totalDuration} menit</span>
                  </div>
                  <p className="muted text-sm" style={{ margin: 0 }}>{s.description}</p>

                  {(s.materials || []).map((m: any) => (
                    <div key={m.materialId} className="card" style={{ background: '#fbfdfb' }}>
                      <h3 style={{ marginBottom: '0.55rem' }}>{m.title}</h3>
                      <MaterialContentView content={m.content} />
                    </div>
                  ))}

                  {Array.isArray(s.keyTakeaways) && s.keyTakeaways.length > 0 && (
                    <div className="callout text-sm">
                      <strong>Poin Kunci Sesi {s.sessionOrder}:</strong>
                      <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
                        {s.keyTakeaways.map((k: string, idx: number) => (
                          <li key={idx}>{k}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        )}

        {/* TAB 4: KOMITMEN 30 HARI & RINGKASAN PEMBELAJARAN PRIBADI */}
        {activeTab === 'report' && (
          <div className="stack-lg">
            <div className="card stack-md no-print">
              <div className="row-between">
                <div>
                  <h2 style={{ margin: 0 }}>Rencana Apa yang Akan Saya Ubah (Komitmen 30 Hari)</h2>
                  <p className="muted text-sm" style={{ margin: 0 }}>
                    Perbarui status pelaksanaan komitmen Anda kapan saja setelah pelatihan selesai.
                  </p>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                  Cetak / Simpan PDF Ringkasan
                </button>
              </div>

              {commitments.length === 0 ? (
                <div className="callout callout-info text-sm">
                  Belum ada komitmen 30 hari yang tersimpan. Lengkapi latihan Komitmen 30 Hari pada Sesi 6.
                </div>
              ) : (
                commitments.map((c) => (
                  <div key={c.commitment_id} className="card stack-sm" style={{ background: '#fafcfa' }}>
                    <div className="row-between">
                      <span className="badge badge-green">{c.commitment_type}</span>
                      <span className="muted text-sm">Tenggat: {c.deadline || '-'}</span>
                    </div>
                    <div style={{ fontWeight: 600 }}>{c.action_description}</div>
                    <div className="text-sm muted">Indikator: {c.success_indicator || '-'}</div>
                    <div className="grid-2" style={{ marginTop: '0.35rem' }}>
                      <select
                        className="select"
                        value={c.implementation_status}
                        onChange={(e) => updateCommitmentFollowUp(c.commitment_id, e.target.value, c.follow_up_note || '')}
                      >
                        <option value="belum_dimulai">Belum dimulai</option>
                        <option value="sedang_dilakukan">Sedang dilakukan</option>
                        <option value="selesai">Selesai</option>
                        <option value="tertunda">Tertunda</option>
                        <option value="tidak_lagi_relevan">Tidak lagi relevan</option>
                      </select>
                      <input
                        className="input"
                        placeholder="Catatan refleksi hasil pelaksanaan..."
                        defaultValue={c.follow_up_note || ''}
                        onBlur={(e) => updateCommitmentFollowUp(c.commitment_id, c.implementation_status, e.target.value)}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            {loadingSub ? (
              <div className="card muted">Memuat ringkasan grafik pribadi...</div>
            ) : reportData ? (
              <div className="card stack-md">
                <div className="row-between">
                  <div>
                    <span className="badge badge-green">RINGKASAN ANALISIS PRIBADI & RENCANA PERUBAHAN — RUANG PM</span>
                    <h2 style={{ marginTop: '0.35rem' }}>{reportData.batch?.batchName}</h2>
                    <div className="muted text-sm">
                      Peserta: <strong>{reportData.participant?.participantCode}</strong> ({reportData.participant?.displayName}) · Dicetak: {reportData.generatedAt}
                    </div>
                  </div>
                </div>

                {/* Hanya tampilkan hasil analisis pribadi yang memiliki visualisasi grafik */}
                {(() => {
                  const CHART_EXERCISES = ['TIME_ALLOCATION', 'CAPACITY_SELF_ASSESSMENT', 'PROJECT_READINESS_CHECK', 'RISK_MATRIX'];
                  const chartItems = (reportData.exercises || []).filter(
                    (e: any) => CHART_EXERCISES.includes(e.exerciseId) && e.completed && e.record?.analysis
                  );
                  if (chartItems.length === 0) {
                    return (
                      <div className="callout callout-info text-sm">
                        Belum ada hasil analisis grafik yang tersimpan. Grafik pribadi akan muncul otomatis setelah Anda mengisi Alokasi Waktu, Peta Kapasitas, Pemeriksaan Instrumen, atau Peta Risiko 5×5.
                      </div>
                    );
                  }
                  return chartItems.map((e: any) => (
                    <div key={e.exerciseId} className="stack-sm">
                      <h3>{e.exerciseTitle}</h3>
                      <IndividualAnalysisView exerciseId={e.exerciseId} analysis={e.record.analysis} />
                    </div>
                  ));
                })()}

                {/* Rencana Apa yang Akan Saya Ubah (Sesi 6) ikut tampil rapi pada ringkasan cetak/PDF */}
                {commitments.length > 0 && (
                  <div className="stack-sm" style={{ marginTop: '0.5rem' }}>
                    <h3>Rencana Apa yang Akan Saya Ubah (Komitmen 30 Hari)</h3>
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Kategori</th>
                            <th>Rencana Tindakan</th>
                            <th>Tenggat</th>
                            <th>Indikator Keberhasilan</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {commitments.map((c) => (
                            <tr key={c.commitment_id}>
                              <td><strong>{c.commitment_type}</strong></td>
                              <td>{c.action_description}</td>
                              <td>{c.deadline || '-'}</td>
                              <td>{c.success_indicator || '-'}</td>
                              <td>{c.implementation_status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}
      </main>

      {toast && <div className={`toast ${toast.isError ? 'toast-error' : ''}`}>{toast.msg}</div>}
    </div>
  );
}

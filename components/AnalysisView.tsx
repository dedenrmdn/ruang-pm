'use client';

import { useState } from 'react';
import {
  DonutChart,
  GroupHealthMatrix,
  HorizontalBarChart,
  RadarChart,
  RiskMatrix5x5,
  StackedThreeBar,
} from './Charts';

function DecisionAggregateNavigator({ scenarioStats }: { scenarioStats: any[] }) {
  const [idx, setIdx] = useState(0);
  if (!scenarioStats.length) return null;
  const sc = scenarioStats[Math.min(idx, scenarioStats.length - 1)];

  return (
    <div className="stack-md">
      <div className="row-between">
        <div className="row" style={{ gap: '0.35rem' }}>
          {scenarioStats.map((s, i) => (
            <button
              key={s.scenarioId}
              type="button"
              className={`btn btn-sm ${i === idx ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setIdx(i)}
            >
              Kasus {i + 1} ({s.completedCount || 0})
            </button>
          ))}
        </div>
        <div className="row" style={{ gap: '0.35rem' }}>
          <button type="button" className="btn btn-secondary btn-sm" disabled={idx <= 0} onClick={() => setIdx((p) => Math.max(0, p - 1))}>
            ← Kasus Sebelumnya
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={idx >= scenarioStats.length - 1}
            onClick={() => setIdx((p) => Math.min(scenarioStats.length - 1, p + 1))}
          >
            Kasus Berikutnya →
          </button>
        </div>
      </div>

      <div className="card stack-md" style={{ borderColor: 'var(--green-primary)', background: '#fbfdfb' }}>
        <div className="row-between">
          <div>
            <span className="badge badge-green">
              Kasus {idx + 1} / {scenarioStats.length} · {sc.category || 'Simulasi Keputusan'}
            </span>
            {sc.isSafeguarding && (
              <span className="badge badge-red" style={{ marginLeft: '0.4rem' }}>
                Kasus Fiktif Safeguarding (Rahasia)
              </span>
            )}
            <h3 style={{ margin: '0.35rem 0 0' }}>{sc.title}</h3>
          </div>
          <span className="badge badge-blue">{sc.completedCount || 0} peserta menjawab</span>
        </div>

        {(sc.context || sc.initialInfo) && (
          <div className="callout callout-info stack-sm">
            <strong>Konteks & Situasi Awal Kasus:</strong>
            {sc.context && <div className="text-sm">{sc.context}</div>}
            {sc.initialInfo && <div style={{ fontWeight: 500 }}>{sc.initialInfo}</div>}
          </div>
        )}

        <div className="stack-sm">
          <strong style={{ color: 'var(--green-dark)' }}>
            Pertanyaan Tahap 1: {sc.stage1Prompt || 'Apa langkah pertama yang diambil Manajer Proyek?'}
          </strong>
          {sc.completedCount > 0 ? (
            <HorizontalBarChart
              items={(sc.stage1Distribution || []).map((d: any) => ({
                label: `${d.choiceId}. ${d.label}`,
                value: d.percentage,
                subtitle: `${d.count} peserta${d.approachTag ? ` · ${d.approachTag}` : ''}`,
              }))}
            />
          ) : (
            <div className="muted text-sm">Belum ada peserta yang menyelesaikan kasus ini.</div>
          )}
        </div>

        {sc.facilitatorNote && (
          <div className="callout callout-warning text-sm">
            <strong>Bahan Diskusi Kelas:</strong> {sc.facilitatorNote}
          </div>
        )}
      </div>
    </div>
  );
}

export function IndividualAnalysisView({
  exerciseId,
  analysis,
}: {
  exerciseId: string;
  analysis: Record<string, any> | null | undefined;
}) {
  if (!analysis || Object.keys(analysis).length === 0) return null;

  return (
    <div className="card stack-md" style={{ borderColor: 'var(--green-primary)', background: '#fbfdfb' }}>
      <div className="row-between">
        <h3 style={{ margin: 0 }}>Hasil Analisis Pribadi Otomatis</h3>
        <span className="badge badge-green">Dihitung Deterministik</span>
      </div>

      {exerciseId === 'TIME_ALLOCATION' && analysis.threeCategories && (
        <div className="stack-md">
          <div className="grid-3">
            <div className="card" style={{ padding: '0.85rem' }}>
              <div className="muted text-sm">Pelaksanaan & Administrasi</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#D4A052' }}>
                {analysis.threeCategories.A.value}%
              </div>
            </div>
            <div className="card" style={{ padding: '0.85rem' }}>
              <div className="muted text-sm">Koordinasi Eksternal</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#789BBF' }}>
                {analysis.threeCategories.B.value}%
              </div>
            </div>
            <div className="card" style={{ padding: '0.85rem' }}>
              <div className="muted text-sm">Fungsi Manajerial Lainnya</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#397B69' }}>
                {analysis.threeCategories.C.value}%
              </div>
            </div>
          </div>

          <DonutChart
            centerValue="100%"
            centerLabel="Alokasi Waktu"
            segments={[
              { label: 'Pelaksanaan & Administrasi', value: analysis.threeCategories.A.value, color: '#D4A052' },
              { label: 'Koordinasi Eksternal', value: analysis.threeCategories.B.value, color: '#789BBF' },
              { label: 'Fungsi Manajerial Lainnya', value: analysis.threeCategories.C.value, color: '#397B69' },
            ]}
          />

          <StackedThreeBar
            segments={[
              { label: 'Pelaksanaan & Admin', value: analysis.threeCategories.A.value, color: '#D4A052' },
              { label: 'Koordinasi', value: analysis.threeCategories.B.value, color: '#789BBF' },
              { label: 'Manajerial', value: analysis.threeCategories.C.value, color: '#397B69' },
            ]}
          />

          {Array.isArray(analysis.categories) && (
            <HorizontalBarChart
              items={analysis.categories.map((c: any) => ({
                label: c.label,
                value: c.value,
                color: c.group === 'A' ? '#D4A052' : c.group === 'B' ? '#789BBF' : '#397B69',
              }))}
            />
          )}

          {analysis.externalCoordinationNote && (
            <div className="callout callout-info text-sm">{analysis.externalCoordinationNote}</div>
          )}
        </div>
      )}

      {exerciseId === 'CAPACITY_SELF_ASSESSMENT' && Array.isArray(analysis.dimensions) && (
        <div className="stack-md">
          <div className="row">
            <span className="badge badge-green">Rata-rata: {analysis.average} / 5</span>
            {analysis.highestDimensions?.length > 0 && (
              <span className="badge badge-blue">
                Tertinggi: {analysis.highestDimensions.map((d: any) => d.label).join(', ')}
              </span>
            )}
          </div>
          <RadarChart axes={analysis.dimensions.map((d: any) => ({ label: d.label, value: d.score }))} maxValue={5} />
        </div>
      )}

      {exerciseId === 'RESULTS_CHAIN_CLASSIFICATION' && Array.isArray(analysis.items) && (
        <div className="stack-md">
          <div className="row">
            <span className="badge badge-green">
              Ketepatan Anda: {analysis.correctCount} / {analysis.totalItems} tepat ({analysis.accuracyPct}%)
            </span>
          </div>
          {(['case_1', 'case_2'] as const).map((cid) => {
            const caseItems = analysis.items.filter((it: any) => it.caseId === cid);
            if (!caseItems.length) return null;
            return (
              <div key={cid} className="stack-sm">
                <strong style={{ color: 'var(--green-dark)' }}>{caseItems[0].caseTitle}</strong>
                {caseItems.map((it: any) => (
                  <div
                    key={it.id}
                    className="card stack-sm"
                    style={{
                      padding: '0.8rem 1rem',
                      borderLeft: `4px solid ${it.isCorrect ? '#397B69' : '#D4A052'}`,
                      background: it.isCorrect ? '#f3faf6' : '#fffaf0',
                    }}
                  >
                    <div className="row-between">
                      <span style={{ fontWeight: 600 }}>{it.title}</span>
                      <span className={`badge ${it.isCorrect ? 'badge-green' : 'badge-yellow'}`}>
                        {it.isCorrect ? '✓ Tepat' : '✗ Perlu Ditinjau'}
                      </span>
                    </div>
                    <div className="text-sm">
                      Pilihan Anda: <strong>{it.chosen || '-'}</strong>
                      {!it.isCorrect && (
                        <>
                          {' '}· Jawaban Tepat: <strong style={{ color: 'var(--green-dark)' }}>{it.correctAnswer}</strong>
                        </>
                      )}
                    </div>
                    {it.explanation && <div className="muted text-sm">{it.explanation}</div>}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {exerciseId === 'PROJECT_READINESS_CHECK' && (
        <div className="stack-md">
          <div className="row-between">
            <div>
              <div className="muted text-sm">Skor Kelengkapan Instrumen (indikator N/A dikeluarkan dari penyebut)</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--green-dark)' }}>
                {analysis.calculable ? `${analysis.overallPercentage}%` : 'Tidak dapat dihitung (seluruh indikator N/A)'}
              </div>
            </div>
            <span className="badge badge-gray">
              {analysis.totalRelevant} indikator relevan · {analysis.totalNotApplicable} N/A
            </span>
          </div>

          {Array.isArray(analysis.dimensionScores) && analysis.calculable && (
            <RadarChart
              axes={analysis.dimensionScores
                .filter((d: any) => d.percentage !== null)
                .map((d: any) => ({ label: d.label, value: d.percentage }))}
              maxValue={100}
            />
          )}

          <div className="grid-3">
            <div className="card" style={{ padding: '0.85rem', background: '#fdf5f5' }}>
              <strong style={{ color: '#8c2323' }}>Belum Tersedia ({analysis.notAvailable?.length || 0})</strong>
              <ul className="text-sm" style={{ paddingLeft: '1.1rem', margin: '0.4rem 0 0' }}>
                {(analysis.notAvailable || []).map((x: any, i: number) => (
                  <li key={i}>{typeof x === 'string' ? x : x.label}</li>
                ))}
              </ul>
            </div>
            <div className="card" style={{ padding: '0.85rem', background: '#fcf8ec' }}>
              <strong style={{ color: '#7a5417' }}>Belum Konsisten ({analysis.inconsistent?.length || 0})</strong>
              <ul className="text-sm" style={{ paddingLeft: '1.1rem', margin: '0.4rem 0 0' }}>
                {(analysis.inconsistent || []).map((x: any, i: number) => (
                  <li key={i}>{typeof x === 'string' ? x : x.label}</li>
                ))}
              </ul>
            </div>
            <div className="card" style={{ padding: '0.85rem', background: '#f2f8f4' }}>
              <strong style={{ color: '#244C40' }}>Sudah Baik ({analysis.wellUsed?.length || 0})</strong>
              <ul className="text-sm" style={{ paddingLeft: '1.1rem', margin: '0.4rem 0 0' }}>
                {(analysis.wellUsed || []).map((x: any, i: number) => (
                  <li key={i}>{typeof x === 'string' ? x : x.label}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {exerciseId === 'RISK_MATRIX' && Array.isArray(analysis.risks) && (
        <div className="stack-md">
          {analysis.risks.map((r: any, idx: number) => (
            <div key={idx} className="card stack-sm">
              <div className="row-between">
                <strong>
                  Risiko #{idx + 1}: {r.description}
                </strong>
                <span className={`badge ${r.increasedWarning ? 'badge-red' : 'badge-green'}`}>
                  Skor {r.scoreBefore} ({r.categoryBefore?.label}) → {r.scoreAfter} ({r.categoryAfter?.label})
                </span>
              </div>
              {r.increasedWarning && (
                <div className="callout callout-warning text-sm">
                  {r.increaseWarningMessage || 'Perhatian: Skor risiko setelah mitigasi meningkat. Pastikan penjelasan alasan telah dicatat.'}
                </div>
              )}
              <RiskMatrix5x5
                likelihoodBefore={r.probBefore}
                impactBefore={r.impactBefore}
                likelihoodAfter={r.probAfter}
                impactAfter={r.impactAfter}
              />
            </div>
          ))}
        </div>
      )}

      {exerciseId === 'DECISION_SIMULATOR' && Array.isArray(analysis.completedScenarios) && (
        <div className="stack-sm">
          {analysis.completedScenarios.map((sc: any, i: number) => (
            <div key={i} className="callout callout-info text-sm">
              <strong>{sc.title}</strong>
              <div>Tahap 1: {sc.stage1ChoiceLabel}</div>
              <div>Tahap 2: {sc.stage2ChoiceLabel}</div>
            </div>
          ))}
        </div>
      )}

      {exerciseId === 'ORGANISATIONAL_ROLE_MATRIX' && Array.isArray(analysis.details) && (
        <div className="stack-sm">
          <div className="row">
            <span className="badge badge-green">{analysis.clearCount} RACI Jelas</span>
            {analysis.unclearCount > 0 && <span className="badge badge-yellow">{analysis.unclearCount} Perlu Klarifikasi</span>}
            {analysis.overlapWarnCount > 0 && <span className="badge badge-red">{analysis.overlapWarnCount} Tumpang Tindih C &amp; I</span>}
          </div>
          {analysis.details.map((d: any) => (
            <div
              key={d.id}
              className="card stack-sm"
              style={{
                padding: '0.75rem 1rem',
                borderLeft: `4px solid ${d.isUnclear || d.hasOverlapCI ? '#D4A052' : '#397B69'}`,
              }}
            >
              <div className="row-between">
                <strong>{d.title}</strong>
                <span className={`badge ${d.isUnclear || d.hasOverlapCI ? 'badge-yellow' : 'badge-green'}`}>
                  {d.isUnclear ? 'Perlu Klarifikasi' : d.hasOverlapCI ? 'Cek C & I' : '✓ Struktur Jelas'}
                </span>
              </div>
              <div className="text-sm">
                <strong>R:</strong> {d.r || '-'} · <strong>A:</strong> {d.a || '-'} · <strong>C:</strong> {d.cCount} pihak · <strong>I:</strong> {d.iCount} pihak
              </div>
              <div className="muted text-sm">{d.note}</div>
            </div>
          ))}
        </div>
      )}

      {analysis.narrative && <div className="callout">{analysis.narrative}</div>}

      {Array.isArray(analysis.reflectionQuestions) && analysis.reflectionQuestions.length > 0 && (
        <div>
          <strong style={{ color: 'var(--green-dark)' }}>Pertanyaan Refleksi Pribadi:</strong>
          <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.25rem' }}>
            {analysis.reflectionQuestions.map((q: string, idx: number) => (
              <li key={idx}>{q}</li>
            ))}
          </ul>
        </div>
      )}

      {analysis.limitation && <div className="muted text-sm">Catatan interpretasi: {analysis.limitation}</div>}
    </div>
  );
}

export function AggregateAnalysisView({
  exerciseId,
  aggregate,
  facilitatorDiscussion,
  compact = false,
}: {
  exerciseId: string;
  aggregate: Record<string, any> | null | undefined;
  facilitatorDiscussion?: string[] | null;
  compact?: boolean;
}) {
  if (!aggregate) {
    return (
      <div className="callout callout-info">
        Menunggu jawaban peserta...
      </div>
    );
  }

  if (aggregate.validCount === 0) {
    return (
      <div className="callout callout-info">
        <strong>Menunggu jawaban peserta...</strong> Belum ada jawaban terkirim untuk latihan ini.
      </div>
    );
  }

  if (aggregate.hasEnoughData === false) {
    return (
      <div className="callout callout-warning">
        Menunggu minimal {aggregate.minResponses} jawaban peserta untuk menampilkan statistik agregat (saat ini: {aggregate.validCount}).
      </div>
    );
  }

  return (
    <div className="stack-md">
      <div className="row-between">
        <span className="badge badge-green">Berdasarkan {aggregate.validCount} jawaban valid unik</span>
        {aggregate.roundingNote && <span className="muted text-sm">{aggregate.roundingNote}</span>}
      </div>

      {exerciseId === 'TIME_ALLOCATION' && aggregate.threeCategories && (
        <div className="stack-md">
          <div className="grid-3">
            <div className="card" style={{ padding: '0.9rem' }}>
              <div className="muted text-sm">Pelaksanaan & Administrasi</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#D4A052' }}>
                {aggregate.threeCategories.A.mean}%
              </div>
              <div className="muted text-sm">
                Median: {aggregate.threeCategories.A.median}%
                {aggregate.threeCategories.A.min !== null ? ` · Rentang ${aggregate.threeCategories.A.min}–${aggregate.threeCategories.A.max}%` : ''}
              </div>
            </div>
            <div className="card" style={{ padding: '0.9rem' }}>
              <div className="muted text-sm">Koordinasi Eksternal</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#789BBF' }}>
                {aggregate.threeCategories.B.mean}%
              </div>
              <div className="muted text-sm">
                Median: {aggregate.threeCategories.B.median}%
                {aggregate.threeCategories.B.min !== null ? ` · Rentang ${aggregate.threeCategories.B.min}–${aggregate.threeCategories.B.max}%` : ''}
              </div>
            </div>
            <div className="card" style={{ padding: '0.9rem' }}>
              <div className="muted text-sm">Fungsi Manajerial Lainnya</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#397B69' }}>
                {aggregate.threeCategories.C.mean}%
              </div>
              <div className="muted text-sm">
                Median: {aggregate.threeCategories.C.median}%
                {aggregate.threeCategories.C.min !== null ? ` · Rentang ${aggregate.threeCategories.C.min}–${aggregate.threeCategories.C.max}%` : ''}
              </div>
            </div>
          </div>

          <div className="grid-2">
            <DonutChart
              centerValue={`${aggregate.validCount}`}
              centerLabel="Peserta"
              segments={[
                { label: 'Pelaksanaan & Administrasi', value: aggregate.threeCategories.A.mean, color: '#D4A052' },
                { label: 'Koordinasi Eksternal', value: aggregate.threeCategories.B.mean, color: '#789BBF' },
                { label: 'Fungsi Manajerial Lainnya', value: aggregate.threeCategories.C.mean, color: '#397B69' },
              ]}
            />
            {Array.isArray(aggregate.categoryStats) && (
              <HorizontalBarChart
                items={aggregate.categoryStats.map((c: any) => ({
                  label: c.label,
                  value: c.mean,
                  subtitle: `median ${c.median}%`,
                  color: c.group === 'A' ? '#D4A052' : c.group === 'B' ? '#789BBF' : '#397B69',
                }))}
              />
            )}
          </div>
        </div>
      )}

      {exerciseId === 'CAPACITY_SELF_ASSESSMENT' && Array.isArray(aggregate.dimensionStats) && (
        <div className="grid-2">
          <RadarChart
            axes={aggregate.dimensionStats.map((d: any) => ({ label: d.label, value: d.mean }))}
            maxValue={5}
            size={320}
          />
          <HorizontalBarChart
            maxValue={5}
            unit="/5"
            items={aggregate.dimensionStats.map((d: any) => ({
              label: d.label,
              value: d.mean,
              subtitle: `median ${d.median}`,
            }))}
          />
        </div>
      )}

      {exerciseId === 'LEARNING_EXPECTATIONS' && Array.isArray(aggregate.categories) && (
        <HorizontalBarChart
          items={aggregate.categories.map((c: any) => ({
            label: c.label,
            value: c.percentage,
            subtitle: `${c.count} peserta`,
          }))}
        />
      )}

      {exerciseId === 'PM_ROLE_CLASSIFICATION' && Array.isArray(aggregate.situationStats) && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Situasi</th>
                <th>Pilihan Terbanyak Kelas</th>
                <th>Kerjakan Sendiri (PM)</th>
                <th>Pendekatan Disarankan & Catatan</th>
              </tr>
            </thead>
            <tbody>
              {aggregate.situationStats.map((s: any) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 600 }}>{s.title}</td>
                  <td>
                    <span className="badge badge-blue">{s.topChoice || '-'}</span>
                  </td>
                  <td>{s.doDirectPct}%</td>
                  <td className="text-sm">
                    <strong>{s.recommendedApproach}</strong> — {s.explanation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {exerciseId === 'PM_DEPENDENCY_REFLECTION' && Array.isArray(aggregate.distribution || aggregate.options) && (
        <HorizontalBarChart
          items={(aggregate.distribution || aggregate.options).map((d: any) => ({
            label: d.label,
            value: d.percentage,
            subtitle: `${d.count} peserta`,
          }))}
        />
      )}

      {exerciseId === 'RESULTS_CHAIN_CLASSIFICATION' && Array.isArray(aggregate.itemStats) && (
        <div className="stack-md">
          <div className="row">
            <span className="badge badge-green">Rata-rata Ketepatan Kelas: {aggregate.averageAccuracyPct}%</span>
          </div>
          {(['case_1', 'case_2'] as const).map((cid) => {
            const rows = aggregate.itemStats.filter((x: any) => x.caseId === cid);
            if (!rows.length) return null;
            return (
              <div key={cid} className="stack-sm">
                <strong style={{ color: 'var(--green-dark)' }}>{rows[0].caseTitle}</strong>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Pernyataan</th>
                        <th>Jawaban Tepat</th>
                        <th>Ketepatan Kelas</th>
                        <th>Pilihan Terbanyak & Penjelasan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((it: any) => (
                        <tr key={it.id}>
                          <td style={{ fontWeight: 600 }}>{it.title}</td>
                          <td>
                            <span className="badge badge-green">{it.correctAnswer}</span>
                          </td>
                          <td>
                            <strong>{it.correctPct}%</strong> ({it.correctCount}/{aggregate.validCount})
                          </td>
                          <td className="text-sm">
                            <div>Terbanyak: <strong>{it.topChoice || '-'}</strong></div>
                            <div className="muted">{it.explanation}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {exerciseId === 'PROJECT_READINESS_CHECK' && (
        <div className="stack-md">
          <div className="row">
            <span className="badge badge-green">Rata-rata Kelengkapan: {aggregate.averageOverallScore}%</span>
          </div>
          {Array.isArray(aggregate.dimensionAverages) && (
            <HorizontalBarChart
              items={aggregate.dimensionAverages.map((d: any) => ({
                label: d.label,
                value: d.averageScore ?? 0,
              }))}
            />
          )}
          <div className="grid-2">
            <div className="card" style={{ padding: '0.85rem' }}>
              <strong>Paling Sering Belum Tersedia</strong>
              <ul className="text-sm" style={{ paddingLeft: '1.1rem', margin: '0.4rem 0 0' }}>
                {(aggregate.mostMissing || []).map((m: any) => (
                  <li key={m.id}>
                    {m.label} ({m.missingCount} proyek)
                  </li>
                ))}
              </ul>
            </div>
            <div className="card" style={{ padding: '0.85rem' }}>
              <strong>Tersedia tetapi Belum Konsisten</strong>
              <ul className="text-sm" style={{ paddingLeft: '1.1rem', margin: '0.4rem 0 0' }}>
                {(aggregate.mostInconsistent || []).map((m: any) => (
                  <li key={m.id}>
                    {m.label} ({m.inconsistentCount} proyek)
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {exerciseId === 'MINIMUM_PROJECT_STANDARD' && Array.isArray(aggregate.entries) && (
        <div className="stack-md">
          {Array.isArray(aggregate.fieldSummaries) && aggregate.fieldSummaries.length > 0 && (
            <div className="grid-2">
              {aggregate.fieldSummaries.map((fs: any) => (
                <div key={fs.id} className="card stack-sm" style={{ padding: '0.85rem 1rem' }}>
                  <strong className="text-sm" style={{ color: 'var(--green-dark)' }}>{fs.label}</strong>
                  {fs.topOptions?.length > 0 && (
                    <HorizontalBarChart
                      items={fs.topOptions.slice(0, 4).map((o: any) => ({
                        label: o.label,
                        value: o.percentage,
                        subtitle: `${o.count} peserta`,
                      }))}
                    />
                  )}
                  {fs.others?.length > 0 && (
                    <div className="text-sm" style={{ marginTop: '0.25rem' }}>
                      <strong>Usulan Lainnya:</strong> {fs.others.join(' · ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Responden (Anonim)</th>
                  <th>Standar Minimum</th>
                  <th>Disesuaikan Skala</th>
                  <th>Perlu Dikembangkan Organisasi</th>
                  <th>Dukungan Unit Lain</th>
                </tr>
              </thead>
              <tbody>
                {aggregate.entries.map((g: any, idx: number) => {
                  const renderCell = (cell: any) => {
                    if (!cell) return '-';
                    if (typeof cell === 'string') return cell;
                    const sel: string[] = Array.isArray(cell.selected) ? cell.selected : [];
                    const oth: string = cell.other || '';
                    return (
                      <div className="stack-sm" style={{ gap: '0.25rem' }}>
                        {sel.length > 0 && (
                          <ul style={{ margin: 0, paddingLeft: '1rem' }} className="text-sm">
                            {sel.map((s, si) => (
                              <li key={si}>{s}</li>
                            ))}
                          </ul>
                        )}
                        {oth && (
                          <div className="text-sm" style={{ color: 'var(--green-dark)', fontWeight: 600 }}>
                            + Lainnya: {oth}
                          </div>
                        )}
                        {sel.length === 0 && !oth && '-'}
                      </div>
                    );
                  };
                  return (
                    <tr key={idx}>
                      <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{g.respondentLabel}</td>
                      <td>{renderCell(g.answers?.minimum_standard)}</td>
                      <td>{renderCell(g.answers?.scalable_instruments)}</td>
                      <td>{renderCell(g.answers?.org_to_develop)}</td>
                      <td>{renderCell(g.answers?.unit_support_needed)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {exerciseId === 'PROJECT_HEALTH_SIMULATOR' && Array.isArray(aggregate.matrix) && (
        <GroupHealthMatrix matrix={aggregate.matrix} groups={aggregate.groups || []} />
      )}

      {exerciseId === 'CORRECTIVE_ACTION_PLAN' && Array.isArray(aggregate.plans) && (
        <div className="stack-sm">
          {aggregate.plans.map((gp: any, idx: number) => (
            <div key={idx} className="card" style={{ padding: '0.9rem' }}>
              <strong>{gp.respondentLabel} — Tindakan Korektif Prioritas</strong>
              <ul className="text-sm" style={{ paddingLeft: '1.2rem', margin: '0.4rem 0 0' }}>
                {(gp.priorityRows || []).map((r: any, rIdx: number) => (
                  <li key={rIdx}>
                    <strong>{r.action}</strong> (Persoalan: {r.issue} · Akar: {r.rootCause} · PIC: {r.owner} · Tenggat: {r.deadline})
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {exerciseId === 'DECISION_SIMULATOR' && Array.isArray(aggregate.scenarioStats) && (
        <DecisionAggregateNavigator scenarioStats={aggregate.scenarioStats} />
      )}

      {exerciseId === 'RISK_MATRIX' && (
        <div className="grid-3">
          <div className="card" style={{ padding: '0.85rem' }}>
            <div className="muted text-sm">Total Risiko Dipetakan</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--green-dark)' }}>{aggregate.totalRisksMapped}</div>
          </div>
          <div className="card" style={{ padding: '0.85rem' }}>
            <div className="muted text-sm">Rata-rata Skor Awal</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#C94B4B' }}>{aggregate.averageScoreBefore}</div>
          </div>
          <div className="card" style={{ padding: '0.85rem' }}>
            <div className="muted text-sm">Rata-rata Setelah Mitigasi</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#397B69' }}>{aggregate.averageScoreAfter}</div>
          </div>
        </div>
      )}

      {exerciseId === 'ORGANISATIONAL_ROLE_MATRIX' && Array.isArray(aggregate.situationStats) && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Situasi Organisasi</th>
                <th>R (Responsible / Pelaksana) Terbanyak</th>
                <th>A (Accountable / Keputusan) Terbanyak</th>
                <th>% A &ldquo;Belum Jelas&rdquo;</th>
              </tr>
            </thead>
            <tbody>
              {aggregate.situationStats.map((s: any) => {
                const fmtParty = (p: any) =>
                  !p || !p.validCount
                    ? '-'
                    : p.hasTie
                      ? `Seri: ${p.tiedParties.join(' / ')}`
                      : `${p.dominantParty} (${p.agreementRate}%)`;
                return (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 600 }}>{s.title}</td>
                    <td>{fmtParty(s.responsible)}</td>
                    <td>{fmtParty(s.accountable || s.current)}</td>
                    <td>{s.unclearPct ?? 0}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {exerciseId === 'ACTION_COMMITMENT' && (
        <div className="stack-md">
          {Array.isArray(aggregate.anonymousRows) && aggregate.anonymousRows.length > 0 && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Peserta (Anonim)</th>
                    <th>HENTIKAN</th>
                    <th>PERBAIKI</th>
                    <th>MULAI</th>
                    <th>DUKUNGAN DIBUTUHKAN</th>
                  </tr>
                </thead>
                <tbody>
                  {aggregate.anonymousRows.map((row: any, idx: number) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{row.respondentLabel}</td>
                      <td>{row.HENTIKAN}</td>
                      <td>{row.PERBAIKI}</td>
                      <td>{row.MULAI}</td>
                      <td>{row.DUKUNGAN}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {Array.isArray(aggregate.typeCounts) && (
            <HorizontalBarChart
              items={aggregate.typeCounts.map((t: any) => ({
                label: `Komitmen ${t.label}`,
                value: t.percentage,
                subtitle: `${t.count} peserta`,
              }))}
            />
          )}
        </div>
      )}

      {exerciseId === 'ORGANISATIONAL_IDEA_WALL' && aggregate.ideaWall && (
        <div className="stack-md">
          <div className="row">
            <span className="badge badge-green">Ruang Aman & Anonim · {aggregate.ideaWall.totalApproved} Gagasan Masuk</span>
            <span className="badge badge-blue">{aggregate.ideaWall.voterCount} Pemilih</span>
          </div>
          {Array.isArray(aggregate.ideaWall.approvedIdeas) && aggregate.ideaWall.approvedIdeas.length > 0 && (
            <div className="stack-sm">
              <strong>Dinding Gagasan Anonim (Diurutkan Berdasarkan Suara):</strong>
              {aggregate.ideaWall.approvedIdeas.map((idea: any, i: number) => (
                <div key={idea.ideaId} className="card row-between" style={{ padding: '0.75rem 1rem' }}>
                  <div>
                    <span className="badge badge-gray" style={{ marginRight: '0.45rem' }}>
                      #{i + 1} · {idea.category}
                    </span>
                    <span>{idea.ideaText}</span>
                  </div>
                  <strong style={{ color: 'var(--green-dark)', whiteSpace: 'nowrap' }}>{idea.voteCount} suara</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {exerciseId === 'TRAINING_EVALUATION' && Array.isArray(aggregate.scoresSummary) && (
        <HorizontalBarChart
          maxValue={5}
          unit="/5"
          items={aggregate.scoresSummary.map((s: any) => ({
            label: s.label,
            value: s.mean,
            subtitle: `median ${s.median}`,
          }))}
        />
      )}

      {aggregate.narrative && <div className="callout">{aggregate.narrative}</div>}

      {!compact && Array.isArray(facilitatorDiscussion) && facilitatorDiscussion.length > 0 && (
        <div className="callout callout-warning stack-sm">
          <strong>Pokok Pembahasan Fasilitator</strong>
          <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
            {facilitatorDiscussion.map((pt, idx) => (
              <li key={idx}>{pt}</li>
            ))}
          </ul>
        </div>
      )}

      {aggregate.limitation && <div className="muted text-sm">{aggregate.limitation}</div>}
    </div>
  );
}

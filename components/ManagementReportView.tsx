'use client';

import { DonutChart, HorizontalBarChart, RadarChart } from './Charts';

function ChapterCard({
  num,
  title,
  subtitle,
  objective,
  children,
}: {
  num: string;
  title: string;
  subtitle: string;
  objective: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card stack-md" style={{ borderTop: '3px solid var(--green-dark)' }}>
      <div className="row" style={{ gap: '0.75rem', alignItems: 'flex-start' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 32,
            height: 32,
            borderRadius: 8,
            background: 'var(--green-dark)',
            color: '#fff',
            fontWeight: 800,
            fontSize: '0.95rem',
            flexShrink: 0,
          }}
        >
          {num}
        </span>
        <div>
          <h3 style={{ margin: 0, color: 'var(--green-dark)', fontSize: '1.12rem' }}>{title}</h3>
          <div className="text-sm muted">{subtitle}</div>
        </div>
      </div>

      <div className="callout callout-info text-sm" style={{ margin: 0 }}>
        <strong>Objektif:</strong> {objective}
      </div>

      {children}
    </div>
  );
}

function HighlightBox({ items, tone = 'success' }: { items: string[]; tone?: 'success' | 'info' | 'warning' }) {
  if (!items || !items.length) return null;
  const cls = tone === 'warning' ? 'callout-warning' : tone === 'info' ? 'callout-info' : 'callout-success';
  return (
    <div className={`callout ${cls} text-sm`} style={{ margin: 0 }}>
      <strong>Sorotan Utama &amp; Pola Temuan:</strong>
      <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.15rem' }}>
        {items.map((item, i) => (
          <li key={i} style={{ marginBottom: '0.2rem' }}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ManagementReportView({ orgReport }: { orgReport: any }) {
  const overview = orgReport?.overview || {};
  const m = orgReport?.managementReport || {};

  const t = m.timeAllocation || {};
  const cap = m.capacityMap || {};
  const exp = m.learningExpectations || {};
  const rcRole = m.roleClassification || {};
  const dep = m.dependencyReflection || {};
  const rch = m.resultsChain || {};
  const ms = m.minimumStandard || {};
  const raci = m.raciMatrix || {};
  const iw = m.ideaWallReport || {};
  const cm = m.actionCommitments || {};
  const ev = m.trainingEvaluation || {};

  return (
    <div className="stack-md">
      {/* 1, 2, 3: KPI RINGKAS PEMBUKA */}
      <div className="grid-3">
        <div className="card" style={{ padding: '0.9rem', borderTop: '3px solid var(--green-dark)' }}>
          <div className="muted text-sm">1. Peserta Aktif</div>
          <strong style={{ fontSize: '1.75rem', color: 'var(--green-dark)' }}>{overview.participantCount ?? 0}</strong>
        </div>
        <div className="card" style={{ padding: '0.9rem', borderTop: '3px solid var(--green-primary)' }}>
          <div className="muted text-sm">2. Total Isian Latihan Terkirim</div>
          <strong style={{ fontSize: '1.75rem', color: 'var(--green-dark)' }}>{overview.totalSubmittedResponses ?? 0}</strong>
        </div>
        <div className="card" style={{ padding: '0.9rem', borderTop: '3px solid var(--yellow-reflection)' }}>
          <div className="muted text-sm">3. Gagasan Perbaikan Masuk</div>
          <strong style={{ fontSize: '1.75rem', color: 'var(--green-dark)' }}>{overview.approvedIdeasCount ?? 0}</strong>
        </div>
      </div>

      <div className="callout callout-warning text-sm" style={{ margin: 0 }}>
        {orgReport.disclaimer}
      </div>

      {/* BAB 1: KE MANA WAKTU SAYA PERGI */}
      <ChapterCard
        num="01"
        title="Ke Mana Waktu Saya Pergi?"
        subtitle={`Sesi 0 · Pemetaan Alokasi Waktu Bulanan Manajer Proyek (${t.validCount ?? 0} responden)`}
        objective={t.objective || ''}
      >
        {t.validCount > 0 ? (
          <>
            <div className="grid-2">
              <div className="card stack-sm" style={{ background: '#fbfcfb' }}>
                <strong>Proporsi 3 Kategori Fungsi Utama</strong>
                <DonutChart
                  size={185}
                  centerValue="100%"
                  centerLabel="Waktu Kerja"
                  segments={[
                    { label: 'Pelaksanaan & Administrasi (A)', value: t.threeCategories?.A?.mean ?? 0, color: '#C94B4B' },
                    { label: 'Koordinasi Eksternal (B)', value: t.threeCategories?.B?.mean ?? 0, color: '#789BBF' },
                    { label: 'Fungsi Manajerial Inti (C)', value: t.threeCategories?.C?.mean ?? 0, color: '#397B69' },
                  ]}
                />
              </div>
              <div className="card stack-sm" style={{ background: '#fbfcfb' }}>
                <strong>Rata-Rata Alokasi pada 7 Aktivitas (%)</strong>
                <HorizontalBarChart
                  maxValue={50}
                  unit="%"
                  items={(t.categoryStats || []).map((c: any) => ({
                    label: c.label,
                    value: Number(c.mean || 0),
                    color: c.group === 'A' ? '#C94B4B' : c.group === 'B' ? '#789BBF' : '#397B69',
                  }))}
                />
              </div>
            </div>
            <HighlightBox items={t.highlights || []} tone="success" />
            {t.implication && (
              <div className="callout callout-info text-sm" style={{ margin: 0 }}>
                <strong>Implikasi untuk Manajemen:</strong> {t.implication}
              </div>
            )}
          </>
        ) : (
          <p className="muted">Belum ada data terkirim.</p>
        )}
      </ChapterCard>

      {/* BAB 2: PETA KAPASITAS (RADAR) */}
      <ChapterCard
        num="02"
        title="Peta Kapasitas Manajer Proyek"
        subtitle={`Sesi 0 · Persepsi Kapasitas Mandiri 8 Dimensi Skala 1–5 (${cap.validCount ?? 0} responden)`}
        objective={cap.objective || ''}
      >
        {cap.validCount > 0 ? (
          <>
            <div className="grid-2" style={{ alignItems: 'center' }}>
              <div className="card" style={{ display: 'flex', justifyContent: 'center', background: '#fbfcfb' }}>
                <RadarChart
                  size={330}
                  maxValue={5}
                  axes={(cap.dimensions || []).map((d: any) => ({ label: d.label, value: Number(d.mean || 0) }))}
                />
              </div>
              <div className="stack-sm">
                <div className="card" style={{ padding: '0.85rem' }}>
                  <div className="muted text-sm">Rata-Rata Keseluruhan</div>
                  <strong style={{ fontSize: '1.5rem', color: 'var(--green-dark)' }}>{cap.overallAverage} / 5,00</strong>
                </div>
                <div className="callout callout-warning text-sm" style={{ margin: 0 }}>
                  <strong>Area Paling Membutuhkan Penguatan:</strong>
                  <ul style={{ margin: '0.3rem 0 0', paddingLeft: '1.1rem' }}>
                    {(cap.priorityGrowthAreas || []).map((d: any) => (
                      <li key={d.id}>
                        <strong>{d.label}</strong> — rata-rata <strong>{d.mean}/5</strong>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="callout callout-success text-sm" style={{ margin: 0 }}>
                  <strong>Area dengan Keyakinan Terkuat:</strong>
                  <ul style={{ margin: '0.3rem 0 0', paddingLeft: '1.1rem' }}>
                    {(cap.strongestAreas || []).map((d: any) => (
                      <li key={d.id}>
                        <strong>{d.label}</strong> — rata-rata <strong>{d.mean}/5</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            {cap.implication && (
              <div className="callout callout-info text-sm" style={{ margin: 0 }}>
                <strong>Rekomendasi Penguatan Kapasitas:</strong> {cap.implication}
              </div>
            )}
          </>
        ) : (
          <p className="muted">Belum ada data terkirim.</p>
        )}
      </ChapterCard>

      {/* BAB 3: SURVEI TANTANGAN DAN HARAPAN (DETAIL ANONIM) */}
      <ChapterCard
        num="03"
        title="Survei Tantangan dan Harapan Manajer Proyek"
        subtitle={`Sesi 0 · Distribusi Kategori & Rincian Masukan Anonim (${exp.validCount ?? 0} responden)`}
        objective={exp.objective || ''}
      >
        {exp.validCount > 0 ? (
          <>
            <HorizontalBarChart
              maxValue={100}
              unit="%"
              color="#D4A052"
              items={(exp.categories || []).map((c: any) => ({
                label: c.label,
                value: Number(c.percentage || 0),
                subtitle: `${c.count} peserta`,
              }))}
            />
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 42 }}>#</th>
                    <th>Kategori</th>
                    <th>Tantangan Terbesar PM Saat Ini</th>
                    <th>Kemampuan yang Ingin Diperkuat</th>
                    <th>Persoalan Sistem Organisasi</th>
                  </tr>
                </thead>
                <tbody>
                  {(exp.details || []).map((d: any) => (
                    <tr key={d.index}>
                      <td style={{ fontWeight: 700 }}>{d.index}</td>
                      <td>
                        <span className="badge badge-yellow">{d.category}</span>
                      </td>
                      <td>{d.biggestChallenge}</td>
                      <td>{d.skillToStrengthen}</td>
                      <td>{d.orgSystemIssue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="muted">Belum ada data terkirim.</p>
        )}
      </ChapterCard>

      {/* BAB 4: HARUSKAH SAYA MENGERJAKAN INI? */}
      <ChapterCard
        num="04"
        title="Haruskah Saya Mengerjakan Ini? (Pemetaan Batas Peran PM)"
        subtitle={`Sesi 1 · Pola Pilihan, Kekeliruan Umum, & Refleksi (${rcRole.validCount ?? 0} responden)`}
        objective={rcRole.objective || ''}
      >
        {rcRole.validCount > 0 ? (
          <>
            <div className="grid-2">
              <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div className="muted text-sm">Rata-Rata Keselarasan Peran (12 Situasi)</div>
                <strong style={{ fontSize: '2rem', color: 'var(--green-dark)' }}>{rcRole.averageAlignmentPct}%</strong>
                <span className="text-sm muted">Termasuk alternatif pendekatan yang masih dapat diterima.</span>
              </div>
              <div className="card stack-sm">
                <strong>Proporsi Keseluruhan Pilihan Aksi Peserta</strong>
                <HorizontalBarChart
                  maxValue={100}
                  unit="%"
                  items={(rcRole.optionDistribution || []).map((o: any) => ({
                    label: o.label,
                    value: Number(o.percentage || 0),
                    color: o.label.includes('Kerjakan') ? '#C94B4B' : o.label.includes('Delegasikan') ? '#397B69' : '#789BBF',
                  }))}
                />
              </div>
            </div>
            <HighlightBox items={rcRole.reflections || []} tone="warning" />
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Situasi Kerja</th>
                    <th>Selaras</th>
                    <th>Pilihan Terbanyak</th>
                    <th>Pendekatan Disarankan</th>
                    <th>Letak Kekeliruan Utama</th>
                  </tr>
                </thead>
                <tbody>
                  {(rcRole.situations || []).map((s: any) => (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 600 }}>{s.title}</td>
                      <td>
                        <span className={`badge ${s.alignedPct >= 75 ? 'badge-green' : s.alignedPct >= 50 ? 'badge-yellow' : 'badge-red'}`}>
                          {s.alignedPct}%
                        </span>
                      </td>
                      <td>
                        {s.topChoice} <span className="muted text-sm">({s.topChoicePct}%)</span>
                      </td>
                      <td>
                        <strong>{s.recommendedApproach}</strong>
                      </td>
                      <td>
                        {s.topWrongChoice ? (
                          <>
                            {s.topWrongChoice} <span className="muted text-sm">({s.topWrongPct}%)</span>
                          </>
                        ) : (
                          <span className="muted">Seluruh peserta selaras</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="muted">Belum ada data terkirim.</p>
        )}
      </ChapterCard>

      {/* BAB 5: DUA MINGGU TANPA KEHADIRAN PM */}
      <ChapterCard
        num="05"
        title="Refleksi: Dua Minggu Tanpa Kehadiran PM"
        subtitle={`Sesi 1 · Pola Ketergantungan Sistem vs Individu & Akar Penyebabnya (${dep.validCount ?? 0} responden)`}
        objective={dep.objective || ''}
      >
        {dep.validCount > 0 ? (
          <>
            <div className="grid-2">
              <div className="card stack-sm">
                <strong>Distribusi Jawaban Peserta</strong>
                <HorizontalBarChart
                  maxValue={100}
                  unit="%"
                  items={(dep.distribution || []).map((d: any) => ({
                    label: d.label,
                    value: Number(d.percentage || 0),
                    subtitle: `${d.count} peserta`,
                    color:
                      d.id === 'yes_mostly'
                        ? '#397B69'
                        : d.id === 'yes_with_obstacles'
                          ? '#D4A052'
                          : d.id === 'no_delayed'
                            ? '#C94B4B'
                            : '#789BBF',
                  }))}
                />
              </div>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div className="muted text-sm">Proyek Masih Rentan Hambatan / Tertunda</div>
                <strong style={{ fontSize: '2rem', color: dep.vulnerablePct >= 50 ? 'var(--red-risk)' : 'var(--green-dark)' }}>
                  {dep.vulnerablePct}%
                </strong>
                <span className="text-sm muted">
                  Responden yang menilai masih ada hambatan, tertunda, atau belum dapat memastikan jika PM absen 2 minggu.
                </span>
              </div>
            </div>
            <HighlightBox items={dep.highlights || []} tone="info" />
            <div className="stack-sm">
              <strong className="text-sm">Pola Penyebab yang Diungkapkan Peserta (Anonim):</strong>
              {(dep.reasonsGrouped || []).map((g: any) => (
                <div key={g.optionId} className="card stack-sm" style={{ padding: '0.8rem', background: '#fbfcfb' }}>
                  <div className="row-between">
                    <strong>{g.label}</strong>
                    <span className="badge badge-green">
                      {g.count} peserta ({g.percentage}%)
                    </span>
                  </div>
                  {g.reasons.length > 0 ? (
                    <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.9rem' }}>
                      {g.reasons.map((rs: string, i: number) => (
                        <li key={i}>{rs}</li>
                      ))}
                    </ul>
                  ) : (
                    <span className="muted text-sm">Tidak ada catatan alasan tambahan.</span>
                  )}
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="muted">Belum ada data terkirim.</p>
        )}
      </ChapterCard>

      {/* BAB 6: LATIHAN RANTAI PERUBAHAN */}
      <ChapterCard
        num="06"
        title="Latihan Rantai Perubahan (Dari Kegiatan Menuju Dampak)"
        subtitle={`Sesi 2 · Highlight Pemahaman 5 Tingkatan Rantai Perubahan (${rch.validCount ?? 0} responden)`}
        objective={rch.objective || ''}
      >
        {rch.validCount > 0 ? (
          <>
            <div className="grid-2">
              <div className="card stack-sm">
                <strong>Ketepatan per Tingkatan Rantai Perubahan (%)</strong>
                <HorizontalBarChart
                  maxValue={100}
                  unit="%"
                  items={(rch.levelStats || []).map((lv: any) => ({
                    label: lv.level,
                    value: Number(lv.correctPct || 0),
                    subtitle: lv.topConfusion ? `sering tertukar: ${lv.topConfusion}` : 'tepat',
                    color: lv.correctPct >= 75 ? '#397B69' : lv.correctPct >= 50 ? '#D4A052' : '#C94B4B',
                  }))}
                />
              </div>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div className="muted text-sm">Rata-Rata Ketepatan Kelas</div>
                <strong style={{ fontSize: '2rem', color: 'var(--green-dark)' }}>{rch.averageAccuracyPct}%</strong>
                <span className="text-sm muted">Dari 10 pernyataan pada 2 studi kasus proyek nonprofit.</span>
              </div>
            </div>
            <HighlightBox items={rch.highlights || []} tone="success" />
          </>
        ) : (
          <p className="muted">Belum ada data terkirim.</p>
        )}
      </ChapterCard>

      {/* BAB 7: REFLEKSI STANDAR MINIMUM INSTRUMEN PROYEK (GRAFIK SAJA) */}
      <ChapterCard
        num="07"
        title="Refleksi Standar Minimum Instrumen Proyek & Dukungan Unit"
        subtitle={`Sesi 2 · Rekap Grafik Konsensus Peserta (${ms.validCount ?? 0} responden)`}
        objective={ms.objective || ''}
      >
        {ms.validCount > 0 ? (
          <>
            <div className="grid-2">
              {(ms.fieldSummaries || []).map((fs: any, idx: number) => (
                <div key={fs.id} className="card stack-sm" style={{ background: '#fbfcfb' }}>
                  <strong className="text-sm">
                    {idx + 1}. {fs.label}
                  </strong>
                  <HorizontalBarChart
                    maxValue={100}
                    unit="%"
                    color={idx === 0 ? '#244C40' : idx === 1 ? '#789BBF' : idx === 2 ? '#D4A052' : '#397B69'}
                    items={(fs.topOptions || []).slice(0, 7).map((o: any) => ({
                      label: o.label,
                      value: Number(o.percentage || 0),
                      subtitle: `${o.count} pemilih`,
                    }))}
                  />
                  {fs.others && fs.others.length > 0 && (
                    <div className="text-sm muted" style={{ borderTop: '1px dashed #d5dfd7', paddingTop: '0.4rem' }}>
                      <strong>Usulan tambahan (&ldquo;Lainnya&rdquo;):</strong> {fs.others.join('; ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <HighlightBox items={ms.highlights || []} tone="info" />
          </>
        ) : (
          <p className="muted">Belum ada data terkirim.</p>
        )}
      </ChapterCard>

      {/* BAB 8: LATIHAN MATRIKS RACI (HIGHLIGHT) */}
      <ChapterCard
        num="08"
        title="Pemetaan Matriks RACI & Kejelasan Kewenangan"
        subtitle={`Sesi 5 · Highlight Keselarasan Peran R & A pada 12 Situasi (${raci.validCount ?? 0} responden)`}
        objective={raci.objective || ''}
      >
        {raci.validCount > 0 ? (
          <>
            <div className="grid-3">
              <div className="card" style={{ padding: '0.8rem' }}>
                <div className="muted text-sm">Rata-Rata Kesepakatan A</div>
                <strong style={{ fontSize: '1.5rem' }}>{raci.averageAgreementPct}%</strong>
              </div>
              <div className="card" style={{ padding: '0.8rem' }}>
                <div className="muted text-sm">Situasi Selaras (≥70%)</div>
                <strong style={{ fontSize: '1.5rem', color: 'var(--green-primary)' }}>
                  {raci.strongAgreementCount} / {raci.totalEvaluatedSituations}
                </strong>
              </div>
              <div className="card" style={{ padding: '0.8rem' }}>
                <div className="muted text-sm">Perlu Penyelarasan / Seri</div>
                <strong style={{ fontSize: '1.5rem', color: 'var(--red-risk)' }}>{raci.needClarificationCount}</strong>
              </div>
            </div>
            <HighlightBox items={raci.highlights || []} tone="warning" />
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Situasi Keputusan</th>
                    <th>Dominan R</th>
                    <th>Dominan A</th>
                    <th>Kesepakatan A</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(raci.situations || []).map((s: any) => (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 600 }}>{s.title}</td>
                      <td>{s.dominantR}</td>
                      <td>
                        <strong>{s.dominantA}</strong>
                      </td>
                      <td>
                        {s.agreementAPct}%
                        {s.unclearPct > 0 ? <span className="muted text-sm"> (belum jelas {s.unclearPct}%)</span> : null}
                      </td>
                      <td>
                        <span className={`badge ${s.needsClarification ? 'badge-yellow' : 'badge-green'}`}>
                          {s.needsClarification ? 'Perlu Penyelarasan' : 'Selaras'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="muted">Belum ada data terkirim.</p>
        )}
      </ChapterCard>

      {/* BAB 9: DINDING GAGASAN PERBAIKAN ORGANISASI */}
      <ChapterCard
        num="09"
        title="Dinding Gagasan Perbaikan Organisasi"
        subtitle={`Sesi 5 · Tren Tema, Top 5 Prioritas, & Peta Aspirasi Anonim (${iw.totalIdeas ?? 0} gagasan)`}
        objective={iw.objective || ''}
      >
        {iw.totalIdeas > 0 ? (
          <>
            <div className="grid-2">
              <div className="card stack-sm">
                <strong>Tren Kategori Gagasan Perbaikan</strong>
                <HorizontalBarChart
                  maxValue={100}
                  unit="%"
                  color="#244C40"
                  items={(iw.categoryDistribution || []).map((c: any) => ({
                    label: c.label,
                    value: Number(c.percentage || 0),
                    subtitle: `${c.count} gagasan`,
                  }))}
                />
              </div>
              <div className="card stack-sm" style={{ background: '#f4f9f5' }}>
                <strong>Top 5 Gagasan Prioritas (Berdasarkan Suara)</strong>
                <ol style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.92rem' }}>
                  {(iw.topFive || []).map((item: any) => (
                    <li key={item.ideaId} style={{ marginBottom: '0.45rem' }}>
                      <span className="badge badge-green">{item.category}</span>{' '}
                      <strong style={{ color: 'var(--green-primary)' }}>{item.voteCount} suara</strong>
                      <div>{item.ideaText}</div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            <HighlightBox items={iw.highlights || []} tone="success" />
            <div className="grid-2">
              {(iw.groupedByCategory || []).map((grp: any) => (
                <div key={grp.category} className="card stack-sm" style={{ padding: '0.85rem' }}>
                  <div className="row-between">
                    <strong>{grp.category}</strong>
                    <span className="badge badge-yellow">{grp.count} gagasan</span>
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.9rem' }}>
                    {(grp.ideas || []).map((id: any, idx: number) => (
                      <li key={idx}>
                        {id.ideaText}
                        {id.voteCount > 0 ? <strong style={{ color: 'var(--green-primary)' }}> ({id.voteCount} suara)</strong> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="muted">Belum ada gagasan masuk.</p>
        )}
      </ChapterCard>

      {/* BAB 10: KOMITMEN PERBAIKAN 30 HARI */}
      <ChapterCard
        num="10"
        title="Komitmen Perbaikan 30 Hari"
        subtitle={`Sesi 6 · Rekap Pola Perubahan PM & Kebutuhan Dukungan Organisasi (${cm.respondentCount ?? 0} peserta · ${cm.totalItems ?? 0} butir)`}
        objective={cm.objective || ''}
      >
        {cm.totalItems > 0 ? (
          <>
            <div className="grid-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
              {(cm.quadrants || []).map((q: any) => (
                <div key={q.id} className="card" style={{ padding: '0.8rem' }}>
                  <div className="muted text-sm">{q.label}</div>
                  <strong style={{ fontSize: '1.45rem', color: 'var(--green-dark)' }}>
                    {q.count} <span className="text-sm muted">({q.percentage}%)</span>
                  </strong>
                </div>
              ))}
            </div>
            <HighlightBox items={cm.highlights || []} tone="success" />
            {(cm.supportRequests || []).length > 0 && (
              <div className="callout callout-info text-sm" style={{ margin: 0 }}>
                <strong>Sorotan Khusus Manajemen — Dukungan Organisasi yang Dibutuhkan PM:</strong>
                <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.15rem' }}>
                  {cm.supportRequests.map((sr: any, i: number) => (
                    <li key={i}>
                      <strong>{sr.action}</strong>
                      {sr.support && sr.support !== '-' ? ` — Pihak terkait: ${sr.support}` : ''}
                      {sr.deadline && sr.deadline !== '-' ? ` (Target: ${sr.deadline})` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {(cm.quadrants || [])
              .filter((q: any) => q.items.length > 0)
              .map((q: any) => (
                <div key={q.id} className="stack-sm">
                  <strong style={{ color: 'var(--green-dark)' }}>
                    {q.label} — {q.subtitle} ({q.count} butir)
                  </strong>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Tindakan Konkret</th>
                          <th>Indikator Keberhasilan</th>
                          <th>Tenggat</th>
                          <th>Pihak Terlibat</th>
                        </tr>
                      </thead>
                      <tbody>
                        {q.items.map((it: any, idx: number) => (
                          <tr key={idx}>
                            <td>{it.action}</td>
                            <td>{it.indicator}</td>
                            <td>{it.deadline}</td>
                            <td>{it.support}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
          </>
        ) : (
          <p className="muted">Belum ada komitmen 30 hari tersimpan.</p>
        )}
      </ChapterCard>

      {/* BAB 11: EVALUASI PEMBELAJARAN */}
      <ChapterCard
        num="11"
        title="Evaluasi Pembelajaran"
        subtitle={`Sesi 6 · Tingkat Kepuasan, Relevansi, & Pola Umpan Balik (${ev.validCount ?? 0} responden)`}
        objective={ev.objective || ''}
      >
        {ev.validCount > 0 ? (
          <>
            <div className="grid-2">
              <div className="card stack-sm">
                <strong>Skor Rata-Rata per Aspek Evaluasi (Skala 1–5)</strong>
                <HorizontalBarChart
                  maxValue={5}
                  unit=" / 5"
                  items={(ev.scoreDetails || []).map((sd: any) => ({
                    label: sd.label,
                    value: Number(sd.mean || 0),
                    subtitle: `${sd.highRatingPct}% skor 4–5`,
                    color: sd.mean >= 4 ? '#397B69' : sd.mean >= 3.2 ? '#D4A052' : '#C94B4B',
                  }))}
                />
              </div>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div className="muted text-sm">Skor Evaluasi Keseluruhan</div>
                <strong style={{ fontSize: '2rem', color: 'var(--green-dark)' }}>{ev.overallAverage} / 5,00</strong>
                <span className="text-sm muted">
                  {ev.overallPositivePct}% penilaian berada pada kategori Baik hingga Sangat Baik (skor 4–5).
                </span>
              </div>
            </div>
            <HighlightBox items={ev.highlights || []} tone="info" />
            <div className="grid-3">
              <div className="card stack-sm" style={{ background: '#f4f9f5' }}>
                <strong>Pembelajaran Paling Penting</strong>
                {(ev.keyLearnings || []).length > 0 ? (
                  <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.88rem' }}>
                    {ev.keyLearnings.map((x: string, i: number) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="muted text-sm">Belum ada catatan.</span>
                )}
              </div>
              <div className="card stack-sm" style={{ background: '#fdf8ec' }}>
                <strong>Materi yang Masih Perlu Penguatan</strong>
                {(ev.needStrengthening || []).length > 0 ? (
                  <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.88rem' }}>
                    {ev.needStrengthening.map((x: string, i: number) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="muted text-sm">Belum ada catatan.</span>
                )}
              </div>
              <div className="card stack-sm">
                <strong>Saran Pengembangan Pelatihan</strong>
                {(ev.suggestions || []).length > 0 ? (
                  <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.88rem' }}>
                    {ev.suggestions.map((x: string, i: number) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="muted text-sm">Belum ada catatan.</span>
                )}
              </div>
            </div>
          </>
        ) : (
          <p className="muted">Belum ada isian evaluasi pembelajaran.</p>
        )}
      </ChapterCard>
    </div>
  );
}

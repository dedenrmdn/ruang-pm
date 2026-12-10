'use client';

/**
 * Menghasilkan Laporan Lengkap Angkatan (Agregat + Seluruh Isian Peserta Terstruktur)
 * ke dalam dokumen A4 Landscape rapi via iframe tersembunyi agar tidak pernah terpotong modal scroll.
 */
export function saveFullReportAsPdf(orgReport: any) {
  if (typeof window === 'undefined' || !orgReport) return;

  const esc = (s: unknown) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const batch = orgReport.batch || {};
  const overview = orgReport.overview || {};
  const aggregates = orgReport.aggregates || {};
  const sections: any[] = Array.isArray(orgReport.structuredSections) ? orgReport.structuredSections : [];
  const roster: any[] = Array.isArray(orgReport.participants) ? orgReport.participants : [];

  const aggRowsHtml = Object.entries<any>(aggregates)
    .map(
      ([exId, agg]) => `
      <tr>
        <td class="td-key">${esc(agg.exerciseTitle || exId)}</td>
        <td style="text-align:center;font-weight:700;">${esc(agg.validCount ?? 0)}</td>
        <td>${esc(agg.narrative || 'Belum ada jawaban terkirim.')}</td>
      </tr>`
    )
    .join('');

  const rosterHtml = roster.length
    ? `<table><thead><tr><th>No</th><th>Kode Peserta</th><th>Nama Panggilan (Opsional)</th><th>Tanggal Bergabung</th></tr></thead><tbody>${roster
        .map(
          (p, i) =>
            `<tr><td>${i + 1}</td><td class="td-key">${esc(p.participantCode)}</td><td>${esc(p.displayName)}</td><td>${esc(p.joinedAt)}</td></tr>`
        )
        .join('')}</tbody></table>`
    : `<p class="muted">Belum ada peserta terdaftar.</p>`;

  const detailedSectionsHtml = sections
    .map((sec) => {
      const agg = aggregates[sec.exerciseId];
      const hasRows = Array.isArray(sec.rows) && sec.rows.length > 0;
      return `
        <section class="section">
          <div class="sec-head">
            <span class="tag">Sesi ${esc(sec.sessionOrder)} · ${esc(sec.sessionTitle)}</span>
            <span class="count">${esc(sec.submissionCount)} isian terkirim</span>
          </div>
          <h3>${esc(sec.exerciseTitle)}</h3>
          ${agg?.narrative ? `<div class="callout">${esc(agg.narrative)}</div>` : ''}
          ${
            hasRows
              ? `<table><thead><tr>${sec.columns.map((c: string) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${sec.rows
                  .map(
                    (r: string[]) =>
                      `<tr>${r.map((cell: string, ci: number) => `<td${ci === 0 ? ' class="td-key"' : ''}>${esc(cell)}</td>`).join('')}</tr>`
                  )
                  .join('')}</tbody></table>`
              : `<p class="muted">Belum ada jawaban terkirim untuk latihan ini.</p>`
          }
        </section>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>Laporan_Lengkap_RUANG_PM_${esc(batch.batchCode || 'batch')}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color: #25332D; margin: 0; font-size: 9pt; line-height: 1.42; }
  .cover { background: linear-gradient(135deg, #244C40 0%, #397B69 100%); color: #fff; padding: 16mm 18mm; border-radius: 10px; margin-bottom: 10mm; }
  .cover-badge { display: inline-block; background: rgba(255,255,255,0.18); padding: 4px 12px; border-radius: 999px; font-size: 8.5pt; font-weight: 700; letter-spacing: 0.05em; }
  .cover h1 { margin: 8px 0 4px; font-size: 24pt; color: #fff; }
  .cover-meta { font-size: 10pt; opacity: 0.92; margin-top: 6px; }
  .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 10px; }
  .kpi { border: 1px solid #DCE5DE; border-radius: 8px; padding: 8px 12px; background: #F7F8F5; }
  .kpi-lbl { font-size: 8pt; color: #66756E; }
  .kpi-val { font-size: 16pt; font-weight: 800; color: #244C40; }
  h2 { color: #244C40; font-size: 13pt; border-bottom: 2px solid #397B69; padding-bottom: 4px; margin: 14px 0 8px; page-break-after: avoid; }
  h3 { color: #244C40; font-size: 11pt; margin: 4px 0 6px; page-break-after: avoid; }
  .section { margin-top: 12px; page-break-inside: auto; }
  .sec-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px; }
  .tag { background: #DCEBE1; color: #244C40; font-weight: 700; font-size: 7.8pt; padding: 2px 9px; border-radius: 999px; }
  .count { font-size: 8pt; font-weight: 700; color: #397B69; }
  .callout { background: #EEF4FA; border-left: 4px solid #789BBF; padding: 6px 10px; border-radius: 4px; margin: 4px 0 8px; font-size: 8.6pt; }
  .disclaimer { background: #FCF6E8; border-left: 4px solid #D4A052; padding: 7px 10px; border-radius: 4px; margin: 8px 0 12px; font-size: 8.4pt; }
  table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; font-size: 8.2pt; table-layout: auto; }
  th, td { border: 1px solid #D5DFD7; padding: 4.5px 6px; text-align: left; vertical-align: top; word-wrap: break-word; overflow-wrap: break-word; }
  th { background: #244C40; color: #fff; font-weight: 700; }
  tr { page-break-inside: avoid; break-inside: avoid; }
  tr:nth-child(even) td { background: #F8FAF8; }
  .td-key { font-weight: 700; color: #244C40; }
  .muted { color: #66756E; font-style: italic; }
  .page-break { page-break-before: always; break-before: page; }
</style>
</head>
<body>
  <div class="cover">
    <div class="cover-badge">LAPORAN LENGKAP PELATIHAN · YAYASAN PENABULU</div>
    <h1>RUANG PM — ${esc(batch.batchName || batch.batchCode)}</h1>
    <div class="cover-meta">
      Kode Angkatan: <strong>${esc(batch.batchCode)}</strong> · Tanggal Pelatihan: ${esc(batch.trainingDate)} · Dicetak: ${esc(orgReport.generatedAt)}
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi"><div class="kpi-lbl">Peserta Aktif</div><div class="kpi-val">${esc(overview.participantCount ?? 0)}</div></div>
    <div class="kpi"><div class="kpi-lbl">Total Isian Latihan Terkirim</div><div class="kpi-val">${esc(overview.totalSubmittedResponses ?? 0)}</div></div>
    <div class="kpi"><div class="kpi-lbl">Gagasan Perbaikan Masuk</div><div class="kpi-val">${esc(overview.approvedIdeasCount ?? 0)}</div></div>
  </div>

  <div class="disclaimer">${esc(orgReport.disclaimer || '')}</div>

  <h2>1. Ringkasan Agregat Seluruh Latihan</h2>
  <table>
    <thead><tr><th style="width:28%">Latihan</th><th style="width:10%;text-align:center">Responden</th><th>Ringkasan Temuan Agregat</th></tr></thead>
    <tbody>${aggRowsHtml}</tbody>
  </table>

  <h2>2. Daftar Peserta Aktif</h2>
  ${rosterHtml}

  <div class="page-break"></div>
  <h2>3. Rekap Terstruktur Seluruh Isian Peserta (Sesi 0–6)</h2>
  ${detailedSectionsHtml}
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      try {
        document.body.removeChild(iframe);
      } catch {
        // Abaikan
      }
    }, 1500);
  }, 250);
}

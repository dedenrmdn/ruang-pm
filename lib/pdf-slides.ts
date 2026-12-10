'use client';

/**
 * Menghasilkan dokumen presentasi bergaya slide PPT (A4 Landscape 16:9, 1 slide per halaman, anti-overflow)
 * dan langsung membuka dialog Simpan PDF browser melalui iframe tersembunyi tanpa mengganggu tab aktif.
 */
export function saveMaterialsAsPptPdf(sessions: any[]) {
  if (typeof window === 'undefined') return;

  const esc = (s: unknown) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const renderRiskMatrixSvg = () => {
    const rows = [5, 4, 3, 2, 1];
    const cols = [1, 2, 3, 4, 5];
    const cellBg = (score: number) => (score <= 4 ? '#DCEBE1' : score <= 14 ? '#F9E6BC' : '#F5C4C4');
    let cellsHtml = '';
    for (const k of rows) {
      cellsHtml += `<div class="rm-axis">K${k}</div>`;
      for (const d of cols) {
        const sc = k * d;
        const isBefore = k === 4 && d === 4;
        const isAfter = k === 2 && d === 4;
        const mark = isBefore ? '<span class="rm-b">●</span>' : isAfter ? '<span class="rm-a">★</span>' : '';
        cellsHtml += `<div class="rm-cell" style="background:${cellBg(sc)};${
          isBefore || isAfter ? 'border:2px solid #244C40;' : ''
        }"><span>${sc}</span>${mark}</div>`;
      }
    }
    cellsHtml += `<div></div>` + cols.map((d) => `<div class="rm-axis">D${d}</div>`).join('');
    return `
      <div class="rm-box">
        <div class="rm-grid">${cellsHtml}</div>
        <div class="rm-legend">
          <div style="font-weight:700;color:#244C40;margin-bottom:4px;">Contoh Visual Pergeseran Risiko</div>
          <div><span class="pill pill-red">● Awal: K4 × D4 = 16 (Tinggi)</span></div>
          <div><span class="pill pill-yellow">★ Setelah Mitigasi: K2 × D4 = 8 (Sedang)</span></div>
          <div style="font-size:8.5pt;color:#55635D;margin-top:4px;">Sumbu vertikal K1–K5 = Kemungkinan · Sumbu horizontal D1–D5 = Dampak</div>
          <div style="margin-top:4px;"><span class="pill pill-green">1–4 Rendah</span> <span class="pill pill-yellow">5–14 Sedang</span> <span class="pill pill-red">15–25 Tinggi</span></div>
        </div>
      </div>`;
  };

  const renderContent = (c: any) => {
    if (!c) return '';
    let html = '';
    if (c.lead) html += `<p class="slide-lead">${esc(c.lead)}</p>`;
    if (c.visual === 'risk_matrix_example') html += renderRiskMatrixSvg();
    if (Array.isArray(c.paragraphs) && c.paragraphs.length) {
      html += c.paragraphs.map((p: string) => `<p class="slide-p">${esc(p)}</p>`).join('');
    }
    if (Array.isArray(c.highlights) && c.highlights.length) {
      html += `<ul class="slide-list">${c.highlights.map((h: string) => `<li>${esc(h)}</li>`).join('')}</ul>`;
    }
    if (Array.isArray(c.steps) && c.steps.length) {
      const compact = c.visual === 'risk_matrix_example' || c.steps.length >= 4;
      html += `<div class="step-grid ${compact ? 'step-compact' : ''}">${c.steps
        .map((st: any) => `<div class="step-card"><div class="step-title">${esc(st.title)}</div><div class="step-text">${esc(st.text)}</div></div>`)
        .join('')}</div>`;
    }
    if (c.table) {
      const dense = (c.table.rows?.length || 0) >= 5;
      html += `<table class="ppt-table ${dense ? 'ppt-table-dense' : ''}"><thead><tr>${c.table.headers
        .map((h: string) => `<th>${esc(h)}</th>`)
        .join('')}</tr></thead><tbody>${c.table.rows
        .map((r: string[]) => `<tr>${r.map((cell: string, ci: number) => `<td${ci === 0 ? ' class="td-key"' : ''}>${esc(cell)}</td>`).join('')}</tr>`)
        .join('')}</tbody></table>`;
    }
    if (c.callout) {
      const tone = c.callout.tone === 'danger' ? 'co-danger' : c.callout.tone === 'warning' ? 'co-warn' : 'co-info';
      html += `<div class="callout ${tone}">${c.callout.title ? `<div class="co-title">${esc(c.callout.title)}</div>` : ''}<div class="co-text">${esc(c.callout.text)}</div></div>`;
    }
    return html;
  };

  // Susun daftar slide 16:9 A4 Landscape
  const slidePages: string[] = [];

  // Slide 1: Cover PPT
  slidePages.push(`
    <section class="slide slide-cover">
      <div class="cover-badge">YAYASAN PENABULU · MODUL MATERI PELATIHAN</div>
      <h1 class="cover-title">RUANG PM</h1>
      <div class="cover-tagline">Dari Menjalankan Kegiatan Menuju Mengelola Proyek.</div>
      <p class="cover-sub">Ruang pembelajaran, refleksi, simulasi, dan penguatan praktik manajemen proyek Yayasan Penabulu (6 Jam Efektif · 7 Sesi · QUILL, TILIK, Matriks Risiko 5×5 &amp; RACI).</p>
      <div class="cover-footer">Yayasan Penabulu · Penguatan Kapasitas Manajer Proyek</div>
    </section>
  `);

  let slideNo = 2;
  for (const s of sessions || []) {
    const mats = Array.isArray(s.materials) ? s.materials : [];
    for (const m of mats) {
      // Khusus MAT_S4_03 (visual 5x5 + 4 steps + tabel): pecah rapi ke 2 slide PPT jika perlu agar 0 teks meluap!
      if (m.materialId === 'MAT_S4_03' && m.content?.table && m.content?.visual) {
        const part1 = {
          lead: m.content.lead,
          visual: m.content.visual,
          steps: m.content.steps,
        };
        const part2 = {
          lead: 'Panduan Zona Skor & Prinsip Wajib Eskalasi Risiko Berat',
          table: m.content.table,
          callout: m.content.callout,
        };
        slidePages.push(`
          <section class="slide">
            <div class="slide-top">
              <span class="top-tag">SESI ${s.sessionOrder} · ${esc(s.sessionTitle)}</span>
              <span class="top-brand">RUANG PM · Yayasan Penabulu</span>
            </div>
            <h2 class="slide-h2">${esc(m.title)} (1/2)</h2>
            <div class="slide-body">${renderContent(part1)}</div>
            <div class="slide-foot"><span>Modul Materi RUANG PM</span><span>Slide ${slideNo++}</span></div>
          </section>
        `);
        slidePages.push(`
          <section class="slide">
            <div class="slide-top">
              <span class="top-tag">SESI ${s.sessionOrder} · ${esc(s.sessionTitle)}</span>
              <span class="top-brand">RUANG PM · Yayasan Penabulu</span>
            </div>
            <h2 class="slide-h2">${esc(m.title)} (2/2)</h2>
            <div class="slide-body">${renderContent(part2)}</div>
            <div class="slide-foot"><span>Modul Materi RUANG PM</span><span>Slide ${slideNo++}</span></div>
          </section>
        `);
        continue;
      }

      slidePages.push(`
        <section class="slide">
          <div class="slide-top">
            <span class="top-tag">SESI ${s.sessionOrder} · ${esc(s.sessionTitle)}</span>
            <span class="top-brand">RUANG PM · Yayasan Penabulu</span>
          </div>
          <h2 class="slide-h2">${esc(m.title)}</h2>
          <div class="slide-body">${renderContent(m.content)}</div>
          <div class="slide-foot"><span>Modul Materi RUANG PM</span><span>Slide ${slideNo++}</span></div>
        </section>
      `);
    }

    if (s.sessionOrder < 6 && Array.isArray(s.keyTakeaways) && s.keyTakeaways.length) {
      slidePages.push(`
        <section class="slide slide-summary">
          <div class="slide-top">
            <span class="top-tag">POIN KUNCI · SESI ${s.sessionOrder}</span>
            <span class="top-brand">RUANG PM · Yayasan Penabulu</span>
          </div>
          <h2 class="slide-h2">Ringkasan Sesi ${s.sessionOrder} — ${esc(s.sessionTitle)}</h2>
          <div class="slide-body">
            <ul class="slide-list summary-list">${s.keyTakeaways.map((k: string) => `<li>${esc(k)}</li>`).join('')}</ul>
            ${
              s.workplaceApplication
                ? `<div class="callout co-info"><div class="co-title">Penerapan dalam Pekerjaan</div><div class="co-text">${esc(s.workplaceApplication)}</div></div>`
                : ''
            }
          </div>
          <div class="slide-foot"><span>Modul Materi RUANG PM</span><span>Slide ${slideNo++}</span></div>
        </section>
      `);
    }
  }

  const docHtml = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>Materi_RUANG_PM_Yayasan_Penabulu</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  html, body { margin: 0; padding: 0; background: #fff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color: #25332D; }
  .slide {
    width: 297mm;
    height: 209.5mm;
    padding: 13mm 16mm 10mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
    background: #FFFFFF;
    border-bottom: 1px solid #eef2ef;
  }
  .slide:last-child { page-break-after: auto; break-after: auto; }
  .slide-cover {
    background: linear-gradient(135deg, #244C40 0%, #397B69 100%);
    color: #fff;
    justify-content: center;
    gap: 6mm;
    padding: 20mm 22mm;
  }
  .cover-badge { display: inline-block; align-self: flex-start; background: rgba(255,255,255,0.18); padding: 5px 14px; border-radius: 999px; font-size: 9.5pt; font-weight: 700; letter-spacing: 0.06em; }
  .cover-title { font-size: 40pt; font-weight: 800; margin: 0; letter-spacing: 0.03em; color: #fff; }
  .cover-tagline { font-size: 20pt; font-weight: 700; color: #DCEBE1; }
  .cover-sub { font-size: 12pt; line-height: 1.55; max-width: 210mm; color: rgba(255,255,255,0.92); margin: 0; }
  .cover-footer { margin-top: 12mm; font-size: 10pt; color: rgba(255,255,255,0.8); border-top: 1px solid rgba(255,255,255,0.22); padding-top: 5mm; }

  .slide-top { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #DCEBE1; padding-bottom: 3mm; margin-bottom: 4mm; flex-shrink: 0; }
  .top-tag { background: #DCEBE1; color: #244C40; font-weight: 700; font-size: 8.5pt; padding: 3px 10px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.04em; }
  .top-brand { font-size: 8.5pt; font-weight: 700; color: #66756E; }

  .slide-h2 { font-size: 18pt; font-weight: 800; color: #244C40; margin: 0 0 3.5mm; line-height: 1.2; flex-shrink: 0; }
  .slide-body { flex: 1; display: flex; flex-direction: column; gap: 3mm; overflow: hidden; }
  .slide-lead { font-size: 11.2pt; font-weight: 600; color: #244C40; margin: 0; line-height: 1.4; }
  .slide-p { font-size: 10pt; margin: 0; line-height: 1.48; overflow-wrap: break-word; }
  .slide-list { margin: 0; padding-left: 5.5mm; font-size: 10.2pt; line-height: 1.48; display: flex; flex-direction: column; gap: 2mm; }
  .summary-list { font-size: 11.5pt; gap: 3.5mm; }

  .step-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; }
  .step-card { background: #F7F8F5; border: 1px solid #E1E7E2; border-radius: 6px; padding: 3mm 3.8mm; }
  .step-title { font-size: 9.8pt; font-weight: 700; color: #244C40; margin-bottom: 1mm; }
  .step-text { font-size: 9pt; line-height: 1.38; color: #25332D; }
  .step-compact .step-card { padding: 2.2mm 3mm; }
  .step-compact .step-title { font-size: 9pt; }
  .step-compact .step-text { font-size: 8.4pt; line-height: 1.32; }

  .ppt-table { width: 100%; border-collapse: collapse; font-size: 9pt; line-height: 1.35; table-layout: fixed; }
  .ppt-table-dense { font-size: 8.2pt; line-height: 1.3; }
  .ppt-table th, .ppt-table td { border: 1px solid #DCE5DE; padding: 2.2mm 2.8mm; text-align: left; vertical-align: top; word-wrap: break-word; overflow-wrap: break-word; }
  .ppt-table th { background: #244C40; color: #fff; font-weight: 700; }
  .ppt-table tr:nth-child(even) td { background: #F7F8F5; }
  .td-key { font-weight: 700; color: #244C40; }

  .callout { padding: 2.8mm 3.8mm; border-radius: 6px; border-left: 4px solid #397B69; background: #EDF5F0; font-size: 9pt; line-height: 1.38; }
  .co-info { border-left-color: #789BBF; background: #EEF4FA; }
  .co-warn { border-left-color: #D4A052; background: #FCF6E8; }
  .co-danger { border-left-color: #C94B4B; background: #FDF0F0; }
  .co-title { font-weight: 700; color: #244C40; margin-bottom: 0.8mm; }

  .rm-box { display: flex; align-items: center; gap: 8mm; background: #F7F8F5; border: 1px solid #DCE5DE; border-radius: 8px; padding: 3mm 5mm; }
  .rm-grid { display: grid; grid-template-columns: 18px repeat(5, 32px); gap: 3px; flex-shrink: 0; }
  .rm-axis { display: flex; align-items: center; justify-content: center; font-size: 7.5pt; font-weight: 700; color: #66756E; }
  .rm-cell { width: 32px; height: 26px; border-radius: 4px; display: flex; align-items: center; justify-content: center; gap: 2px; font-size: 7.5pt; font-weight: 700; }
  .rm-b { color: #8C2323; font-size: 7pt; }
  .rm-a { color: #244C40; font-size: 7.5pt; }
  .rm-legend { font-size: 8.8pt; display: flex; flex-direction: column; gap: 3px; }
  .pill { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 8pt; font-weight: 700; }
  .pill-green { background: #DCEBE1; color: #244C40; }
  .pill-yellow { background: #FBF1DE; color: #7A5417; }
  .pill-red { background: #FBE5E5; color: #8C2323; }

  .slide-foot { display: flex; justify-content: space-between; font-size: 8pt; color: #66756E; border-top: 1px solid #E1E7E2; padding-top: 2mm; margin-top: 2.5mm; flex-shrink: 0; }
</style>
</head>
<body>${slidePages.join('')}</body>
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
  doc.write(docHtml);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      try {
        document.body.removeChild(iframe);
      } catch {
        // Abaikan jika sudah terhapus
      }
    }, 1500);
  }, 250);
}

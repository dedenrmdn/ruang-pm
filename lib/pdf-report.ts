'use client';

function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderHorizontalBars(
  items: { label: string; value: number; maxValue?: number; displayValue: string; subtext?: string; color?: string }[],
  defaultColor = '#397B69'
): string {
  if (!items.length) return `<p class="muted">Belum ada data terkirim.</p>`;
  return `<div class="bars">${items
    .map((it) => {
      const maxVal = it.maxValue ?? 100;
      const pct = Math.max(0, Math.min(100, maxVal > 0 ? (it.value / maxVal) * 100 : 0));
      const barColor = it.color || defaultColor;
      return `
        <div class="bar-row">
          <div class="bar-head">
            <span class="bar-lbl">${esc(it.label)}</span>
            <span class="bar-val">${esc(it.displayValue)}</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${pct.toFixed(1)}%;background:${barColor};"></div>
          </div>
          ${it.subtext ? `<div class="bar-sub">${esc(it.subtext)}</div>` : ''}
        </div>`;
    })
    .join('')}</div>`;
}

function renderDonutThreeCategories(threeCat: any): string {
  if (!threeCat) return '';
  const a = Number(threeCat.A?.mean || 0);
  const b = Number(threeCat.B?.mean || 0);
  const c = Number(threeCat.C?.mean || 0);
  const total = a + b + c || 100;
  const radius = 58;
  const circ = 2 * Math.PI * radius;
  const segA = (a / total) * circ;
  const segB = (b / total) * circ;
  const segC = (c / total) * circ;

  return `
    <div class="donut-wrap">
      <svg width="164" height="164" viewBox="0 0 164 164" role="img" aria-label="Grafik Donut 3 Kategori Waktu">
        <circle cx="82" cy="82" r="${radius}" fill="none" stroke="#E8EEEA" stroke-width="22" />
        <circle cx="82" cy="82" r="${radius}" fill="none" stroke="#C94B4B" stroke-width="22"
          stroke-dasharray="${segA.toFixed(2)} ${circ.toFixed(2)}"
          stroke-dashoffset="0" transform="rotate(-90 82 82)" />
        <circle cx="82" cy="82" r="${radius}" fill="none" stroke="#789BBF" stroke-width="22"
          stroke-dasharray="${segB.toFixed(2)} ${circ.toFixed(2)}"
          stroke-dashoffset="${(-segA).toFixed(2)}" transform="rotate(-90 82 82)" />
        <circle cx="82" cy="82" r="${radius}" fill="none" stroke="#397B69" stroke-width="22"
          stroke-dasharray="${segC.toFixed(2)} ${circ.toFixed(2)}"
          stroke-dashoffset="${(-(segA + segB)).toFixed(2)}" transform="rotate(-90 82 82)" />
        <text x="82" y="77" text-anchor="middle" font-size="14" font-weight="800" fill="#244C40">100%</text>
        <text x="82" y="93" text-anchor="middle" font-size="8.5" fill="#66756E">Waktu Kerja</text>
      </svg>
      <div class="donut-legend">
        <div class="legend-item">
          <span class="dot" style="background:#C94B4B"></span>
          <div>
            <div class="legend-title">Pelaksanaan &amp; Administrasi (A)</div>
            <div class="legend-num">${esc(a)}% <span class="muted">(median ${esc(threeCat.A?.median ?? 0)}%)</span></div>
          </div>
        </div>
        <div class="legend-item">
          <span class="dot" style="background:#789BBF"></span>
          <div>
            <div class="legend-title">Koordinasi Eksternal (B)</div>
            <div class="legend-num">${esc(b)}% <span class="muted">(median ${esc(threeCat.B?.median ?? 0)}%)</span></div>
          </div>
        </div>
        <div class="legend-item">
          <span class="dot" style="background:#397B69"></span>
          <div>
            <div class="legend-title">Fungsi Manajerial Inti (C)</div>
            <div class="legend-num">${esc(c)}% <span class="muted">(median ${esc(threeCat.C?.median ?? 0)}%)</span></div>
          </div>
        </div>
      </div>
    </div>`;
}

function renderCapacityRadarSvg(dimensions: { label: string; mean: number }[]): string {
  if (!dimensions.length) return `<p class="muted">Belum ada data kapasitas.</p>`;
  const cx = 230;
  const cy = 152;
  const maxR = 98;
  const n = dimensions.length;

  const pointAt = (idx: number, ratio: number) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / n;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
      angle,
    };
  };

  // Grid polygons untuk skala 1..5
  const rings = [1, 2, 3, 4, 5]
    .map((lv) => {
      const pts = Array.from({ length: n }, (_, i) => {
        const p = pointAt(i, lv / 5);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="${lv === 5 ? '#B7C8BE' : '#E2EAE5'}" stroke-width="${lv === 5 ? 1.2 : 0.8}" />`;
    })
    .join('');

  // Scale tick labels on top axis
  const ringLabels = [1, 2, 3, 4, 5]
    .map((lv) => `<text x="${cx + 4}" y="${(cy - (maxR * lv) / 5 + 3).toFixed(1)}" font-size="8" fill="#66756E">${lv}</text>`)
    .join('');

  // Axis lines
  const axes = dimensions
    .map((_, i) => {
      const p = pointAt(i, 1);
      return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#D6E0DA" stroke-width="0.9" />`;
    })
    .join('');

  // Data polygon
  const dataPts = dimensions.map((d, i) => pointAt(i, Math.max(0, Math.min(5, Number(d.mean || 0))) / 5));
  const polyPoints = dataPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  // Dots & labels
  const dots = dataPts
    .map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.8" fill="#244C40" stroke="#fff" stroke-width="1.3" />`)
    .join('');

  const labels = dimensions
    .map((d, i) => {
      const p = pointAt(i, 1.18);
      const cos = Math.cos(p.angle);
      const anchor = Math.abs(cos) < 0.18 ? 'middle' : cos > 0 ? 'start' : 'end';
      const shortLabel = d.label.length > 26 ? `${d.label.slice(0, 24)}…` : d.label;
      return `
        <text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" text-anchor="${anchor}" font-size="8.6" font-weight="700" fill="#25332D">${esc(shortLabel)}</text>
        <text x="${p.x.toFixed(1)}" y="${(p.y + 10.5).toFixed(1)}" text-anchor="${anchor}" font-size="8.4" font-weight="700" fill="#397B69">${esc(d.mean)} / 5</text>`;
    })
    .join('');

  return `
    <div class="radar-box">
      <svg width="460" height="306" viewBox="0 0 460 306" role="img" aria-label="Grafik Radar Peta Kapasitas 8 Dimensi">
        ${rings}
        ${axes}
        ${ringLabels}
        <polygon points="${polyPoints}" fill="rgba(57, 123, 105, 0.24)" stroke="#244C40" stroke-width="2" />
        ${dots}
        ${labels}
      </svg>
    </div>`;
}

function renderHighlightList(items: string[], tone: 'green' | 'info' | 'warn' = 'green'): string {
  if (!items || !items.length) return '';
  return `<div class="hl-box hl-${tone}">
    <div class="hl-title">Sorotan Utama &amp; Pola Temuan</div>
    <ul>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  </div>`;
}

/**
 * Menghasilkan Laporan Komprehensif Pelatihan untuk Manajemen Yayasan Penabulu
 * dalam format PDF A4 Portrait rapi via hidden iframe (anti-terpotong modal scroll).
 */
export function saveFullReportAsPdf(orgReport: any) {
  if (typeof window === 'undefined' || !orgReport) return;

  const batch = orgReport.batch || {};
  const overview = orgReport.overview || {};
  const m = orgReport.managementReport || {};

  // BAB 1: KE MANA WAKTU SAYA PERGI
  const t = m.timeAllocation || {};
  const ch1Html = `
    <section class="chapter">
      <div class="ch-head">
        <span class="ch-num">01</span>
        <div>
          <h2>Ke Mana Waktu Saya Pergi?</h2>
          <div class="ch-sub">Sesi 0 · Pemetaan Alokasi Waktu Bulanan Manajer Proyek (${esc(t.validCount ?? 0)} responden)</div>
        </div>
      </div>
      <div class="obj-box"><strong>Objektif:</strong> ${esc(t.objective || '')}</div>
      ${
        t.validCount > 0
          ? `<div class="grid-2-uneven">
               <div class="panel">
                 <div class="panel-title">Proporsi 3 Kategori Fungsi Utama</div>
                 ${renderDonutThreeCategories(t.threeCategories)}
               </div>
               <div class="panel">
                 <div class="panel-title">Rata-Rata Alokasi pada 7 Aktivitas (%)</div>
                 ${renderHorizontalBars(
                   (t.categoryStats || []).map((c: any) => ({
                     label: c.label,
                     value: Number(c.mean || 0),
                     maxValue: 50,
                     displayValue: `${c.mean}%`,
                     color: c.group === 'A' ? '#C94B4B' : c.group === 'B' ? '#789BBF' : '#397B69',
                   }))
                 )}
               </div>
             </div>
             ${renderHighlightList(t.highlights || [], 'green')}
             ${t.implication ? `<div class="callout-mgmt"><strong>Implikasi untuk Manajemen:</strong> ${esc(t.implication)}</div>` : ''}`
          : `<p class="muted">Belum ada data alokasi waktu yang terkirim pada angkatan ini.</p>`
      }
    </section>`;

  // BAB 2: PETA KAPASITAS MANAJER PROYEK (RADAR)
  const cap = m.capacityMap || {};
  const ch2Html = `
    <section class="chapter page-break">
      <div class="ch-head">
        <span class="ch-num">02</span>
        <div>
          <h2>Peta Kapasitas Manajer Proyek</h2>
          <div class="ch-sub">Sesi 0 · Persepsi Kapasitas Mandiri 8 Dimensi Skala 1–5 (${esc(cap.validCount ?? 0)} responden)</div>
        </div>
      </div>
      <div class="obj-box"><strong>Objektif:</strong> ${esc(cap.objective || '')}</div>
      ${
        cap.validCount > 0
          ? `<div class="radar-layout">
               <div class="panel" style="text-align:center;">
                 <div class="panel-title">Grafik Radar Persepsi Kapasitas (Skala 1–5)</div>
                 ${renderCapacityRadarSvg(cap.dimensions || [])}
               </div>
               <div class="stack-sm">
                 <div class="mini-kpi">
                   <span>Rata-Rata Keseluruhan</span>
                   <strong>${esc(cap.overallAverage)} / 5,00</strong>
                 </div>
                 <div class="panel panel-warn">
                   <div class="panel-title" style="color:#8A5A12;">Area Paling Membutuhkan Penguatan</div>
                   <ul class="compact-list">
                     ${(cap.priorityGrowthAreas || [])
                       .map((d: any) => `<li><strong>${esc(d.label)}</strong> — rata-rata <strong>${esc(d.mean)}/5</strong></li>`)
                       .join('')}
                   </ul>
                 </div>
                 <div class="panel panel-green">
                   <div class="panel-title" style="color:#244C40;">Area dengan Keyakinan Terkuat</div>
                   <ul class="compact-list">
                     ${(cap.strongestAreas || [])
                       .map((d: any) => `<li><strong>${esc(d.label)}</strong> — rata-rata <strong>${esc(d.mean)}/5</strong></li>`)
                       .join('')}
                   </ul>
                 </div>
                 ${
                   cap.mostDiverseArea
                     ? `<div class="panel">
                          <div class="panel-title">Keragaman Kapasitas Tertinggi</div>
                          <p class="small" style="margin:0;"><strong>${esc(cap.mostDiverseArea.label)}</strong> (simpangan baku ${esc(cap.mostDiverseArea.stdDev)}) — potensial untuk saling belajar antar-PM.</p>
                        </div>`
                     : ''
                 }
               </div>
             </div>
             ${cap.implication ? `<div class="callout-mgmt"><strong>Rekomendasi Penguatan Kapasitas:</strong> ${esc(cap.implication)}</div>` : ''}`
          : `<p class="muted">Belum ada data peta kapasitas terkirim.</p>`
      }
    </section>`;

  // BAB 3: SURVEI TANTANGAN DAN HARAPAN (DETAIL ANONIM)
  const exp = m.learningExpectations || {};
  const ch3Html = `
    <section class="chapter page-break">
      <div class="ch-head">
        <span class="ch-num">03</span>
        <div>
          <h2>Survei Tantangan dan Harapan Manajer Proyek</h2>
          <div class="ch-sub">Sesi 0 · Distribusi Kategori &amp; Rincian Masukan Anonim (${esc(exp.validCount ?? 0)} responden)</div>
        </div>
      </div>
      <div class="obj-box"><strong>Objektif:</strong> ${esc(exp.objective || '')}</div>
      ${
        exp.validCount > 0
          ? `<div class="panel" style="margin-bottom:8px;">
               <div class="panel-title">Distribusi Kategori Tantangan Utama</div>
               ${renderHorizontalBars(
                 (exp.categories || []).map((c: any) => ({
                   label: c.label,
                   value: Number(c.percentage || 0),
                   maxValue: 100,
                   displayValue: `${c.count} peserta (${c.percentage}%)`,
                   color: '#D4A052',
                 }))
               )}
             </div>
             <div class="panel-title" style="margin:8px 0 4px;">Rincian Lengkap Tantangan, Harapan Kompetensi, &amp; Persoalan Sistem (Anonim)</div>
             <table>
               <thead>
                 <tr>
                   <th style="width:5%;text-align:center;">#</th>
                   <th style="width:15%;">Kategori</th>
                   <th style="width:28%;">Tantangan Terbesar PM Saat Ini</th>
                   <th style="width:25%;">Kemampuan yang Ingin Diperkuat</th>
                   <th style="width:27%;">Persoalan Sistem Organisasi</th>
                 </tr>
               </thead>
               <tbody>
                 ${(exp.details || [])
                   .map(
                     (d: any) => `
                     <tr>
                       <td style="text-align:center;font-weight:700;">${esc(d.index)}</td>
                       <td><span class="pill pill-amber">${esc(d.category)}</span></td>
                       <td>${esc(d.biggestChallenge)}</td>
                       <td>${esc(d.skillToStrengthen)}</td>
                       <td>${esc(d.orgSystemIssue)}</td>
                     </tr>`
                   )
                   .join('')}
               </tbody>
             </table>`
          : `<p class="muted">Belum ada isian survei tantangan dan harapan.</p>`
      }
    </section>`;

  // BAB 4: HARUSKAH SAYA MENGERJAKAN INI? (POLA, LETAK KESALAHAN, REFLEKSI)
  const rcRole = m.roleClassification || {};
  const ch4Html = `
    <section class="chapter page-break">
      <div class="ch-head">
        <span class="ch-num">04</span>
        <div>
          <h2>Haruskah Saya Mengerjakan Ini? (Pemetaan Batas Peran PM)</h2>
          <div class="ch-sub">Sesi 1 · Analisis Pola Pilihan, Kekeliruan Umum, &amp; Refleksi (${esc(rcRole.validCount ?? 0)} responden)</div>
        </div>
      </div>
      <div class="obj-box"><strong>Objektif:</strong> ${esc(rcRole.objective || '')}</div>
      ${
        rcRole.validCount > 0
          ? `<div class="grid-2">
               <div class="mini-kpi">
                 <span>Rata-Rata Keselarasan Peran (12 Situasi)</span>
                 <strong>${esc(rcRole.averageAlignmentPct)}%</strong>
               </div>
               <div class="panel">
                 <div class="panel-title">Proporsi Keseluruhan Pilihan Aksi Peserta</div>
                 ${renderHorizontalBars(
                   (rcRole.optionDistribution || []).map((o: any) => ({
                     label: o.label,
                     value: Number(o.percentage || 0),
                     maxValue: 100,
                     displayValue: `${o.percentage}%`,
                     color: o.label.includes('Kerjakan') ? '#C94B4B' : o.label.includes('Delegasikan') ? '#397B69' : '#789BBF',
                   }))
                 )}
               </div>
             </div>
             ${renderHighlightList(rcRole.reflections || [], 'warn')}
             <div class="panel-title" style="margin:8px 0 4px;">Peta Keselarasan 12 Situasi (Diurutkan dari yang Paling Banyak Keliru/Beragam)</div>
             <table>
               <thead>
                 <tr>
                   <th style="width:30%;">Situasi Kerja</th>
                   <th style="width:12%;text-align:center;">Selaras</th>
                   <th style="width:20%;">Pilihan Terbanyak Peserta</th>
                   <th style="width:19%;">Pendekatan Disarankan</th>
                   <th style="width:19%;">Letak Kekeliruan Utama</th>
                 </tr>
               </thead>
               <tbody>
                 ${(rcRole.situations || [])
                   .map((s: any) => {
                     const badgeClass = s.alignedPct >= 75 ? 'pill-green' : s.alignedPct >= 50 ? 'pill-amber' : 'pill-red';
                     return `
                       <tr>
                         <td class="td-key">${esc(s.title)}</td>
                         <td style="text-align:center;"><span class="pill ${badgeClass}">${esc(s.alignedPct)}%</span></td>
                         <td>${esc(s.topChoice)} <span class="muted">(${esc(s.topChoicePct)}%)</span></td>
                         <td><strong>${esc(s.recommendedApproach)}</strong></td>
                         <td>${
                           s.topWrongChoice
                             ? `${esc(s.topWrongChoice)} <span class="muted">(${esc(s.topWrongPct)}%)</span>`
                             : '<span class="muted">Seluruh peserta selaras</span>'
                         }</td>
                       </tr>`;
                   })
                   .join('')}
               </tbody>
             </table>`
          : `<p class="muted">Belum ada data latihan klasifikasi peran.</p>`
      }
    </section>`;

  // BAB 5: DUA MINGGU TANPA KEHADIRAN PM
  const dep = m.dependencyReflection || {};
  const ch5Html = `
    <section class="chapter page-break">
      <div class="ch-head">
        <span class="ch-num">05</span>
        <div>
          <h2>Refleksi: Dua Minggu Tanpa Kehadiran PM</h2>
          <div class="ch-sub">Sesi 1 · Pola Ketergantungan Sistem vs Individu &amp; Akar Penyebabnya (${esc(dep.validCount ?? 0)} responden)</div>
        </div>
      </div>
      <div class="obj-box"><strong>Objektif:</strong> ${esc(dep.objective || '')}</div>
      ${
        dep.validCount > 0
          ? `<div class="grid-2-uneven">
               <div class="panel">
                 <div class="panel-title">Distribusi Jawaban Peserta</div>
                 ${renderHorizontalBars(
                   (dep.distribution || []).map((d: any) => ({
                     label: d.label,
                     value: Number(d.percentage || 0),
                     maxValue: 100,
                     displayValue: `${d.count} peserta (${d.percentage}%)`,
                     color:
                       d.id === 'yes_mostly'
                         ? '#397B69'
                         : d.id === 'yes_with_obstacles'
                           ? '#D4A052'
                           : d.id === 'no_delayed'
                             ? '#C94B4B'
                             : '#789BBF',
                   }))
                 )}
               </div>
               <div class="mini-kpi" style="justify-content:center;">
                 <span>Proyek Masih Rentan Hambatan / Tertunda</span>
                 <strong style="color:${dep.vulnerablePct >= 50 ? '#C94B4B' : '#244C40'};">${esc(dep.vulnerablePct)}%</strong>
                 <p class="small muted" style="margin:6px 0 0;">Proporsi responden yang menyatakan masih ada hambatan, pekerjaan tertunda, atau belum dapat memastikan jika PM absen 2 minggu.</p>
               </div>
             </div>
             ${renderHighlightList(dep.highlights || [], 'info')}
             <div class="panel-title" style="margin:8px 0 4px;">Pola Penyebab yang Diungkapkan Peserta (Anonim, Dikelompokkan per Jawaban)</div>
             <div class="stack-sm">
               ${(dep.reasonsGrouped || [])
                 .map(
                   (g: any) => `
                   <div class="panel">
                     <div class="row-head"><strong>${esc(g.label)}</strong><span class="pill pill-green">${esc(g.count)} peserta (${esc(g.percentage)}%)</span></div>
                     ${
                       g.reasons.length
                         ? `<ul class="compact-list">${g.reasons.map((rs: string) => `<li>${esc(rs)}</li>`).join('')}</ul>`
                         : `<p class="small muted" style="margin:4px 0 0;">Tidak ada catatan alasan tambahan.</p>`
                     }
                   </div>`
                 )
                 .join('')}
             </div>`
          : `<p class="muted">Belum ada data refleksi dua minggu tanpa kehadiran PM.</p>`
      }
    </section>`;

  // BAB 6: LATIHAN RANTAI PERUBAHAN
  const rch = m.resultsChain || {};
  const ch6Html = `
    <section class="chapter page-break">
      <div class="ch-head">
        <span class="ch-num">06</span>
        <div>
          <h2>Latihan Rantai Perubahan (Dari Kegiatan Menuju Dampak)</h2>
          <div class="ch-sub">Sesi 2 · Highlight Pemahaman 5 Tingkatan Rantai Perubahan (${esc(rch.validCount ?? 0)} responden)</div>
        </div>
      </div>
      <div class="obj-box"><strong>Objektif:</strong> ${esc(rch.objective || '')}</div>
      ${
        rch.validCount > 0
          ? `<div class="grid-2-uneven">
               <div class="panel">
                 <div class="panel-title">Ketepatan Pemetaan per Tingkatan Rantai Perubahan (%)</div>
                 ${renderHorizontalBars(
                   (rch.levelStats || []).map((lv: any) => ({
                     label: lv.level,
                     value: Number(lv.correctPct || 0),
                     maxValue: 100,
                     displayValue: `${lv.correctPct}% tepat`,
                     subtext: lv.topConfusion ? `Sering tertukar dengan: ${lv.topConfusion}` : 'Seluruh jawaban tepat',
                     color: lv.correctPct >= 75 ? '#397B69' : lv.correctPct >= 50 ? '#D4A052' : '#C94B4B',
                   }))
                 )}
               </div>
               <div class="mini-kpi" style="justify-content:center;">
                 <span>Rata-Rata Ketepatan Kelas</span>
                 <strong>${esc(rch.averageAccuracyPct)}%</strong>
                 <p class="small muted" style="margin:6px 0 0;">Dari 10 pernyataan pada 2 studi kasus proyek nonprofit.</p>
               </div>
             </div>
             ${renderHighlightList(rch.highlights || [], 'green')}
             ${
               (rch.trickiestItems || []).length > 0
                 ? `<div class="panel-title" style="margin:8px 0 4px;">Pernyataan yang Paling Sering Tertukar</div>
                    <table>
                      <thead><tr><th style="width:48%;">Pernyataan Studi Kasus</th><th style="width:14%;text-align:center;">Ketepatan</th><th style="width:19%;">Jawaban Tepat</th><th style="width:19%;">Pilihan Terbanyak</th></tr></thead>
                      <tbody>
                        ${rch.trickiestItems
                          .map(
                            (it: any) => `
                            <tr>
                              <td>${esc(it.title)}</td>
                              <td style="text-align:center;"><span class="pill ${it.correctPct >= 75 ? 'pill-green' : it.correctPct >= 50 ? 'pill-amber' : 'pill-red'}">${esc(it.correctPct)}%</span></td>
                              <td><strong>${esc(it.correctAnswer)}</strong></td>
                              <td>${esc(it.topChoice)}</td>
                            </tr>`
                          )
                          .join('')}
                      </tbody>
                    </table>`
                 : ''
             }`
          : `<p class="muted">Belum ada data latihan rantai perubahan.</p>`
      }
    </section>`;

  // BAB 7: REFLEKSI STANDAR MINIMUM INSTRUMEN PROYEK (GRAFIK SAJA, TANPA USERNAME)
  const ms = m.minimumStandard || {};
  const ch7Html = `
    <section class="chapter page-break">
      <div class="ch-head">
        <span class="ch-num">07</span>
        <div>
          <h2>Refleksi Standar Minimum Instrumen Proyek &amp; Dukungan Unit</h2>
          <div class="ch-sub">Sesi 2 · Rekap Grafik Konsensus Peserta (${esc(ms.validCount ?? 0)} responden)</div>
        </div>
      </div>
      <div class="obj-box"><strong>Objektif:</strong> ${esc(ms.objective || '')}</div>
      ${
        ms.validCount > 0
          ? `<div class="grid-2">
               ${(ms.fieldSummaries || [])
                 .map(
                   (fs: any, idx: number) => `
                   <div class="panel">
                     <div class="panel-title">${esc(idx + 1)}. ${esc(fs.label)}</div>
                     ${renderHorizontalBars(
                       (fs.topOptions || []).slice(0, 7).map((o: any) => ({
                         label: o.label,
                         value: Number(o.percentage || 0),
                         maxValue: 100,
                         displayValue: `${o.count} (${o.percentage}%)`,
                         color: idx === 0 ? '#244C40' : idx === 1 ? '#789BBF' : idx === 2 ? '#D4A052' : '#397B69',
                       }))
                     )}
                     ${
                       fs.others && fs.others.length
                         ? `<div class="other-note"><strong>Usulan tambahan ("Lainnya"):</strong> ${esc(fs.others.join('; '))}</div>`
                         : ''
                     }
                   </div>`
                 )
                 .join('')}
             </div>
             ${renderHighlightList(ms.highlights || [], 'info')}`
          : `<p class="muted">Belum ada data refleksi standar minimum instrumen.</p>`
      }
    </section>`;

  // BAB 8: LATIHAN MATRIKS RACI (HIGHLIGHT & KESELARASAN, TANPA DETAIL INDIVIDU)
  const raci = m.raciMatrix || {};
  const ch8Html = `
    <section class="chapter page-break">
      <div class="ch-head">
        <span class="ch-num">08</span>
        <div>
          <h2>Pemetaan Matriks RACI &amp; Kejelasan Kewenangan</h2>
          <div class="ch-sub">Sesi 5 · Highlight Keselarasan Peran R &amp; A pada 12 Situasi Kunci (${esc(raci.validCount ?? 0)} responden)</div>
        </div>
      </div>
      <div class="obj-box"><strong>Objektif:</strong> ${esc(raci.objective || '')}</div>
      ${
        raci.validCount > 0
          ? `<div class="kpi-row">
               <div class="mini-kpi"><span>Rata-Rata Kesepakatan Pemegang Keputusan (A)</span><strong>${esc(raci.averageAgreementPct)}%</strong></div>
               <div class="mini-kpi"><span>Situasi dengan Keselarasan Kuat (≥70%)</span><strong style="color:#397B69;">${esc(raci.strongAgreementCount)} / ${esc(raci.totalEvaluatedSituations)}</strong></div>
               <div class="mini-kpi"><span>Situasi Perlu Penyelarasan / Seri / Belum Jelas</span><strong style="color:#C94B4B;">${esc(raci.needClarificationCount)}</strong></div>
             </div>
             ${renderHighlightList(raci.highlights || [], 'warn')}
             <table>
               <thead>
                 <tr>
                   <th style="width:28%;">Situasi Keputusan Proyek</th>
                   <th style="width:21%;">Dominan Responsible (R)</th>
                   <th style="width:23%;">Dominan Accountable (A)</th>
                   <th style="width:14%;text-align:center;">Kesepakatan A</th>
                   <th style="width:14%;text-align:center;">Status</th>
                 </tr>
               </thead>
               <tbody>
                 ${(raci.situations || [])
                   .map(
                     (s: any) => `
                     <tr>
                       <td class="td-key">${esc(s.title)}</td>
                       <td>${esc(s.dominantR)}</td>
                       <td><strong>${esc(s.dominantA)}</strong></td>
                       <td style="text-align:center;">${esc(s.agreementAPct)}%${s.unclearPct > 0 ? `<div class="small muted">Belum jelas ${esc(s.unclearPct)}%</div>` : ''}</td>
                       <td style="text-align:center;">
                         <span class="pill ${s.needsClarification ? 'pill-amber' : 'pill-green'}">
                           ${s.needsClarification ? 'Perlu Penyelarasan' : 'Selaras'}
                         </span>
                       </td>
                     </tr>`
                   )
                   .join('')}
               </tbody>
             </table>
             <div class="small muted" style="margin-top:4px;"><em>Catatan: ${esc(raci.limitation || '')}</em></div>`
          : `<p class="muted">Belum ada data pemetaan RACI.</p>`
      }
    </section>`;

  // BAB 9: DINDING GAGASAN PERBAIKAN ORGANISASI (POLA, TREN & GAGASAN)
  const iw = m.ideaWallReport || {};
  const ch9Html = `
    <section class="chapter page-break">
      <div class="ch-head">
        <span class="ch-num">09</span>
        <div>
          <h2>Dinding Gagasan Perbaikan Organisasi</h2>
          <div class="ch-sub">Sesi 5 · Tren Tema, Prioritas Suara, &amp; Peta Aspirasi Anonim (${esc(iw.totalIdeas ?? 0)} gagasan)</div>
        </div>
      </div>
      <div class="obj-box"><strong>Objektif:</strong> ${esc(iw.objective || '')}</div>
      ${
        iw.totalIdeas > 0
          ? `<div class="grid-2">
               <div class="panel">
                 <div class="panel-title">Tren Kategori Gagasan Perbaikan</div>
                 ${renderHorizontalBars(
                   (iw.categoryDistribution || []).map((c: any) => ({
                     label: c.label,
                     value: Number(c.percentage || 0),
                     maxValue: 100,
                     displayValue: `${c.count} gagasan (${c.percentage}%)`,
                     color: '#244C40',
                   }))
                 )}
               </div>
               <div class="panel panel-green">
                 <div class="panel-title" style="color:#244C40;">Top 5 Gagasan Prioritas (Berdasarkan Suara)</div>
                 <ol class="top-ideas">
                   ${(iw.topFive || [])
                     .map(
                       (item: any) => `
                       <li>
                         <div><span class="pill pill-green">${esc(item.category)}</span> <strong style="color:#397B69;">${esc(item.voteCount)} suara</strong></div>
                         <div style="margin-top:2px;">${esc(item.ideaText)}</div>
                       </li>`
                     )
                     .join('')}
                 </ol>
               </div>
             </div>
             ${renderHighlightList(iw.highlights || [], 'green')}
             <div class="panel-title" style="margin:8px 0 4px;">Peta Lengkap Gagasan Anonim Dikelompokkan per Kategori</div>
             <div class="grid-2">
               ${(iw.groupedByCategory || [])
                 .map(
                   (grp: any) => `
                   <div class="panel">
                     <div class="row-head"><strong>${esc(grp.category)}</strong><span class="pill pill-amber">${esc(grp.count)} gagasan</span></div>
                     <ul class="compact-list">
                       ${(grp.ideas || [])
                         .map(
                           (id: any) =>
                             `<li>${esc(id.ideaText)}${id.voteCount > 0 ? ` <strong style="color:#397B69;">(${esc(id.voteCount)} suara)</strong>` : ''}</li>`
                         )
                         .join('')}
                     </ul>
                   </div>`
                 )
                 .join('')}
             </div>`
          : `<p class="muted">Belum ada gagasan perbaikan organisasi yang masuk.</p>`
      }
    </section>`;

  // BAB 10: KOMITMEN PERBAIKAN 30 HARI
  const cm = m.actionCommitments || {};
  const ch10Html = `
    <section class="chapter page-break">
      <div class="ch-head">
        <span class="ch-num">10</span>
        <div>
          <h2>Komitmen Perbaikan 30 Hari</h2>
          <div class="ch-sub">Sesi 6 · Rekap Pola Perubahan PM &amp; Kebutuhan Dukungan Organisasi (${esc(cm.respondentCount ?? 0)} peserta · ${esc(cm.totalItems ?? 0)} butir)</div>
        </div>
      </div>
      <div class="obj-box"><strong>Objektif:</strong> ${esc(cm.objective || '')}</div>
      ${
        cm.totalItems > 0
          ? `<div class="kpi-row-4">
               ${(cm.quadrants || [])
                 .map(
                   (q: any) => `
                   <div class="mini-kpi">
                     <span>${esc(q.label)}</span>
                     <strong>${esc(q.count)} <span class="small muted">(${esc(q.percentage)}%)</span></strong>
                   </div>`
                 )
                 .join('')}
             </div>
             ${renderHighlightList(cm.highlights || [], 'green')}
             ${
               (cm.supportRequests || []).length > 0
                 ? `<div class="callout-mgmt" style="margin-bottom:8px;">
                      <strong>Sorotan Khusus untuk Manajemen — Dukungan Organisasi yang Dibutuhkan PM:</strong>
                      <ul class="compact-list" style="margin-top:4px;">
                        ${cm.supportRequests
                          .map(
                            (sr: any) =>
                              `<li><strong>${esc(sr.action)}</strong>${sr.support && sr.support !== '-' ? ` — <em>Pihak terkait: ${esc(sr.support)}</em>` : ''}${sr.deadline && sr.deadline !== '-' ? ` (Target: ${esc(sr.deadline)})` : ''}</li>`
                          )
                          .join('')}
                      </ul>
                    </div>`
                 : ''
             }
             <div class="panel-title" style="margin:8px 0 4px;">Rekap Anonim Komitmen 30 Hari per Kuadran</div>
             ${(cm.quadrants || [])
               .filter((q: any) => q.items.length > 0)
               .map(
                 (q: any) => `
                 <div style="margin-bottom:8px;">
                   <div class="quad-banner quad-${esc(q.id.toLowerCase())}">${esc(q.label)} — ${esc(q.subtitle)} (${esc(q.count)} butir)</div>
                   <table>
                     <thead><tr><th style="width:42%;">Tindakan Konkret</th><th style="width:28%;">Indikator Keberhasilan</th><th style="width:14%;">Tenggat</th><th style="width:16%;">Pihak Terlibat</th></tr></thead>
                     <tbody>
                       ${q.items
                         .map(
                           (it: any) =>
                             `<tr><td>${esc(it.action)}</td><td>${esc(it.indicator)}</td><td>${esc(it.deadline)}</td><td>${esc(it.support)}</td></tr>`
                         )
                         .join('')}
                     </tbody>
                   </table>
                 </div>`
               )
               .join('')}`
          : `<p class="muted">Belum ada komitmen perbaikan 30 hari yang tersimpan.</p>`
      }
    </section>`;

  // BAB 11: EVALUASI PEMBELAJARAN
  const ev = m.trainingEvaluation || {};
  const ch11Html = `
    <section class="chapter page-break">
      <div class="ch-head">
        <span class="ch-num">11</span>
        <div>
          <h2>Evaluasi Pembelajaran</h2>
          <div class="ch-sub">Sesi 6 · Tingkat Kepuasan, Relevansi, &amp; Pola Umpan Balik Peserta (${esc(ev.validCount ?? 0)} responden)</div>
        </div>
      </div>
      <div class="obj-box"><strong>Objektif:</strong> ${esc(ev.objective || '')}</div>
      ${
        ev.validCount > 0
          ? `<div class="grid-2-uneven">
               <div class="panel">
                 <div class="panel-title">Skor Rata-Rata per Aspek Evaluasi (Skala 1–5)</div>
                 ${renderHorizontalBars(
                   (ev.scoreDetails || []).map((sd: any) => ({
                     label: sd.label,
                     value: Number(sd.mean || 0),
                     maxValue: 5,
                     displayValue: `${sd.mean} / 5 (${sd.highRatingPct}% skor 4–5)`,
                     color: sd.mean >= 4 ? '#397B69' : sd.mean >= 3.2 ? '#D4A052' : '#C94B4B',
                   }))
                 )}
               </div>
               <div class="mini-kpi" style="justify-content:center;">
                 <span>Skor Evaluasi Keseluruhan</span>
                 <strong style="color:#244C40;">${esc(ev.overallAverage)} / 5,00</strong>
                 <p class="small muted" style="margin:6px 0 0;">${esc(ev.overallPositivePct)}% penilaian berada pada kategori Baik hingga Sangat Baik (skor 4–5).</p>
               </div>
             </div>
             ${renderHighlightList(ev.highlights || [], 'info')}
             <div class="grid-3" style="margin-top:8px;">
               <div class="panel panel-green">
                 <div class="panel-title" style="color:#244C40;">Pembelajaran Paling Penting</div>
                 ${
                   (ev.keyLearnings || []).length
                     ? `<ul class="compact-list">${ev.keyLearnings.map((x: string) => `<li>${esc(x)}</li>`).join('')}</ul>`
                     : `<p class="small muted">Belum ada catatan.</p>`
                 }
               </div>
               <div class="panel panel-warn">
                 <div class="panel-title" style="color:#8A5A12;">Materi yang Masih Perlu Penguatan</div>
                 ${
                   (ev.needStrengthening || []).length
                     ? `<ul class="compact-list">${ev.needStrengthening.map((x: string) => `<li>${esc(x)}</li>`).join('')}</ul>`
                     : `<p class="small muted">Belum ada catatan.</p>`
                 }
               </div>
               <div class="panel">
                 <div class="panel-title">Saran Pengembangan Pelatihan</div>
                 ${
                   (ev.suggestions || []).length
                     ? `<ul class="compact-list">${ev.suggestions.map((x: string) => `<li>${esc(x)}</li>`).join('')}</ul>`
                     : `<p class="small muted">Belum ada catatan.</p>`
                 }
               </div>
             </div>
             <div class="small muted" style="margin-top:6px;"><em>Catatan metodologis: ${esc(ev.limitation || '')}</em></div>`
          : `<p class="muted">Belum ada isian evaluasi pembelajaran.</p>`
      }
    </section>`;

  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>Laporan_Komprehensif_Manajemen_RUANG_PM_${esc(batch.batchCode || 'batch')}</title>
<style>
  @page { size: A4 portrait; margin: 13mm 14mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color: #25332D; margin: 0; font-size: 9pt; line-height: 1.44; }
  .cover { background: linear-gradient(135deg, #1E3F35 0%, #244C40 52%, #397B69 100%); color: #fff; padding: 15mm 16mm; border-radius: 10px; margin-bottom: 10px; }
  .cover-badge { display: inline-block; background: rgba(255,255,255,0.18); padding: 3.5px 11px; border-radius: 999px; font-size: 8pt; font-weight: 700; letter-spacing: 0.06em; }
  .cover h1 { margin: 8px 0 3px; font-size: 20pt; line-height: 1.18; color: #fff; }
  .cover-sub { font-size: 10pt; opacity: 0.94; margin: 0 0 8px; }
  .cover-meta { font-size: 8.6pt; opacity: 0.88; border-top: 1px solid rgba(255,255,255,0.22); padding-top: 7px; }
  .kpi-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 8px 0 10px; }
  .kpi-row-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin: 8px 0 10px; }
  .kpi-card { border: 1px solid #D3E0D8; border-top: 3.5px solid #244C40; border-radius: 8px; padding: 9px 12px; background: #F7F9F7; }
  .kpi-lbl { font-size: 8pt; color: #66756E; font-weight: 600; }
  .kpi-val { font-size: 18pt; font-weight: 800; color: #244C40; margin-top: 2px; }
  .mini-kpi { border: 1px solid #D8E2DC; border-radius: 8px; padding: 9px 11px; background: #F7F9F7; display: flex; flex-direction: column; break-inside: avoid; }
  .mini-kpi span { font-size: 7.8pt; color: #66756E; font-weight: 600; }
  .mini-kpi strong { font-size: 15pt; font-weight: 800; color: #244C40; margin-top: 2px; }
  .disclaimer { background: #FCF6E8; border-left: 4px solid #D4A052; padding: 7px 10px; border-radius: 5px; margin: 0 0 12px; font-size: 8.1pt; color: #4A3A1A; }
  .chapter { margin-top: 6px; }
  .page-break { page-break-before: always; break-before: page; }
  .ch-head { display: flex; align-items: center; gap: 10px; border-bottom: 2px solid #244C40; padding-bottom: 6px; margin-bottom: 8px; page-break-after: avoid; break-after: avoid; }
  .ch-num { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 7px; background: #244C40; color: #fff; font-weight: 800; font-size: 10.5pt; flex-shrink: 0; }
  .ch-head h2 { margin: 0; font-size: 13pt; color: #244C40; line-height: 1.2; }
  .ch-sub { font-size: 8pt; color: #66756E; margin-top: 1px; }
  .obj-box { background: #F2F6F3; border-left: 3.5px solid #397B69; padding: 6px 10px; border-radius: 4px; margin-bottom: 9px; font-size: 8.4pt; }
  .panel { border: 1px solid #DCE5DF; border-radius: 8px; padding: 9px 11px; background: #fff; break-inside: avoid; }
  .panel-green { background: #F4F9F5; border-color: #C7DDD0; }
  .panel-warn { background: #FDF8EC; border-color: #E8D2A3; }
  .panel-title { font-size: 8.6pt; font-weight: 700; color: #244C40; margin-bottom: 6px; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; align-items: start; }
  .grid-2-uneven { display: grid; grid-template-columns: 1.25fr 1fr; gap: 9px; align-items: stretch; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; align-items: start; }
  .radar-layout { display: grid; grid-template-columns: 1.35fr 1fr; gap: 9px; align-items: start; }
  .radar-box { display: flex; justify-content: center; align-items: center; }
  .radar-box svg { max-width: 100%; height: auto; }
  .stack-sm { display: flex; flex-direction: column; gap: 7px; }
  .donut-wrap { display: flex; align-items: center; gap: 12px; }
  .donut-legend { display: flex; flex-direction: column; gap: 7px; flex: 1; }
  .legend-item { display: flex; align-items: flex-start; gap: 7px; }
  .dot { width: 10px; height: 10px; border-radius: 50%; margin-top: 3px; flex-shrink: 0; }
  .legend-title { font-size: 8pt; font-weight: 600; color: #25332D; }
  .legend-num { font-size: 9.5pt; font-weight: 800; color: #244C40; }
  .bars { display: flex; flex-direction: column; gap: 6px; }
  .bar-row { break-inside: avoid; }
  .bar-head { display: flex; justify-content: space-between; gap: 6px; font-size: 8pt; margin-bottom: 2px; }
  .bar-lbl { color: #25332D; font-weight: 600; }
  .bar-val { color: #244C40; font-weight: 700; white-space: nowrap; }
  .bar-track { height: 7.5px; background: #E9EFEA; border-radius: 999px; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 999px; }
  .bar-sub { font-size: 7.3pt; color: #66756E; margin-top: 1.5px; }
  .hl-box { border-radius: 7px; padding: 8px 11px; margin: 9px 0; break-inside: avoid; }
  .hl-green { background: #EFF7F2; border-left: 4px solid #397B69; }
  .hl-info { background: #EEF4FA; border-left: 4px solid #789BBF; }
  .hl-warn { background: #FCF6E8; border-left: 4px solid #D4A052; }
  .hl-title { font-size: 8.5pt; font-weight: 800; color: #244C40; margin-bottom: 3px; }
  .hl-box ul { margin: 0; padding-left: 16px; font-size: 8.3pt; }
  .hl-box li { margin-bottom: 2.5px; }
  .callout-mgmt { background: #F2F7F4; border: 1px solid #C6DCD0; border-left: 4px solid #244C40; padding: 8px 11px; border-radius: 6px; margin-top: 8px; font-size: 8.3pt; break-inside: avoid; }
  .compact-list { margin: 3px 0 0; padding-left: 15px; font-size: 8pt; }
  .compact-list li { margin-bottom: 2.5px; }
  .top-ideas { margin: 0; padding-left: 16px; font-size: 8.1pt; }
  .top-ideas li { margin-bottom: 5px; }
  .row-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 3px; }
  .other-note { margin-top: 6px; padding-top: 5px; border-top: 1px dashed #D3DFD7; font-size: 7.6pt; color: #4A5A53; }
  table { width: 100%; border-collapse: collapse; margin: 5px 0 8px; font-size: 7.9pt; }
  th, td { border: 1px solid #D5DFD7; padding: 4.5px 6px; text-align: left; vertical-align: top; word-wrap: break-word; overflow-wrap: break-word; }
  th { background: #244C40; color: #fff; font-weight: 700; }
  tr { page-break-inside: avoid; break-inside: avoid; }
  tr:nth-child(even) td { background: #F8FAF8; }
  .td-key { font-weight: 700; color: #244C40; }
  .pill { display: inline-block; padding: 1.5px 7px; border-radius: 999px; font-size: 7.4pt; font-weight: 700; white-space: nowrap; }
  .pill-green { background: #DCEBE1; color: #244C40; }
  .pill-amber { background: #F8E8C6; color: #7C520C; }
  .pill-red { background: #FADDDD; color: #8C2323; }
  .quad-banner { padding: 4.5px 9px; border-radius: 5px 5px 0 0; font-size: 8.2pt; font-weight: 800; color: #fff; page-break-after: avoid; }
  .quad-hentikan { background: #B84242; }
  .quad-perbaiki { background: #C28C32; }
  .quad-mulai { background: #397B69; }
  .quad-dukungan { background: #4B749F; }
  .small { font-size: 7.8pt; }
  .muted { color: #66756E; }
</style>
</head>
<body>
  <div class="cover">
    <div class="cover-badge">LAPORAN KOMPREHENSIF PELATIHAN UNTUK MANAJEMEN · YAYASAN PENABULU</div>
    <h1>RUANG PM — ${esc(batch.batchName || batch.batchCode)}</h1>
    <p class="cover-sub">Dari Menjalankan Kegiatan Menuju Mengelola Proyek</p>
    <div class="cover-meta">
      Kode Angkatan: <strong>${esc(batch.batchCode)}</strong> · Tanggal Pelatihan: ${esc(batch.trainingDate)} · Tanggal Laporan: ${esc(orgReport.generatedAt)}
    </div>
  </div>

  <div class="kpi-row">
    <div class="kpi-card"><div class="kpi-lbl">1. Peserta Aktif</div><div class="kpi-val">${esc(overview.participantCount ?? 0)}</div></div>
    <div class="kpi-card"><div class="kpi-lbl">2. Total Isian Latihan Terkirim</div><div class="kpi-val">${esc(overview.totalSubmittedResponses ?? 0)}</div></div>
    <div class="kpi-card"><div class="kpi-lbl">3. Gagasan Perbaikan Masuk</div><div class="kpi-val">${esc(overview.approvedIdeasCount ?? 0)}</div></div>
  </div>

  <div class="disclaimer">${esc(orgReport.disclaimer || '')}</div>

  ${ch1Html}
  ${ch2Html}
  ${ch3Html}
  ${ch4Html}
  ${ch5Html}
  ${ch6Html}
  ${ch7Html}
  ${ch8Html}
  ${ch9Html}
  ${ch10Html}
  ${ch11Html}
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    iframe.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => iframe.remove(), 2000);
    }
  };
  window.setTimeout(triggerPrint, 350);
}

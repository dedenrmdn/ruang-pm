'use client';

import { useState } from 'react';
import type { RiskThresholds } from '@/lib/types';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({
  segments,
  centerLabel,
  centerValue,
  size = 210,
}: {
  segments: DonutSegment[];
  centerLabel?: string;
  centerValue?: string;
  size?: number;
}) {
  const total = segments.reduce((acc, s) => acc + Math.max(0, Number(s.value) || 0), 0);
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.25rem' }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 200 200"
        role="img"
        aria-label={centerLabel || 'Grafik donat'}
        style={{ flexShrink: 0 }}
      >
        <circle cx="100" cy="100" r={radius} fill="none" stroke="#E1E7E2" strokeWidth="26" />
        {total > 0 &&
          segments.map((seg, idx) => {
            const val = Math.max(0, Number(seg.value) || 0);
            const dash = (val / total) * circumference;
            const currentOffset = offset;
            offset += dash;
            return (
              <circle
                key={idx}
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="26"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-currentOffset}
                transform="rotate(-90 100 100)"
              />
            );
          })}
        {centerValue && (
          <text x="100" y="96" textAnchor="middle" fontSize="22" fontWeight="800" fill="#244C40">
            {centerValue}
          </text>
        )}
        {centerLabel && (
          <text x="100" y="118" textAnchor="middle" fontSize="11" fill="#66756E">
            {centerLabel}
          </text>
        )}
      </svg>

      <div className="stack-sm" style={{ flex: 1, minWidth: 180 }}>
        {segments.map((seg, idx) => (
          <div key={idx} className="row-between" style={{ fontSize: '0.92rem' }}>
            <span className="row" style={{ gap: '0.5rem' }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: seg.color, display: 'inline-block' }} />
              <span>{seg.label}</span>
            </span>
            <strong style={{ color: 'var(--green-dark)' }}>{seg.value}%</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StackedThreeBar({ segments }: { segments: DonutSegment[] }) {
  const total = segments.reduce((a, s) => a + Math.max(0, s.value), 0) || 100;
  return (
    <div className="stack-sm">
      <div
        role="img"
        aria-label="Grafik batang bertumpuk tiga kategori"
        style={{
          display: 'flex',
          width: '100%',
          height: 30,
          borderRadius: 8,
          overflow: 'hidden',
          background: '#E1E7E2',
        }}
      >
        {segments.map((s, idx) => {
          const pct = (Math.max(0, s.value) / total) * 100;
          if (pct <= 0) return null;
          return (
            <div
              key={idx}
              title={`${s.label}: ${s.value}%`}
              style={{
                width: `${pct}%`,
                background: s.color,
                color: '#fff',
                fontSize: '0.78rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
              }}
            >
              {pct >= 12 ? `${s.value}%` : ''}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalBarChart({
  items,
  maxValue = 100,
  unit = '%',
  color = '#397B69',
}: {
  items: { label: string; value: number; subtitle?: string; color?: string }[];
  maxValue?: number;
  unit?: string;
  color?: string;
}) {
  const safeMax = maxValue > 0 ? maxValue : Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="stack-sm">
      {items.map((item, idx) => {
        const pct = Math.min(100, Math.max(0, (item.value / safeMax) * 100));
        return (
          <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <div className="row-between" style={{ fontSize: '0.9rem' }}>
              <span style={{ fontWeight: 500 }}>{item.label}</span>
              <strong style={{ color: 'var(--green-dark)' }}>
                {item.value}
                {unit}
                {item.subtitle ? <span className="muted" style={{ fontWeight: 400 }}> ({item.subtitle})</span> : null}
              </strong>
            </div>
            <div style={{ width: '100%', height: 12, background: '#E9EFEA', borderRadius: 999, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  background: item.color || color,
                  borderRadius: 999,
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function GroupedTargetActualChart({
  items,
}: {
  items: { aspect: string; target: number; actual: number }[];
}) {
  return (
    <div className="stack-md">
      <div className="row" style={{ fontSize: '0.85rem' }}>
        <span className="row" style={{ gap: '0.35rem' }}>
          <span style={{ width: 12, height: 12, background: '#789BBF', borderRadius: 3, display: 'inline-block' }} />
          Target Periode Berjalan
        </span>
        <span className="row" style={{ gap: '0.35rem' }}>
          <span style={{ width: 12, height: 12, background: '#244C40', borderRadius: 3, display: 'inline-block' }} />
          Realisasi Aktual
        </span>
      </div>
      <div className="stack-sm">
        {items.map((it, idx) => {
          const diff = it.actual - it.target;
          return (
            <div key={idx} style={{ padding: '0.45rem 0', borderBottom: '1px solid #eef2ef' }}>
              <div className="row-between" style={{ fontSize: '0.9rem', marginBottom: '0.3rem' }}>
                <strong>{it.aspect}</strong>
                <span className="text-sm">
                  Target <strong>{it.target}%</strong> · Realisasi <strong>{it.actual}%</strong>{' '}
                  <span style={{ color: diff >= 0 ? '#244C40' : '#C94B4B', fontWeight: 700 }}>
                    ({diff >= 0 ? `+${diff}` : diff} poin)
                  </span>
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ width: '100%', height: 10, background: '#edf2f7', borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(100, it.target)}%`, height: '100%', background: '#789BBF' }} />
                </div>
                <div style={{ width: '100%', height: 10, background: '#e8efeb', borderRadius: 999, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.min(100, it.actual)}%`,
                      height: '100%',
                      background: it.aspect.toLowerCase().includes('anggaran') && diff > 10 ? '#D4A052' : '#244C40',
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RadarChart({
  axes,
  maxValue = 5,
  size = 340,
}: {
  axes: { label: string; value: number }[];
  maxValue?: number;
  size?: number;
}) {
  if (!axes.length) return null;
  const cx = 180;
  const cy = 170;
  const rMax = 110;
  const n = axes.length;

  const pointFor = (idx: number, val: number) => {
    const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
    const ratio = Math.max(0, Math.min(1, val / maxValue));
    return {
      x: cx + rMax * ratio * Math.cos(angle),
      y: cy + rMax * ratio * Math.sin(angle),
    };
  };

  const rings = [0.2, 0.4, 0.6, 0.8, 1];
  const polyPoints = axes.map((a, idx) => {
    const p = pointFor(idx, a.value);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  });

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem' }}>
      <svg
        viewBox="0 0 360 340"
        style={{ width: '100%', maxWidth: size, height: 'auto' }}
        role="img"
        aria-label="Grafik radar penilaian dimensi"
      >
        {rings.map((ratio, rIdx) => {
          const pts = axes
            .map((_, idx) => {
              const p = pointFor(idx, ratio * maxValue);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return <polygon key={rIdx} points={pts} fill="none" stroke="#DCE5DE" strokeWidth="1" />;
        })}

        {axes.map((a, idx) => {
          const end = pointFor(idx, maxValue);
          const lblPos = pointFor(idx, maxValue * 1.24);
          const shortLbl = a.label.length > 20 ? `${a.label.slice(0, 18)}…` : a.label;
          return (
            <g key={idx}>
              <line x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="#DCE5DE" strokeWidth="1" />
              <text
                x={lblPos.x}
                y={lblPos.y}
                textAnchor={lblPos.x < cx - 10 ? 'end' : lblPos.x > cx + 10 ? 'start' : 'middle'}
                fontSize="10"
                fontWeight="600"
                fill="#25332D"
              >
                {shortLbl}
              </text>
            </g>
          );
        })}

        <polygon points={polyPoints.join(' ')} fill="rgba(57, 123, 105, 0.28)" stroke="#244C40" strokeWidth="2.2" />
        {axes.map((a, idx) => {
          const p = pointFor(idx, a.value);
          return <circle key={idx} cx={p.x} cy={p.y} r="4.2" fill="#244C40" />;
        })}
      </svg>

      <details style={{ width: '100%' }}>
        <summary className="text-sm muted" style={{ cursor: 'pointer' }}>
          Lihat data tabel grafik radar (aksesibilitas)
        </summary>
        <div className="table-wrap" style={{ marginTop: '0.5rem' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Dimensi</th>
                <th>Skor</th>
              </tr>
            </thead>
            <tbody>
              {axes.map((a, i) => (
                <tr key={i}>
                  <td>{a.label}</td>
                  <td>
                    <strong>{a.value}</strong> / {maxValue}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export function RiskMatrix5x5({
  likelihoodBefore,
  impactBefore,
  likelihoodAfter,
  impactAfter,
  thresholds,
}: {
  likelihoodBefore: number;
  impactBefore: number;
  likelihoodAfter: number;
  impactAfter: number;
  thresholds?: RiskThresholds;
}) {
  const lowMax = thresholds?.lowMax ?? 4;
  const medMax = thresholds?.mediumMax ?? 14;

  const cellBg = (score: number) => {
    if (score <= lowMax) return '#DCEBE1';
    if (score <= medMax) return '#F9E6BC';
    return '#F5C4C4';
  };

  return (
    <div className="stack-sm">
      <div className="row text-sm">
        <span className="badge badge-red">● Awal ({likelihoodBefore}×{impactBefore}={likelihoodBefore * impactBefore})</span>
        <span className="badge badge-green">★ Setelah Mitigasi ({likelihoodAfter}×{impactAfter}={likelihoodAfter * impactAfter})</span>
      </div>
      <div className="risk-grid" role="img" aria-label="Peta risiko 5 kali 5 awal dan setelah mitigasi">
        {[5, 4, 3, 2, 1].map((l) => (
          <div key={`row-${l}`} style={{ display: 'contents' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.78rem', fontWeight: 700, color: '#66756E' }}>
              K{l}
            </div>
            {[1, 2, 3, 4, 5].map((im) => {
              const score = l * im;
              const isBefore = l === likelihoodBefore && im === impactBefore;
              const isAfter = l === likelihoodAfter && im === impactAfter;
              return (
                <div
                  key={`${l}-${im}`}
                  className="risk-cell"
                  style={{
                    background: cellBg(score),
                    border: isBefore || isAfter ? '2px solid #244C40' : '1px solid rgba(0,0,0,0.06)',
                  }}
                >
                  <span>{score}</span>
                  <div style={{ display: 'flex', gap: 2, fontSize: '0.68rem' }}>
                    {isBefore && <span title="Risiko Awal" style={{ color: '#8c2323' }}>●</span>}
                    {isAfter && <span title="Setelah Mitigasi" style={{ color: '#244C40' }}>★</span>}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
        <div />
        {[1, 2, 3, 4, 5].map((im) => (
          <div key={`d-${im}`} style={{ textAlign: 'center', fontSize: '0.78rem', fontWeight: 700, color: '#66756E' }}>
            D{im}
          </div>
        ))}
      </div>
      <div className="muted text-sm">Sumbu vertikal (K1–K5) = Kemungkinan · Sumbu horizontal (D1–D5) = Dampak</div>
    </div>
  );
}

export function GroupHealthMatrix({
  matrix,
  groups,
}: {
  matrix: {
    dimensionId: string;
    dimensionLabel: string;
    agreementPct: number;
    cells: {
      groupId: string;
      groupName: string;
      status: string;
      evidence: string;
      neededInfo: string;
      potentialImpact: string;
      recommendedAction: string;
    }[];
  }[];
  groups: { groupId: string; groupName: string }[];
}) {
  const [selectedCell, setSelectedCell] = useState<{
    dimLabel: string;
    groupName: string;
    status: string;
    evidence: string;
    neededInfo: string;
    potentialImpact: string;
    recommendedAction: string;
  } | null>(null);

  const badgeStyle = (status: string) => {
    if (status === 'hijau') return { bg: '#DCEBE1', color: '#244C40', label: '● Hijau' };
    if (status === 'kuning') return { bg: '#FBF1DE', color: '#7A5417', label: '▲ Kuning' };
    if (status === 'merah') return { bg: '#FBE5E5', color: '#8C2323', label: '■ Merah' };
    return { bg: '#EBEFEC', color: '#55635D', label: '? Belum Cukup Data' };
  };

  return (
    <div className="stack-md">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Dimensi Kesehatan Proyek</th>
              {groups.map((g) => (
                <th key={g.groupId}>{g.groupName}</th>
              ))}
              <th>Kesepakatan</th>
            </tr>
          </thead>
          <tbody>
            {matrix.map((row) => (
              <tr key={row.dimensionId}>
                <td style={{ fontWeight: 600 }}>{row.dimensionLabel}</td>
                {row.cells.map((cell) => {
                  const st = badgeStyle(cell.status);
                  return (
                    <td key={cell.groupId}>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCell({
                            dimLabel: row.dimensionLabel,
                            groupName: cell.groupName,
                            status: st.label,
                            evidence: cell.evidence,
                            neededInfo: cell.neededInfo,
                            potentialImpact: cell.potentialImpact,
                            recommendedAction: cell.recommendedAction,
                          })
                        }
                        style={{
                          background: st.bg,
                          color: st.color,
                          border: '1px solid rgba(0,0,0,0.08)',
                          borderRadius: 6,
                          padding: '0.32rem 0.6rem',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                        }}
                      >
                        {st.label}
                      </button>
                    </td>
                  );
                })}
                <td>
                  <strong>{row.agreementPct}%</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="muted text-sm">Klik sel warna pada matriks di atas untuk membaca bukti, kebutuhan informasi, dan tindakan kelompok.</div>

      {selectedCell && (
        <div className="callout callout-info stack-sm">
          <div className="row-between">
            <strong>
              {selectedCell.groupName} — {selectedCell.dimLabel} ({selectedCell.status})
            </strong>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedCell(null)}>
              Tutup Detail
            </button>
          </div>
          <div>
            <strong>Bukti / Alasan:</strong> {selectedCell.evidence || '-'}
          </div>
          <div>
            <strong>Informasi Tambahan yang Dibutuhkan:</strong> {selectedCell.neededInfo || '-'}
          </div>
          <div>
            <strong>Potensi Dampak:</strong> {selectedCell.potentialImpact || '-'}
          </div>
          <div>
            <strong>Tindakan Disarankan:</strong> {selectedCell.recommendedAction || '-'}
          </div>
        </div>
      )}
    </div>
  );
}

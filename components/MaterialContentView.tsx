'use client';

import type { MaterialContent } from '@/lib/types';
import { RiskMatrix5x5 } from './Charts';

export function MaterialContentView({ content, large = false }: { content?: MaterialContent | null; large?: boolean }) {
  if (!content) return null;
  return (
    <div className="stack-md" style={large ? { fontSize: '1.12rem' } : undefined}>
      {content.lead && (
        <p style={{ fontSize: large ? '1.3rem' : '1.08rem', fontWeight: 600, color: 'var(--green-dark)', margin: 0 }}>
          {content.lead}
        </p>
      )}

      {content.visual === 'risk_matrix_example' && (
        <div
          className="card"
          style={{
            background: '#fafcfa',
            borderColor: 'var(--green-primary)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: '1.25rem',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <RiskMatrix5x5 likelihoodBefore={4} impactBefore={4} likelihoodAfter={2} impactAfter={4} />
          </div>
          <div className="stack-sm" style={{ fontSize: '0.94rem' }}>
            <strong style={{ color: 'var(--green-dark)', fontSize: '1.05rem' }}>
              Contoh Visual Pergeseran Skor Risiko
            </strong>
            <div>
              <span className="badge badge-red">● Risiko Awal: K4 × D4 = 16 (Zona Tinggi)</span>
            </div>
            <div>
              <span className="badge badge-yellow">★ Setelah Mitigasi: K2 × D4 = 8 (Zona Sedang)</span>
            </div>
            <p className="muted" style={{ margin: '0.25rem 0 0' }}>
              Mitigasi berhasil menggeser titik risiko ke bawah (menurunkan kemungkinan dari K4 ke K2) sehingga skor turun <strong>8 poin</strong>.
            </p>
            <div className="row" style={{ gap: '0.4rem', marginTop: '0.25rem' }}>
              <span className="badge badge-green">1–4 Rendah</span>
              <span className="badge badge-yellow">5–14 Sedang</span>
              <span className="badge badge-red">15–25 Tinggi</span>
            </div>
          </div>
        </div>
      )}

      {Array.isArray(content.paragraphs) &&
        content.paragraphs.map((p, idx) => (
          <p key={idx} style={{ margin: 0, lineHeight: 1.65 }}>
            {p}
          </p>
        ))}

      {Array.isArray(content.highlights) && content.highlights.length > 0 && (
        <ul style={{ margin: 0, paddingLeft: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          {content.highlights.map((h, idx) => (
            <li key={idx} style={{ lineHeight: 1.55 }}>
              {h}
            </li>
          ))}
        </ul>
      )}

      {Array.isArray(content.steps) && content.steps.length > 0 && (
        <div className="grid-2" style={{ gap: '0.75rem' }}>
          {content.steps.map((st, idx) => (
            <div
              key={idx}
              style={{
                background: '#f8faf8',
                border: '1px solid var(--border-subtle)',
                borderRadius: '10px',
                padding: '0.85rem 1rem',
              }}
            >
              <div style={{ fontWeight: 700, color: 'var(--green-dark)', marginBottom: '0.25rem' }}>{st.title}</div>
              <div style={{ color: 'var(--text-primary)', fontSize: large ? '1rem' : '0.93rem' }}>{st.text}</div>
            </div>
          ))}
        </div>
      )}

      {content.table && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {content.table.headers.map((h, i) => (
                  <th key={i}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {content.table.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} style={cIdx === 0 ? { fontWeight: 600, color: 'var(--green-dark)' } : undefined}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {content.callout && (
        <div
          className={`callout ${
            content.callout.tone === 'danger'
              ? 'callout-danger'
              : content.callout.tone === 'warning'
                ? 'callout-warning'
                : 'callout-info'
          }`}
        >
          {content.callout.title && (
            <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>{content.callout.title}</div>
          )}
          <div>{content.callout.text}</div>
        </div>
      )}
    </div>
  );
}

'use client';

import type { MaterialContent } from '@/lib/types';

export function MaterialContentView({ content, large = false }: { content?: MaterialContent | null; large?: boolean }) {
  if (!content) return null;
  return (
    <div className="stack-md" style={large ? { fontSize: '1.12rem' } : undefined}>
      {content.lead && (
        <p style={{ fontSize: large ? '1.3rem' : '1.08rem', fontWeight: 600, color: 'var(--green-dark)', margin: 0 }}>
          {content.lead}
        </p>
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

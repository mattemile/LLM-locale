import React, { useState } from 'react'

const styles = {
  container: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  badge: {
    background: '#1e2d4a',
    border: '1px solid #2a4a7f',
    borderRadius: 4,
    padding: '4px 8px',
    fontSize: 12,
    color: '#7ab3ff',
    cursor: 'pointer',
    userSelect: 'none',
  },
  excerpt: {
    marginTop: 6,
    padding: '8px 10px',
    background: '#1a1a1a',
    borderRadius: 4,
    fontSize: 12,
    color: '#aaa',
    borderLeft: '3px solid #2a4a7f',
    lineHeight: 1.5,
  },
}

function SourceBadge({ source }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <div style={styles.badge} onClick={() => setOpen(o => !o)}>
        📄 {source.filename} — Pagina {source.page}
      </div>
      {open && <div style={styles.excerpt}>"{source.excerpt}..."</div>}
    </div>
  )
}

export default function SourceList({ sources, fromCache }) {
  if (!sources?.length && !fromCache) return null
  return (
    <div style={styles.container}>
      {fromCache && (
        <span style={{ ...styles.badge, background: '#1a2e1a', borderColor: '#2a5a2a', color: '#7ac97a' }}>
          📦 Cache
        </span>
      )}
      {sources?.map((s, i) => <SourceBadge key={i} source={s} />)}
    </div>
  )
}

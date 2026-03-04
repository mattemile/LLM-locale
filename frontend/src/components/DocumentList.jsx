import React, { useRef, useState } from 'react'

const styles = {
  sidebar: {
    width: 280,
    minWidth: 280,
    background: '#1a1a1a',
    borderRight: '1px solid #2a2a2a',
    display: 'flex',
    flexDirection: 'column',
    padding: 16,
    gap: 12,
  },
  title: { fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 4 },
  subtitle: { fontSize: 12, color: '#666' },
  dropzone: {
    border: '2px dashed #333',
    borderRadius: 8,
    padding: 16,
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'border-color 0.2s',
    fontSize: 13,
    color: '#888',
  },
  dropzoneActive: { borderColor: '#4f8ef7', color: '#4f8ef7' },
  uploadProgress: { fontSize: 12, color: '#4f8ef7', textAlign: 'center', padding: '4px 0' },
  docList: { flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 },
  docItem: {
    background: '#252525',
    borderRadius: 6,
    padding: '8px 10px',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    cursor: 'pointer',
    border: '1px solid transparent',
    transition: 'border-color 0.15s',
  },
  docItemActive: { borderColor: '#4f8ef7', background: '#1e2d4a' },
  docName: { flex: 1, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  docMeta: { fontSize: 11, color: '#666' },
  deleteBtn: {
    background: 'none',
    border: 'none',
    color: '#555',
    cursor: 'pointer',
    fontSize: 16,
    lineHeight: 1,
    padding: 2,
  },
  filterLabel: { fontSize: 11, color: '#666', marginTop: 4 },
}

export default function DocumentList({ documents, selectedId, onSelect, onUpload, onDelete, uploading, uploadProgress }) {
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef()

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) onUpload(file)
  }

  const handleFile = (e) => {
    const file = e.target.files[0]
    if (file) onUpload(file)
    e.target.value = ''
  }

  return (
    <aside style={styles.sidebar}>
      <div>
        <div style={styles.title}>DocuChat</div>
        <div style={styles.subtitle}>Chat con i tuoi documenti</div>
      </div>

      <div
        style={{ ...styles.dropzone, ...(dragging ? styles.dropzoneActive : {}) }}
        onClick={() => !uploading && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        {uploading ? '⏳ Elaborazione...' : '📄 Trascina un PDF o clicca per caricare'}
        <input ref={inputRef} type="file" accept=".pdf" style={{ display: 'none' }} onChange={handleFile} />
      </div>

      {uploading && uploadProgress < 100 && (
        <div style={styles.uploadProgress}>Upload: {uploadProgress}%</div>
      )}

      <div style={styles.filterLabel}>
        {documents.length === 0 ? 'Nessun documento caricato' : `${documents.length} documento${documents.length > 1 ? 'i' : ''}`}
      </div>

      <div style={styles.docList}>
        <div
          style={{ ...styles.docItem, ...(selectedId === null ? styles.docItemActive : {}) }}
          onClick={() => onSelect(null)}
        >
          <span>🗂️</span>
          <span style={styles.docName}>Tutti i documenti</span>
        </div>

        {documents.map(doc => (
          <div
            key={doc.document_id}
            style={{ ...styles.docItem, ...(selectedId === doc.document_id ? styles.docItemActive : {}) }}
            onClick={() => onSelect(doc.document_id)}
          >
            <span>📄</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={styles.docName}>{doc.filename}</div>
              <div style={styles.docMeta}>{doc.pages} pag. · {doc.chunks_count} chunk</div>
            </div>
            <button
              style={styles.deleteBtn}
              title="Elimina documento"
              onClick={(e) => { e.stopPropagation(); onDelete(doc.document_id) }}
            >✕</button>
          </div>
        ))}
      </div>
    </aside>
  )
}

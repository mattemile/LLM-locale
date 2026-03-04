import React from 'react'

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    background: '#1e1e1e',
    border: '1px solid #333',
    borderRadius: 10,
    padding: '24px 28px',
    width: 320,
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  title: { fontSize: 15, fontWeight: 600, color: '#fff' },
  message: { fontSize: 13, color: '#aaa', lineHeight: 1.5 },
  buttons: { display: 'flex', gap: 10, justifyContent: 'flex-end' },
  cancelBtn: {
    background: 'none',
    border: '1px solid #444',
    borderRadius: 6,
    padding: '7px 16px',
    color: '#aaa',
    cursor: 'pointer',
    fontSize: 13,
  },
  confirmBtn: {
    background: '#7f1d1d',
    border: '1px solid #991b1b',
    borderRadius: 6,
    padding: '7px 16px',
    color: '#fca5a5',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 600,
  },
}

export default function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <div style={styles.overlay} onClick={onCancel}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        <div style={styles.title}>Conferma eliminazione</div>
        <div style={styles.message}>{message}</div>
        <div style={styles.buttons}>
          <button style={styles.cancelBtn} onClick={onCancel}>Annulla</button>
          <button style={styles.confirmBtn} onClick={onConfirm}>Elimina</button>
        </div>
      </div>
    </div>
  )
}

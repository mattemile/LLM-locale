import React, { useState, useRef, useEffect } from 'react'
import SourceList from './SourceBadge'
import { api } from '../services/api'

const styles = {
  container: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  header: {
    padding: '12px 20px',
    borderBottom: '1px solid #2a2a2a',
    fontSize: 13,
    color: '#666',
    background: '#141414',
  },
  messages: { flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 },
  message: { maxWidth: '80%', display: 'flex', flexDirection: 'column', gap: 4 },
  userMsg: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  assistantMsg: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: { padding: '10px 14px', borderRadius: 12, fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' },
  userBubble: { background: '#1a3a6a', color: '#e5e5e5', borderBottomRightRadius: 4 },
  assistantBubble: { background: '#1e1e1e', color: '#e5e5e5', borderBottomLeftRadius: 4, border: '1px solid #2a2a2a' },
  typing: { display: 'flex', gap: 4, padding: '12px 14px', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: '50%', background: '#555', animation: 'bounce 1.2s infinite' },
  inputArea: {
    padding: '12px 20px',
    borderTop: '1px solid #2a2a2a',
    display: 'flex',
    gap: 10,
    background: '#141414',
  },
  input: {
    flex: 1,
    background: '#1e1e1e',
    border: '1px solid #333',
    borderRadius: 8,
    padding: '10px 14px',
    color: '#e5e5e5',
    fontSize: 14,
    outline: 'none',
    resize: 'none',
  },
  sendBtn: {
    background: '#1a3a6a',
    border: 'none',
    borderRadius: 8,
    padding: '10px 18px',
    color: '#fff',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 600,
  },
  sendBtnDisabled: { opacity: 0.4, cursor: 'not-allowed' },
  empty: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#444', fontSize: 14 },
}

const TypingIndicator = () => (
  <div style={{ ...styles.message, ...styles.assistantMsg }}>
    <div style={{ ...styles.assistantBubble, ...styles.typing }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{ ...styles.dot, animationDelay: `${i * 0.2}s` }} />
      ))}
      <style>{`@keyframes bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }`}</style>
    </div>
  </div>
)

export default function Chat({ selectedDocumentId, documents }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef()

  const selectedDoc = documents.find(d => d.document_id === selectedDocumentId)
  const headerText = selectedDoc
    ? `Stai chattando con: ${selectedDoc.filename}`
    : 'Stai chattando con tutti i documenti'

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const sendMessage = async () => {
    const question = input.trim()
    if (!question || loading) return

    setMessages(prev => [...prev, { role: 'user', content: question }])
    setInput('')
    setLoading(true)

    try {
      const data = await api.chat(question, selectedDocumentId)
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.answer,
        sources: data.sources,
        fromCache: data.from_cache,
      }])
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Errore: ${err.response?.data?.detail || err.message}`,
        sources: [],
        fromCache: false,
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>{headerText}</div>

      {messages.length === 0 ? (
        <div style={styles.empty}>
          Carica un documento e inizia a fare domande
        </div>
      ) : (
        <div style={styles.messages}>
          {messages.map((msg, i) => (
            <div key={i} style={{ ...styles.message, ...(msg.role === 'user' ? styles.userMsg : styles.assistantMsg) }}>
              <div style={{ ...styles.bubble, ...(msg.role === 'user' ? styles.userBubble : styles.assistantBubble) }}>
                {msg.content}
              </div>
              {msg.role === 'assistant' && (
                <SourceList sources={msg.sources} fromCache={msg.fromCache} />
              )}
            </div>
          ))}
          {loading && <TypingIndicator />}
          <div ref={bottomRef} />
        </div>
      )}

      <div style={styles.inputArea}>
        <textarea
          style={styles.input}
          rows={1}
          placeholder="Scrivi una domanda... (Invio per inviare, Shift+Invio per andare a capo)"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          disabled={loading}
        />
        <button
          style={{ ...styles.sendBtn, ...(loading || !input.trim() ? styles.sendBtnDisabled : {}) }}
          onClick={sendMessage}
          disabled={loading || !input.trim()}
        >
          Invia
        </button>
      </div>
    </div>
  )
}

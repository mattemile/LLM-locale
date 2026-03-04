import React, { useState, useEffect, useCallback } from 'react'
import DocumentList from './components/DocumentList'
import Chat from './components/Chat'
import ConfirmModal from './components/ConfirmModal'
import { api } from './services/api'

export default function App() {
  const [documents, setDocuments] = useState([])
  const [selectedDocumentId, setSelectedDocumentId] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [confirmModal, setConfirmModal] = useState(null) // { documentId, filename }

  const loadDocuments = useCallback(async () => {
    try {
      const docs = await api.listDocuments()
      setDocuments(docs)
    } catch (err) {
      console.error('Failed to load documents:', err)
    }
  }, [])

  useEffect(() => {
    loadDocuments()
  }, [loadDocuments])

  const handleUpload = async (file) => {
    if (uploading) return
    setUploading(true)
    setUploadProgress(0)
    try {
      await api.uploadDocument(file, setUploadProgress)
      await loadDocuments()
    } catch (err) {
      alert(`Errore upload: ${err.response?.data?.detail || err.message}`)
    } finally {
      setUploading(false)
      setUploadProgress(0)
    }
  }

  const handleDeleteRequest = (documentId) => {
    const doc = documents.find(d => d.document_id === documentId)
    setConfirmModal({ documentId, filename: doc?.filename || documentId })
  }

  const handleDeleteConfirm = async () => {
    const { documentId } = confirmModal
    setConfirmModal(null)
    try {
      await api.deleteDocument(documentId)
      if (selectedDocumentId === documentId) setSelectedDocumentId(null)
      await loadDocuments()
    } catch (err) {
      alert(`Errore eliminazione: ${err.response?.data?.detail || err.message}`)
    }
  }

  return (
    <>
      <DocumentList
        documents={documents}
        selectedId={selectedDocumentId}
        onSelect={setSelectedDocumentId}
        onUpload={handleUpload}
        onDelete={handleDeleteRequest}
        uploading={uploading}
        uploadProgress={uploadProgress}
      />
      <Chat
        selectedDocumentId={selectedDocumentId}
        documents={documents}
      />
      {confirmModal && (
        <ConfirmModal
          message={`Eliminare "${confirmModal.filename}"? I chunk salvati in ChromaDB verranno rimossi definitivamente.`}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmModal(null)}
        />
      )}
    </>
  )
}

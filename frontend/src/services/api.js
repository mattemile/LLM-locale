import axios from 'axios'

const BASE = '/api'

export const api = {
  health: () =>
    axios.get(`${BASE}/health`).then(r => r.data),

  uploadDocument: (file, onProgress) => {
    const form = new FormData()
    form.append('file', file)
    return axios.post(`${BASE}/upload`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: e => onProgress?.(Math.round((e.loaded * 100) / e.total)),
    }).then(r => r.data)
  },

  listDocuments: () =>
    axios.get(`${BASE}/documents`).then(r => r.data),

  deleteDocument: (id) =>
    axios.delete(`${BASE}/documents/${id}`).then(r => r.data),

  chat: (question, documentId = null) =>
    axios.post(`${BASE}/chat`, { question, document_id: documentId }).then(r => r.data),
}

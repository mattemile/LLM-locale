# DocuChat — Chatbot RAG Locale

Chatta con i tuoi documenti PDF usando un'infrastruttura AI completamente locale. Nessun cloud, nessuna API key, nessun dato che lascia il tuo computer.

---

## Architettura

```
┌─────────────────────────────────────────────────────────────┐
│                        Docker Compose                        │
│                                                             │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐             │
│  │  React   │───▶│ FastAPI  │───▶│  Ollama  │             │
│  │ Frontend │    │ Backend  │    │ (Mistral)│             │
│  │ :3000    │    │ :8000    │    │ :11434   │             │
│  └──────────┘    └────┬─────┘    └──────────┘             │
│                       │                                     │
│               ┌───────┴────────┐                           │
│               │                │                           │
│          ┌────▼────┐    ┌──────▼────┐                     │
│          │ChromaDB │    │  Redis    │                     │
│          │(vettori)│    │ (cache)   │                     │
│          │ :8001   │    │ :6379     │                     │
│          └─────────┘    └───────────┘                     │
└─────────────────────────────────────────────────────────────┘
```

**Pipeline RAG:**
1. Upload PDF → estrazione testo (PyPDF) → chunking (1000 char, overlap 200)
2. Chunk → embedding `nomic-embed-text` → ChromaDB vector store
3. Domanda utente → embed → ricerca similarità (top 4 chunk) → prompt Mistral 7B → risposta

**Cache Redis:** SHA256(document_id + domanda) → risposte cached, TTL 1 ora

---

## Stack

| Componente | Tecnologia |
|-----------|-----------|
| LLM | Ollama + Mistral 7B (CPU) |
| Embeddings | nomic-embed-text via Ollama |
| Vector DB | ChromaDB 0.5.23 |
| Cache | Redis (alpine) |
| Backend | FastAPI + LangChain 0.3.x (LCEL) |
| Frontend | React 18 + Vite |
| Orchestrazione | Docker Compose |

---

## Requisiti

- Docker Desktop (Windows/Mac/Linux)
- ~8 GB RAM disponibili per Docker
- ~6 GB disco per i modelli (Mistral 7B ~4.1 GB + nomic-embed-text ~270 MB)
- GPU non richiesta (inferenza su CPU)

---

## Primo avvio

```bash
# 1. Naviga nella cartella del progetto
cd c:\_TEST\Docker\LLM-locale

# 2. Avvia tutti i servizi (build immagini + download modelli al primo avvio)
.\start.ps1

# Il primo avvio richiede 5-10 minuti:
# - Docker costruisce le immagini backend e frontend
# - Ollama scarica mistral (~4.1 GB) e nomic-embed-text (~270 MB)

# 3. Apri il browser
http://localhost:3000
```

In alternativa usa il collegamento sul desktop: `start.bat` in `C:\Users\Mileva\Desktop\PRJ\LLM-local\`

---

## Endpoint API

| Metodo | Endpoint | Descrizione |
|--------|----------|-------------|
| GET | `/health` | Verifica connessioni a tutti i servizi |
| POST | `/upload` | Carica un documento PDF |
| GET | `/documents` | Lista documenti caricati |
| DELETE | `/documents/{id}` | Elimina documento e i relativi vettori |
| POST | `/chat` | Invia una domanda (pipeline RAG) |

**Esempio richiesta chat:**
```json
POST /chat
{
  "document_id": "uuid",
  "question": "Di cosa parla questo documento?"
}
```

**Esempio risposta:**
```json
{
  "answer": "Il documento tratta di...",
  "sources": [{"filename": "doc.pdf", "page": 2, "chunk_index": 0}],
  "from_cache": false
}
```

---

## Struttura del progetto

```
LLM-locale/
├── backend/
│   ├── main.py                  # App FastAPI, endpoint /health
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── models/
│   │   └── schemas.py           # Modelli Pydantic
│   ├── routers/
│   │   ├── chat.py              # POST /chat con cache
│   │   └── documents.py         # Upload, lista, eliminazione
│   └── services/
│       ├── rag_service.py       # Pipeline LangChain LCEL
│       ├── chroma_service.py    # Client ChromaDB
│       └── redis_service.py     # Layer cache
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── Chat.jsx
│   │   │   ├── DocumentList.jsx
│   │   │   ├── SourceBadge.jsx
│   │   │   └── ConfirmModal.jsx
│   │   └── services/
│   │       └── api.js
│   ├── Dockerfile
│   └── vite.config.js           # Proxy /api → backend
├── volumes/
│   ├── ollama_data/             # Storage persistente modelli
│   └── chroma_data/             # Storage persistente vettori
├── docker-compose.yml
├── .env
├── start.ps1
├── stop.ps1
└── update-service.ps1
```

---

## Limitazioni note

- **Prestazioni CPU:** Mistral 7B su CPU impiega 30–90 secondi per risposta. Comportamento normale.
- **Cold start Ollama:** La prima richiesta dopo `docker compose start` può richiedere 60+ secondi mentre Ollama carica il modello in memoria.
- **Nessuna cronologia:** Il contesto della conversazione non viene mantenuto. Ogni domanda è indipendente. La chat si azzera al refresh della pagina (F5).
- **Utente singolo:** Ollama esegue un'inferenza alla volta — le richieste concorrenti vengono accodate.
- **Solo PDF:** Sono supportati esclusivamente file PDF.
- **Nessuna autenticazione:** L'app non ha sistema di login — pensata per uso locale personale.

---

## Risoluzione problemi

**Backend non si avvia:**
```bash
docker compose logs backend
```
Attendere ~60s che Ollama si inizializzi prima che il backend si connetta.

**Errore telemetria ChromaDB all'avvio:**
```
Failed to send telemetry event...
```
Innocuo — ChromaDB 0.5.23 tenta di inviare telemetria anonima ma fallisce silenziosamente. Il servizio funziona normalmente.

**Prima risposta lenta dopo il riavvio:**
Ollama carica il modello in memoria alla prima inferenza. Le risposte successive sono più veloci.

**Verifica salute servizi:**
```
http://localhost:8000/health
```
Deve restituire `{"ollama":"ok","chromadb":"ok","redis":"ok"}`.

---

## I principali pattern usati nel progetto:

Backend

Service Layer — la logica di business vive in services/ (rag_service, chroma_service, redis_service), i router in routers/ gestiscono solo HTTP. I router non sanno come funziona ChromaDB — delegano al service.

Cache-Aside — il pattern Redis: controlla cache → se miss esegui l'operazione costosa → salva il risultato → restituisci. L'applicazione gestisce la cache manualmente, non trasparentemente.

Facade — chroma_service.py e redis_service.py espongono funzioni semplici (get_cached, delete_document) nascondendo i dettagli del client sottostante. Chi li usa non sa nulla di ChromaDB HTTP API o Redis protocol.

Pipeline (LCEL) — prompt | llm | StrOutputParser(): ogni componente riceve l'output del precedente. È il pattern Chain of Responsibility applicato alla generazione testo.

Frontend

Lifting State Up — lo stato condiviso (documents, selectedDocumentId) vive in App.jsx, il componente padre comune di DocumentList e Chat, e scende come props.

Container / Presentational — App.jsx è il container (gestisce logica e stato), i componenti figli sono prevalentemente presentazionali (ricevono dati e callback, non fanno fetch diretti).

Service Object — services/api.js centralizza tutte le chiamate HTTP. I componenti non usano axios direttamente.

---

## Licenza

MIT — realizzato per uso personale/educativo.


import logging
import os
import httpx

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import chat, documents
from models.schemas import HealthResponse
from services import redis_service

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(title="DocuChat API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router)
app.include_router(documents.router)


@app.get("/health", response_model=HealthResponse)
async def health():
    ollama_host = os.getenv("OLLAMA_HOST", "http://ollama:11434")
    chroma_host = os.getenv("CHROMA_HOST", "chromadb")
    chroma_port = os.getenv("CHROMA_PORT", "8000")

    # Check Ollama
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            r = await client.get(f"{ollama_host}/api/tags")
        ollama_status = "ok" if r.status_code == 200 else f"error:{r.status_code}"
    except Exception as e:
        ollama_status = f"error:{e}"

    # Check ChromaDB
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            r = await client.get(f"http://{chroma_host}:{chroma_port}/api/v1/heartbeat")
        chromadb_status = "ok" if r.status_code == 200 else f"error:{r.status_code}"
    except Exception as e:
        chromadb_status = f"error:{e}"

    # Check Redis
    redis_status = "ok" if redis_service.ping() else "error:unreachable"

    logger.info(f"Health: ollama={ollama_status} chromadb={chromadb_status} redis={redis_status}")
    return HealthResponse(ollama=ollama_status, chromadb=chromadb_status, redis=redis_status)

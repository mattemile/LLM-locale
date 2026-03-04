from pydantic import BaseModel
from typing import Optional


class ChatRequest(BaseModel):
    question: str
    document_id: Optional[str] = None


class Source(BaseModel):
    filename: str
    page: int
    excerpt: str


class ChatResponse(BaseModel):
    answer: str
    sources: list[Source]
    from_cache: bool


class DocumentInfo(BaseModel):
    document_id: str
    filename: str
    pages: int
    chunks_count: int
    uploaded_at: str


class UploadResponse(BaseModel):
    document_id: str
    filename: str
    chunks_count: int
    pages: int


class DeleteResponse(BaseModel):
    success: bool


class HealthResponse(BaseModel):
    ollama: str
    chromadb: str
    redis: str

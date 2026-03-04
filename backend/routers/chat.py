import logging
from fastapi import APIRouter, HTTPException

from models.schemas import ChatRequest, ChatResponse, Source
from services import rag_service, redis_service

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    logger.info(f"Chat request: '{request.question}' | doc={request.document_id}")

    # Check Redis cache
    cached = redis_service.get_cached(request.question, request.document_id)
    if cached:
        logger.info("Returning cached response")
        return ChatResponse(
            answer=cached["answer"],
            sources=[Source(**s) for s in cached["sources"]],
            from_cache=True,
        )

    # RAG pipeline
    try:
        result = rag_service.query_rag(request.question, request.document_id)
    except Exception as e:
        logger.error(f"RAG pipeline failed: {e}")
        raise HTTPException(status_code=500, detail=f"RAG pipeline error: {str(e)}")

    # Save to cache
    redis_service.set_cached(request.question, request.document_id, result)

    return ChatResponse(
        answer=result["answer"],
        sources=[Source(**s) for s in result["sources"]],
        from_cache=False,
    )

import io
import logging
from fastapi import APIRouter, UploadFile, File, HTTPException

from models.schemas import UploadResponse, DocumentInfo, DeleteResponse
from services import rag_service, chroma_service

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/upload", response_model=UploadResponse)
async def upload_document(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    logger.info(f"Upload request: {file.filename}")
    try:
        content = await file.read()
        result = rag_service.process_pdf(io.BytesIO(content), file.filename)
        return UploadResponse(**result)
    except Exception as e:
        logger.error(f"Upload failed for {file.filename}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/documents", response_model=list[DocumentInfo])
async def list_documents():
    try:
        docs = chroma_service.list_documents()
        return [DocumentInfo(**d) for d in docs]
    except Exception as e:
        logger.error(f"List documents failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/documents/{document_id}", response_model=DeleteResponse)
async def delete_document(document_id: str):
    try:
        success = chroma_service.delete_document(document_id)
        if not success:
            raise HTTPException(status_code=404, detail="Document not found")
        return DeleteResponse(success=True)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Delete failed for {document_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

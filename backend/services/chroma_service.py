import logging
import os
import chromadb
from chromadb import HttpClient

logger = logging.getLogger(__name__)

CHROMA_HOST = os.getenv("CHROMA_HOST", "chromadb")
CHROMA_PORT = int(os.getenv("CHROMA_PORT", "8000"))
COLLECTION_NAME = "docuchat_docs"


def get_client() -> HttpClient:
    return chromadb.HttpClient(host=CHROMA_HOST, port=CHROMA_PORT)


def get_collection():
    client = get_client()
    return client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )


def delete_document(document_id: str) -> bool:
    """Remove all chunks belonging to a document."""
    logger.info(f"Deleting document {document_id} from ChromaDB")
    collection = get_collection()
    results = collection.get(where={"document_id": document_id})
    if not results["ids"]:
        logger.warning(f"Document {document_id} not found in ChromaDB")
        return False
    collection.delete(ids=results["ids"])
    logger.info(f"Deleted {len(results['ids'])} chunks for document {document_id}")
    return True


def list_documents() -> list[dict]:
    """Return unique documents stored in ChromaDB."""
    logger.info("Listing all documents from ChromaDB")
    collection = get_collection()
    results = collection.get(include=["metadatas"])
    seen = {}
    for meta in results["metadatas"]:
        doc_id = meta.get("document_id")
        if doc_id and doc_id not in seen:
            seen[doc_id] = {
                "document_id": doc_id,
                "filename": meta.get("filename", ""),
                "pages": meta.get("total_pages", 0),
                "chunks_count": 0,
                "uploaded_at": meta.get("uploaded_at", ""),
            }
        if doc_id:
            seen[doc_id]["chunks_count"] += 1
    return list(seen.values())

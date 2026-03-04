import logging
import os
import uuid
from datetime import datetime, timezone

from langchain_ollama import OllamaEmbeddings, OllamaLLM
from langchain_chroma import Chroma
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import StrOutputParser
from pypdf import PdfReader

from services.chroma_service import get_client, COLLECTION_NAME

logger = logging.getLogger(__name__)

OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://ollama:11434")
LLM_MODEL = os.getenv("OLLAMA_LLM_MODEL", "mistral")
EMBED_MODEL = os.getenv("OLLAMA_EMBED_MODEL", "nomic-embed-text")
CHUNK_SIZE = int(os.getenv("CHUNK_SIZE", "1024"))
CHUNK_OVERLAP = int(os.getenv("CHUNK_OVERLAP", "200"))
TOP_K = int(os.getenv("TOP_K_RESULTS", "4"))

PROMPT_TEMPLATE = """You are a helpful assistant. Answer the question using ONLY the context provided below.
If the answer is not in the context, say "I don't have enough information in the provided documents to answer this question."
Always answer in the same language as the question.

Context:
{context}

Question: {question}

Answer:"""


def _get_embeddings() -> OllamaEmbeddings:
    return OllamaEmbeddings(model=EMBED_MODEL, base_url=OLLAMA_HOST)


def _get_llm() -> OllamaLLM:
    return OllamaLLM(model=LLM_MODEL, base_url=OLLAMA_HOST)


def _get_vectorstore() -> Chroma:
    return Chroma(
        client=get_client(),
        collection_name=COLLECTION_NAME,
        embedding_function=_get_embeddings(),
    )


def process_pdf(file_bytes: bytes, filename: str) -> dict:
    """Chunk a PDF and store embeddings in ChromaDB. Returns upload metadata."""
    logger.info(f"Processing PDF: {filename}")

    document_id = str(uuid.uuid4())
    uploaded_at = datetime.now(timezone.utc).isoformat()

    # Extract text per page
    reader = PdfReader(file_bytes)
    total_pages = len(reader.pages)
    logger.info(f"PDF has {total_pages} pages")

    page_texts = []
    for i, page in enumerate(reader.pages):
        text = page.extract_text() or ""
        if text.strip():
            page_texts.append({"text": text, "page": i + 1})

    # Split into chunks
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
    )

    all_chunks = []
    all_metadatas = []

    for page_data in page_texts:
        chunks = splitter.split_text(page_data["text"])
        for chunk in chunks:
            all_chunks.append(chunk)
            all_metadatas.append({
                "document_id": document_id,
                "filename": filename,
                "page": page_data["page"],
                "total_pages": total_pages,
                "uploaded_at": uploaded_at,
            })

    logger.info(f"Generated {len(all_chunks)} chunks for {filename}")

    # Store in ChromaDB
    vectorstore = _get_vectorstore()
    vectorstore.add_texts(texts=all_chunks, metadatas=all_metadatas)
    logger.info(f"Stored {len(all_chunks)} chunks in ChromaDB")

    return {
        "document_id": document_id,
        "filename": filename,
        "chunks_count": len(all_chunks),
        "pages": total_pages,
    }


def query_rag(question: str, document_id: str | None = None) -> dict:
    """Run RAG pipeline: retrieve relevant chunks then generate answer with Mistral."""
    logger.info(f"RAG query: '{question}' | document_id={document_id}")

    vectorstore = _get_vectorstore()

    # Build retriever with optional document filter
    search_kwargs = {"k": TOP_K}
    if document_id:
        search_kwargs["filter"] = {"document_id": document_id}

    retriever = vectorstore.as_retriever(search_kwargs=search_kwargs)

    # Retrieve relevant chunks
    logger.info("Retrieving relevant chunks from ChromaDB")
    docs = retriever.invoke(question)

    if not docs:
        logger.warning("No relevant chunks found")
        return {
            "answer": "Nessun documento rilevante trovato. Carica prima un documento PDF.",
            "sources": [],
        }

    logger.info(f"Retrieved {len(docs)} chunks")

    # Build context string
    context = "\n\n".join(doc.page_content for doc in docs)

    # LCEL chain: PromptTemplate maps dict keys to template variables
    prompt = PromptTemplate.from_template(PROMPT_TEMPLATE)
    llm = _get_llm()
    chain = prompt | llm | StrOutputParser()

    logger.info(f"Invoking Mistral ({LLM_MODEL}) — this may take 30-90s on CPU")
    answer = chain.invoke({"context": context, "question": question})
    logger.info("Mistral response received")

    # Extract source metadata
    sources = []
    seen = set()
    for doc in docs:
        meta = doc.metadata
        key = (meta.get("filename"), meta.get("page"))
        if key not in seen:
            seen.add(key)
            sources.append({
                "filename": meta.get("filename", ""),
                "page": meta.get("page", 0),
                "excerpt": doc.page_content[:200].strip(),
            })

    return {"answer": answer, "sources": sources}

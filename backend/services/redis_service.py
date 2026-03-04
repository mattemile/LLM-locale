import json
import logging
import os
import hashlib
import redis

logger = logging.getLogger(__name__)

REDIS_HOST = os.getenv("REDIS_HOST", "redis")
REDIS_PORT = int(os.getenv("REDIS_PORT", "6379"))
REDIS_TTL = int(os.getenv("REDIS_TTL", "3600"))


def get_client() -> redis.Redis:
    return redis.Redis(host=REDIS_HOST, port=REDIS_PORT, decode_responses=True)


def _cache_key(question: str, document_id: str | None) -> str:
    raw = f"{question}::{document_id or 'all'}"
    return "docuchat:" + hashlib.sha256(raw.encode()).hexdigest()


def get_cached(question: str, document_id: str | None) -> dict | None:
    key = _cache_key(question, document_id)
    try:
        client = get_client()
        value = client.get(key)
        if value:
            logger.info(f"Cache HIT for key {key[:16]}...")
            return json.loads(value)
        logger.info(f"Cache MISS for key {key[:16]}...")
        return None
    except Exception as e:
        logger.warning(f"Redis get failed: {e}")
        return None


def set_cached(question: str, document_id: str | None, data: dict) -> None:
    key = _cache_key(question, document_id)
    try:
        client = get_client()
        client.setex(key, REDIS_TTL, json.dumps(data))
        logger.info(f"Cached response with key {key[:16]}... TTL={REDIS_TTL}s")
    except Exception as e:
        logger.warning(f"Redis set failed: {e}")


def ping() -> bool:
    try:
        return get_client().ping()
    except Exception:
        return False

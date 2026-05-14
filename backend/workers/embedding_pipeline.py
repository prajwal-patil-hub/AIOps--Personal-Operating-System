"""
Embedding pipeline Celery task.
Triggered after each memory store to extract entities asynchronously.
Keeps the main request fast — entity extraction happens in the background.
"""
from __future__ import annotations
from backend.workers.celery_app import celery


@celery.task(name="backend.workers.embedding_pipeline.extract_entities_task")
def extract_entities_task(user_id: str, content: str, memory_id: str):
    """
    Extract named entities from a memory and store them in the entities table.
    Runs asynchronously so it doesn't block the main response.
    """
    try:
        from memory.entities import EntityExtractor
        extractor = EntityExtractor()
        extracted = extractor.extract(content)
        if extracted.get("entities"):
            extractor.store_entities(user_id, extracted)
    except Exception:
        # Entity extraction failure is non-critical — don't propagate
        pass

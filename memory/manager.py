"""
MemoryManager — high-level interface for all memory operations.

The memory system is the foundation of AIPOS. Everything the user does
gets stored here, and every agent call retrieves relevant context from here.
Degrades gracefully to local JSON when Supabase is unavailable.
"""
from __future__ import annotations

import datetime
from typing import Any


class MemoryManager:

    def __init__(self, user_id: str = "default"):
        self.user_id = user_id
        from memory.local_fallback import LocalFallback
        self.fallback = LocalFallback(user_id)
        self._db = None
        self._use_db = None  # lazy: check on first use

    @property
    def db(self):
        if self._use_db is None:
            try:
                from backend.extensions import get_supabase
                self._db = get_supabase()
                self._use_db = True
            except Exception:
                self._use_db = False
        return self._db if self._use_db else None

    def store(
        self,
        content: str,
        memory_type: str = "episodic",
        source: str = "manual",
        metadata: dict | None = None,
    ) -> str:
        """
        Store a piece of text as a memory with its embedding.
        Returns the memory ID.
        Entity extraction is triggered asynchronously via Celery.
        """
        from memory.embedder import Embedder
        embedder = Embedder()
        embedding = embedder.encode(content)

        record = {
            "user_id": self.user_id,
            "type": memory_type,
            "content": content,
            "embedding": embedding,
            "source": source,
            "metadata": metadata or {},
            "created_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        }

        if self.db:
            try:
                result = self.db.table("memories").insert(record).execute()
                memory_id = result.data[0]["id"]
                # Kick off async entity extraction
                self._trigger_entity_extraction(content, memory_id)
                return memory_id
            except Exception:
                pass  # fall through to local fallback

        return self.fallback.store(record)

    def search_semantic(
        self,
        query: str,
        limit: int = 10,
        memory_type: str | None = None,
    ) -> list[dict]:
        """
        Hybrid semantic + keyword search over memories.
        Uses pgvector + tsvector merged with Reciprocal Rank Fusion.
        Falls back to simple keyword search when Supabase is unavailable.
        """
        if self.db:
            try:
                from memory.search import HybridSearch
                searcher = HybridSearch(self.user_id)
                return searcher.search(query, limit=limit, memory_type=memory_type)
            except Exception:
                pass
        return self.fallback.search(query, limit)

    def get_recent(self, hours: int = 24, limit: int = 20) -> list[dict]:
        """Fetch the most recent memories within the last N hours."""
        if self.db:
            try:
                cutoff = (
                    datetime.datetime.now(datetime.timezone.utc)
                    - datetime.timedelta(hours=hours)
                ).isoformat()
                result = (
                    self.db.table("memories")
                    .select("id, content, type, source, created_at, metadata")
                    .eq("user_id", self.user_id)
                    .gte("created_at", cutoff)
                    .order("created_at", desc=True)
                    .limit(limit)
                    .execute()
                )
                return result.data or []
            except Exception:
                pass
        return self.fallback.get_recent(hours, limit)

    def store_conversation_turn(
        self, session_id: str, role: str, content: str
    ) -> None:
        """Append a conversation turn to the session's memory."""
        self.store(
            content=f"[{role.upper()}] {content}",
            memory_type="episodic",
            source="agent",
            metadata={"session_id": session_id, "role": role},
        )

    def _trigger_entity_extraction(self, content: str, memory_id: str) -> None:
        """Fire-and-forget Celery task for entity extraction."""
        try:
            from backend.workers.embedding_pipeline import extract_entities_task
            extract_entities_task.delay(self.user_id, content, memory_id)
        except Exception:
            # Celery might not be running in dev — skip silently
            pass

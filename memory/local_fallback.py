"""
Local JSON fallback for when Supabase is unavailable.
All memory operations degrade gracefully to flat JSON files on disk.
Files are stored in: .aipos_data/<user_id>/memory.json
"""
from __future__ import annotations

import json
import os
import uuid
from datetime import datetime, timezone
from typing import Any


class LocalFallback:
    """
    File-based memory store.
    Used automatically when Supabase connection fails.
    Not suitable for production — use Supabase for real deployments.
    """

    def __init__(self, user_id: str):
        self.user_id = user_id
        # Store data in a hidden directory at project root
        self.data_dir = os.path.join(
            os.path.dirname(__file__), "..", ".aipos_data", user_id
        )
        os.makedirs(self.data_dir, exist_ok=True)
        self.memory_file = os.path.join(self.data_dir, "memory.json")
        self._memories: list[dict] = self._load()

    def _load(self) -> list[dict]:
        if os.path.exists(self.memory_file):
            try:
                with open(self.memory_file, "r") as f:
                    return json.load(f)
            except (json.JSONDecodeError, IOError):
                return []
        return []

    def _save(self) -> None:
        with open(self.memory_file, "w") as f:
            json.dump(self._memories, f, indent=2, default=str)

    def store(self, memory: dict) -> str:
        """Store a memory dict and return its ID."""
        memory_id = str(uuid.uuid4())
        entry = {
            "id": memory_id,
            "user_id": self.user_id,
            "type": memory.get("type", "episodic"),
            "content": memory.get("content", ""),
            "source": memory.get("source", "manual"),
            "metadata": memory.get("metadata", {}),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self._memories.append(entry)
        self._save()
        return memory_id

    def search(self, query: str, limit: int = 10) -> list[dict]:
        """Simple keyword search (no semantics) — fallback only."""
        query_lower = query.lower()
        results = [
            m for m in self._memories
            if query_lower in m.get("content", "").lower()
        ]
        return results[:limit]

    def get_recent(self, hours: int = 24, limit: int = 20) -> list[dict]:
        """Return most recent memories within the last N hours."""
        from datetime import timedelta
        cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
        recent = []
        for m in reversed(self._memories):
            try:
                created = datetime.fromisoformat(
                    m["created_at"].replace("Z", "+00:00")
                )
                if created >= cutoff:
                    recent.append(m)
            except (KeyError, ValueError):
                continue
        return recent[:limit]

    def get_all(self) -> list[dict]:
        return list(self._memories)

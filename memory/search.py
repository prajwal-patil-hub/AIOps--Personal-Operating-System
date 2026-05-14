"""
Hybrid semantic + keyword search with Reciprocal Rank Fusion (RRF).

Why hybrid?
- Dense (pgvector): catches semantically similar content even without exact words
- Sparse (tsvector): catches acronyms, proper names, exact phrase matches
- RRF merge: items appearing in both lists score highest (best of both worlds)
- Temporal bonus: memories from the last 7 days get a small ranking boost
"""
from __future__ import annotations

from datetime import datetime, timezone


class HybridSearch:

    def __init__(self, user_id: str):
        self.user_id = user_id

    def search(
        self,
        query: str,
        limit: int = 10,
        memory_type: str | None = None,
    ) -> list[dict]:
        """Run hybrid search and return merged, re-ranked results."""
        from memory.embedder import Embedder
        from backend.extensions import get_supabase

        db = get_supabase()
        embedder = Embedder()
        embedding = embedder.encode(query)

        # ── Dense: semantic similarity via pgvector RPC ────────────────────
        dense_resp = db.rpc(
            "match_memories",
            {
                "query_embedding": embedding,
                "match_count": limit * 2,
                "user_id_param": self.user_id,
                "memory_type_param": memory_type,
            },
        ).execute()
        dense = dense_resp.data or []

        # ── Sparse: full-text keyword match via tsvector ───────────────────
        # Convert query to tsquery format: "quarterly review" → "quarterly & review"
        ts_query = " & ".join(w for w in query.strip().split() if w)
        sparse_q = (
            db.table("memories")
            .select("id, content, type, created_at, source")
            .eq("user_id", self.user_id)
            .text_search("content", ts_query, config="english")
            .limit(limit * 2)
        )
        if memory_type:
            sparse_q = sparse_q.eq("type", memory_type)
        sparse = sparse_q.execute().data or []

        return self._rrf_merge(dense, sparse, limit)

    def _rrf_merge(
        self, dense: list[dict], sparse: list[dict], limit: int
    ) -> list[dict]:
        """
        Reciprocal Rank Fusion: final_score = Σ( 1 / (k + rank) )
        k=60 is standard; items appearing in both lists get a double boost.
        """
        k = 60
        scores: dict[str, float] = {}

        for rank, item in enumerate(dense):
            id_ = item["id"]
            scores[id_] = scores.get(id_, 0.0) + 1.0 / (k + rank + 1)
            scores[id_] += self._temporal_bonus(item.get("created_at"))

        for rank, item in enumerate(sparse):
            id_ = item["id"]
            scores[id_] = scores.get(id_, 0.0) + 1.0 / (k + rank + 1)

        all_items = {item["id"]: item for item in dense + sparse}
        sorted_ids = sorted(scores, key=lambda x: scores[x], reverse=True)
        return [all_items[id_] for id_ in sorted_ids[:limit] if id_ in all_items]

    def _temporal_bonus(self, created_at_str: str | None) -> float:
        """
        Linear decay bonus: +0.1 for today, 0.0 after 7 days.
        Keeps recent memories slightly preferred over older ones.
        """
        if not created_at_str:
            return 0.0
        try:
            created = datetime.fromisoformat(
                created_at_str.replace("Z", "+00:00")
            )
            days_ago = (datetime.now(timezone.utc) - created).days
            return max(0.0, 0.1 * (1.0 - days_ago / 7.0))
        except (ValueError, TypeError):
            return 0.0

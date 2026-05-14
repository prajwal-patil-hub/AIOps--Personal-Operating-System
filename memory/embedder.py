"""
Local sentence embedding using sentence-transformers.
Model: all-MiniLM-L6-v2 (384 dimensions, ~80MB download on first use).
Runs entirely on CPU — no API key, no cost, no rate limits.
"""
from __future__ import annotations
from functools import lru_cache


@lru_cache(maxsize=1)
def _load_model():
    """Load the model once and cache it for the process lifetime."""
    from sentence_transformers import SentenceTransformer
    # Model is downloaded on first run (~80MB) then cached in ~/.cache/
    return SentenceTransformer("all-MiniLM-L6-v2")


class Embedder:
    """Converts text to 384-dimensional vectors for semantic search."""

    def encode(self, text: str) -> list[float]:
        """
        Encode a single text string to a 384-dim vector.
        normalize_embeddings=True ensures cosine similarity == dot product,
        which is required by pgvector's <=> operator.
        Returns Python list (required by Supabase client).
        """
        model = _load_model()
        vector = model.encode(text, normalize_embeddings=True)
        return vector.tolist()

    def encode_batch(self, texts: list[str]) -> list[list[float]]:
        """
        Batch encode for efficiency (e.g. during integration sync).
        batch_size=32 is safe for 4GB RAM machines.
        """
        model = _load_model()
        vectors = model.encode(texts, normalize_embeddings=True, batch_size=32)
        return [v.tolist() for v in vectors]

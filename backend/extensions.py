"""
Shared extension instances.
Import get_supabase() or get_groq_llm() anywhere in the codebase.
Lazy initialization avoids import-time failures when env vars aren't set yet.
"""
from __future__ import annotations

import os
from functools import lru_cache
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from supabase import Client
    from langchain_groq import ChatGroq


@lru_cache(maxsize=1)
def get_supabase() -> "Client":
    """Return a cached Supabase client. Raises clearly if env vars are missing."""
    from supabase import create_client
    url = os.environ.get("SUPABASE_URL", "")
    key = os.environ.get("SUPABASE_KEY", "")
    if not url or not key:
        raise RuntimeError(
            "SUPABASE_URL and SUPABASE_KEY must be set in your .env file. "
            "See config/.env.example for instructions."
        )
    return create_client(url, key)


@lru_cache(maxsize=1)
def get_groq_llm() -> "ChatGroq":
    """
    Return a cached ChatGroq instance using Llama 3.1 70B.
    Free tier: 14,400 requests/day at console.groq.com
    """
    from langchain_groq import ChatGroq
    api_key = os.environ.get("GROQ_API_KEY", "")
    if not api_key:
        raise RuntimeError(
            "GROQ_API_KEY must be set in your .env file. "
            "Get a free key at https://console.groq.com"
        )
    model = os.environ.get("GROQ_MODEL", "llama-3.1-70b-versatile")
    return ChatGroq(
        model=model,
        groq_api_key=api_key,
        temperature=0.1,
        max_tokens=2048,
    )

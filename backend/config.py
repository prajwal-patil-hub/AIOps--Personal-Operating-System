import os
from dotenv import load_dotenv

# Load .env from project root
load_dotenv()


class Config:
    # ── Supabase ──────────────────────────────────────────────────────────────
    SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
    SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")

    # ── AI (Groq — free tier) ─────────────────────────────────────────────────
    GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
    GROQ_MODEL = os.environ.get("GROQ_MODEL", "llama-3.1-70b-versatile")

    # ── Background Jobs ───────────────────────────────────────────────────────
    REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")

    # ── Flask ─────────────────────────────────────────────────────────────────
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-change-me")
    ALLOWED_ORIGINS = os.environ.get(
        "ALLOWED_ORIGINS",
        "http://localhost:5000,http://127.0.0.1:5000,http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")

    # ── Google OAuth ──────────────────────────────────────────────────────────
    GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "")
    GOOGLE_CLIENT_SECRET = os.environ.get("GOOGLE_CLIENT_SECRET", "")
    GOOGLE_REDIRECT_URI = os.environ.get(
        "GOOGLE_REDIRECT_URI", "http://localhost:5000/api/integrations/google/callback"
    )
    GOOGLE_SCOPES = [
        "https://www.googleapis.com/auth/gmail.readonly",
        "https://www.googleapis.com/auth/gmail.send",
        "https://www.googleapis.com/auth/calendar.readonly",
        "https://www.googleapis.com/auth/calendar.events",
    ]

    # ── Notion ────────────────────────────────────────────────────────────────
    NOTION_API_KEY = os.environ.get("NOTION_API_KEY", "")
    NOTION_DATABASE_IDS = [
        id_.strip()
        for id_ in os.environ.get("NOTION_DATABASE_IDS", "").split(",")
        if id_.strip()
    ]

    # ── App ───────────────────────────────────────────────────────────────────
    DEFAULT_USER_ID = os.environ.get("DEFAULT_USER_ID", "default")
    EMBEDDING_MODEL = "all-MiniLM-L6-v2"
    EMBEDDING_DIM = 384
    # Max memories to inject as context per agent call
    CONTEXT_MEMORY_LIMIT = 5
    # Max tasks to show in context
    CONTEXT_TASK_LIMIT = 10

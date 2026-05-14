# AIPOS — AI Personal Operating System

A production-grade AI executive assistant and second-brain platform.
**100% free stack** — Groq API (free tier) + Supabase (free tier) + open-source libraries.

---

## What It Does

- **Chat-first dashboard** — talk to your AI executive assistant naturally
- **8 specialized agents** — Executive, Memory, Task, Calendar, Notification, Analytics, Research, Validation
- **Semantic memory** — everything you do is stored and searchable by meaning (pgvector)
- **Automatic context injection** — AI knows your tasks, calendar, and memory before you ask
- **Proactive insights** — nightly Celery jobs analyze your activity and surface patterns
- **Integrations** — Gmail, Google Calendar, Notion (all with local JSON fallback)
- **Old money dark UI** — Bloomberg Terminal meets Notion meets Arc Browser

---

## Free Stack

| Service | Free Tier |
|---------|-----------|
| **Groq API** (Llama 3.1 70B) | 14,400 req/day, 6,000 tok/min |
| **Supabase** | 500MB DB, pgvector included |
| **sentence-transformers** | Local, no API, no cost |
| **CrewAI** | Open-source (MIT) |
| **Redis** (Celery) | Local or Railway free tier |

---

## Quick Start

### 1. Prerequisites
```bash
python 3.10+
redis-server  # brew install redis / apt install redis
```

### 2. Clone and install
```bash
git clone <repo-url>
cd AIOps--Personal-Operating-System
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Configure environment
```bash
cp config/.env.example .env
```
Edit `.env` and set at minimum:
- `GROQ_API_KEY` — free at [console.groq.com](https://console.groq.com)
- `SUPABASE_URL` and `SUPABASE_KEY` — free at [supabase.com](https://supabase.com)

### 4. Set up Supabase database
1. Create a free project at [supabase.com](https://supabase.com)
2. Go to SQL Editor
3. Paste the contents of `database/schema.sql` and click Run

### 5. Run the app
```bash
# Terminal 1: Flask server
flask --app backend.app run --debug

# Terminal 2: Celery worker (optional — for background jobs)
celery -A backend.workers.celery_app worker --loglevel=info

# Terminal 3: Celery beat (optional — for scheduled jobs)
celery -A backend.workers.celery_app beat --loglevel=info
```

Open: `http://localhost:5000`

---

## Optional Integrations

### Google (Gmail + Calendar)
1. [Create a Google Cloud project](https://console.cloud.google.com)
2. Enable Gmail API and Google Calendar API
3. Create OAuth 2.0 credentials → Web Application
4. Add `http://localhost:5000/api/integrations/google/callback` to redirect URIs
5. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`
6. Click "Connect Google" in the app or visit `/api/integrations/google/connect`

### Notion
1. [Create a Notion integration](https://www.notion.so/my-integrations)
2. Share your databases with the integration
3. Set `NOTION_API_KEY` in `.env`
4. Optionally set `NOTION_DATABASE_IDS` (comma-separated)

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd/Ctrl + K` | Open command palette |
| `Enter` | Send chat message |
| `Shift + Enter` | New line in chat |
| `↑ / ↓` | Navigate command palette |
| `Esc` | Close palette / modal |

---

## Architecture

```
Flask (HTTP + SSE)
  └── AIPOSCrew (CrewAI hierarchical)
        ├── Executive Agent (orchestrator)
        ├── Memory Agent
        ├── Task Agent
        ├── Calendar Agent
        ├── Notification Agent
        ├── Analytics Agent
        ├── Research Agent
        └── Validation Agent
              ↕ tools
        MemoryManager (pgvector hybrid search)
        Supabase (PostgreSQL + pgvector)
        Celery + Redis (background jobs)
        Integrations (Gmail, Calendar, Notion)
```

See `docs/architecture.md` for the full design.

---

## Deploy to Railway

1. Push to GitHub
2. Create a Railway project → Deploy from GitHub
3. Add a Redis service in Railway
4. Set all env vars from `config/.env.example`
5. Railway auto-detects `Procfile` and runs `web`, `worker`, and `beat` processes

---

## Project Structure

```
backend/          Flask app, routes, services, Celery workers
agents/           8 CrewAI agents with agent.md definitions
memory/           Embedding, hybrid search, entity graph, local fallback
integrations/     Gmail, Google Calendar, Notion (with JSON fallback)
frontend/         Vanilla HTML/CSS/JS dashboard
database/         Supabase SQL schema
docs/             Architecture and design docs
config/           .env.example, Railway config
```

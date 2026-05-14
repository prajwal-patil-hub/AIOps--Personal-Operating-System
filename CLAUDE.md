# AIPOS — Claude Code Project Guide

## Project Overview
AI Personal Operating System — multi-agent executive assistant platform.
Stack: Flask + CrewAI + Groq (Llama 3.1 70B) + Supabase + sentence-transformers.
Everything is free: Groq free tier, Supabase free tier, open-source libraries.

## Branch
All development on: `claude/aipos-multi-agent-system-169z3`

## Setup
```bash
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp config/.env.example .env   # fill in GROQ_API_KEY and SUPABASE_URL/KEY
# Paste database/schema.sql into Supabase SQL editor and run it
flask --app backend.app run --debug
```

## Key Architecture Decisions
- **Groq + Llama 3.1 70B**: Free, fast inference. 14,400 req/day on free tier.
- **CrewAI hierarchical process**: Executive Agent is manager; 7 specialist agents are workers.
- **sentence-transformers (all-MiniLM-L6-v2)**: Local 384-dim embeddings, no API cost.
- **Hybrid search**: pgvector (semantic) + tsvector (keyword) merged via Reciprocal Rank Fusion.
- **ContextService**: Auto-injects memory + tasks + calendar before every agent call.
- **SSE streaming**: `/api/agents/chat` streams agent thinking steps in real-time.
- **BaseConnector**: All integrations silently fall back to local JSON when API is unavailable.

## File Structure
```
backend/        Flask routes, services, Celery workers
agents/         8 CrewAI agents (executive, memory, task, calendar, notification, analytics, research, validation)
memory/         Embedding, hybrid search, entity graph, local fallback
integrations/   Gmail, Google Calendar, Notion (each with JSON fallback)
frontend/       Vanilla HTML/CSS/JS dashboard (old money dark theme)
database/       Supabase SQL schema + migrations
docs/           Architecture and design documentation
```

## Running Tests
```bash
# Test embedding (should print 384)
python -c "from memory.embedder import Embedder; e=Embedder(); print(len(e.encode('test')))"

# Test chat endpoint
curl -X POST http://localhost:5000/api/agents/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What are my top priorities?"}' --no-buffer
```

## Environment Variables
See `config/.env.example` for all required variables with documentation.
Key ones: GROQ_API_KEY, SUPABASE_URL, SUPABASE_KEY, REDIS_URL.

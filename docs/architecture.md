# AIPOS System Architecture

## Overview

```
┌──────────────────────────────────────────────────────────────┐
│  Browser (Vanilla HTML/CSS/JS)                               │
│  Chat → SSE Stream ← Flask API                               │
└─────────────────────┬────────────────────────────────────────┘
                      │ HTTP / SSE
┌─────────────────────▼────────────────────────────────────────┐
│  Flask Backend                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Routes: /api/agents/chat (SSE), /api/tasks,         │    │
│  │         /api/memory, /api/events, /api/insights     │    │
│  └──────────────────┬──────────────────────────────────┘    │
│  ┌──────────────────▼──────────────────────────────────┐    │
│  │ ContextService: auto-inject memory+tasks+calendar   │    │
│  └──────────────────┬──────────────────────────────────┘    │
│  ┌──────────────────▼──────────────────────────────────┐    │
│  │ AIPOSCrew (CrewAI hierarchical)                     │    │
│  │  Manager: Executive Agent (Groq Llama 3.1 70B)      │    │
│  │  Workers: Memory, Task, Calendar, Notification,     │    │
│  │           Analytics, Research, Validation           │    │
│  └──────────────────┬──────────────────────────────────┘    │
│  ┌──────────────────▼──────────────────────────────────┐    │
│  │ MemoryManager (hybrid search: pgvector + tsvector)  │    │
│  │ sentence-transformers (all-MiniLM-L6-v2, 384-dim)   │    │
│  └──────────────────┬──────────────────────────────────┘    │
│                     │                                        │
│  ┌──────────────────▼───────────┐  ┌──────────────────────┐ │
│  │ Supabase (PostgreSQL)        │  │ Celery + Redis       │ │
│  │ + pgvector extension         │  │ daily_insights       │ │
│  │ memories, tasks, entities,   │  │ memory_sync          │ │
│  │ calendar_events, agent_traces│  │ embedding_pipeline   │ │
│  └──────────────────────────────┘  └──────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

## Key Design Decisions

### 1. CrewAI Hierarchical Process
The Executive Agent acts as `manager_agent`. It receives user requests, decides which
specialist agents to delegate to, and synthesizes their results. CrewAI handles the
multi-turn tool use loop internally.

### 2. Automatic Context Injection
`ContextService.build_context()` runs before every `crew.run()` call. It injects:
- Relevant memories (semantic search, top 5)
- Open tasks (top 10 by priority)
- Today's calendar events
This means the AI always knows the user's world — no manual prompt engineering needed.

### 3. Hybrid Memory Search
`HybridSearch` combines:
- **Dense search** (pgvector `<=>` operator): semantic similarity
- **Sparse search** (PostgreSQL `tsvector`): exact/keyword matches
- **RRF merge**: Reciprocal Rank Fusion combines both lists
- **Temporal bonus**: last 7 days get +0.1 score boost
Result: finds "Q3 strategy" even when the stored note says "quarterly planning roadmap"

### 4. SSE Streaming
`/api/agents/chat` returns `text/event-stream`. The crew runs in a background thread,
pushing SSE events to a Queue. This makes the UI feel alive:
- `{"type": "thinking", "content": "..."}` — agent reasoning steps
- `{"type": "result", "data": {...}}` — final structured response
- `data: [DONE]` — stream complete

### 5. Validation Agent Reflection Loop
Before any write action (task create, calendar event, email), the Executive Agent
delegates to the Validation Agent which critiques: "Does this match user intent?
Are there risks?" This prevents mis-execution.

### 6. Local JSON Fallback
`BaseConnector` wraps all integrations. On failure, it loads from
`.aipos_data/<user_id>/integrations/<name>.json`. The system never crashes
because Google Calendar is down.

## Data Flow Examples

### "What are my top priorities today?"
```
User → chat endpoint
  → ContextService injects: 7 open tasks, 2 today's events, 3 relevant memories
  → Executive Agent calls get_tasks_tool(status='todo', priority='all')
  → Task Agent ranks by urgency × deadline proximity
  → Validation Agent approves (read-only — auto-approve)
  → SSE stream: thinking chunks → final JSON with ranked task cards
  → Frontend renders cards below chat
```

### "Create a task: review Q3 budget by Friday"
```
User → chat endpoint
  → Executive Agent calls create_task_tool(title='Review Q3 budget', due_date='...')
  → Validation Agent reviews: "matches user intent, no risks, due date parsed correctly"
  → Task created in Supabase
  → Memory stores: "Task created: Review Q3 budget by Friday"
  → Response: "Done. Task created [high priority] due Friday."
```

### Nightly Insights (7am)
```
Celery beat → generate_daily_insights.delay('default')
  → MemoryManager.get_recent(hours=24)
  → Groq LLM analyzes 50 recent memories
  → Returns {insights: [...], recommended_actions: [...], patterns: [...]}
  → Stored in insights table
  → Notification badge increments in frontend
```

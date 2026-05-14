# AIPOS Memory System

## Why Memory is the Foundation

Without memory, AI assistants are stateless — every request starts from zero.
With memory, the AI knows: who you work with, what you've decided, what patterns
repeat in your work. This is the difference between a chatbot and a second brain.

## Memory Types

```
Episodic  — what happened and when
           "Email from Sarah about Q3 roadmap, 2026-05-14"
           "Created task: Review budget by Friday"

Semantic  — facts and relationships
           "Sarah is a PM at Acme Corp"
           "Project X depends on approval from the legal team"

Procedural — how to do things / recurring workflows (future)
           "When user says 'weekly review', do: fetch tasks + calendar + insights"

Note      — free-form user notes (stored via chat or memory view)
           "Idea: use pgvector for the recommendation engine"
```

## Storage: Supabase + pgvector

```sql
-- Each memory gets a 384-dimensional embedding vector
CREATE TABLE memories (
    id          UUID PRIMARY KEY,
    user_id     TEXT NOT NULL,
    type        TEXT,           -- episodic | semantic | procedural | note
    content     TEXT,           -- the actual text
    embedding   VECTOR(384),    -- all-MiniLM-L6-v2 embedding
    source      TEXT,           -- gmail | calendar | notion | manual | agent
    metadata    JSONB,          -- arbitrary extra data
    created_at  TIMESTAMPTZ
);
```

## Embedding: sentence-transformers (all-MiniLM-L6-v2)

- **Free**: runs locally, no API, no cost
- **Fast**: ~10ms per embedding on CPU
- **384 dimensions**: small enough for fast search, large enough for quality
- **Normalized**: cosine similarity == dot product (`normalize_embeddings=True`)

```python
from sentence_transformers import SentenceTransformer
model = SentenceTransformer('all-MiniLM-L6-v2')
vector = model.encode("Q3 strategy meeting", normalize_embeddings=True)
# Returns: numpy array of shape (384,)
```

## Hybrid Search with RRF

Plain vector search misses acronyms and proper nouns.
Plain keyword search misses semantic variations.
Hybrid search catches both.

### Step 1: Dense search (semantic)
```sql
SELECT id, content, type,
       1 - (embedding <=> query_embedding) AS similarity
FROM memories
WHERE user_id = 'default'
ORDER BY embedding <=> query_embedding
LIMIT 20
```

### Step 2: Sparse search (keyword)
```sql
SELECT id, content, type
FROM memories
WHERE user_id = 'default'
  AND to_tsvector('english', content) @@ plainto_tsquery('Q3 strategy')
LIMIT 20
```

### Step 3: RRF merge
```python
# score = Σ( 1/(k + rank) ) for k=60
scores[id] += 1/(60 + rank + 1)   # from dense list
scores[id] += 1/(60 + rank + 1)   # from sparse list
# Items in both lists score ~2x — they're the most relevant
```

### Step 4: Temporal decay
```python
# Recent memories get a small bonus (decays over 7 days)
if days_ago < 7:
    score += 0.1 * (1 - days_ago/7)
```

## Entity Graph

Beyond flat text search, entities enable graph-style queries:
"Everything related to Sarah" → find Sarah entity → find relationships →
fetch memories connected to related entities.

```
Sarah (person) ─── works_at ───► Acme Corp (company)
     │
     └── mentioned_in ──► memories [3 results]
```

Entity extraction runs asynchronously via Celery after each memory store.
Uses Groq (free) to extract {name, type, relationships} from text.

## Automatic Context Injection

Every agent call receives auto-built context:
```
=== AUTO-INJECTED CONTEXT ===
Current time: 2026-05-14 09:30 UTC

Relevant memories (5 found):
  [EPISODIC] Email from Sarah about Q3 roadmap...
  [NOTE] Idea: fintech platform with AI-first UX...

Open tasks (7 total):
  [URGENT] Review Q3 budget — in_progress (due 2026-05-16)
  [HIGH] Prepare board slides — todo

Today's calendar:
  10:00 — Sync with Sarah (Product)
  14:00 — 1:1 with CEO
=== END CONTEXT ===
```

This is the single biggest quality multiplier — better context = better AI.

-- ════════════════════════════════════════════════════════════════════════════
-- AIPOS — Supabase Database Schema
-- Run this entire file in the Supabase SQL editor (supabase.com → SQL Editor)
-- Requires: pgvector extension (enabled by default on Supabase free tier)
-- ════════════════════════════════════════════════════════════════════════════

-- Enable pgvector (free on Supabase, provides vector similarity search)
CREATE EXTENSION IF NOT EXISTS vector;

-- ── Memories ────────────────────────────────────────────────────────────────
-- Central table for all personal knowledge: notes, events, agent observations.
-- Three types mirror human memory architecture:
--   episodic   = what happened and when ("I met Sarah about Q3 on Tuesday")
--   semantic   = facts and concepts ("Sarah is a PM at Acme Corp")
--   procedural = how to do things / recurring workflows
--   note       = free-form user notes

CREATE TABLE memories (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     TEXT NOT NULL DEFAULT 'default',
    type        TEXT NOT NULL CHECK (type IN ('episodic', 'semantic', 'procedural', 'note')),
    content     TEXT NOT NULL,
    -- 384-dim vector from sentence-transformers all-MiniLM-L6-v2 (free, local)
    embedding   VECTOR(384),
    metadata    JSONB DEFAULT '{}',
    -- where this memory came from
    source      TEXT CHECK (source IN ('gmail', 'calendar', 'notion', 'manual', 'agent', 'system')),
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- IVFFlat index for fast approximate nearest-neighbor search (cosine distance)
-- lists=100 is optimal for tables up to ~1M rows
CREATE INDEX ON memories USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
CREATE INDEX idx_memories_user_type_date ON memories (user_id, type, created_at DESC);
-- GIN index for full-text keyword search (used in hybrid search)
CREATE INDEX idx_memories_fts ON memories USING GIN (to_tsvector('english', content));

-- Supabase RPC: semantic similarity search via pgvector
-- Called from Python as: supabase.rpc('match_memories', {...})
CREATE OR REPLACE FUNCTION match_memories(
    query_embedding   VECTOR(384),
    match_count       INT     DEFAULT 10,
    user_id_param     TEXT    DEFAULT 'default',
    memory_type_param TEXT    DEFAULT NULL
)
RETURNS TABLE (
    id          UUID,
    content     TEXT,
    type        TEXT,
    source      TEXT,
    created_at  TIMESTAMPTZ,
    similarity  FLOAT
)
LANGUAGE sql STABLE AS $$
    SELECT
        id,
        content,
        type,
        source,
        created_at,
        1 - (embedding <=> query_embedding) AS similarity
    FROM memories
    WHERE
        user_id = user_id_param
        AND (memory_type_param IS NULL OR type = memory_type_param)
        AND embedding IS NOT NULL
    ORDER BY embedding <=> query_embedding
    LIMIT match_count;
$$;

-- Auto-update updated_at on row changes
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

CREATE TRIGGER memories_updated_at
    BEFORE UPDATE ON memories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();


-- ── Entity Knowledge Graph ───────────────────────────────────────────────────
-- Entities represent named things the user cares about: people, companies,
-- projects, concepts. Connected via the relationships table.
-- Enables graph-style queries: "everything related to Project X"

CREATE TABLE entities (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     TEXT NOT NULL DEFAULT 'default',
    name        TEXT NOT NULL,
    entity_type TEXT CHECK (entity_type IN ('person', 'company', 'project', 'concept', 'location', 'other')),
    embedding   VECTOR(384),
    -- flexible JSON for entity-specific properties (email, role, website, etc.)
    properties  JSONB DEFAULT '{}',
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, name)
);

CREATE INDEX ON entities USING ivfflat (embedding vector_cosine_ops) WITH (lists = 50);
CREATE INDEX idx_entities_user ON entities (user_id, entity_type);

CREATE TABLE relationships (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          TEXT NOT NULL DEFAULT 'default',
    source_entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    target_entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    -- natural language relation: 'works_at', 'manages', 'owns', 'related_to', etc.
    relation_type    TEXT NOT NULL,
    -- 0.0-1.0: how confident we are in this relationship (1.0 = user confirmed)
    confidence       FLOAT DEFAULT 1.0 CHECK (confidence BETWEEN 0.0 AND 1.0),
    created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_relationships_source ON relationships (user_id, source_entity_id);
CREATE INDEX idx_relationships_target ON relationships (user_id, target_entity_id);


-- ── Tasks ────────────────────────────────────────────────────────────────────

CREATE TABLE tasks (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     TEXT NOT NULL DEFAULT 'default',
    title       TEXT NOT NULL,
    description TEXT,
    status      TEXT DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'blocked', 'done')),
    priority    TEXT DEFAULT 'medium' CHECK (priority IN ('urgent', 'high', 'medium', 'low')),
    due_date    TIMESTAMPTZ,
    tags        TEXT[] DEFAULT '{}',
    -- where this task came from
    source      TEXT CHECK (source IN ('manual', 'gmail', 'notion', 'agent', 'calendar')),
    -- arbitrary extra data (e.g. original email ID, notion page URL)
    metadata    JSONB DEFAULT '{}',
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tasks_user_status ON tasks (user_id, status, priority, due_date);

CREATE TRIGGER tasks_updated_at
    BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();


-- ── Calendar Events ──────────────────────────────────────────────────────────

CREATE TABLE calendar_events (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     TEXT NOT NULL DEFAULT 'default',
    title       TEXT NOT NULL,
    description TEXT,
    start_time  TIMESTAMPTZ NOT NULL,
    end_time    TIMESTAMPTZ NOT NULL,
    -- JSON array of attendee objects: [{name, email}]
    attendees   JSONB DEFAULT '[]',
    -- Google Calendar event ID (for sync deduplication)
    external_id TEXT,
    source      TEXT DEFAULT 'manual' CHECK (source IN ('manual', 'google_calendar', 'agent')),
    metadata    JSONB DEFAULT '{}',
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_events_user_time ON calendar_events (user_id, start_time, end_time);
CREATE UNIQUE INDEX idx_events_external ON calendar_events (user_id, external_id)
    WHERE external_id IS NOT NULL;


-- ── Conversations ────────────────────────────────────────────────────────────
-- Stores the turn-by-turn history of chat sessions with agents.
-- Used to maintain context across multi-turn conversations.

CREATE TABLE conversations (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    TEXT NOT NULL DEFAULT 'default',
    session_id TEXT NOT NULL,
    -- JSON array of message objects: [{role: 'user'|'assistant', content: '...'}]
    messages   JSONB NOT NULL DEFAULT '[]',
    agent_id   TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_conversations_session ON conversations (user_id, session_id, updated_at DESC);

CREATE TRIGGER conversations_updated_at
    BEFORE UPDATE ON conversations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();


-- ── Agent Audit Trail ────────────────────────────────────────────────────────
-- Every agent reasoning step is logged here.
-- Enables: "why did the AI suggest this?", debugging, replaying decisions.

CREATE TABLE agent_traces (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          TEXT NOT NULL DEFAULT 'default',
    session_id       TEXT,
    task_description TEXT NOT NULL,
    agent_id         TEXT NOT NULL,
    -- JSON array of step objects: [{agent, action, reasoning, tools_used, result}]
    steps            JSONB NOT NULL DEFAULT '[]',
    final_output     JSONB,
    confidence       FLOAT CHECK (confidence BETWEEN 0.0 AND 1.0),
    -- total milliseconds the agent took to complete
    duration_ms      INTEGER,
    created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_traces_user_date ON agent_traces (user_id, created_at DESC);


-- ── Proactive Insights ───────────────────────────────────────────────────────
-- Generated nightly by the Celery daily_insights job.
-- The Analytics Agent analyzes the last 24h and surfaces patterns.

CREATE TABLE insights (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      TEXT NOT NULL DEFAULT 'default',
    insight_type TEXT CHECK (insight_type IN ('daily_summary', 'pattern', 'recommendation', 'alert')),
    -- JSON: {insights: [...], recommended_actions: [...], patterns: [...]}
    content      TEXT NOT NULL,
    metadata     JSONB DEFAULT '{}',
    is_read      BOOLEAN DEFAULT FALSE,
    created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_insights_user_unread ON insights (user_id, is_read, created_at DESC);


-- ── Notifications ────────────────────────────────────────────────────────────

CREATE TABLE notifications (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    TEXT NOT NULL DEFAULT 'default',
    title      TEXT NOT NULL,
    body       TEXT,
    urgency    TEXT DEFAULT 'normal' CHECK (urgency IN ('critical', 'high', 'normal', 'low')),
    is_read    BOOLEAN DEFAULT FALSE,
    source     TEXT,
    -- optional deep-link into the dashboard
    action_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_unread ON notifications (user_id, is_read, created_at DESC);


-- ── User Preferences ─────────────────────────────────────────────────────────
-- Calibration layer: the system learns user style and adapts over time.

CREATE TABLE user_preferences (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                TEXT NOT NULL DEFAULT 'default' UNIQUE,
    communication_style    TEXT DEFAULT 'professional' CHECK (
        communication_style IN ('formal', 'professional', 'casual', 'technical')
    ),
    timezone               TEXT DEFAULT 'UTC',
    -- JSON: {start: 9, end: 17} — user's productive hours
    peak_hours             JSONB DEFAULT '{"start": 9, "end": 17}',
    -- which integrations this user has connected
    preferred_integrations TEXT[] DEFAULT '{}',
    -- arbitrary user-level custom settings
    custom_settings        JSONB DEFAULT '{}',
    updated_at             TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default preferences for the default user
INSERT INTO user_preferences (user_id) VALUES ('default')
ON CONFLICT (user_id) DO NOTHING;


-- ── OAuth Tokens ─────────────────────────────────────────────────────────────
-- Stores encrypted OAuth tokens for Google and Notion integrations.

CREATE TABLE oauth_tokens (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      TEXT NOT NULL DEFAULT 'default',
    provider     TEXT NOT NULL CHECK (provider IN ('google', 'notion')),
    -- JSON: {access_token, refresh_token, expires_at, scope}
    token_data   JSONB NOT NULL,
    created_at   TIMESTAMPTZ DEFAULT NOW(),
    updated_at   TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, provider)
);

CREATE TRIGGER oauth_tokens_updated_at
    BEFORE UPDATE ON oauth_tokens
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

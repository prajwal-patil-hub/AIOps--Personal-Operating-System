"""
Shared CrewAI tool definitions used across multiple agents.
Each function decorated with @tool becomes a capability any agent can use.
Import individual tools into each agent's definition as needed.
"""
from __future__ import annotations

from crewai.tools import tool


# ── Memory Tools ──────────────────────────────────────────────────────────────

@tool("Search Memory")
def search_memory_tool(query: str, limit: int = 5) -> str:
    """
    Search the personal knowledge base using semantic similarity.
    Finds relevant memories, notes, and past events related to the query.
    Use this before answering any question about the user's past activities.
    """
    from memory.manager import MemoryManager
    memory = MemoryManager()
    results = memory.search_semantic(query, limit=limit)
    if not results:
        return "No relevant memories found for this query."
    lines = [f"[{r.get('type', 'memory').upper()}] {r['content'][:300]}" for r in results]
    return "\n".join(lines)


@tool("Store Memory")
def store_memory_tool(content: str, memory_type: str = "episodic") -> str:
    """
    Store important information in the memory system for future retrieval.
    memory_type: 'episodic' (events), 'semantic' (facts), 'note' (user notes).
    """
    from memory.manager import MemoryManager
    memory = MemoryManager()
    memory_id = memory.store(content, memory_type=memory_type, source="agent")
    return f"Stored to memory (type: {memory_type}, id: {memory_id[:8]}...)"


# ── Task Tools ────────────────────────────────────────────────────────────────

@tool("Get Tasks")
def get_tasks_tool(status: str = "all", priority: str = "all", limit: int = 20) -> str:
    """
    Retrieve tasks from the task database.
    status: 'todo', 'in_progress', 'blocked', 'done', or 'all'
    priority: 'urgent', 'high', 'medium', 'low', or 'all'
    """
    from backend.extensions import get_supabase
    db = get_supabase()
    query = db.table("tasks").select("title, status, priority, due_date, description")
    query = query.eq("user_id", "default").neq("status", "done") if status == "all" else query.eq("user_id", "default").eq("status", status)
    if priority != "all":
        query = query.eq("priority", priority)
    results = query.order("priority").limit(limit).execute()
    tasks = results.data or []
    if not tasks:
        return "No tasks found."
    lines = []
    for t in tasks:
        due = f" | due: {t['due_date'][:10]}" if t.get("due_date") else ""
        lines.append(f"[{t['priority'].upper()}] {t['title']} ({t['status']}){due}")
    return "\n".join(lines)


@tool("Create Task")
def create_task_tool(title: str, priority: str = "medium", description: str = "", due_date: str = "") -> str:
    """
    Create a new task. priority: urgent|high|medium|low. due_date: ISO 8601 format or empty.
    NOTE: Write actions require Validation Agent approval before execution.
    """
    from backend.extensions import get_supabase
    db = get_supabase()
    record = {
        "user_id": "default",
        "title": title,
        "description": description,
        "priority": priority,
        "status": "todo",
        "source": "agent",
    }
    if due_date:
        record["due_date"] = due_date
    db.table("tasks").insert(record).execute()
    return f"Task created: '{title}' [{priority}]"


@tool("Update Task Status")
def update_task_tool(task_title: str, new_status: str) -> str:
    """
    Update a task's status. new_status: todo|in_progress|blocked|done.
    Searches by title (case-insensitive partial match).
    """
    from backend.extensions import get_supabase
    db = get_supabase()
    result = db.table("tasks") \
        .update({"status": new_status}) \
        .eq("user_id", "default") \
        .ilike("title", f"%{task_title}%") \
        .execute()
    updated = len(result.data or [])
    return f"Updated {updated} task(s) matching '{task_title}' to status '{new_status}'"


# ── Calendar Tools ────────────────────────────────────────────────────────────

@tool("Get Calendar Events")
def get_calendar_tool(days_ahead: int = 7) -> str:
    """
    Get upcoming calendar events for the next N days.
    Returns event titles, times, and attendees.
    """
    from backend.extensions import get_supabase
    from datetime import datetime, timezone, timedelta
    db = get_supabase()
    now = datetime.now(timezone.utc)
    future = (now + timedelta(days=days_ahead)).isoformat()
    results = db.table("calendar_events") \
        .select("title, start_time, end_time, attendees, description") \
        .eq("user_id", "default") \
        .gte("start_time", now.isoformat()) \
        .lte("start_time", future) \
        .order("start_time") \
        .execute()
    events = results.data or []
    if not events:
        return f"No events in the next {days_ahead} days."
    lines = []
    for e in events:
        start = e["start_time"][5:16].replace("T", " ")
        attendees = e.get("attendees") or []
        att_str = f" (with {', '.join(a.get('name','?') for a in attendees[:3])})" if attendees else ""
        lines.append(f"{start} — {e['title']}{att_str}")
    return "\n".join(lines)


@tool("Create Calendar Event")
def create_event_tool(title: str, start_time: str, end_time: str, description: str = "") -> str:
    """
    Create a calendar event. start_time and end_time must be ISO 8601 format.
    Example: start_time='2026-05-15T10:00:00Z'
    NOTE: Requires Validation Agent approval before execution.
    """
    from backend.extensions import get_supabase
    db = get_supabase()
    db.table("calendar_events").insert({
        "user_id": "default",
        "title": title,
        "start_time": start_time,
        "end_time": end_time,
        "description": description,
        "source": "agent",
    }).execute()
    return f"Event created: '{title}' at {start_time}"


# ── Notification Tools ────────────────────────────────────────────────────────

@tool("Create Notification")
def create_notification_tool(title: str, body: str = "", urgency: str = "normal") -> str:
    """
    Create a notification for the user. urgency: critical|high|normal|low.
    """
    from backend.extensions import get_supabase
    db = get_supabase()
    db.table("notifications").insert({
        "user_id": "default",
        "title": title,
        "body": body,
        "urgency": urgency,
    }).execute()
    return f"Notification created: '{title}' [{urgency}]"


# ── Insights Tools ────────────────────────────────────────────────────────────

@tool("Get Recent Insights")
def get_insights_tool(limit: int = 5) -> str:
    """Retrieve the most recent proactive insights generated by the Analytics Agent."""
    from backend.extensions import get_supabase
    db = get_supabase()
    results = db.table("insights") \
        .select("insight_type, content, created_at") \
        .eq("user_id", "default") \
        .order("created_at", desc=True) \
        .limit(limit) \
        .execute()
    insights = results.data or []
    if not insights:
        return "No insights available yet. They are generated nightly."
    lines = [f"[{i['insight_type']}] {i['content'][:200]}" for i in insights]
    return "\n".join(lines)

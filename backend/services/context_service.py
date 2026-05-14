"""
ContextService — automatic context injection for every agent call.

This is the single biggest quality multiplier in the system.
Every agent call receives: relevant memories + open tasks + today's calendar.
The AI sees the user's world before it answers — eliminating hallucination
and enabling proactive, personalized responses.
"""
from __future__ import annotations

from datetime import datetime, timezone, timedelta


class ContextService:

    def __init__(self, user_id: str = "default"):
        self.user_id = user_id

    def build_context(self, user_message: str) -> str:
        """
        Build the full context block injected before every crew.run() call.
        Silently skips any section that fails (Supabase down, etc.).
        """
        sections: list[str] = []
        sections.append(
            f"Current time: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}"
        )

        try:
            memories = self._get_relevant_memories(user_message)
            sections.append(f"Relevant memories ({len(memories)} found):\n{self._fmt_memories(memories)}")
        except Exception:
            pass

        try:
            tasks = self._get_open_tasks()
            sections.append(f"Open tasks ({len(tasks)} total):\n{self._fmt_tasks(tasks)}")
        except Exception:
            pass

        try:
            events = self._get_today_events()
            sections.append(f"Today's calendar:\n{self._fmt_events(events)}")
        except Exception:
            pass

        return "=== AUTO-INJECTED CONTEXT ===\n" + "\n\n".join(sections) + "\n=== END CONTEXT ==="

    def _get_relevant_memories(self, query: str) -> list[dict]:
        from memory.manager import MemoryManager
        memory = MemoryManager(self.user_id)
        return memory.search_semantic(query, limit=5)

    def _get_open_tasks(self) -> list[dict]:
        from backend.extensions import get_supabase
        db = get_supabase()
        result = (
            db.table("tasks")
            .select("title, priority, status, due_date")
            .eq("user_id", self.user_id)
            .neq("status", "done")
            .order("priority")
            .limit(10)
            .execute()
        )
        return result.data or []

    def _get_today_events(self) -> list[dict]:
        from backend.extensions import get_supabase
        db = get_supabase()
        today = datetime.now(timezone.utc).date().isoformat()
        result = (
            db.table("calendar_events")
            .select("title, start_time, end_time")
            .eq("user_id", self.user_id)
            .gte("start_time", f"{today}T00:00:00Z")
            .lte("start_time", f"{today}T23:59:59Z")
            .order("start_time")
            .execute()
        )
        return result.data or []

    def _fmt_memories(self, memories: list[dict]) -> str:
        if not memories:
            return "  No relevant memories found."
        return "\n".join(
            f"  [{m.get('type', 'memory').upper()}] {m['content'][:200]}"
            for m in memories
        )

    def _fmt_tasks(self, tasks: list[dict]) -> str:
        if not tasks:
            return "  No open tasks."
        return "\n".join(
            f"  [{t['priority'].upper()}] {t['title']} — {t.get('status', 'todo')}"
            + (f" (due {t['due_date'][:10]})" if t.get("due_date") else "")
            for t in tasks[:5]
        )

    def _fmt_events(self, events: list[dict]) -> str:
        if not events:
            return "  No events today."
        return "\n".join(
            f"  {e['start_time'][11:16]} — {e['title']}"
            for e in events
        )

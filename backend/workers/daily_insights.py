"""
Daily insights Celery task.
Runs every morning at 7am UTC (configured in celery_app.py beat_schedule).
Analyzes the last 24h of activity and generates 3 proactive insights.
This is what makes AIPOS feel proactive instead of just reactive.
"""
from __future__ import annotations
import json
import os
from datetime import datetime, timezone

from backend.workers.celery_app import celery


@celery.task(name="backend.workers.daily_insights.generate_daily_insights", bind=True, max_retries=3)
def generate_daily_insights(self, user_id: str = "default"):
    """Analyze last 24h of activity and store proactive insights."""
    try:
        _run_insights(user_id)
    except Exception as exc:
        # Retry with exponential backoff
        raise self.retry(exc=exc, countdown=2 ** self.request.retries * 60)


def _run_insights(user_id: str) -> None:
    """Core logic — also callable directly (without Celery) for testing."""
    from memory.manager import MemoryManager
    from backend.extensions import get_groq_llm, get_supabase

    memory = MemoryManager(user_id)
    recent = memory.get_recent(hours=24, limit=50)

    if not recent:
        return

    llm = get_groq_llm()
    activity = "\n".join(
        f"- [{m.get('type', 'memory')}] {m['content'][:200]}"
        for m in recent
    )

    response = llm.invoke(
        f"""Analyze this personal activity from the last 24 hours and generate insights.

Activity log:
{activity}

Return ONLY valid JSON with these exact keys:
{{
  "insights": ["insight 1", "insight 2", "insight 3"],
  "recommended_actions": ["action 1", "action 2", "action 3"],
  "patterns": ["pattern 1"]
}}

Be specific and evidence-based. Reference actual items from the activity log."""
    )

    try:
        import re
        raw = response.content.strip()
        match = re.search(r"\{[\s\S]*\}", raw)
        data = json.loads(match.group()) if match else {}
    except (json.JSONDecodeError, AttributeError):
        data = {"insights": [response.content[:500]], "recommended_actions": [], "patterns": []}

    get_supabase().table("insights").insert({
        "user_id": user_id,
        "insight_type": "daily_summary",
        "content": json.dumps(data),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }).execute()

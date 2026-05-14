"""
Memory sync Celery tasks.
Runs every 2 hours to pull fresh data from Gmail, Calendar, and Notion
into the memory system. This keeps the AI's knowledge current.
"""
from __future__ import annotations
from backend.workers.celery_app import celery


@celery.task(name="backend.workers.memory_sync.sync_all_integrations")
def sync_all_integrations(user_id: str = "default"):
    """Sync all connected integrations for a user."""
    sync_gmail_task.delay(user_id)
    sync_calendar_task.delay(user_id)
    sync_notion_task.delay(user_id)


@celery.task(name="backend.workers.memory_sync.sync_gmail_task", bind=True, max_retries=2)
def sync_gmail_task(self, user_id: str = "default"):
    try:
        from integrations.gmail.connector import GmailConnector
        from integrations.gmail.parser import email_to_memory_content
        from memory.manager import MemoryManager

        connector = GmailConnector(user_id)
        if not connector.is_connected():
            return {"status": "skipped", "reason": "not connected"}

        emails = connector.fetch(max_results=10)
        memory = MemoryManager(user_id)
        count = 0
        for email in emails:
            content = email_to_memory_content(email)
            memory.store(content, memory_type="episodic", source="gmail",
                         metadata={"email_id": email.get("id")})
            count += 1
        return {"status": "ok", "synced": count}
    except Exception as exc:
        raise self.retry(exc=exc, countdown=60)


@celery.task(name="backend.workers.memory_sync.sync_calendar_task", bind=True, max_retries=2)
def sync_calendar_task(self, user_id: str = "default"):
    try:
        from integrations.google_calendar.connector import GoogleCalendarConnector
        connector = GoogleCalendarConnector(user_id)
        if not connector.is_connected():
            return {"status": "skipped", "reason": "not connected"}
        count = connector.sync_to_db()
        return {"status": "ok", "synced": count}
    except Exception as exc:
        raise self.retry(exc=exc, countdown=60)


@celery.task(name="backend.workers.memory_sync.sync_notion_task", bind=True, max_retries=2)
def sync_notion_task(self, user_id: str = "default"):
    try:
        from integrations.notion.sync import sync_notion_to_memory
        count = sync_notion_to_memory(user_id)
        return {"status": "ok", "synced": count}
    except Exception as exc:
        raise self.retry(exc=exc, countdown=60)

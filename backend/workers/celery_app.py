"""
Celery + Redis configuration.
Free Redis options:
  - Local: redis://localhost:6379/0 (install redis-server)
  - Railway free tier: 500MB Redis included
  - Redis Cloud free tier: https://redis.io/try-free
"""
import os
from celery import Celery
from celery.schedules import crontab

celery = Celery(
    "aipos",
    broker=os.environ.get("REDIS_URL", "redis://localhost:6379/0"),
    backend=os.environ.get("REDIS_URL", "redis://localhost:6379/0"),
    include=[
        "backend.workers.daily_insights",
        "backend.workers.memory_sync",
        "backend.workers.embedding_pipeline",
    ],
)

celery.conf.update(
    # Tasks expire after 1 hour (prevents zombie tasks)
    task_time_limit=3600,
    task_soft_time_limit=3000,
    # Serialize as JSON for debuggability
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    # Beat schedule: periodic jobs
    beat_schedule={
        # Daily insights at 7am UTC
        "daily-insights-morning": {
            "task": "backend.workers.daily_insights.generate_daily_insights",
            "schedule": crontab(hour=7, minute=0),
            "args": ("default",),
        },
        # Sync integrations every 2 hours
        "sync-integrations": {
            "task": "backend.workers.memory_sync.sync_all_integrations",
            "schedule": crontab(minute=0, hour="*/2"),
            "args": ("default",),
        },
    },
)

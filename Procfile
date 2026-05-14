# Railway / Render deployment process definitions
# Three processes: web server, Celery task worker, Celery beat scheduler

web: gunicorn "backend.app:create_app()" --bind 0.0.0.0:$PORT --workers 2 --timeout 120
worker: celery -A backend.workers.celery_app worker --loglevel=info --concurrency 2
beat: celery -A backend.workers.celery_app beat --loglevel=info

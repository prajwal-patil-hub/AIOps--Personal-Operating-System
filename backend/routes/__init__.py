from flask import Flask


def register_blueprints(app: Flask) -> None:
    """Register all route blueprints with the Flask app."""
    from backend.routes.agents import agents_bp
    from backend.routes.tasks import tasks_bp
    from backend.routes.memory import memory_bp
    from backend.routes.events import events_bp
    from backend.routes.insights import insights_bp
    from backend.routes.notifications import notifications_bp
    from backend.routes.integrations import integrations_bp

    app.register_blueprint(agents_bp)
    app.register_blueprint(tasks_bp)
    app.register_blueprint(memory_bp)
    app.register_blueprint(events_bp)
    app.register_blueprint(insights_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(integrations_bp)

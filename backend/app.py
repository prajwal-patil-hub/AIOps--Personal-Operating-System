"""
Flask application factory.
Call create_app() to get the configured Flask instance.
Gunicorn entry point: gunicorn "backend.app:create_app()"
"""
from flask import Flask, send_from_directory
from flask_cors import CORS
import os


def create_app() -> Flask:
    app = Flask(
        __name__,
        # Serve frontend/index.html directly from Flask in development
        static_folder=os.path.join(os.path.dirname(__file__), "..", "frontend"),
        static_url_path="/static",
    )

    # Load config
    from backend.config import Config
    app.config.from_object(Config)

    # CORS — allow the origins defined in .env
    CORS(app, origins=app.config["ALLOWED_ORIGINS"])

    # Register all route blueprints
    from backend.routes import register_blueprints
    register_blueprints(app)

    # Serve the frontend dashboard at the root URL
    @app.route("/")
    def index():
        return send_from_directory(app.static_folder, "index.html")

    # Health check — used by Railway/Render to verify the app is running
    @app.route("/health")
    def health():
        return {"status": "ok", "service": "aipos"}

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True, port=5000)

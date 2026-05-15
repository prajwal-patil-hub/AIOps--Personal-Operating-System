"""
Flask application factory.
Call create_app() to get the configured Flask instance.
Gunicorn entry point: gunicorn "backend.app:create_app()"
"""
from flask import Flask, send_from_directory
from flask_cors import CORS
import os

_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_DIST = os.path.join(_ROOT, "dist")
_FRONTEND = os.path.join(_ROOT, "frontend")


def _static_folder() -> str:
    """Use React build (dist/) in production, vanilla frontend in dev."""
    return _DIST if os.path.isdir(_DIST) else _FRONTEND


def create_app() -> Flask:
    static = _static_folder()
    app = Flask(
        __name__,
        static_folder=static,
        static_url_path="/static",
    )

    from backend.config import Config
    app.config.from_object(Config)

    CORS(app, origins=app.config["ALLOWED_ORIGINS"])

    from backend.routes import register_blueprints
    register_blueprints(app)

    @app.route("/")
    def index():
        return send_from_directory(app.static_folder, "index.html")

    @app.route("/health")
    def health():
        return {"status": "ok", "service": "aipos"}

    @app.errorhandler(404)
    def not_found(e):
        """
        Return index.html for all non-API, non-static 404s so that
        React Router can handle client-side navigation on refresh.
        """
        from flask import request as req
        if req.path.startswith("/api/") or req.path.startswith("/static/"):
            return {"error": "not found"}, 404
        index_path = os.path.join(app.static_folder, "index.html")
        if os.path.isfile(index_path):
            return send_from_directory(app.static_folder, "index.html")
        return {"error": "not found"}, 404

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True, port=5000)

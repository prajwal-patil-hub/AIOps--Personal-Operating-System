"""
Integration management routes — /api/integrations
OAuth callbacks, sync triggers, and connection status.
"""
from flask import Blueprint, request, jsonify, redirect
import os

integrations_bp = Blueprint("integrations", __name__, url_prefix="/api/integrations")


def _user_id():
    return request.headers.get("X-User-ID", "default")


# ── Status ────────────────────────────────────────────────────────────────────

@integrations_bp.route("/status", methods=["GET"])
def status():
    """Return connection status for all integrations."""
    from backend.extensions import get_supabase
    db = get_supabase()
    tokens = (
        db.table("oauth_tokens")
        .select("provider, updated_at")
        .eq("user_id", _user_id())
        .execute()
    )
    connected = {t["provider"]: t["updated_at"] for t in (tokens.data or [])}
    return jsonify({
        "google": "google" in connected,
        "notion": bool(os.environ.get("NOTION_API_KEY")),
        "last_sync": connected,
    })


# ── Google OAuth ──────────────────────────────────────────────────────────────

@integrations_bp.route("/google/connect", methods=["GET"])
def google_connect():
    """Redirect user to Google OAuth consent screen."""
    from google_auth_oauthlib.flow import Flow
    from backend.config import Config

    if not Config.GOOGLE_CLIENT_ID:
        return {"error": "GOOGLE_CLIENT_ID not configured in .env"}, 400

    flow = Flow.from_client_config(
        {
            "web": {
                "client_id": Config.GOOGLE_CLIENT_ID,
                "client_secret": Config.GOOGLE_CLIENT_SECRET,
                "redirect_uris": [Config.GOOGLE_REDIRECT_URI],
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
            }
        },
        scopes=Config.GOOGLE_SCOPES,
    )
    flow.redirect_uri = Config.GOOGLE_REDIRECT_URI
    auth_url, _ = flow.authorization_url(prompt="consent", access_type="offline")
    return redirect(auth_url)


@integrations_bp.route("/google/callback", methods=["GET"])
def google_callback():
    """Handle Google OAuth callback and store tokens."""
    from google_auth_oauthlib.flow import Flow
    from backend.config import Config
    from backend.extensions import get_supabase

    if not Config.GOOGLE_CLIENT_ID:
        return {"error": "Google OAuth not configured"}, 400

    flow = Flow.from_client_config(
        {
            "web": {
                "client_id": Config.GOOGLE_CLIENT_ID,
                "client_secret": Config.GOOGLE_CLIENT_SECRET,
                "redirect_uris": [Config.GOOGLE_REDIRECT_URI],
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
            }
        },
        scopes=Config.GOOGLE_SCOPES,
    )
    flow.redirect_uri = Config.GOOGLE_REDIRECT_URI
    flow.fetch_token(code=request.args.get("code"))
    creds = flow.credentials

    get_supabase().table("oauth_tokens").upsert(
        {
            "user_id": "default",
            "provider": "google",
            "token_data": {
                "access_token": creds.token,
                "refresh_token": creds.refresh_token,
                "expires_at": creds.expiry.isoformat() if creds.expiry else None,
                "scopes": list(creds.scopes or []),
            },
        },
        on_conflict="user_id,provider",
    ).execute()

    return redirect("/?connected=google")


# ── Sync Triggers ─────────────────────────────────────────────────────────────

@integrations_bp.route("/sync/gmail", methods=["POST"])
def sync_gmail():
    """Trigger Gmail sync (pulls recent emails into memory)."""
    try:
        from backend.workers.memory_sync import sync_gmail_task
        sync_gmail_task.delay(_user_id())
        return jsonify({"status": "queued"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@integrations_bp.route("/sync/calendar", methods=["POST"])
def sync_calendar():
    """Trigger Google Calendar sync."""
    try:
        from backend.workers.memory_sync import sync_calendar_task
        sync_calendar_task.delay(_user_id())
        return jsonify({"status": "queued"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@integrations_bp.route("/sync/notion", methods=["POST"])
def sync_notion():
    """Trigger Notion sync."""
    try:
        from backend.workers.memory_sync import sync_notion_task
        sync_notion_task.delay(_user_id())
        return jsonify({"status": "queued"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

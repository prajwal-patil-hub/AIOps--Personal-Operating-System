"""Insights routes — /api/insights"""
from flask import Blueprint, request, jsonify

insights_bp = Blueprint("insights", __name__, url_prefix="/api/insights")


def _db():
    from backend.extensions import get_supabase
    return get_supabase()


def _user_id():
    return request.headers.get("X-User-ID", "default")


@insights_bp.route("", methods=["GET"])
def list_insights():
    limit = int(request.args.get("limit", 10))
    unread_only = request.args.get("unread") == "true"

    query = (
        _db().table("insights")
        .select("*")
        .eq("user_id", _user_id())
        .order("created_at", desc=True)
        .limit(limit)
    )
    if unread_only:
        query = query.eq("is_read", False)

    result = query.execute()
    return jsonify(result.data or [])


@insights_bp.route("/<insight_id>/read", methods=["PATCH"])
def mark_read(insight_id: str):
    _db().table("insights").update({"is_read": True}).eq("id", insight_id).execute()
    return jsonify({"ok": True})


@insights_bp.route("/generate", methods=["POST"])
def generate_insight():
    """Manually trigger insight generation (also runs nightly via Celery)."""
    try:
        from backend.workers.daily_insights import generate_daily_insights
        generate_daily_insights.delay(_user_id())
        return jsonify({"status": "queued"})
    except Exception:
        # If Celery is not running, run synchronously
        from backend.workers.daily_insights import _run_insights
        _run_insights(_user_id())
        return jsonify({"status": "completed"})

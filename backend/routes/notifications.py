"""Notification routes — /api/notifications"""
from flask import Blueprint, request, jsonify

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


def _db():
    from backend.extensions import get_supabase
    return get_supabase()


def _user_id():
    return request.headers.get("X-User-ID", "default")


@notifications_bp.route("", methods=["GET"])
def list_notifications():
    limit = int(request.args.get("limit", 20))
    unread_only = request.args.get("unread") == "true"

    query = (
        _db().table("notifications")
        .select("*")
        .eq("user_id", _user_id())
        .order("created_at", desc=True)
        .limit(limit)
    )
    if unread_only:
        query = query.eq("is_read", False)

    result = query.execute()
    return jsonify(result.data or [])


@notifications_bp.route("/read-all", methods=["PATCH"])
def mark_all_read():
    _db().table("notifications").update({"is_read": True}).eq("user_id", _user_id()).execute()
    return jsonify({"ok": True})


@notifications_bp.route("/<notif_id>/read", methods=["PATCH"])
def mark_read(notif_id: str):
    _db().table("notifications").update({"is_read": True}).eq("id", notif_id).execute()
    return jsonify({"ok": True})


@notifications_bp.route("/count", methods=["GET"])
def unread_count():
    result = (
        _db().table("notifications")
        .select("id", count="exact")
        .eq("user_id", _user_id())
        .eq("is_read", False)
        .execute()
    )
    return jsonify({"count": result.count or 0})

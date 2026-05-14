"""Calendar event routes — /api/events"""
from flask import Blueprint, request, jsonify

events_bp = Blueprint("events", __name__, url_prefix="/api/events")


def _db():
    from backend.extensions import get_supabase
    return get_supabase()


def _user_id():
    return request.headers.get("X-User-ID", "default")


@events_bp.route("", methods=["GET"])
def list_events():
    from datetime import datetime, timezone, timedelta
    days = int(request.args.get("days", 30))
    now = datetime.now(timezone.utc).isoformat()
    future = (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()

    result = (
        _db().table("calendar_events")
        .select("*")
        .eq("user_id", _user_id())
        .gte("start_time", now)
        .lte("start_time", future)
        .order("start_time")
        .execute()
    )
    return jsonify(result.data or [])


@events_bp.route("", methods=["POST"])
def create_event():
    data = request.json or {}
    required = {"title", "start_time", "end_time"}
    if not required.issubset(data):
        return {"error": f"required fields: {required}"}, 400

    record = {
        "user_id": _user_id(),
        "title": data["title"],
        "start_time": data["start_time"],
        "end_time": data["end_time"],
        "description": data.get("description", ""),
        "attendees": data.get("attendees", []),
        "source": "manual",
    }
    result = _db().table("calendar_events").insert(record).execute()
    return jsonify(result.data[0]), 201


@events_bp.route("/<event_id>", methods=["DELETE"])
def delete_event(event_id: str):
    result = (
        _db().table("calendar_events")
        .delete()
        .eq("id", event_id)
        .eq("user_id", _user_id())
        .execute()
    )
    if not result.data:
        return {"error": "event not found"}, 404
    return jsonify({"deleted": True})

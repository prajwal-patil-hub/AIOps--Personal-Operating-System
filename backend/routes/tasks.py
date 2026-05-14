"""Task CRUD routes — /api/tasks"""
from flask import Blueprint, request, jsonify
from datetime import datetime, timezone

tasks_bp = Blueprint("tasks", __name__, url_prefix="/api/tasks")


def _db():
    from backend.extensions import get_supabase
    return get_supabase()


def _user_id():
    return request.headers.get("X-User-ID", "default")


@tasks_bp.route("", methods=["GET"])
def list_tasks():
    status = request.args.get("status", "all")
    priority = request.args.get("priority", "all")
    limit = int(request.args.get("limit", 50))

    query = _db().table("tasks").select("*").eq("user_id", _user_id())
    if status != "all":
        query = query.eq("status", status)
    if priority != "all":
        query = query.eq("priority", priority)

    result = query.order("priority").order("created_at", desc=True).limit(limit).execute()
    return jsonify(result.data or [])


@tasks_bp.route("", methods=["POST"])
def create_task():
    data = request.json or {}
    if not data.get("title"):
        return {"error": "title is required"}, 400

    record = {
        "user_id": _user_id(),
        "title": data["title"],
        "description": data.get("description", ""),
        "priority": data.get("priority", "medium"),
        "status": "todo",
        "source": "manual",
        "tags": data.get("tags", []),
    }
    if data.get("due_date"):
        record["due_date"] = data["due_date"]

    result = _db().table("tasks").insert(record).execute()

    # Store task creation in memory for AI context
    from memory.manager import MemoryManager
    MemoryManager(_user_id()).store(
        f"Task created: {data['title']}",
        memory_type="episodic",
        source="manual",
    )

    return jsonify(result.data[0]), 201


@tasks_bp.route("/<task_id>", methods=["PATCH"])
def update_task(task_id: str):
    data = request.json or {}
    allowed = {"title", "description", "status", "priority", "due_date", "tags"}
    updates = {k: v for k, v in data.items() if k in allowed}

    if not updates:
        return {"error": "no valid fields to update"}, 400

    result = (
        _db().table("tasks")
        .update(updates)
        .eq("id", task_id)
        .eq("user_id", _user_id())
        .execute()
    )

    if not result.data:
        return {"error": "task not found"}, 404
    return jsonify(result.data[0])


@tasks_bp.route("/<task_id>", methods=["DELETE"])
def delete_task(task_id: str):
    result = (
        _db().table("tasks")
        .delete()
        .eq("id", task_id)
        .eq("user_id", _user_id())
        .execute()
    )
    if not result.data:
        return {"error": "task not found"}, 404
    return jsonify({"deleted": True})

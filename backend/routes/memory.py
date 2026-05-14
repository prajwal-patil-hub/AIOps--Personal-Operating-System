"""Memory routes — /api/memory"""
from flask import Blueprint, request, jsonify

memory_bp = Blueprint("memory", __name__, url_prefix="/api/memory")


def _user_id():
    return request.headers.get("X-User-ID", "default")


@memory_bp.route("/search", methods=["POST"])
def search():
    data = request.json or {}
    query = data.get("query", "").strip()
    if not query:
        return {"error": "query is required"}, 400

    limit = int(data.get("limit", 10))
    memory_type = data.get("type")  # optional filter

    from memory.manager import MemoryManager
    results = MemoryManager(_user_id()).search_semantic(
        query, limit=limit, memory_type=memory_type
    )
    return jsonify(results)


@memory_bp.route("/store", methods=["POST"])
def store():
    data = request.json or {}
    content = data.get("content", "").strip()
    if not content:
        return {"error": "content is required"}, 400

    from memory.manager import MemoryManager
    memory_id = MemoryManager(_user_id()).store(
        content=content,
        memory_type=data.get("type", "note"),
        source="manual",
        metadata=data.get("metadata", {}),
    )
    return jsonify({"id": memory_id}), 201


@memory_bp.route("/recent", methods=["GET"])
def recent():
    hours = int(request.args.get("hours", 24))
    limit = int(request.args.get("limit", 20))

    from memory.manager import MemoryManager
    results = MemoryManager(_user_id()).get_recent(hours=hours, limit=limit)
    return jsonify(results)

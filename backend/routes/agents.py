"""
Agent chat route — the primary user-facing endpoint.
POST /api/agents/chat → streams agent response via Server-Sent Events (SSE).
The frontend connects with EventSource and receives chunks in real-time.
"""
from __future__ import annotations

import json
import uuid

from flask import Blueprint, Response, request, stream_with_context

agents_bp = Blueprint("agents", __name__, url_prefix="/api/agents")


@agents_bp.route("/chat", methods=["POST"])
def chat():
    """
    Main chat endpoint.
    Accepts: {"message": "...", "session_id": "..."}
    Returns: text/event-stream of SSE events
    Each event: data: {"type": "thinking|result|error", ...}
    Final event: data: [DONE]
    """
    data = request.json or {}
    user_message = data.get("message", "").strip()
    session_id = data.get("session_id", str(uuid.uuid4()))
    user_id = request.headers.get("X-User-ID", "default")

    if not user_message:
        return {"error": "message is required"}, 400

    # Build automatic context before any agent sees the request
    from backend.services.context_service import ContextService
    context = ContextService(user_id).build_context(user_message)

    # Store the user message in memory for future context
    from memory.manager import MemoryManager
    MemoryManager(user_id).store_conversation_turn(session_id, "user", user_message)

    from agents.crew import AIPOSCrew

    crew = AIPOSCrew(context=context, user_id=user_id)
    event_queue = crew.run_streaming(user_message)

    def generate():
        while True:
            item = event_queue.get()
            if item is None:
                yield "data: [DONE]\n\n"
                break
            yield f"data: {json.dumps(item)}\n\n"

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


@agents_bp.route("/chat/sync", methods=["POST"])
def chat_sync():
    """
    Synchronous version of chat for testing.
    Returns the full response at once (no streaming).
    """
    data = request.json or {}
    user_message = data.get("message", "").strip()
    user_id = request.headers.get("X-User-ID", "default")
    session_id = data.get("session_id", str(uuid.uuid4()))

    if not user_message:
        return {"error": "message is required"}, 400

    from backend.services.context_service import ContextService
    from agents.crew import AIPOSCrew

    context = ContextService(user_id).build_context(user_message)
    crew = AIPOSCrew(context=context, user_id=user_id)
    result = crew.run(user_message)
    return result

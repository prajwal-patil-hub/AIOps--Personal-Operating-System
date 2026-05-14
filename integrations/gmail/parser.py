"""Parse raw Gmail API message objects into clean dicts."""
from __future__ import annotations
import base64
import re


def parse_email(raw: dict) -> dict:
    """Extract subject, sender, snippet, and body from a Gmail message object."""
    headers = {
        h["name"].lower(): h["value"]
        for h in raw.get("payload", {}).get("headers", [])
    }
    body = _extract_body(raw.get("payload", {}))
    return {
        "id": raw.get("id"),
        "thread_id": raw.get("threadId"),
        "subject": headers.get("subject", "(no subject)"),
        "from": headers.get("from", ""),
        "to": headers.get("to", ""),
        "date": headers.get("date", ""),
        "snippet": raw.get("snippet", ""),
        "body": body[:2000],  # truncate for memory storage
        "labels": raw.get("labelIds", []),
    }


def _extract_body(payload: dict) -> str:
    """Recursively extract plain text body from MIME parts."""
    mime_type = payload.get("mimeType", "")
    body_data = payload.get("body", {}).get("data", "")

    if mime_type == "text/plain" and body_data:
        try:
            return base64.urlsafe_b64decode(body_data).decode("utf-8", errors="replace")
        except Exception:
            return ""

    for part in payload.get("parts", []):
        result = _extract_body(part)
        if result:
            return result
    return ""


def email_to_memory_content(email: dict) -> str:
    """Format an email dict as a memory string for storage."""
    return (
        f"Email from {email['from']} — Subject: {email['subject']}\n"
        f"Date: {email['date']}\n"
        f"{email['snippet']}"
    )

"""Google Calendar connector — syncs events to Supabase calendar_events table."""
from __future__ import annotations
from integrations.base import BaseConnector


class GoogleCalendarConnector(BaseConnector):

    def is_connected(self) -> bool:
        return bool(self._get_creds())

    def _get_creds(self):
        try:
            from backend.extensions import get_supabase
            from google.oauth2.credentials import Credentials
            from backend.config import Config

            result = (
                get_supabase().table("oauth_tokens")
                .select("token_data")
                .eq("user_id", self.user_id)
                .eq("provider", "google")
                .single()
                .execute()
            )
            if not result.data:
                return None
            td = result.data["token_data"]
            return Credentials(
                token=td["access_token"],
                refresh_token=td.get("refresh_token"),
                token_uri="https://oauth2.googleapis.com/token",
                client_id=Config.GOOGLE_CLIENT_ID,
                client_secret=Config.GOOGLE_CLIENT_SECRET,
            )
        except Exception:
            return None

    def _fetch_raw(self, days_ahead: int = 30, **kwargs) -> list:
        from googleapiclient.discovery import build
        from datetime import datetime, timezone, timedelta

        creds = self._get_creds()
        if not creds:
            raise RuntimeError("No Google credentials")

        service = build("calendar", "v3", credentials=creds)
        now = datetime.now(timezone.utc).isoformat()
        future = (datetime.now(timezone.utc) + timedelta(days=days_ahead)).isoformat()

        events = (
            service.events()
            .list(
                calendarId="primary",
                timeMin=now,
                timeMax=future,
                maxResults=100,
                singleEvents=True,
                orderBy="startTime",
            )
            .execute()
            .get("items", [])
        )
        return events

    def _parse(self, raw: list) -> list:
        parsed = []
        for event in raw:
            start = event.get("start", {})
            end = event.get("end", {})
            parsed.append({
                "external_id": event.get("id"),
                "title": event.get("summary", "(no title)"),
                "description": event.get("description", ""),
                "start_time": start.get("dateTime", start.get("date", "")),
                "end_time": end.get("dateTime", end.get("date", "")),
                "attendees": [
                    {"email": a.get("email", ""), "name": a.get("displayName", "")}
                    for a in event.get("attendees", [])
                ],
                "source": "google_calendar",
            })
        return parsed

    def sync_to_db(self) -> int:
        """Fetch and upsert events into Supabase. Returns count of upserted events."""
        events = self.fetch()
        if not events:
            return 0

        from backend.extensions import get_supabase
        db = get_supabase()
        count = 0
        for event in events:
            event["user_id"] = self.user_id
            db.table("calendar_events").upsert(
                event, on_conflict="user_id,external_id"
            ).execute()
            count += 1
        return count

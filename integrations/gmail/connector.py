"""Gmail connector — reads recent emails and syncs to memory."""
from __future__ import annotations
import os
import json
from integrations.base import BaseConnector


class GmailConnector(BaseConnector):

    def is_connected(self) -> bool:
        return bool(self._get_creds())

    def _get_creds(self):
        """Load Google OAuth credentials from Supabase oauth_tokens table."""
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
                scopes=td.get("scopes", []),
            )
        except Exception:
            return None

    def _fetch_raw(self, max_results: int = 20, **kwargs) -> list:
        from googleapiclient.discovery import build
        creds = self._get_creds()
        if not creds:
            raise RuntimeError("No Google credentials")

        service = build("gmail", "v1", credentials=creds)
        messages = (
            service.users()
            .messages()
            .list(userId="me", maxResults=max_results, labelIds=["INBOX"])
            .execute()
            .get("messages", [])
        )

        full_messages = []
        for msg in messages:
            full = (
                service.users()
                .messages()
                .get(userId="me", id=msg["id"], format="full")
                .execute()
            )
            full_messages.append(full)
        return full_messages

    def _parse(self, raw: list) -> list:
        from integrations.gmail.parser import parse_email
        return [parse_email(msg) for msg in raw]

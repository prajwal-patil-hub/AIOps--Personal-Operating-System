"""Notion connector — reads pages and databases, syncs to memory."""
from __future__ import annotations
import os
from integrations.base import BaseConnector


class NotionConnector(BaseConnector):

    def is_connected(self) -> bool:
        return bool(os.environ.get("NOTION_API_KEY"))

    def _get_client(self):
        from notion_client import Client
        api_key = os.environ.get("NOTION_API_KEY", "")
        if not api_key:
            raise RuntimeError("NOTION_API_KEY not set in .env")
        return Client(auth=api_key)

    def _fetch_raw(self, database_id: str = "", **kwargs) -> list:
        client = self._get_client()

        if database_id:
            result = client.databases.query(database_id=database_id)
            return result.get("results", [])

        # Search all accessible pages
        results = client.search(
            filter={"value": "page", "property": "object"}
        )
        return results.get("results", [])

    def _parse(self, raw: list) -> list:
        from integrations.notion.sync import parse_notion_page
        return [parse_notion_page(page) for page in raw]

    def fetch_databases(self) -> list:
        """Fetch all Notion databases the integration can access."""
        client = self._get_client()
        result = client.search(
            filter={"value": "database", "property": "object"}
        )
        return result.get("results", [])

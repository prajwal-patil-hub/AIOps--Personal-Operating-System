"""
BaseConnector — abstract base class for all integrations.

Pattern:
  1. Try the external API (_fetch_raw)
  2. Parse results (_parse)
  3. Cache to local JSON fallback for offline use
  4. On any failure, silently return cached fallback data

This ensures the AIPOS never crashes due to integration failures.
"""
from __future__ import annotations

from abc import ABC, abstractmethod


class BaseConnector(ABC):

    def __init__(self, user_id: str = "default"):
        self.user_id = user_id
        from integrations.local.json_store import JsonStore
        self.fallback = JsonStore(
            user_id=user_id,
            store_name=self.__class__.__name__.lower(),
        )

    @abstractmethod
    def _fetch_raw(self, **kwargs) -> list: ...

    @abstractmethod
    def _parse(self, raw: list) -> list: ...

    def fetch(self, **kwargs) -> list:
        """Fetch data, cache it, and fall back to cache on failure."""
        try:
            raw = self._fetch_raw(**kwargs)
            parsed = self._parse(raw)
            self.fallback.save(parsed)
            return parsed
        except Exception:
            return self.fallback.load()

    def is_connected(self) -> bool:
        """Return True if the integration has valid credentials."""
        return False  # override in subclasses

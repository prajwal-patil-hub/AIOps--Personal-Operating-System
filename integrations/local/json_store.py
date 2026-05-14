"""
JsonStore — flat JSON file storage for integration fallbacks.
Used when external APIs (Gmail, Calendar, Notion) are unavailable.
Files stored in: .aipos_data/<user_id>/integrations/<store_name>.json
"""
from __future__ import annotations

import json
import os


class JsonStore:

    def __init__(self, user_id: str, store_name: str):
        data_dir = os.path.join(
            os.path.dirname(__file__), "..", "..", ".aipos_data",
            user_id, "integrations"
        )
        os.makedirs(data_dir, exist_ok=True)
        self.file_path = os.path.join(data_dir, f"{store_name}.json")

    def save(self, data: list) -> None:
        with open(self.file_path, "w") as f:
            json.dump(data, f, indent=2, default=str)

    def load(self) -> list:
        if not os.path.exists(self.file_path):
            return []
        try:
            with open(self.file_path) as f:
                return json.load(f)
        except (json.JSONDecodeError, IOError):
            return []

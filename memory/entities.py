"""
Entity extraction and knowledge graph management.
Extracts named entities (people, companies, projects) from text
and stores them with relationships in the Supabase entities table.
"""
from __future__ import annotations

import json
import re


class EntityExtractor:
    """
    Uses Groq (Llama 3.1 70B) to extract entities and relationships from text.
    Results are stored in the entities + relationships tables for graph queries.
    """

    def extract(self, content: str) -> dict:
        """
        Extract entities and relationships from a text snippet.
        Returns: {entities: [...], relationships: [...]}
        """
        from backend.extensions import get_groq_llm

        llm = get_groq_llm()

        prompt = f"""Extract named entities and relationships from this text.

Text: "{content[:500]}"

Return ONLY valid JSON in this exact format:
{{
  "entities": [
    {{"name": "entity name", "type": "person|company|project|concept|location|other"}}
  ],
  "relationships": [
    {{"source": "entity A", "relation": "relation_type", "target": "entity B"}}
  ]
}}

If no clear entities, return {{"entities": [], "relationships": []}}"""

        try:
            response = llm.invoke(prompt)
            raw = response.content.strip()
            # Extract JSON from response (model sometimes adds explanation text)
            match = re.search(r"\{.*\}", raw, re.DOTALL)
            if match:
                return json.loads(match.group())
        except (json.JSONDecodeError, AttributeError):
            pass
        return {"entities": [], "relationships": []}

    def store_entities(self, user_id: str, extracted: dict) -> None:
        """Upsert extracted entities and relationships to Supabase."""
        from backend.extensions import get_supabase
        from memory.embedder import Embedder

        if not extracted.get("entities"):
            return

        db = get_supabase()
        embedder = Embedder()
        entity_id_map: dict[str, str] = {}

        # Upsert each entity
        for entity in extracted["entities"]:
            name = entity.get("name", "").strip()
            if not name:
                continue
            embedding = embedder.encode(name)
            result = db.table("entities").upsert(
                {
                    "user_id": user_id,
                    "name": name,
                    "entity_type": entity.get("type", "other"),
                    "embedding": embedding,
                },
                on_conflict="user_id,name",
            ).execute()
            if result.data:
                entity_id_map[name] = result.data[0]["id"]

        # Store relationships between entities we just upserted
        for rel in extracted.get("relationships", []):
            source_name = rel.get("source", "")
            target_name = rel.get("target", "")
            source_id = entity_id_map.get(source_name)
            target_id = entity_id_map.get(target_name)
            if source_id and target_id:
                db.table("relationships").insert({
                    "user_id": user_id,
                    "source_entity_id": source_id,
                    "target_entity_id": target_id,
                    "relation_type": rel.get("relation", "related_to"),
                    "confidence": 0.8,
                }).execute()

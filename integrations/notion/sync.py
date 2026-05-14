"""Parse Notion API page objects and sync them to the memory system."""
from __future__ import annotations


def parse_notion_page(page: dict) -> dict:
    """Extract title and metadata from a Notion page object."""
    title = ""
    properties = page.get("properties", {})

    # Notion stores title in different property types
    for prop in properties.values():
        prop_type = prop.get("type")
        if prop_type == "title":
            title_items = prop.get("title", [])
            title = "".join(t.get("plain_text", "") for t in title_items)
            break

    return {
        "id": page.get("id"),
        "title": title or "(untitled)",
        "url": page.get("url", ""),
        "created_time": page.get("created_time", ""),
        "last_edited_time": page.get("last_edited_time", ""),
        "object": page.get("object", "page"),
    }


def sync_notion_to_memory(user_id: str, database_id: str = "") -> int:
    """
    Fetch Notion pages and store them as memories.
    Returns count of pages synced.
    """
    from integrations.notion.connector import NotionConnector
    from memory.manager import MemoryManager
    from backend.config import Config

    connector = NotionConnector(user_id)
    db_ids = [database_id] if database_id else Config.NOTION_DATABASE_IDS

    memory = MemoryManager(user_id)
    count = 0

    if db_ids:
        for db_id in db_ids:
            pages = connector.fetch(database_id=db_id)
            for page in pages:
                content = (
                    f"Notion: {page['title']}\n"
                    f"URL: {page['url']}\n"
                    f"Last edited: {page.get('last_edited_time', '')}"
                )
                memory.store(content, memory_type="note", source="notion")
                count += 1
    else:
        pages = connector.fetch()
        for page in pages:
            content = f"Notion page: {page['title']} ({page['url']})"
            memory.store(content, memory_type="note", source="notion")
            count += 1

    return count

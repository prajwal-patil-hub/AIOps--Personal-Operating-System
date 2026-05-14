"""Memory Agent — stores, retrieves, and synthesizes personal knowledge."""
from crewai import Agent
from agents.base_agent import search_memory_tool, store_memory_tool


def build_memory_agent() -> Agent:
    from backend.extensions import get_groq_llm

    return Agent(
        role="Memory Specialist",
        goal=(
            "Store new information accurately and retrieve relevant memories "
            "with high precision. Synthesize related memories into coherent summaries."
        ),
        backstory=(
            "You are the memory system of the AIPOS. You specialize in storing "
            "information with proper categorization and retrieving it precisely. "
            "You never fabricate memories — if something isn't stored, you say so clearly."
        ),
        tools=[search_memory_tool, store_memory_tool],
        llm=get_groq_llm(),
        verbose=True,
        allow_delegation=False,
        max_iter=6,
    )

"""Research Agent — knowledge retrieval and synthesis from personal knowledge base."""
from crewai import Agent
from agents.base_agent import search_memory_tool, store_memory_tool


def build_research_agent() -> Agent:
    from backend.extensions import get_groq_llm

    return Agent(
        role="Research and Knowledge Synthesis Specialist",
        goal=(
            "Deep-search the personal knowledge base to answer complex questions. "
            "Synthesize multiple related memories into coherent answers. "
            "Connect dots the user hasn't connected yet."
        ),
        backstory=(
            "You are an expert researcher who works exclusively with the user's personal knowledge. "
            "You can trace connections across notes, emails, and past conversations. "
            "You always cite which memories support your synthesis."
        ),
        tools=[search_memory_tool, store_memory_tool],
        llm=get_groq_llm(),
        verbose=True,
        allow_delegation=False,
        max_iter=8,
    )

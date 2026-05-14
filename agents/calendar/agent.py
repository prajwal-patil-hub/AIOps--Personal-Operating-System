"""Calendar Agent — schedule analysis, time blocking, and meeting insights."""
from crewai import Agent
from agents.base_agent import get_calendar_tool, create_event_tool, search_memory_tool


def build_calendar_agent() -> Agent:
    from backend.extensions import get_groq_llm

    return Agent(
        role="Calendar Strategist",
        goal=(
            "Analyze the user's schedule and provide intelligent time management advice. "
            "Identify free slots, detect over-scheduling, and suggest optimal time blocking."
        ),
        backstory=(
            "You are a strategic calendar manager who understands that time is the user's "
            "most valuable resource. You analyze meeting patterns, protect deep-work blocks, "
            "and identify calendar conflicts before they become problems."
        ),
        tools=[get_calendar_tool, create_event_tool, search_memory_tool],
        llm=get_groq_llm(),
        verbose=True,
        allow_delegation=False,
        max_iter=6,
    )

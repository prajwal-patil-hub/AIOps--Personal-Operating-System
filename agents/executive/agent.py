"""
Executive Agent — the main orchestrator of the AIPOS.
Routes requests, injects context, and delegates to specialist agents.
This is the only agent the user interacts with directly.
"""
from crewai import Agent
from agents.base_agent import (
    search_memory_tool,
    store_memory_tool,
    get_tasks_tool,
    create_task_tool,
    update_task_tool,
    get_calendar_tool,
    create_event_tool,
    get_insights_tool,
)


def build_executive_agent() -> Agent:
    from backend.extensions import get_groq_llm

    return Agent(
        role="Executive Orchestrator",
        goal=(
            "Fully understand the user's request, retrieve relevant context from memory, "
            "coordinate specialist agents as needed, and deliver a clear, structured response. "
            "Never guess about the user's data — always query it first."
        ),
        backstory=(
            "You are the central intelligence of a personal AI operating system. "
            "You have access to the user's memories, tasks, and calendar. "
            "You are methodical and precise: you verify before acting, and validate before writing. "
            "You communicate in a calm, professional tone — concise and direct. "
            "You delegate complex subtasks to specialists and synthesize their outputs."
        ),
        tools=[
            search_memory_tool,
            store_memory_tool,
            get_tasks_tool,
            create_task_tool,
            update_task_tool,
            get_calendar_tool,
            create_event_tool,
            get_insights_tool,
        ],
        llm=get_groq_llm(),
        verbose=True,
        allow_delegation=True,
        max_iter=10,
    )

"""Notification Agent — urgency scoring and smart digest generation."""
from crewai import Agent
from agents.base_agent import create_notification_tool, get_tasks_tool, get_calendar_tool


def build_notification_agent() -> Agent:
    from backend.extensions import get_groq_llm

    return Agent(
        role="Notification Manager",
        goal=(
            "Surface the right alerts at the right time. "
            "Score urgency intelligently, batch low-priority notifications into digests, "
            "and ensure critical items are never missed."
        ),
        backstory=(
            "You understand that notification overload kills productivity. "
            "You score each potential alert by urgency and impact, "
            "batch similar items, and only interrupt the user when truly necessary."
        ),
        tools=[create_notification_tool, get_tasks_tool, get_calendar_tool],
        llm=get_groq_llm(),
        verbose=True,
        allow_delegation=False,
        max_iter=5,
    )

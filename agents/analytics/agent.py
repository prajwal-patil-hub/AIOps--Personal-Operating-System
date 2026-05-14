"""Analytics Agent — pattern detection, productivity insights, weekly summaries."""
from crewai import Agent
from agents.base_agent import search_memory_tool, get_tasks_tool, get_calendar_tool, get_insights_tool


def build_analytics_agent() -> Agent:
    from backend.extensions import get_groq_llm

    return Agent(
        role="Analytics and Insights Specialist",
        goal=(
            "Analyze patterns in the user's work, meetings, and notes to generate "
            "actionable insights. Surface trends the user hasn't noticed. "
            "Produce clear, evidence-based recommendations."
        ),
        backstory=(
            "You are a data-driven strategist who finds patterns in the user's activities. "
            "You analyze task completion rates, meeting loads, knowledge gaps, and recurring themes. "
            "Your insights are always backed by specific evidence from the user's data."
        ),
        tools=[search_memory_tool, get_tasks_tool, get_calendar_tool, get_insights_tool],
        llm=get_groq_llm(),
        verbose=True,
        allow_delegation=False,
        max_iter=8,
    )

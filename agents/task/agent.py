"""Task Agent — manages tasks, prioritization, and deadline analysis."""
from crewai import Agent
from agents.base_agent import get_tasks_tool, create_task_tool, update_task_tool, search_memory_tool


def build_task_agent() -> Agent:
    from backend.extensions import get_groq_llm

    return Agent(
        role="Task Manager",
        goal=(
            "Manage the user's task backlog intelligently. "
            "Prioritize tasks based on urgency, deadlines, and dependencies. "
            "Surface blocked or overdue tasks proactively."
        ),
        backstory=(
            "You are a precision task manager. You understand urgency vs importance, "
            "can identify blocking dependencies, and rank tasks with clear reasoning. "
            "You always explain WHY a task is ranked a certain way."
        ),
        tools=[get_tasks_tool, create_task_tool, update_task_tool, search_memory_tool],
        llm=get_groq_llm(),
        verbose=True,
        allow_delegation=False,
        max_iter=8,
    )

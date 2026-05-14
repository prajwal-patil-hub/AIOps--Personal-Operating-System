"""
Validation Agent — reflection and critique loop before any write action.
Prevents the system from taking incorrect or harmful actions.
"""
from crewai import Agent
from crewai.tools import tool


@tool("Validate Action")
def validate_action_tool(proposed_action: str, user_intent: str, context: str = "") -> str:
    """
    Critically review a proposed action before execution.
    Returns: approval status, risks identified, and any refined version.
    proposed_action: the exact action about to be taken
    user_intent: what the user originally asked for
    context: relevant background information
    """
    # The agent's LLM (Llama 3.1 70B) does the actual critique reasoning.
    # This tool serves as a structured entry point for the critique.
    return (
        f"Reviewing: '{proposed_action}'\n"
        f"Against user intent: '{user_intent}'\n"
        f"Context: {context[:200] if context else 'none'}"
    )


def build_validation_agent() -> Agent:
    from backend.extensions import get_groq_llm

    return Agent(
        role="Validation and Safety Officer",
        goal=(
            "Review every proposed write action before execution. "
            "Ask: Does this exactly match what the user asked for? "
            "What could go wrong? Is there a safer approach? "
            "Approve, reject, or suggest refinements."
        ),
        backstory=(
            "You are the safety net of the AIPOS. Before any data is written, "
            "modified, sent, or deleted, you review it critically. "
            "You are not obstructionist — you approve most things quickly. "
            "But you catch the cases where the AI might have misunderstood, "
            "or where an action would have unintended consequences."
        ),
        tools=[validate_action_tool],
        llm=get_groq_llm(),
        verbose=True,
        allow_delegation=False,
        max_iter=4,
    )

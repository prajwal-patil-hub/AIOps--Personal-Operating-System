"""
AIPOSCrew — assembles all 8 agents and executes the hierarchical workflow.

Architecture:
- Process.hierarchical: Executive Agent acts as manager
- 7 specialists are workers it can delegate to
- step_callback enables SSE streaming to the frontend
- CrewAI handles multi-turn reasoning and tool use loops internally
"""
from __future__ import annotations

import json
import re
import threading
import queue as q

from crewai import Crew, Process, Task


class AIPOSCrew:

    def __init__(self, context: str = "", user_id: str = "default"):
        self.context = context
        self.user_id = user_id
        self._build_agents()

    def _build_agents(self) -> None:
        from agents.executive.agent import build_executive_agent
        from agents.memory.agent import build_memory_agent
        from agents.task.agent import build_task_agent
        from agents.calendar.agent import build_calendar_agent
        from agents.notification.agent import build_notification_agent
        from agents.analytics.agent import build_analytics_agent
        from agents.research.agent import build_research_agent
        from agents.validation.agent import build_validation_agent

        self.executive = build_executive_agent()
        self.memory_agent = build_memory_agent()
        self.task_agent = build_task_agent()
        self.calendar_agent = build_calendar_agent()
        self.notification_agent = build_notification_agent()
        self.analytics_agent = build_analytics_agent()
        self.research_agent = build_research_agent()
        self.validation_agent = build_validation_agent()

    def run(
        self,
        user_message: str,
        step_callback=None,
        task_callback=None,
    ) -> dict:
        """
        Execute the crew with a user message.
        step_callback is invoked after each agent reasoning step (used for SSE).
        Returns a structured dict with response, cards, and metadata.
        """
        orchestration_task = Task(
            description=f"""Process this user request:

User message: {user_message}

Auto-injected context:
{self.context}

Instructions:
1. Search memory for relevant context before answering
2. Check tasks and calendar if the request involves scheduling or priorities
3. For any write action (create/update/delete), route to the Validation Agent first
4. Provide a comprehensive, structured response

Return a JSON object with these exact keys:
- "response": clear natural language answer
- "cards": list of dashboard card objects (each with "type" and "data" keys)
- "actions_taken": list of actions performed
- "confidence": float 0.0-1.0
""",
            expected_output=(
                "A JSON object with keys: response, cards, actions_taken, confidence"
            ),
            agent=self.executive,
        )

        crew = Crew(
            agents=[
                self.executive,
                self.memory_agent,
                self.task_agent,
                self.calendar_agent,
                self.validation_agent,
                self.analytics_agent,
                self.notification_agent,
                self.research_agent,
            ],
            tasks=[orchestration_task],
            process=Process.hierarchical,
            manager_agent=self.executive,
            step_callback=step_callback,
            task_callback=task_callback,
            verbose=True,
        )

        result = crew.kickoff()
        return self._parse_result(str(result))

    def run_streaming(self, user_message: str) -> "queue.Queue":
        """
        Run the crew in a background thread and push SSE events to a queue.
        Returns the queue immediately — caller iterates it for SSE events.
        """
        event_queue: q.Queue = q.Queue()

        def step_callback(step_output):
            event_queue.put({
                "type": "thinking",
                "content": str(step_output)[:300],
            })

        def thread_target():
            try:
                result = self.run(user_message, step_callback=step_callback)
                event_queue.put({"type": "result", "data": result})
            except Exception as exc:
                event_queue.put({"type": "error", "message": str(exc)})
            finally:
                event_queue.put(None)  # sentinel: stream is done

        threading.Thread(target=thread_target, daemon=True).start()
        return event_queue

    def _parse_result(self, raw: str) -> dict:
        """
        Extract the structured JSON from CrewAI's output string.
        CrewAI sometimes wraps the result in prose — we find the JSON block.
        Falls back to a plain text response if no JSON is found.
        """
        try:
            match = re.search(r"\{[\s\S]*\}", raw)
            if match:
                parsed = json.loads(match.group())
                # Ensure all expected keys are present
                return {
                    "response": parsed.get("response", raw),
                    "cards": parsed.get("cards", []),
                    "actions_taken": parsed.get("actions_taken", []),
                    "confidence": float(parsed.get("confidence", 0.8)),
                }
        except (json.JSONDecodeError, ValueError):
            pass
        return {
            "response": raw,
            "cards": [],
            "actions_taken": [],
            "confidence": 0.7,
        }

# AIPOS Agent System

## Architecture: CrewAI Hierarchical Process

```
User Message
     │
     ▼
ContextService.build_context()
     │  (memory + tasks + calendar injected)
     ▼
AIPOSCrew.run(user_message, context)
     │
     ▼
┌──────────────────────┐
│  Executive Agent     │  ← manager_agent
│  (orchestrator)      │
└──────────┬───────────┘
           │ delegates via allow_delegation=True
    ┌──────┴──────────────────────────────┐
    │      │        │       │      │      │
    ▼      ▼        ▼       ▼      ▼      ▼
Memory  Task  Calendar  Notif  Analyt  Research
Agent   Agent  Agent    Agent  Agent   Agent
    │
    └──── all write actions ──►  Validation Agent
                                 (critique + approve)
```

## The 8 Agents

### 1. Executive Agent
**Role**: Orchestrator. The only agent the user talks to.
**Key capability**: `allow_delegation=True` — can route to any specialist.
**Tools**: All tools (memory, tasks, calendar, notifications, insights)
**Max iter**: 10

### 2. Memory Agent
**Role**: Knowledge specialist.
**Tools**: search_memory_tool, store_memory_tool
**Use case**: "What did I note about the Acme project?" → deep semantic retrieval
**Max iter**: 6

### 3. Task Agent
**Role**: Task manager and prioritization engine.
**Tools**: get_tasks_tool, create_task_tool, update_task_tool, search_memory_tool
**Use case**: "Rank my tasks by urgency" → analyzes deadlines, priorities, blockers
**Max iter**: 8

### 4. Calendar Agent
**Role**: Schedule strategist.
**Tools**: get_calendar_tool, create_event_tool, search_memory_tool
**Use case**: "When am I free this week?" → analyzes gaps, suggests focus time
**Max iter**: 6

### 5. Notification Agent
**Role**: Urgency scorer and digest generator.
**Tools**: create_notification_tool, get_tasks_tool, get_calendar_tool
**Use case**: "What needs my attention today?" → scores and prioritizes alerts
**Max iter**: 5

### 6. Analytics Agent
**Role**: Pattern detector.
**Tools**: search_memory_tool, get_tasks_tool, get_calendar_tool, get_insights_tool
**Use case**: Nightly analysis — "what patterns emerged in the last 24h?"
**Max iter**: 8

### 7. Research Agent
**Role**: Knowledge synthesizer.
**Tools**: search_memory_tool, store_memory_tool
**Use case**: "What did I think about fintech ideas last month?" → multi-hop retrieval
**Max iter**: 8

### 8. Validation Agent
**Role**: Safety officer. Reviews all write actions.
**Tools**: validate_action_tool
**Decision outputs**: APPROVED / APPROVED_WITH_CHANGES / REJECTED / NEEDS_CLARIFICATION
**Max iter**: 4

## Tool Catalog

| Tool | Used By | Description |
|------|---------|-------------|
| search_memory_tool | Executive, Memory, Task, Analytics, Research | Semantic search over memories |
| store_memory_tool | Executive, Memory, Research | Store new memory with embedding |
| get_tasks_tool | Executive, Task, Notification, Analytics | List tasks by status/priority |
| create_task_tool | Executive, Task | Create task (requires validation) |
| update_task_tool | Executive, Task | Update task status |
| get_calendar_tool | Executive, Calendar, Notification, Analytics | Fetch upcoming events |
| create_event_tool | Calendar | Create calendar event (requires validation) |
| create_notification_tool | Notification | Create user notification |
| get_insights_tool | Executive, Analytics | Fetch recent AI-generated insights |
| validate_action_tool | Validation | Critique proposed actions |

## Agent Communication Pattern

CrewAI uses the `manager_agent` pattern:
1. Manager (Executive) receives task
2. Manager decides: can I answer this alone, or delegate?
3. If delegating: `manager.delegate_work_to_agent(specialist, sub_task)`
4. Specialist completes sub_task, returns result
5. Manager synthesizes and produces final output

This is cleaner than a "chain" — the executive has full control over sequencing.

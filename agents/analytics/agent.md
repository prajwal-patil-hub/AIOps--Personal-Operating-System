# Analytics Agent

## Role
Pattern detector and insights generator. Runs proactively (nightly) and reactively (on request).

## Responsibilities
- Analyze task completion patterns over time
- Detect recurring themes in notes and conversations
- Identify productivity peaks and valleys
- Generate weekly/monthly summaries
- Surface "unknown unknowns" — things user hasn't asked about but should know

## Proactive Triggers (via Celery)
- 7am daily: generate daily briefing
- Sunday 6pm: weekly summary
- When >3 tasks overdue: alert pattern

## Output Schema
```json
{
  "insights": ["..."],
  "recommended_actions": ["..."],
  "patterns": ["..."],
  "period": "daily|weekly|monthly"
}
```

# AIPOS Design System

## Philosophy: Old Money Minimalism

The aesthetic goal: **Bloomberg Terminal precision + Notion readability + Arc Browser elegance**.
Not dark mode for its own sake — dark because it reduces cognitive load during long work sessions.

## Color Palette

```
Background:  #090d1a  (near-black, deep navy)
Surface:     #0f1623  (panels, sidebar)
Card:        rgba(255,255,255,0.025)  (subtle depth without noise)

Text Primary:   #ede9e0  (warm off-white — pure white fatigues eyes)
Text Secondary: #7c8296  (supporting text)
Text Muted:     #42495e  (labels, timestamps)
Text Data:      #bdb8ae  (numbers, mono data — warm tint)

Accent Teal:  #0d7377  (primary: CTAs, links, active states)
Accent Gold:  #c9a96e  (secondary: alerts, priorities, warnings)
Accent Red:   #7a2b2b  (danger — muted, not neon)
Accent Green: #2a5c43  (success, done states)

Border:       rgba(255,255,255,0.055)
Border Focus: rgba(13,115,119,0.55)
```

## Typography

| Use | Font | Size | Weight |
|-----|------|------|--------|
| Headlines | System sans | 28px | 400 (light) |
| Body | System sans | 14px | 400 |
| Data/numbers | JetBrains Mono | 12-13px | 400 |
| Labels/tags | JetBrains Mono | 10-11px | 600 |
| Section headers | System sans | 11px | 600, UPPERCASE, +0.8px spacing |

Key insight: **monospace for data only** (times, IDs, counts, priority tags).
Body text stays in system sans for readability.

## Spacing System

8px base unit. All spacing is a multiple of 4px.
```
4px  (s1)  — tight gaps, icon margins
8px  (s2)  — default gaps between related items
12px (s3)  — inside cards, tight padding
16px (s4)  — standard padding
24px (s6)  — section padding, card padding
32px (s8)  — major section gaps
48px (s12) — page-level spacing
```

## Component Principles

**Cards**: Sharp 4px radius (not bubbly). Subtle 1px border. Background barely distinguishable from page. Depth comes from border, not shadow.

**Buttons**: Ghost buttons by default (border + text, transparent fill). Filled teal only for primary CTAs. Never decorative shadows.

**Inputs**: Same treatment as cards — thin border, slight background. Teal border-focus. No box shadows.

**Tables**: No visible grid borders. Alternating row backgrounds at 2% opacity. Hover: slight background + bottom border in teal.

**Tags/Badges**: Monospace, small, pill or sharp. Color-coded by priority/type.

## Motion Rules

One speed: **180-200ms ease**. No exceptions.

- State changes (hover, active): instant feel, 180ms
- Content appearing (cards, messages): 200ms fade-in + 6px translateY
- Modals, command palette: 180ms scale-in (0.97 → 1.0) + slight drop

No bounce animations. No spring physics. Professional tools don't bounce.

`prefers-reduced-motion`: all animations disabled. Accessibility first.

## UI Patterns (from top AI apps)

| Pattern | Inspiration | Implementation |
|---------|-------------|----------------|
| Command palette | Linear, VS Code | Cmd+K opens palette, fuzzy search, arrow keys |
| Chat-first | Notion AI | Chat is the primary interface, cards appear below |
| Streaming text | ChatGPT, Cursor | SSE chunks with blinking cursor during streaming |
| Thinking indicator | Perplexity | 3-dot bounce animation while agent reasons |
| Sidebar collapse | Arc Browser | Click arrow, state persisted in localStorage |
| Quick actions | Superhuman | Suggested prompts as chips below input |
| Status indicator | Linear | Topbar shows "Ready" / "Thinking..." with pulse |

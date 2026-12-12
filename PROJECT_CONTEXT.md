# PROJECT CONTEXT

This file is the single source of truth for future ChatGPT and Codex sessions working on LiveOS.

## Vision

LiveOS helps people live from intentional states instead of reacting to scattered apps and notifications.

The product is a daily operating interface that answers:

- What state am I in?
- What state do I want next?
- What should I capture now?
- What progress is already happening?
- What action should happen next?

## Product Philosophy

LiveOS is not an app launcher.

LiveOS is a state-oriented operating interface.

Apps are tools. States come first.

The primary product flow is:

```text
Report -> Capture -> Progress -> State -> Action
```

Permanent principles:

- Home is a state entrance, not a feature entrance.
- Any action repeated more than five times per day should take no more than two taps.
- Each screen should support one primary decision.
- AI supports decisions but is not the Home protagonist.
- The interface should help users enter a desired life state instead of opening applications.

## Repository Structure

```text
LiveOS/
  README.md
  PROJECT_CONTEXT.md
  DECISIONS.md
  design/
    home_v1.png
  docs/
    01_philosophy.md
    02_information_architecture.md
    03_interaction_flow.md
    04_roadmap.md
    05_design_system.md
    06_components.md
    07_state_engine.md
  prototype/
    index.html
    style.css
    gitkeep
  src/
    gitkeep
  tasks/
    001_home_mvp.md
    002_state_engine.md
    003_data_layer.md
    004_ai_layer.md
```

## Current Sprint

Current sprint: Home MVP architecture.

Sprint goal: make the five permanent Home modules clear, consistent, and implementation-ready without adding AI features or changing the prototype stack.

Primary deliverables:

- Document the product philosophy.
- Stabilize Home information architecture.
- Define component contracts.
- Define the conceptual state engine.
- Keep the prototype maintainable in plain HTML/CSS.

## Current Components

The permanent Home modules are:

- Daily Report: time, date, weather, humidity, rain chance, and year-left context.
- Quick Log: one-tap capture for water, caffeine, mood, blood pressure, notes, tasks, and supplements.
- Stage Bars: progress indicators for water, steps, focus time, and other state-linked metrics.
- Today: calendar, reminders, todo items, and immediate actions.
- Stage Menu: state switching for Study, Workout, Entertainment, Sleep, and Planning.

## Development Rules

- Do not treat LiveOS as an app launcher.
- Do not add AI features until the Home MVP, state engine, and data layer are coherent.
- Keep the prototype in HTML/CSS/JS unless a migration is explicitly justified.
- Preserve existing product content unless it is duplicated into a clearer maintained document.
- Every new Home feature must map to one of the five permanent modules.
- Every interaction must support the primary flow: Report -> Capture -> Progress -> State -> Action.
- Prefer durable product decisions over temporary implementation detail in documentation.
- Keep tasks small enough to implement and review independently.

## Current Priorities

1. Stabilize Home MVP semantics and layout.
2. Define state names, transitions, and event rules.
3. Define data entities for logs, metrics, tasks, and stage sessions.
4. Add implementation only after the state model is documented.
5. Defer AI until it can consume clean state and data context.

## Future Roadmap

- v0.1: Home MVP with Daily Report, Quick Log, Stage Bars, Today, and Stage Menu.
- v0.2: Data integrations for HealthKit, WeatherKit, Calendar, and Reminders.
- v0.3: AI Daily Brief and AI Planning after the state engine and data layer exist.
- v1.0: Public beta with stable Home, reliable state transitions, and trusted daily workflows.

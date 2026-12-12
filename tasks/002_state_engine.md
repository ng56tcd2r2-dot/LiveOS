# Task 002: State Engine

## Goal

Define and implement the first internal model for LiveOS states and transitions.

## Scope

- State names
- Active state
- State session lifecycle
- Event names
- Transition rules
- Basic review hook after a state ends

## Acceptance Criteria

- Only one primary state is active at a time.
- State selection updates Home.
- State sessions can start and end.
- Quick Log events can be associated with the current state.
- Progress metrics can declare whether they are global or state-specific.
- State logic is testable without rendering UI.

## Non-Goals

- AI-generated recommendations
- External integrations
- Complex scheduling automation

## References

- `docs/03_interaction_flow.md`
- `docs/07_state_engine.md`
- `DECISIONS.md`

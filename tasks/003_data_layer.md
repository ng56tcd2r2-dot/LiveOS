# Task 003: Data Layer

## Goal

Define the first durable data contracts for logs, progress metrics, tasks, and state sessions.

## Scope

- Quick Log event schema
- Progress metric schema
- Today action schema
- State session schema
- Local persistence decision
- Import boundary for future integrations

## Acceptance Criteria

- Logs include type, value, timestamp, source, and optional state session.
- Progress metrics include current value, target, unit, source, and updated timestamp.
- Today actions can represent todo, calendar, or reminder items.
- Home can render with local data only.
- Missing integration data does not break Home.

## Non-Goals

- HealthKit integration
- WeatherKit integration
- Calendar or Reminder sync
- Cloud sync
- AI memory

## References

- `docs/02_information_architecture.md`
- `docs/06_components.md`
- `docs/07_state_engine.md`

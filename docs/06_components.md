# Components

This document defines product component contracts for the current Home modules.

## Daily Report

Role: Report.

Purpose: orient the user to the current day.

Inputs:

- Time
- Date
- Weekday
- Weather
- Humidity
- Rain chance
- Days remaining in year

Outputs:

- Current day context
- Environmental cues for planning

Rules:

- Must be readable at a glance.
- Must not become a news feed.

## Quick Log

Role: Capture.

Purpose: record high-frequency events with minimal friction.

Inputs:

- User tap
- Optional quick value
- Current state
- Timestamp

Outputs:

- Log event
- Updated progress metric
- Capture feedback

Rules:

- Routine logs should happen without navigation.
- Default values should be obvious, such as water +250 ml.

## Stage Bars

Role: Progress.

Purpose: show measurable progress toward state-linked goals.

Inputs:

- Logs
- Health metrics
- Focus sessions
- Daily targets

Outputs:

- Progress values
- Completion status
- Motivation or constraint signal

Rules:

- Progress must map to an understandable target.
- Bars should not hide the underlying value.

## Today

Role: Action.

Purpose: show immediate commitments and next actions.

Inputs:

- Todo items
- Calendar events
- Reminders
- Current state

Outputs:

- Prioritized action list

Rules:

- Show only what is useful now.
- Avoid becoming a full project-management surface.

## Stage Menu

Role: State.

Purpose: switch or maintain the current life state.

Inputs:

- User-selected state
- Current time
- Optional schedule or context

Outputs:

- Active state
- Focus mode
- Theme or presentation mode
- Widget set

Rules:

- State changes must be explicit.
- The active state must be visible.
- Initial states are Study, Workout, Entertainment, Sleep, and Planning.

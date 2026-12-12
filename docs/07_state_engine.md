# State Engine

The state engine is the conceptual center of LiveOS. It should describe what mode the user is in, what changed, and what the interface should do next.

This document is a product architecture guide, not an implementation mandate.

## State Definition

A LiveOS state represents a desired operating mode for the user's life.

Initial states:

- Study
- Workout
- Entertainment
- Sleep
- Planning

## State Record

A future state record should be able to answer:

- What state is active?
- When did it start?
- What focus rules apply?
- Which widgets should be visible?
- Which progress metrics matter?
- What action is most relevant now?

Conceptual shape:

```text
StateSession
  id
  stateName
  startedAt
  endedAt
  focusMode
  visibleModules
  progressMetrics
  review
```

## Event Types

Core events:

- StateSelected
- StateStarted
- StateEnded
- QuickLogCaptured
- ProgressUpdated
- TodayActionCompleted
- ReviewSubmitted

## Transition Rules

- Selecting a state should update the active state.
- Starting a state may start timers or focus rules.
- Ending a state should create an opportunity for review.
- Quick logs should update relevant progress.
- Progress updates should not require manual refresh.

## Invariants

- There is only one active primary state at a time.
- A quick log always has a timestamp.
- A progress value always has a source and target.
- Home can render even if integrations are unavailable.
- AI cannot be the source of truth for state.

## Open Questions

- Can secondary states exist, such as Study plus Recovery?
- Should state transitions be scheduled, manual, or both?
- Which progress metrics are global versus state-specific?
- What review questions should appear when a state ends?

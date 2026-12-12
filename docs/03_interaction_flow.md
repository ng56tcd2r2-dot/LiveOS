# Interaction Flow

The primary LiveOS flow is:

```text
Report -> Capture -> Progress -> State -> Action
```

This flow describes how the user should experience Home, not necessarily the exact visual order of every component.

## Flow Responsibilities

- Report: Daily Report shows current context.
- Capture: Quick Log records high-frequency inputs.
- Progress: Stage Bars reflect the impact of captured data and integrated metrics.
- State: Stage Menu changes the operating mode.
- Action: Today shows what deserves attention next.

## State Change Example

```text
Tap Study
-> Switch Focus
-> Apply grayscale or reduced-distraction presentation
-> Update widgets
-> Start timer
-> Update progress
-> End session
-> Review
```

## Quick Log Example

```text
Tap Water
-> Add 250 ml
-> Update progress
-> Show feedback animation
-> Return to Home
```

## Navigation Rules

- Routine capture should not navigate away from Home.
- State switching should feel like changing operating mode, not opening a settings page.
- Progress feedback should happen immediately after capture or integration sync.
- Today actions can open detail views later, but Home should remain the stable return point.

## Feedback Rules

- Capture feedback should be fast and quiet.
- State changes should be visible enough that the user knows the operating mode changed.
- Progress changes should be measurable and linked to the user's intent.

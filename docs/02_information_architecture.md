# Information Architecture

LiveOS Home is organized around five permanent modules.

```text
Home
  Daily Report
  Quick Log
  Stage Bars
  Today
  Stage Menu
```

## Module Order

The Home order follows the product flow:

```text
Daily Report -> Quick Log -> Stage Bars -> Stage Menu -> Today
```

The visual prototype may place modules differently for layout efficiency, but the conceptual order should remain stable.

## Daily Report

Purpose: show the user the current day and environmental context.

Content:

- Time
- Date
- Weekday
- Days remaining in the year
- Weather
- Humidity
- Rain chance

Likely sources:

- System Clock
- WeatherKit

## Quick Log

Purpose: capture frequent life signals without navigation.

Content:

- Water
- Caffeine
- Mood
- Blood pressure
- Quick note
- Todo item
- Supplements

Rules:

- One tap where possible.
- No page jump for routine capture.
- Immediate feedback after capture.

## Stage Bars

Purpose: show progress tied to the current state and daily commitments.

Content:

- Water progress
- Steps progress
- Focus time
- No Instagram or similar restraint metric

Likely sources:

- HealthKit
- LiveOS database

## Today

Purpose: show the most relevant immediate actions.

Content:

- Todo list
- Calendar
- Reminders

Rules:

- Today is action-oriented.
- It should not become a full task manager inside Home.
- It should prioritize the next few commitments.

## Stage Menu

Purpose: make the desired life state selectable.

Initial states:

- Study
- Workout
- Entertainment
- Sleep
- Planning

Functions:

- Switch State
- Switch Focus
- Switch Theme
- Switch Widget set

## IA Rules

- Every Home feature belongs to one permanent module.
- Every module should make one decision easier.
- Integrations are data sources or actions, not top-level destinations.
- New top-level areas require a product decision in `DECISIONS.md`.

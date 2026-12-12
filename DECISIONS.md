# DECISIONS

This file records product-level Architecture Decision Records. It should capture durable direction, not temporary implementation detail.

## ADR-001: LiveOS Is State-Oriented

Date: 2026-06-15

Status: Accepted

Decision: LiveOS is a state-oriented operating interface, not an app launcher.

Context: The original product notes define Home as a state entrance. The user should not start by choosing an app. The user should understand current context, capture the minimum needed input, see progress, choose or maintain a state, and take the next action.

Consequences:

- Home must prioritize states over app shortcuts.
- Features that behave like generic launch icons should be rejected or redesigned.
- Future integrations are tools used by states, not primary navigation units.

## ADR-002: Home Has Five Permanent Modules

Date: 2026-06-15

Status: Accepted

Decision: Home is permanently organized around Daily Report, Quick Log, Stage Bars, Today, and Stage Menu.

Context: The first prototype and product notes already identify these modules. Making them permanent prevents future designs from drifting into a generic dashboard.

Consequences:

- Every Home change must belong to one of these modules.
- New modules require a new ADR.
- Component documentation and tasks should reference these module names exactly.

## ADR-003: The Primary Flow Is Report -> Capture -> Progress -> State -> Action

Date: 2026-06-15

Status: Accepted

Decision: The primary LiveOS interaction model is Report -> Capture -> Progress -> State -> Action.

Context: The product should help users move from awareness to action. This sequence gives the team a stable way to judge IA, components, and future automation.

Consequences:

- Daily Report owns awareness.
- Quick Log owns capture.
- Stage Bars own progress feedback.
- Stage Menu owns state selection.
- Today owns immediate action.

## ADR-004: AI Is Supportive, Not Central

Date: 2026-06-15

Status: Accepted

Decision: AI should support decisions but should not be the Home protagonist.

Context: AI features are tempting to add early, but LiveOS needs a clear Home model, state engine, and data layer before AI can be useful.

Consequences:

- Do not implement AI features in the current phase.
- AI work starts only after state and data context are defined.
- AI output should explain, recommend, or summarize. It should not replace the state model.

## ADR-005: Keep The Prototype Lightweight

Date: 2026-06-15

Status: Accepted

Decision: Keep `prototype/` in plain HTML/CSS/JS until a migration is necessary.

Context: The existing prototype is already small and useful. A framework migration would add process weight before the product model is stable.

Consequences:

- Prototype improvements should focus on maintainability and clarity.
- Production architecture can be decided later.
- A migration requires a documented reason and a new ADR.

## ADR-006: Documentation Leads Implementation

Date: 2026-06-15

Status: Accepted

Decision: Product and architecture documentation should guide implementation tasks.

Context: LiveOS is conceptually specific. Without durable docs, future sessions can accidentally turn it into a dashboard, launcher, or AI chat surface.

Consequences:

- `PROJECT_CONTEXT.md` is the first file to read in future sessions.
- `docs/` explains product architecture.
- `tasks/` translates architecture into scoped implementation work.

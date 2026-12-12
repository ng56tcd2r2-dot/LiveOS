# Design System

LiveOS should feel calm, direct, and state-aware.

The interface should reduce the feeling of choosing between many apps. It should make the current state and next action obvious.

## Design Principles

- State first: show the current or desired state before exposing tools.
- Quiet density: present useful context without visual noise.
- Fast capture: frequent inputs should be reachable immediately.
- Visible progress: captured data should change something the user can see.
- One main decision: each surface should have one dominant choice.

## Layout

Home is a modular dashboard with five durable regions:

- Daily Report
- Quick Log
- Stage Bars
- Today
- Stage Menu

The layout may adapt by viewport, but module identity should stay stable.

## Typography

- Use system UI fonts for now.
- Use large type only for primary report values such as current time.
- Use compact headings inside modules.
- Keep letter spacing at `0`.

## Color

Use neutral surfaces with restrained accent colors.

Current prototype tokens:

- Background: light neutral
- Surface: white or near-white
- Text: near-black
- Muted text: gray
- Accent: blue for primary progress or focus
- Success: green for positive physical progress

Avoid making the whole interface a single-hue theme. State-specific themes may exist later, but they should support state recognition rather than decoration.

## Shape And Spacing

- Use consistent spacing tokens.
- Keep cards and controls modestly rounded.
- Reserve pill shapes for state labels or compact status indicators.
- Avoid nested cards.

## Motion

Motion should confirm a change, not entertain.

Use motion for:

- Capture confirmation
- Progress changes
- State transitions

Avoid motion that slows down frequent logging.

## Accessibility

- Buttons need visible focus states.
- State choices should expose selected state.
- Text must fit on mobile and desktop without overlap.
- Color should not be the only signal of progress or state.

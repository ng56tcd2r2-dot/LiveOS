# Prototype Changelog

## Sprint 2: LiveOS Foundation Build

### What changed

- Refactored the prototype into `css/`, `js/`, and `assets/`.
- Split CSS into `main.css`, `layout.css`, and `components.css`.
- Split JavaScript into state and app behavior modules.
- Added a global `state` object for the Home interface.
- Rendered Daily Report, Quick Log, Stage Bars, Today, and Stage Menu from state.
- Added a Stage Engine for selecting Study, Workout, Entertainment, Sleep, and Planning.
- Added Quick Log handling for Water and placeholder actions.
- Added local Today checkbox completion state.
- Added keyboard navigation for Stage Menu.

### Why

The prototype needed to move beyond static markup while staying plain HTML, CSS, and JavaScript. This structure keeps the product lightweight but gives future sprints a maintainable foundation for state, events, and rendering.

### Future improvements

- Add a real data layer for persistence beyond local prototype storage.
- Add editable inputs for placeholder Quick Log actions.
- Add state-specific Stage Bar targets.
- Add richer Today sorting based on active stage.
- Add visual regression checks once browser automation is available.

## Sprint 3: State Session Engine

### What changed

- Added `session.js` for built-in Session models and session math.
- Added `render.js` for state-driven rendering.
- Converted stages into complete Sessions with icons, descriptions, themes, quick actions, recommended todos, progress, start time, duration, and status.
- Added a Session Banner with current session, elapsed time, progress, and Exit Session.
- Added local in-memory session history.
- Filtered Today tasks and Quick Log actions by active Session.

### Why

LiveOS should help users enter a life state, not select a highlighted card. Sessions make each state feel like a complete operating mode with its own actions, progress, and completion record.

### Future improvements

- Persist session history after the data layer exists.
- Add editable Quick Log values.
- Add state-specific visual themes while keeping the neutral interface.
- Add session review prompts after Exit Session.

## Sprint 4: Local Persistence

### What changed

- Added `storage.js` as a localStorage persistence boundary.
- Restored saved user state on app load.
- Added a small developer reset control labeled `Reset Local Data`.
- Saved Quick Log actions, todo completion, active sessions, and session history.

### Data saved

- Active session
- Water
- Caffeine
- Todos
- Completed todos
- Quick logs
- Session history
- No Instagram minutes
- Focus minutes
- Last updated local date

### Daily reset

When the saved local date is not today, LiveOS resets water, caffeine, completed todos, active session, and the current day's quick logs.

### Historical data

Session history remains saved across daily resets.

## Sprint 5: PWA Installable LiveOS

### What changed

- Added `manifest.json` for PWA install metadata.
- Added app icons for 192x192 and 512x512 install surfaces.
- Added `service-worker.js` for app shell caching.
- Registered the service worker only on supported `http:` and `https:` origins.
- Added mobile web app metadata and install instructions.

### Why

LiveOS should behave like a local operating surface, not only a browser file. PWA support lets it be installed on desktop and mobile home screens when served through a proper URL.

### Limitations

- `file://` can open the prototype but cannot install the PWA.
- Install availability depends on browser support and serving context.
- The service worker caches the app shell, while user data remains in `localStorage`.

## Sprint 6: Daily Use Polish

### What changed

- Added inline todo creation in the Today card.
- Added todo deletion while preserving check and uncheck behavior.
- Made Quick Note a real capture action with a minimal inline input.
- Added recent quick notes inside Quick Log.
- Added a Session Review prompt on Exit Session with Completed, Partial, and Skipped outcomes.
- Added a compact Today Summary for water, caffeine, completed todos, and completed sessions.
- Improved the no-active-session state so Daily Report, Quick Log, Daily Progress, and Today remain useful.
- Bumped the service worker cache version so installed shells receive the updated prototype files.

### Data saved

- User-created todos are saved in `localStorage`.
- Deleted todos stay deleted after refresh because the saved todo list is authoritative.
- Quick notes are saved as `quickLogs` entries with note text payloads.
- Session reviews are saved into `sessionHistory` with status and optional note.

### Daily behavior

- Todo completion still resets daily.
- User-created and remaining default todos persist across refreshes and daily resets.
- Quick notes are part of the current day's quick logs and reset with daily capture data.
- Session history, including review data, remains historical.

### Future improvements

- Add edit support for existing todos and quick notes.
- Add a compact history drawer for recent reviewed sessions.
- Add lightweight import/export for local data.
- Add visual regression checks for the one-screen desktop layout.

## Sprint 7: History and Review Drawer

### What changed

- Added a compact Review drawer that overlays Home without navigating away.
- Added recent session history with session name, date, start time, duration, review status, and optional review note.
- Added recent Quick Log history with type, value or note, and time.
- Added inline todo editing from the Today list.
- Added local JSON export as `liveos-export.json`.
- Added a visible Import placeholder for a future sprint.
- Added drawer close behavior for the Close button, backdrop click, and Escape.

### Data behavior

- Edited todo labels persist through the existing `todos` localStorage snapshot.
- New todos also create Quick Log entries so they appear in Review history.
- Export includes current date, active session, water, caffeine, todos, quick logs, and session history.

### Future improvements

- Implement validated JSON import with conflict handling.
- Add filters for sessions, notes, todos, and metric logs.
- Add a richer session history detail view after the drawer proves useful in daily use.

## Sprint 7 QA Fix: History Entry and Live Clock

### What changed

- Added a prominent text-labeled `History` button in the Daily Report time area.
- Renamed the Today card drawer entry to `History` for consistency.
- Added a Recent Quick Notes section inside the History drawer.
- Updated empty drawer sections to show `No history yet.`.
- Replaced the hardcoded Daily Report time with local HH:mm time.
- Made the Daily Report date dynamic from the user's local date.
- Added a minute-aligned clock refresh so the time updates automatically.
- Bumped the PWA service worker cache version for the updated app shell.

### Why

The drawer needed a discoverable entry point, and the Home surface should feel alive as a daily operating interface rather than showing a frozen prototype timestamp.

## Sprint 7.1: Validated Local Backup Restore

- Replace the Import placeholder with a local JSON file picker, full validation, explicit replacement confirmation and save-before-reload.
- Accept the earlier unversioned Sprint 7 exports and version 1 exports; include focus and no-Instagram minutes in new exports. Missing legacy metrics restore as zero.
- Older backups explicitly reset daily metrics, active sessions, quick logs and todo completion while restoring todos and session history. Future dates and invalid backups are rejected before storage changes.
- Fix daily reset so saved todo completion flags are also cleared.
- No external services or dependencies. Browser acceptance remains required.

## Sprint 8–10: Local state and environment MVP

- Add a pure state-transition and simulated action engine using existing session IDs. Session selection starts a session and applies a local scene in one saved transaction. Repeated selection does not create another transition/session. Exit leaves simulated devices unchanged. Life state and session history are separate; the existing daily reset clears the session but retains the life state and simulated environment.
- Add Environment dialog with simulated lighting, climate, temperature and audio, manual overrides, scene reapply, separate transition/action history (latest 100 each), and explicit simulation labeling. No device commands, API, paid services or network calls added. The controls are illustrative presets, not recommendations for real appliances.
- Save before publishing state changes. Reject invalid control backups and preserve corrupt saved control data for recovery. Legacy backups establish a baseline without replaying actions. Import and reload do not execute actions.
- Scope service worker cleanup to LiveOS caches. Require browser verification before release. Real device integration and hardware remain out of scope.

## Daily-use hardening

- Fresh installs use zero recorded metric values, rather than example intake and activity. Existing saved values are preserved. Goals are not caps on measured counts.
- Save every tracked daily metric; older backups default newly persisted fields to zero. Keep quick-log and note history across day changes, not just the previous 30 records. Display dates in History. No unlimited storage promise: a browser quota failure rejects new changes and retains the previous data.
- Midnight rollover resets daily metrics and todo completion but preserves ongoing sessions and virtual environment. Importing an older backup still does not restart a past session. Quick-log history survives both. No scene execution on reload/import.
- Ordinary data writes now restore the last committed state on storage failure. Corrupt/unrecognized local snapshots are not automatically overwritten. An explicit valid restore or confirmed reset is required.
- Clock-only refresh no longer rewrites storage or rebuilds the whole interface. Service worker offline fallback applies to navigation only. No paid services.

## Browser acceptance preparation

- Use a stable hidden backup file input for repeated imports and reliable browser file selection.
- Update elapsed time without replacing the focused Exit Session button every second.
- Add a dependency-free Chromium DevTools acceptance suite for desktop/mobile, state selection, controls, persistence, actual JSON download/restore, invalid backup and offline launch. Execution results must be reported separately.

### Browser-driven import correction

The first real Chromium run passed 40 data/logic checks and six browser checks, then timed out at backup restore. Replace native JavaScript confirmation with an accessible in-app confirmation dialog and test the actual file-chooser entry point, cancellation and replacement. No claim of a passing browser run until the rerun completes.

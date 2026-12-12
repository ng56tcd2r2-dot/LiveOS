# LiveOS local control MVP

Run from the repository root: `python -m http.server 8000 --bind 127.0.0.1`, then open `http://127.0.0.1:8000/prototype/` on that computer. No API key, packages, account, or paid service required. Use a consistent origin/port for access to existing local data; browser storage is origin-specific. Do not expose your server to the internet. Export a backup before changing versions.

## What to try
1. Select Study, Workout, Entertainment, Sleep or Planning. The existing session starts; its local virtual scene changes.
2. Open Environment in the Session Menu. Check the explicit simulation label, lighting, climate, temperature, audio, and history.
3. Change a virtual device, reapply the scene, close with Escape, exit the session and confirm device values remain unchanged.
4. Refresh, verify persistence, export JSON, import it back after confirmation, reject a malformed file without replacing current data.
5. Verify both History entry points, clock/date, notes, water, todos, session review and mobile layout.
6. Verify offline cached launch after first successful local HTTP load. Native device controls are **not connected**.

## Tests
`node prototype/tests/backup.test.cjs`
`node prototype/tests/control.test.cjs`

## Deferred
Real Home Assistant integration needs an actual local server, compatible device inventory and physical tests. No paid API, cloud, credit purchase or hardware procurement is authorized. This is a local software MVP, not a hardware-ready or production-certified release.

Additional daily-use test: `node prototype/tests/daily.test.cjs`. History is retained across daily rollover; export periodically. Browser storage is local to a single origin and browser profile, not a cloud backup. If the storage quota is reached, export and preserve your records before taking any destructive action. Several original health/photo quick actions remain explicitly marked placeholders; no device/sensor measurements are inferred.

Browser acceptance: `node prototype/tests/browser.test.cjs` (Node 22+ with installed Chrome/Chromium; set `CHROME_BIN` if necessary). Uses an isolated temporary browser profile, localhost HTTP server and synthetic records; no real data or remote service. The browser test has not yet been executed against this branch.

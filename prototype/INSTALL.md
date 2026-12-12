# Install LiveOS Prototype

LiveOS can be installed as a local PWA when served from a proper URL.

## Desktop Chrome or Edge

1. Start a local server from the `prototype/` directory.
2. Open the served URL in Chrome or Edge.
3. Use the browser install button or menu item to install LiveOS.

Example:

```powershell
cd prototype
python -m http.server 4173
```

Then open:

```text
http://localhost:4173/
```

## iPhone or iPad

1. Serve the prototype through a local network URL or hosted URL.
2. Open the URL in Safari.
3. Tap Share.
4. Tap Add to Home Screen.

## Notes

- `file://` can open the prototype, but it cannot fully install a PWA or register the service worker.
- `localhost` works for desktop PWA testing.
- iOS requires Safari and a proper URL.
- Local data is stored in the browser with `localStorage`, so clearing site data will reset LiveOS.

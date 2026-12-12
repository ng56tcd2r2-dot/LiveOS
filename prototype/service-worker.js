const CACHE_VERSION = "liveos-pwa-v4";
const APP_SHELL = [
    "./",
    "./index.html",
    "./manifest.json",
    "./css/main.css",
    "./css/layout.css",
    "./css/components.css",
    "./js/session.js",
    "./js/storage.js",
    "./js/state.js",
    "./js/render.js",
    "./js/app.js",
    "./assets/icon-192.png",
    "./assets/icon-512.png"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_VERSION)
            .then((cache) => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => Promise.all(
                cacheNames
                    .filter((cacheName) => cacheName !== CACHE_VERSION)
                    .map((cacheName) => caches.delete(cacheName))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    if (event.request.method !== "GET") {
        return;
    }

    event.respondWith(
        caches.match(event.request)
            .then((cachedResponse) => cachedResponse || fetch(event.request))
            .catch(() => caches.match("./index.html"))
    );
});

// Minimal service worker: makes LendLoop installable. It deliberately caches nothing,
// because all data is live from Convex and a stale copy would show wrong availability.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

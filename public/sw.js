// Craftvaro service worker: public static shell assets only. Never persist
// navigation responses, authenticated data, API responses or private evidence.
const CACHE = "craftvaro-v4";
const OFFLINE = "/offline.html";
const STATIC = [OFFLINE, "/manifest.json", "/icons/icon-192.png", "/icons/icon-512.png", "/favicon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(STATIC)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith("craftvaro-") && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    // The fallback is a dedicated public page, not the most recent navigation.
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(OFFLINE)) || Response.error();
    }));
    return;
  }
  // Never runtime-cache arbitrary requests or query-string variants.
  if (url.search || !STATIC.includes(url.pathname)) return;
  event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(url.pathname)) || fetch(request)));
});

function safeNotificationUrl(value) {
  const home = new URL("/", self.location.origin);
  if (typeof value !== "string" || !value.trim()) return home.href;
  try {
    const target = new URL(value, home);
    if (target.origin === home.origin && !target.username && !target.password) return target.href;
  } catch { /* reject malformed destinations */ }
  return home.href;
}

self.addEventListener("push", (event) => {
  if (!event.data) return;
  let payload = {};
  try {
    const decoded = event.data.json();
    if (decoded && typeof decoded === "object" && !Array.isArray(decoded)) payload = decoded;
  } catch { /* show a generic update without exposing untrusted data */ }
  const url = safeNotificationUrl(payload.link);
  event.waitUntil(self.registration.showNotification("Craftvaro", {
    body: "You have an update. Open Craftvaro to view the details.",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: typeof payload.tag === "string" && payload.tag ? payload.tag.slice(0, 100) : "craftvaro-notification",
    data: { url },
    actions: [{ action: "open", title: "View" }],
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = safeNotificationUrl(event.notification.data?.url);
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clients) {
      try {
        if (new URL(client.url).origin !== self.location.origin || !("focus" in client)) continue;
        const navigated = await client.navigate(url);
        if (navigated) return navigated.focus();
      } catch { /* try the next window or open a new one */ }
    }
    return self.clients.openWindow(url);
  })());
});

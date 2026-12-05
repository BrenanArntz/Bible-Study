const CACHE_NAME = "scripture-study-shell-v2";
const APP_SHELL = [
  "./",
  "./index.html",
  "./upload.html",
  "./styles.css",
  "./app.js",
  "./data.js",
  "./upload.js",
  "./supabase-client.js",
  "./supabase-config.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data?.json() || {};
  } catch {
    payload = {};
  }
  const title = typeof payload.title === "string" ? payload.title : "Scripture Study";
  const body = typeof payload.body === "string" ? payload.body : "No chapter has been logged for the selected date yet.";
  const url = typeof payload.url === "string" ? payload.url : "./index.html#today";
  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: "./icons/icon-192.png",
    badge: "./icons/icon-192.png",
    data: { url },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL(event.notification.data?.url || "./index.html#today", self.location.href);
    if (target.origin !== self.location.origin) target.href = new URL("./index.html#today", self.location.href).href;
    const windowClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windowClients.find((client) => new URL(client.url).origin === self.location.origin);
    if (existing) {
      await existing.navigate(target.href);
      await existing.focus();
      return;
    }
    await self.clients.openWindow(target.href);
  })());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.hostname === "supabase.co" || url.hostname.endsWith(".supabase.co")) return;
  if (event.request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html"))),
  );
});

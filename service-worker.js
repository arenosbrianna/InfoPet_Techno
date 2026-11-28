// InfoPet service worker — caches the app shell so it still loads (and keeps
// working) if wifi drops mid-demo. Bump CACHE_NAME whenever you deploy an
// update, so returning visitors pick up the new version instead of a stale one.
const CACHE_NAME = "infopet-cache-v82";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: "reload" }))))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Check for current game content when opening the page. Use the app shell offline.
// Other requests can reuse their cached assets.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || event.request.headers.has("range")) return;
  if (event.request.mode === "navigate") {
    event.respondWith(loadPage(event.request));
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response.ok && event.request.url.startsWith(self.location.origin)) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => cached); // offline fallback: nothing cached for this request
    })
  );
});

async function loadPage(request) {
  try {
    return await fetch(request, { cache: "no-cache" });
  } catch {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(request)) || (await cache.match("./index.html")) || Response.error();
  }
}
// Eenvoudige service worker: altijd eerst het netwerk, de bewaarde kopie enkel als er geen verbinding is.
// de scores in data/ worden nooit bewaard, zodat iedereen altijd de nieuwste stand ziet.
const CACHE = "bowling-azt-v10";
const SHELL = ["./", "index.html", "app.js", "manifest.webmanifest", "assets/logo-alexianen.png", "assets/logo-voorelkaar.png", "assets/icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.indexOf("/data/") >= 0) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => { if (r.ok) { const kopie = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, kopie)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

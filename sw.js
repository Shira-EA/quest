// Offline support: keep the app and the libraries it loads, so Task Quest opens without a connection.
// Raise the number with every release: that's how installed apps notice an update.
const CACHE = "quest-v2";
const SHELL = ["./", "./index.html", "./themes.js", "./store.js", "./game.js", "./games.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
// The host lets browsers reuse files for 10 minutes, which would hand an update the old copy.
// So the app's own files always skip that: "reload" on install, and a quick freshness check (no-cache) on every fetch.
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("quest-") && k !== CACHE).map(k => caches.delete(k))))); // only this app's own old copies
  self.clients.claim();
});
// App files: network first (so updates show), falling back to the cache when offline.
// Libraries and fonts from CDNs: cache first (they're pinned versions and never change).
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // Only good answers are kept: an error, or a web filter's notice, must never replace the saved app. ("opaque" is how a library's file arrives.)
  const keep = res => { if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; };
  if (/(^|\.)(gstatic\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com)$/.test(url.hostname)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(keep)));
  } else if (url.origin === location.origin) {
    e.respondWith(fetch(e.request.url, { cache: "no-cache" }).then(res => res.redirected ? fetch(e.request) : res).then(keep).catch(() => caches.match(e.request).then(hit => hit || caches.match("./index.html"))));
  }
});

/* MTLI service worker: makes the app open fast on a weak connection and without internet.
 * - Files with ?v= never change: served from the phone, fetched from the network only once.
 * - The page itself: network first (to get updates), the saved copy when offline.
 * - /api/ is never cached here: answers come live (the server has its own cache for frequent ones).
 */
const VERSION = "2026.12.23-2";
const CACHE = "mtli-" + VERSION;
const V = "?v=" + VERSION;
const SHELL = ["./", "styles.css" + V, "i18n.js" + V, "app.js" + V, "board.js" + V, "mascot.js" + V, "icon.svg", "manifest.webmanifest"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("mtli-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) {
    // Google Fonts: keep a copy so text looks the same offline.
    if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) e.respondWith(cacheFirst(req));
    return;
  }
  if (url.pathname.startsWith("/api/")) return;
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok && !res.redirected) caches.open(CACHE).then((c) => c.put("./", copy));
          return res;
        })
        .catch(() => caches.match("./"))
    );
    return;
  }
  e.respondWith(cacheFirst(req));
});

async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === "opaque") {
    const c = await caches.open(CACHE);
    c.put(req, res.clone());
  }
  return res;
}

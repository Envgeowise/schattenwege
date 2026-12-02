// Schattenwege service worker: installierbar und offline nutzbar.
// - Eigene Dateien (Seiten, JS, CSS, Icons, data/): immer zuerst aus dem Netz (neueste Version),
//   offline aus dem Cache
// - OpenStreetMap-Daten (Overpass): einmal laden, danach aus dem Cache
// - Kartenkacheln: zuerst Netz, offline aus dem Cache (begrenzt)
const CACHE = "schattenwege-v8";
const DATA_CACHE = "schattenwege-osm-v1";
const TILE_CACHE = "schattenwege-tiles-v1";
const MAX_TILES = 600;
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "../assets/i18n.js",
  "./js/router.js",
  "./js/bedarf.js",
  "./js/app.js",
  "./vendor/leaflet/leaflet.js",
  "./vendor/leaflet/leaflet.css",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (e) => {
  // cache: "reload" umgeht den HTTP-Cache des Browsers, damit wirklich die neue Version gespeichert wird
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  const keep = [CACHE, DATA_CACHE, TILE_CACHE];
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function networkFirst(req, cacheName, key) {
  return fetch(req, { cache: "no-cache" })
    .then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(cacheName).then((c) => c.put(key || req, copy)); }
      return res;
    })
    .catch(() => caches.match(key || req));
}

function cacheFirst(req, cacheName) {
  return caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(cacheName).then((c) => c.put(req, copy)); }
    return res;
  }));
}

async function trimTiles() {
  const c = await caches.open(TILE_CACHE);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - MAX_TILES; i++) await c.delete(keys[i]);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (req.mode === "navigate") { e.respondWith(networkFirst(req, CACHE, "./index.html")); return; }
  if (url.pathname.includes("/api/interpreter")) { e.respondWith(cacheFirst(req, DATA_CACHE)); return; }
  if (url.hostname.endsWith("tile.openstreetmap.org")) {
    e.respondWith(networkFirst(req, TILE_CACHE).then((r) => { trimTiles(); return r; }));
    return;
  }
  if (url.origin === self.location.origin) {
    // Abfrage-Parameter (z. B. ?v=…) für den Offline-Cache ignorieren
    e.respondWith(networkFirst(req, CACHE).then((r) => r || caches.match(req, { ignoreSearch: true })));
    return;
  }
  e.respondWith(cacheFirst(req, CACHE));
});

// Schattenwege service worker: installierbar und offline nutzbar.
// - Seiten und eigene Daten (data/): zuerst Netz, offline aus dem Cache
// - App-Dateien (JS, CSS, Icons): aus dem Cache, Version über CACHE
// - OpenStreetMap-Daten (Overpass): einmal laden, danach aus dem Cache
// - Kartenkacheln: zuerst Netz, offline aus dem Cache (begrenzt)
const CACHE = "schattenwege-v4";
const DATA_CACHE = "schattenwege-osm-v1";
const TILE_CACHE = "schattenwege-tiles-v1";
const MAX_TILES = 600;
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "../assets/i18n.js",
  "./js/router.js",
  "./js/app.js",
  "./vendor/leaflet/leaflet.js",
  "./vendor/leaflet/leaflet.css",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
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
  return fetch(req)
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
  if (url.origin === self.location.origin && url.pathname.includes("/data/")) { e.respondWith(networkFirst(req, CACHE)); return; }
  e.respondWith(cacheFirst(req, CACHE));
});

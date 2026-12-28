// Keeps the last version on the device, so the game opens without internet too. A fresh version always wins when there is a connection.
const BOX = 'hunt-1', FILES = ['./', 'game.js', 'fonts/assistant-hebrew-800-normal.woff2', 'fonts/assistant-latin-800-normal.woff2', 'manifest.webmanifest', 'icons/192.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(BOX).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== BOX).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  e.respondWith((async () => { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 4000); try { const r = await fetch(e.request, { signal: stop.signal, cache: 'no-cache' }); clearTimeout(t); if (r.ok) { const c = await caches.open(BOX), u = new URL(e.request.url); u.search = ''; c.put(u.href, r.clone()); } return r; } catch { return (await saved()) || fetch(e.request); } })());
});

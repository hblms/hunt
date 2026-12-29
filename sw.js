// Keeps the last version on the device, so the game opens without internet too. A fresh version always wins when there is a connection.
// The big beach files never change within a version, so they are taken from the device first. The two lines below are written by tools/offline.mjs.
const V = '14';
const ASSETS = ["shapes.bin","sky.bin","tank_d.webp","tank_n.webp","tank_r.webp","jeep_d.webp","jeep_n.webp","heli_d.webp","heli_n.webp","heli_r.webp","plane_d.webp","ship_d.webp","ship_n.webp","ship_r.webp","gun_d.webp","gun_n.webp","gun_r.webp","bag_d.webp","bag_n.webp","hedgehog_d.webp","palm_d.webp","palm_n.webp","chute_d.webp","arm_d.webp","arm_n.webp","ammobox_d.webp","ammobox_r.webp","woodbox_d.webp","woodbox_n.webp","woodbox_r.webp","radio_d.webp","radio_n.webp","radio_r.webp","lamp_d.webp","lamp_n.webp","lamp_r.webp","stone_d.webp","stone_n.webp","sand_d.webp","sand_n.webp","conc_d.webp","wood_d.webp","cliff_d.webp","hull_d.webp","hull_n.webp","boom.webp","smoke.webp","sky1.webp","sky2.webp","sky3.webp","sky4.webp","sky5.webp","shot.mp3","shot2.mp3","shot3.mp3","cannon.mp3","cannon2.mp3","cannon3.mp3","gun.mp3","boom1.mp3","boom2.mp3","splash.mp3","wash.mp3","heli.mp3","plane.mp3","tank.mp3","jeep.mp3","boat.mp3","surf.mp3","fire.mp3"];
const BOX = 'hunt-' + V, FILES = ['./', 'game.js', 'credits.html', 'fonts/assistant-hebrew-800-normal.woff2', 'fonts/assistant-latin-800-normal.woff2', 'manifest.webmanifest', 'icons/192.png'];
const bare = (url) => { const u = new URL(url, location.href); u.search = u.hash = ''; return u.href; };
const keep = async (f) => { const c = await caches.open(BOX), k = bare('assets/' + f); if (await c.match(k)) return; const r = await fetch(k + '?v=' + V); if (r.ok) await c.put(k, r); };
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(BOX).then((c) => c.addAll(FILES)).then(() => Promise.allSettled(ASSETS.map(keep)))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== BOX).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const saved = () => caches.match(e.request, { ignoreSearch: true }), put = async (r) => { if (r.ok) (await caches.open(BOX)).put(bare(e.request.url), r.clone()); return r; };
  if (u.pathname.includes('/assets/') && u.search === '?v=' + V) return e.respondWith((async () => (await caches.match(bare(e.request.url))) || put(await fetch(e.request)))());
  e.respondWith((async () => { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 4000); try { const r = await fetch(e.request, { signal: stop.signal, cache: 'no-cache' }); clearTimeout(t); return put(r); } catch { return (await saved()) || fetch(e.request); } })());
});

import * as THREE from 'three'; import { MeshoptDecoder } from 'meshoptimizer/decoder'; import { SUMS } from './sums.js';

// The files of the realistic beach: shapes, photographs and recordings. They are made by tools/ and listed in credits.html.
const T = {}, G = {}; let head = null, buf = null, start = 0;
export const stock = { ok: false, share: 0, sounds: {}, sky: null };
// which pictures a model has: bumps, and roughness with metal (otherwise the two numbers are used)
const MODELS = { tank: [1, 1], jeep: [1, [.62, .25]], heli: [1, 1], plane: [0, [.5, .12]], ship: [1, 1], gun: [1, 1], bag: [1, [.95, 0]], hedgehog: [0, [.8, .5]], palm: [1, [.85, 0]], chute: [0, [.8, 0]], arm: [1, [.75, 0]], ammobox: [0, 1], woodbox: [1, 1], radio: [1, 1], lamp: [1, 1], stone: [1, [.95, 0]] };
export const SURFACES = [['sand_d', 1], ['sand_n', 0], ['conc_d', 1], ['wood_d', 1], ['cliff_d', 1], ['hull_d', 1], ['hull_n', 0], ['p51_d', 1]], FILMS = ['boom', 'smoke'], SOUNDS = ['shot', 'shot2', 'shot3', 'cannon', 'cannon2', 'cannon3', 'gun', 'boom1', 'boom2', 'splash', 'wash', 'heli', 'plane', 'tank', 'jeep', 'boat', 'surf', 'fire', 'duck1', 'duck2', 'duck3', 'flock', 'birds', 'frogs', 'brook', 'pump', 'click', 'shell', 'shatter', 'clap', 'woah', 'woah2', 'mustang'];
/** Every file, for the page that keeps the game on the device. */
export const files = () => ['shapes.bin', 'sky.bin', 'p51.bin', ...Object.entries(MODELS).flatMap(([m, [n, r]]) => [m + '_d.webp', ...(n ? [m + '_n.webp'] : []), ...(r === 1 ? [m + '_r.webp'] : [])]), ...SURFACES.map(([n]) => n + '.webp'), ...FILMS.map((n) => n + '.webp'), ...[1, 2, 3, 4, 5].map((i) => `sky${i}.webp`), ...SOUNDS.map((s) => s + '.mp3')];

/** One file. When nothing arrives for a while the line is stuck: it is dropped and asked for again, instead of waiting for ever. got(bytes) is told what arrives. */
async function get(url, got) {
  for (let turn = 0; ; turn++) {
    const stop = new AbortController(); let t, sum = 0; const alive = () => { clearTimeout(t); t = setTimeout(() => stop.abort(), 7000 + turn * 5000); }; alive();
    try { const r = await fetch(url, { signal: stop.signal }); if (!r.ok) throw Object.assign(new Error(url), { gone: r.status < 500 }); if (!r.body?.getReader) return await r.blob(); const L = [], w = r.body.getReader(); for (;;) { const { done, value } = await w.read(); if (done) break; alive(); L.push(value); sum += value.length; got?.(value.length); } return new Blob(L, { type: r.headers.get('content-type') || '' }); } catch (e) { got?.(-sum); if (e.gone || turn > 3) throw e; stock.stuck?.(); await new Promise((r) => setTimeout(r, 300 * (turn + 1))); } finally { clearTimeout(t); }
  }
}
const bits = (b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
/** A picture that may come later: until then it is one dot in a colour that fits. */
function blank(n, { srgb = false, repeat = false, plain = false } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 1; if (!/^(boom|smoke|palm_d|chute_d)$/.test(n)) { g.fillStyle = /_n$/.test(n) ? '#8080ff' : /_r$/.test(n) ? '#ffcc00' : /^sky/.test(n) ? '#a9d6fa' : /^cliff|^stone/.test(n) ? '#8a8474' : '#75715e'; g.fillRect(0, 0, 1, 1); }
  const t = T[n] = new THREE.Texture(c); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = plain ? 1 : 4; t.needsUpdate = true;
}
const unzip = async (b) => new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
// what the first look out of the bunker needs. Nobody waits for the rest; it comes while the menu is on the screen, in this order
const FIRST = ['sky1', 'sand_d', 'sand_n', 'conc_d', 'wood_d', 'gun_d', 'gun_n', 'gun_r', 'arm_d', 'arm_n', 'bag_d'], NEXT = ['bag_n', 'smoke', 'boom', 'hedgehog_d', 'cliff_d', 'palm_d', 'hull_d', 'hull_n', 'jeep_d', 'jeep_n', 'plane_d'];
// in a headset these stay large: they are close to the eye, or always in sight
const LARGE = ['gun_d', 'arm_d', 'sand_d', 'sky1', 'sky2', 'sky3', 'sky4', 'sky5'];
/** small: photographs of half the size, a third of the download. near: a headset, where the closest ones stay large. seen(share) is told how much has arrived of what is needed first. Throws if any of that is missing. */
export async function load(base, seen = () => {}, small = false, near = false) {
  stock.small = small; stock.used = []; const file = (f) => { const k = (small && f.endsWith('.webp') && !(near && LARGE.includes(f.slice(0, -5))) ? 'small/' : '') + f; stock.used.push(k); return k; }, u = (k) => `${base}${k}?h=${SUMS[k][0]}`;
  stock.open = async (f) => unzip(await get(u(file(f)))); const pics = []; for (const [m, [n, r]] of Object.entries(MODELS)) { pics.push([m + '_d', { srgb: true }]); if (n) pics.push([m + '_n']); if (r === 1) pics.push([m + '_r']); } for (const [n, srgb] of SURFACES) pics.push([n, { srgb: !!srgb, repeat: true }]); for (const n of FILMS) pics.push([n, { plain: true }]); for (const i of [1, 2, 3, 4, 5]) pics.push(['sky' + i, { srgb: true, plain: true }]); for (const [n, o] of pics) blank(n, o);
  const put = async (n, got) => { const im = await bits(await get(u(file(n + '.webp')), got)), t = T[n]; if (stock.place) await stock.place(t); t.dispose(); t.image = im; t.needsUpdate = true; stock.show?.(t); };
  const first = FIRST.map((n) => n + '.webp'), all = ['shapes.bin', 'sky.bin', ...first].reduce((s, f) => s + SUMS[(small && f.endsWith('.webp') && !(near && LARGE.includes(f.slice(0, -5))) ? 'small/' : '') + f][1], 0); let have = 0; const got = (n) => { have += n; seen(stock.share = Math.min(1, have / all)); };
  await Promise.all([MeshoptDecoder.ready, (async () => { buf = await unzip(await get(u(file('shapes.bin')), got)); const n = new DataView(buf).getUint32(0, true); head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); start = 4 + n; })(),
    (async () => { const b = await unzip(await get(u(file('sky.bin')), got)), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); h.env = h.hours.map((_, i) => new Uint8Array(b, 4 + n + i * h.w * h.h * 4, h.w * h.h * 4)); stock.sky = h; })(), ...FIRST.map((n) => put(n, got))]); stock.ok = !stock.late;
  // the other pictures, then the recordings, those of the battle first. One that does not come is tried again later
  const run = async (L, f) => { const miss = [], one = async () => { for (let s; (s = L.shift());) try { await f(s); } catch (e) { miss.push(s); } }; await Promise.all([one(), one(), one(), one()]); return miss; }, sound = async (s) => { stock.sounds[s] = await (await get(u(file(s + '.mp3')))).arrayBuffer(); stock.heard?.(s); };
  stock.rest = (async () => { const rest = pics.map(([n]) => n).filter((n) => !FIRST.includes(n) && !NEXT.includes(n)); let P = await run([...NEXT, ...rest], put), S = await run([...SOUNDS], sound); for (let i = 0; i < 5 && P.length + S.length; i++) { await new Promise((r) => setTimeout(r, 4000 * (i + 1))); P = await run(P, put); S = await run(S, sound); } if (P.length + S.length) console.warn('beach files that did not come', P, S); stock.all = !P.length; })();
}
export const tex = (n) => T[n];
export const has = (name, part = 'body') => !!head?.[name]?.parts[part];
/** One part of a model; far = the simple shape. at: move it so that this point becomes its origin. */
export function shape(name, part = 'body', far = 0, at = null) {
  const id = name + part + far + (at ? at.join() : ''); if (G[id]) return G[id]; const h = head[name], r = h.parts[part][far] || h.parts[part][0], o = start + h.at, n = r.n, open = ([f, len], stride) => { const t = new Uint8Array(n * stride); MeshoptDecoder.decodeVertexBuffer(t, n, stride, new Uint8Array(buf, o + f, len)); return t; };
  const p = new Uint16Array(open(r.p, 8).buffer), P = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < P.length; i++) P[i] = r.lo[i % 3] + p[(i / 3 | 0) * 4 + i % 3] / 65535 * r.sz[i % 3] - (at ? at[i % 3] : 0);
  const q = new Int8Array(open(r.q, 4).buffer), N = new Int8Array(n * 4), C = new Uint8Array(n * 4); for (let i = 0; i < n * 4; i += 4) { N[i] = q[i]; N[i + 1] = q[i + 1]; N[i + 2] = q[i + 2]; C[i] = C[i + 1] = C[i + 2] = q[i + 3] * 2; C[i + 3] = 255; }
  const S = r.s === undefined ? new Float32Array(n * 4) : new Float32Array(open(r.s, 16).buffer); if (at) for (let i = 0; i < S.length; i += 4) { S[i + 2] -= at[1]; S[i + 3] -= at[2]; } const w = r.big ? 4 : 2, I = new Uint8Array(r.t * w); MeshoptDecoder.decodeIndexBuffer(I, r.t, w, new Uint8Array(buf, o + r.i[0], r.i[1]));
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N, 4), 3, 0, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(open(r.u, 4).buffer), 2, true)); g.setAttribute('spin', new THREE.BufferAttribute(S, 4)); g.setIndex(new THREE.BufferAttribute(r.big ? new Uint32Array(I.buffer) : new Uint16Array(I.buffer), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return (G[id] = g);
}
/** The real surface of a model. */
export function skin(name, more = {}) { const [n, r] = MODELS[name], o = { map: T[name + '_d'], vertexColors: true }; if (n) { o.normalMap = T[name + '_n']; o.normalScale = new THREE.Vector2(1, -1); } if (r === 1) { o.roughnessMap = o.metalnessMap = T[name + '_r']; o.roughness = o.metalness = 1; } else { o.roughness = r[0]; o.metalness = r[1]; } return new THREE.MeshStandardMaterial({ ...o, ...more }); }
/** What the sky gives at one of the five hours, for reflections. */
export function skyAround(i) { const { w, h, env } = stock.sky, e = env[i], d = new Uint16Array(w * h * 4), H = THREE.DataUtils.toHalfFloat; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = (y * w + (x + (w >> 2)) % w) * 4, o = ((h - 1 - y) * w + x) * 4, k = e[s + 3] ? 2 ** (e[s + 3] - 136) : 0; d[o] = H(Math.min(60000, e[s] * k)); d[o + 1] = H(Math.min(60000, e[s + 1] * k)); d[o + 2] = H(Math.min(60000, e[s + 2] * k)); d[o + 3] = H(1); } const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

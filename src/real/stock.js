import * as THREE from 'three'; import { MeshoptDecoder } from 'meshoptimizer/decoder';

// The files of the realistic beach: shapes, photographs and recordings. They are made by tools/ and listed in credits.html.
const T = {}, G = {}; let head = null, buf = null, start = 0;
export const stock = { ok: false, share: 0, sounds: {}, sky: null };
// which pictures a model has: bumps, and roughness with metal (otherwise the two numbers are used)
const MODELS = { tank: [1, 1], jeep: [1, [.62, .25]], heli: [1, 1], plane: [0, [.5, .12]], ship: [1, 1], gun: [1, 1], bag: [1, [.95, 0]], hedgehog: [0, [.8, .5]], palm: [1, [.85, 0]], chute: [0, [.8, 0]], arm: [1, [.75, 0]], ammobox: [0, 1], woodbox: [1, 1], radio: [1, 1], lamp: [1, 1], stone: [1, [.95, 0]] };
export const SURFACES = [['sand_d', 1], ['sand_n', 0], ['conc_d', 1], ['wood_d', 1], ['cliff_d', 1], ['hull_d', 1], ['hull_n', 0]], FILMS = ['boom', 'smoke'], SOUNDS = ['shot', 'shot2', 'shot3', 'cannon', 'cannon2', 'cannon3', 'gun', 'boom1', 'boom2', 'splash', 'wash', 'heli', 'plane', 'tank', 'jeep', 'boat', 'surf', 'fire', 'duck1', 'duck2', 'duck3', 'flock', 'birds', 'frogs', 'brook', 'pump', 'click', 'shell', 'shatter', 'clap', 'woah', 'woah2'];
/** Every file, for the page that keeps the game on the device. */
export const files = () => ['shapes.bin', 'sky.bin', ...Object.entries(MODELS).flatMap(([m, [n, r]]) => [m + '_d.webp', ...(n ? [m + '_n.webp'] : []), ...(r === 1 ? [m + '_r.webp'] : [])]), ...SURFACES.map(([n]) => n + '.webp'), ...FILMS.map((n) => n + '.webp'), ...[1, 2, 3, 4, 5].map((i) => `sky${i}.webp`), ...SOUNDS.map((s) => s + '.mp3')];

async function get(url) { const r = await fetch(url); if (!r.ok) throw new Error(url); return r; }
async function picture(url, { srgb = false, repeat = false, plain = false } = {}) {
  const b = await (await get(url)).blob(), im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), t = new THREE.Texture(im); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = plain ? 1 : 4; t.needsUpdate = true; return t;
}
const unzip = async (r) => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
/** Fetches everything side by side. seen(share) is told how much has arrived. Throws if anything is missing. */
/** small: photographs of half the size, a third of the download. */
export async function load(base, v = '', seen = () => {}, small = false) {
  stock.small = small;
  await MeshoptDecoder.ready; const all = [], go = (f) => all.push(f), u = (f) => base + (small && f.endsWith('.webp') ? 'small/' : '') + f + v; let done = 0;
  go(async () => { buf = await unzip(await get(u('shapes.bin'))); const n = new DataView(buf).getUint32(0, true); head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); start = 4 + n; });
  go(async () => { const b = await unzip(await get(u('sky.bin'))), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); h.env = h.hours.map((_, i) => new Uint8Array(b, 4 + n + i * h.w * h.h * 4, h.w * h.h * 4)); stock.sky = h; });
  for (const [m, [n, r]] of Object.entries(MODELS)) { go(async () => { T[m + '_d'] = await picture(u(m + '_d.webp'), { srgb: true }); }); if (n) go(async () => { T[m + '_n'] = await picture(u(m + '_n.webp')); }); if (r === 1) go(async () => { T[m + '_r'] = await picture(u(m + '_r.webp')); }); }
  for (const [n, srgb] of SURFACES) go(async () => { T[n] = await picture(u(n + '.webp'), { srgb: !!srgb, repeat: true }); });
  for (const n of FILMS) go(async () => { T[n] = await picture(u(n + '.webp'), { plain: true }); });
  for (const i of [1, 2, 3, 4, 5]) go(async () => { T['sky' + i] = await picture(u(`sky${i}.webp`), { srgb: true, plain: true }); });
  await Promise.all(all.map((f) => f().then(() => { stock.share = ++done / all.length; seen(stock.share); }))); stock.ok = !stock.late;
  // nobody waits for the recordings: they arrive while the first page is on the screen, those of the battle first
  stock.rest = (async () => { const L = [...SOUNDS]; const one = async () => { for (let s; (s = L.shift());) try { stock.sounds[s] = await (await get(u(s + '.mp3'))).arrayBuffer(); stock.heard?.(s); } catch (e) { console.warn('recording', s, e); } }; await Promise.all([one(), one(), one(), one()]); })();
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

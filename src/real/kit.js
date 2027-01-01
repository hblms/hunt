import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { rng } from '../vox.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = new THREE.Color(), D = new THREE.Color();
export const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const blend = (a, b, t) => C.set(a).lerp(D.set(b), cl(t));

// ---- noise and pictures, all made here
/** Soft noise that repeats without a seam, 0 to 1. */
export function field(n, oct, seed, base = 4) {
  const R = rng(seed), f = new Float32Array(n * n); let amp = 1; for (let o = 0; o < oct; o++, amp *= .5) { const k = base << o, L = new Float32Array(k * k); for (let i = 0; i < k * k; i++) L[i] = R(); const xs = new Int32Array(n), xf = new Float32Array(n); for (let i = 0; i < n; i++) { const u = i / n * k, a = Math.floor(u), t = u - a; xs[i] = a; xf[i] = t * t * (3 - 2 * t); }
    for (let y = 0; y < n; y++) { const a = xs[y] * k, b = ((xs[y] + 1) % k) * k, t = xf[y]; for (let x = 0; x < n; x++) { const c = xs[x], d = (c + 1) % k, u = xf[x]; const p = L[a + c] + (L[a + d] - L[a + c]) * u, q = L[b + c] + (L[b + d] - L[b + c]) * u; f[y * n + x] += (p + (q - p) * t) * amp; } } }
  let lo = 9, hi = -9; for (const v of f) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < f.length; i++) f[i] = (f[i] - lo) / (hi - lo); f.n = n; f.at = (x, y) => f[((y % n + n) % n | 0) * n + ((x % n + n) % n | 0)]; return f;
}
export function picture(w, h, fn, { srgb = true, repeat = true } = {}) {
  const d = new Uint8Array(w * h * 4), o = [0, 0, 0, 1]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { o[3] = 1; fn(x, y, o); const i = (y * w + x) * 4; for (let k = 0; k < 4; k++) d[i + k] = cl(o[k]) * 255; }
  const t = new THREE.DataTexture(d, w, h); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/** Bumps from a height function, as a normal map. */
export const bumps = (n, hf, k) => { const H = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = hf(x, y); const q = (x, y) => H[((y + n) % n) * n + (x + n) % n]; return picture(n, n, (x, y, o) => { const a = (q(x - 1, y) - q(x + 1, y)) * k, b = (q(x, y - 1) - q(x, y + 1)) * k, l = 1 / Math.hypot(a, b, 1); o[0] = a * l * .5 + .5; o[1] = b * l * .5 + .5; o[2] = l * .5 + .5; }, { srgb: false }); };

// ---- shapes
/** Collects shaped parts, paints them, and turns them into one mesh. */
export class Kit {
  /** size: metres covered by the texture. tone(v, n, colour) can change the colour of every corner. */
  constructor(size = 13, tone = null, free = false) { this.P = []; this.N = []; this.K = []; this.U = []; this.S = []; this.I = []; this.k = 1 / size; this.tone = tone; this.free = free; }
  static low = false;
  add(geo, col, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], q, spin, uv, order = 'XYZ', hard } = {}) {
    if (hard) { geo = geo.toNonIndexed(); const f = col, c3 = V(), q3 = V(), at = geo.attributes.position; let i = 0; col = () => { const j = i - i % 3; c3.set(0, 0, 0); for (let t = 0; t < 3; t++) c3.add(q3.fromBufferAttribute(at, j + t)); i++; c3.divideScalar(3); return f(c3.x, c3.y, c3.z); }; }
    const m = new THREE.Matrix4().compose(V(...p), q || new THREE.Quaternion().setFromEuler(new THREE.Euler(...r, order)), V(...s)), nm = new THREE.Matrix3().getNormalMatrix(m), a = geo.attributes.position, b = geo.attributes.normal, base = this.P.length / 3, v = V(), n = V(), flip = m.determinant() < 0;
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(m); n.fromBufferAttribute(b, i).applyMatrix3(nm).normalize(); const c = typeof col === 'function' ? col(v.x, v.y, v.z, n) : col; if (c !== C) C.set(c); this.tone?.(v, n, C); this.P.push(v.x, v.y, v.z); this.N.push(n.x, n.y, n.z); this.K.push(C.r, C.g, C.b); this.S.push(...(spin || [0, 0, 0, 0]));
      if (uv) { const t = geo.attributes.uv; this.U.push(uv[0] + t.getX(i) * uv[2], uv[1] + t.getY(i) * uv[3]); } else { const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z), g = y > x && y > z ? [v.x, v.z] : x > z ? [v.z, v.y] : [v.x, v.y]; this.U.push(this.free ? g[0] * this.k : cl(g[0] * this.k + .36, .005, .73), g[1] * this.k + .5); }
    }
    const ix = geo.index ? geo.index.array : null, cnt = ix ? ix.length : a.count; for (let i = 0; i < cnt; i += 3) { const x = ix ? ix[i] : i, y = ix ? ix[i + 1] : i + 1, z = ix ? ix[i + 2] : i + 2; flip ? this.I.push(base + x, base + z, base + y) : this.I.push(base + x, base + y, base + z); } return this;
  }
  /** A box with softened edges; b = 0 keeps them sharp. */
  b(w, h, d, col, p, r, o = {}) { const e = Kit.low ? 0 : o.b ?? Math.min(w, h, d) * .16; return this.add(e > 0 ? new RoundedBoxGeometry(w, h, d, 1, e) : new THREE.BoxGeometry(w, h, d, ...(o.seg || [1, 1, 1])), col, { p, r, ...o }); }
  c(r1, r2, h, col, p, r, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, Kit.low ? Math.min(7, o.n || 7) : o.n || 12, 1, !!o.open), col, { p, r, ...o }); }
  ball(r, col, p, s, o = {}) { return this.add(new THREE.SphereGeometry(r, Kit.low ? 7 : o.n || 14, Kit.low ? 5 : o.m || 10), col, { p, s, ...o }); }
  ring(r, t, col, p, r3, o = {}) { return this.add(new THREE.TorusGeometry(r, t, Kit.low ? 3 : o.m || 6, Kit.low ? 9 : o.n || 18, o.arc || 6.2832), col, { p, r: r3, ...o }); }
  lathe(pts, col, p, r, o = {}) { return this.add(new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), Kit.low ? 9 : o.n || 16), col, { p, r, ...o }); }
  tube(pts, r, col, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => V(...q)), !!o.closed), Kit.low ? Math.ceil((o.seg || pts.length * 2) / 2) : o.seg || pts.length * 4, r, Kit.low ? 3 : o.n || 5, !!o.closed), col, o); }
  /** A side view, given as [z, y] corners, w metres wide. */
  side(pts, w, col, x = 0, o = {}) { const sh = new THREE.Shape(pts.map((q) => new THREE.Vector2(...q))), e = o.b ?? .03, g = new THREE.ExtrudeGeometry(sh, { depth: w - 2 * e, bevelEnabled: e > 0, bevelSize: e, bevelThickness: e, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -(w - 2 * e) / 2); g.rotateY(-Math.PI / 2); return this.add(g, col, { p: [x, 0, 0], ...o }); }
  /** A smooth skin over rings of points. sharp: keep edges steeper than this angle. */
  skin(rings, col, o = {}) {
    const m = rings[0].length, P = [], I = []; for (const g of rings) for (const q of g) P.push(...q); for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; I.push(a, b, c, b, d, c); } if (o.caps !== false) for (const [i, f] of [[0, 1], [rings.length - 1, 0]]) { const s = P.length / 3, c = V(); for (const q of rings[i]) c.add(V(...q)); c.divideScalar(m); for (const q of rings[i]) P.push(...q); P.push(c.x, c.y, c.z); for (let j = 0; j < m; j++) f ? I.push(s + m, s + (j + 1) % m, s + j) : I.push(s + m, s + j, s + (j + 1) % m); }
    if (o.caps !== false) { /* a closed shape always shows its outside, whichever way its rings were written */ let v = 0; const [x, y, z] = P.slice(-3); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], ax = P[a] - x, ay = P[a + 1] - y, az = P[a + 2] - z, bx = P[b] - x, by = P[b + 1] - y, bz = P[b + 2] - z, cx = P[c] - x, cy = P[c + 1] - y, cz = P[c + 2] - z; v += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx); } if (v < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); if (o.flat) g = g.toNonIndexed(); g.computeVertexNormals(); return this.add(g, col, o);
  }
  /** A picture from the last column of the sheet: 0 star, 1 "27", 2 "41", 3 roundel. */
  mark(k, w, h, p, r, col = '#e8e4d6', o = {}) { return this.add(new THREE.PlaneGeometry(w, h), col, { p, r, uv: [.765, .75 - k * .25 + .01, .225, .23], ...o }); }
  /** An arm or a branch: rings around a path, [x, y, z, radius]. */
  limb(path, col, n = 16) { const V3 = path.map((q) => V(q[0], q[1], q[2])); return this.skin(path.map((q, i) => { const d = V().subVectors(V3[Math.min(i + 1, V3.length - 1)], V3[Math.max(0, i - 1)]).normalize(), u = V(0, 1, 0).cross(d).normalize(), w = V().crossVectors(d, u); return Array.from({ length: n }, (_, j) => { const a = j / n * 6.2832, c = Math.cos(a) * q[3], s = Math.sin(a) * q[3]; return [q[0] + u.x * c + w.x * s, q[1] + u.y * c + w.y * s, q[2] + u.z * c + w.z * s]; }); }), col); }
  build() { const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', this.P, 3); f('normal', this.N, 3); f('color', this.K, 3); f('uv', this.U, 2); f('spin', this.S, 4); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
}
/** An oval in the x-y plane; k above 2 makes it squarer. */
export const oval = (z, cy, rx, ry, n = 18, k = 2, cx = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = (v) => Math.sign(v) * Math.abs(v) ** (2 / k); return [cx + f(c) * rx, cy + f(s) * ry, z]; });
/** More rings between the given [z, cy, rx, ry] ones, along a smooth line. */
export const flow = (rows, steps, n, k) => { if (Kit.low) { steps = Math.ceil(steps / 2.4); n = Math.ceil(n / 1.8); } const out = []; const a = new THREE.CatmullRomCurve3(rows.map((r) => V(r[0], r[1], 0))), b = new THREE.CatmullRomCurve3(rows.map((r) => V(r[2], r[3], 0))); for (let i = 0; i <= steps; i++) { const u = a.getPoint(i / steps), w = b.getPoint(i / steps); out.push(oval(u.x, u.y, Math.max(.01, w.x), Math.max(.01, w.y), n, k)); } return out; };
/** A wing from root to tip along x (or up, for a fin). sec: [span, chord, front, thickness, rise]. */
export const wing = (secs, up = false) => secs.map(([s, ch, fr, th, rise = 0]) => [[0, 0], [.06, .5], [.25, 1], [.55, .8], [1, .06], [1, -.06], [.55, -.5], [.25, -.65], [.06, -.4]].map(([u, v]) => (up ? [v * th * .5, s, fr - u * ch] : [s, rise + v * th * .5, fr - u * ch])));

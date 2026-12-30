// The tracks: a line through the arena, what is built on it, and the height of the ground everywhere. No drawing here, so the tests can race without a screen.
export const HALF = 5, CELL = .5, X0 = -86, Z0 = -54, NX = 345, NZ = 217; // the floor is 172 by 108 metres
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
/** Smooth noise of one number per place, the same on every device. */
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; };
const up = (t) => 1 - Math.cos(t * Math.PI / 2), down = (t) => .5 + .5 * Math.cos(t * Math.PI);
/** What stands on the track: its length, and its height u metres from where it begins. */
const BUILT = {
  table: (h = 2.6, flat = 9) => [8 + flat + 10, (u) => u < 8 ? h * up(u / 8) : u < 8 + flat ? h : h * down((u - 8 - flat) / 10)],
  double: (h = 2.3, gap = 9) => [7.5 + gap + 9, (u) => u < 7.5 ? h * up(u / 7.5) : u < 7.5 + gap ? h * (.12 + .88 * Math.abs(Math.cos((u - 7.5) / gap * Math.PI)) ** 1.6) : h * down((u - 7.5 - gap) / 9)],
  triple: (h = 2.9) => [8.5 + 18 + 10, (u) => u < 8.5 ? h * up(u / 8.5) : u < 26.5 ? h * (.12 + .88 * Math.max(Math.abs(Math.cos((u - 8.5) / 18 * Math.PI)) ** 3, .5 * Math.exp(-(((u - 17.5) / 2.6) ** 2)))) : h * down((u - 26.5) / 10)],
  whoops: (n = 8, h = .5) => [n * 3.6, (u) => h * (.5 - .5 * Math.cos(u / 3.6 * Math.PI * 2))],
  rollers: (n = 5, h = 1.05) => [n * 8, (u) => h * (.5 - .5 * Math.cos(u / 8 * Math.PI * 2))],
  step: (h = 1.7) => [6 + 7 + 6 + 3 + 10, (u) => u < 6 ? h * up(u / 6) : u < 13 ? h : u < 19 ? h + h * .7 * up((u - 13) / 6) : u < 22 ? h * 1.7 : h * 1.7 * down((u - 22) / 10)],
  mud: (l = 16) => [l, (u) => -.22 * Math.sin(u / l * Math.PI)],
};
/** Corners of every track: x, z, radius. on[i] is what stands between corner i and the next one: [kind, share of the way, ...measures]. */
export const TRACKS = [
  { key: 'night', wet: .35, corners: [[-66, 41, 13], [70, 41, 9], [70, 23, 9], [-40, 23, 9], [-40, 5, 9], [8, 5, 16], [26, -11, 16], [70, -11, 13], [70, -40, 13], [28, -40, 16], [12, -27, 16], [-20, -27, 16], [-36, -40, 16], [-66, -40, 13]],
    on: { 0: [['table', .4], ['triple', .77]], 2: [['rollers', .15, 3], ['double', .5], ['mud', .8, 15]], 4: [['whoops', .55, 7]], 6: [['double', .5, 2, 7]], 8: [['mud', .5, 14]], 10: [['double', .5]], 13: [['table', .34, 2.2, 6], ['rollers', .78, 2, .9]] } },
  { key: 'sunset', wet: .18, corners: [[-68, 42, 12], [-6, 42, 18], [12, 28, 18], [70, 28, 12], [70, 2, 12], [22, 2, 10], [22, -18, 9], [68, -18, 11], [68, -42, 12], [-10, -42, 13], [-10, -14, 11], [-36, -14, 10], [-36, -42, 13], [-68, -42, 13]],
    on: { 0: [['table', .62, 2.5, 8]], 2: [['double', .5, 2.4, 10]], 4: [['whoops', .5, 6]], 6: [['mud', .5, 12]], 8: [['triple', .5, 3]], 9: [], 13: [['rollers', .12, 2, .9], ['step', .66]] } },
  { key: 'rain', wet: .8, corners: [[-68, 42, 12], [70, 42, 13], [70, 14, 12], [34, 14, 10], [34, -8, 10], [70, -8, 12], [70, -41, 13], [-4, -41, 10], [-4, -20, 10], [-40, -20, 9], [-40, -41, 9], [-68, -41, 12]],
    on: { 0: [['double', .27, 2.4, 10], ['table', .62, 2.6, 10], ['mud', .9, 14]], 2: [], 6: [['triple', .4], ['mud', .88, 12]], 8: [['whoops', .5, 4]], 11: [['table', .24, 2.4, 7], ['mud', .56, 14], ['rollers', .85, 2, .9]] } },
];
export class Track {
  constructor(k = 0) {
    const T = this.def = TRACKS[k], P = T.corners, n = P.length, pts = [], legs = []; this.k = k;
    // straight, arc, straight, arc …
    const cut = P.map(([x, z, r], i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], ax = a[0] - x, az = a[1] - z, bx = b[0] - x, bz = b[1] - z, la = Math.hypot(ax, az), lb = Math.hypot(bx, bz), c = (ax * bx + az * bz) / la / lb, half = Math.acos(Math.max(-1, Math.min(1, c))) / 2, t = r / Math.tan(half); return { r, t, x, z, ux: ax / la, uz: az / la, vx: bx / lb, vz: bz / lb, half }; });
    const put = (x, z) => { const q = pts[pts.length - 1]; if (!q || Math.hypot(q[0] - x, q[1] - z) > 1e-4) pts.push([x, z]); };
    for (let i = 0; i < n; i++) {
      const a = cut[i], b = cut[(i + 1) % n], sx = a.x + a.vx * a.t, sz = a.z + a.vz * a.t, ex = b.x + b.ux * b.t, ez = b.z + b.uz * b.t, l = Math.hypot(ex - sx, ez - sz), dot = (ex - sx) * a.vx + (ez - sz) * a.vz; if (dot < -.6) throw Error(`${T.key}: corner ${i} is too tight (${dot.toFixed(1)})`);
      const m = Math.max(1, Math.round(l * 4)); legs.push([pts.length, m, l]); for (let j = 0; j < m; j++) put(lerp(sx, ex, j / m), lerp(sz, ez, j / m));
      // the arc round corner i+1
      const kx = b.ux + b.vx, kz = b.uz + b.vz, kl = Math.hypot(kx, kz), R = b.r / Math.sin(b.half), cx = b.x + kx / kl * R, cz = b.z + kz / kl * R, a0 = Math.atan2(ez - cz, ex - cx), e = [b.x + b.vx * b.t, b.z + b.vz * b.t]; let da = Math.atan2(e[1] - cz, e[0] - cx) - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); const q = Math.max(2, Math.round(Math.abs(da) * b.r * 4)); for (let j = 0; j < q; j++) put(cx + Math.cos(a0 + da * j / q) * b.r, cz + Math.sin(a0 + da * j / q) * b.r);
    }
    // even steps of about half a metre
    const N0 = pts.length, len = [0]; for (let i = 0; i < N0; i++) { const a = pts[i], b = pts[(i + 1) % N0]; len.push(len[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const L = this.L = len[N0], N = this.N = Math.round(L / .5), ds = this.ds = L / N; let X = new Float32Array(N), Z = new Float32Array(N);
    for (let i = 0, j = 0; i < N; i++) { const s = i * ds; while (len[j + 1] < s) j++; const t = (s - len[j]) / (len[j + 1] - len[j]), a = pts[j], b = pts[(j + 1) % N0]; X[i] = lerp(a[0], b[0], t); Z[i] = lerp(a[1], b[1], t); }
    for (let k2 = 0; k2 < 30; k2++) { const x = X.slice(), z = Z.slice(); for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N; X[i] = (x[a] + x[b] + 2 * x[i]) / 4; Z[i] = (z[a] + z[b] + 2 * z[i]) / 4; } } // the bends begin softly
    this.X = X; this.Z = Z; const TX = this.TX = new Float32Array(N), TZ = this.TZ = new Float32Array(N), K = this.K = new Float32Array(N); for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N, x = X[b] - X[a], z = Z[b] - Z[a], l = Math.hypot(x, z); TX[i] = x / l; TZ[i] = z / l; } for (let i = 0; i < N; i++) { const a = (i + N - 2) % N, b = (i + 2) % N; K[i] = -(TX[a] * TZ[b] - TZ[a] * TX[b]) / (4 * ds) * -1; } // more than nothing: to the right
    // what is built
    const h = this.hs = new Float32Array(N), wet = this.ws = new Float32Array(N); this.built = [];
    for (const i in T.on) { const [i0, , l] = legs[i], s0 = len[i0]; for (const [kind, f, ...m] of T.on[i]) { const [bl, fn] = BUILT[kind](...m), at = s0 + l * f - bl / 2; if (at < s0 - 3 || at + bl > s0 + l + 4) (this.bad ||= []).push(`${T.key}: ${kind} on ${i} does not fit (${at - s0} + ${bl} of ${l})`); this.built.push({ kind, at, l: bl }); for (let q = Math.floor(at / ds); q <= (at + bl) / ds; q++) { const u = q * ds - at, w = (q + N) % N; if (u < 0 || u > bl) continue; h[w] += fn(u); if (kind === 'mud') wet[w] = Math.sin(u / bl * Math.PI) ** .5; } } }
    { const a = h.slice(); for (let i = 0; i < N; i++) h[i] = (a[(i + N - 1) % N] + 2 * a[i] + a[(i + 1) % N]) / 4; }
    // the line where the start stands is just after the first corner
    this.start = Math.round((len[legs[0][0]] + 20) / ds); this.zero = this.start * ds;
    this.ground(); this.line();
  }
  /** The height of the floor on a grid, and for every point of it where along and across the track it is. */
  ground() {
    const { N, X, Z, TX, TZ, K, hs, ws, ds } = this, M = NX * NZ, near = new Float32Array(M).fill(1e9), S = this.S = new Float32Array(M), D = this.D = new Float32Array(M).fill(30), H = this.H = new Float32Array(M), W = this.W = new Float32Array(M), R = 9.5; // S along, D across, W wet
    const ks = K.slice(); for (let r = 0; r < 20; r++) { const a = ks.slice(); for (let i = 0; i < N; i++) ks[i] = (a[(i + N - 1) % N] + 2 * a[i] + a[(i + 1) % N]) / 4; } this.ks = ks;
    for (let i = 0; i < N; i++) { const a = Math.max(0, Math.ceil((X[i] - R - X0) / CELL)), b = Math.min(NX - 1, Math.floor((X[i] + R - X0) / CELL)), c = Math.max(0, Math.ceil((Z[i] - R - Z0) / CELL)), e = Math.min(NZ - 1, Math.floor((Z[i] + R - Z0) / CELL)); for (let z = c; z <= e; z++) for (let x = a; x <= b; x++) { const dx = X0 + x * CELL - X[i], dz = Z0 + z * CELL - Z[i], q = dx * dx + dz * dz, o = z * NX + x; if (q < near[o]) { near[o] = q; S[o] = i * ds + dx * TX[i] + dz * TZ[i]; D[o] = -dx * TZ[i] + dz * TX[i]; } } }
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
      const o = z * NX + x, wx = X0 + x * CELL, wz = Z0 + z * CELL, d = D[o], ad = Math.abs(d), low = noise(wx * .16, wz * .16) * .06 + noise(wx * .5 + 9, wz * .5) * .03; let h = low;
      if (ad < 9.4) {
        const s = ((S[o] % this.L) + this.L) % this.L, f = s / ds, i = Math.floor(f) % N, t = f - Math.floor(f), j = (i + 1) % N, p = lerp(hs[i], hs[j], t), k = lerp(ks[i], ks[j], t), bend = smooth(.03, .075, Math.abs(k)), out = -d * Math.sign(k), side = smooth(HALF + 3.2, HALF + .2, ad), w = lerp(ws[i], ws[j], t);
        const bank = bend * (out > 0 ? 1.9 * (Math.min(out, HALF + 1) / (HALF + 1)) ** 2 : 0) * (1 - .8 * smooth(HALF + 1, HALF + 3.6, ad)) * smooth(HALF + 3.6, HALF + 2.4, ad); h = p * side + bank + .12 * side + low * (1 - .5 * side) - .1 * smooth(1.2, 0, Math.abs(ad - 2)) * bend; W[o] = w * smooth(HALF + .5, HALF - 1, ad);
      } H[o] = h;
    }
  }
  /** Height at a place. */
  h(x, z) { const { H } = this, u = Math.min(NX - 1.001, Math.max(0, (x - X0) / CELL)), v = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / CELL)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * NX + i; return (H[o] * (1 - a) + H[o + 1] * a) * (1 - b) + (H[o + NX] * (1 - a) + H[o + NX + 1] * a) * b; }
  wetAt(x, z) { const i = Math.round((x - X0) / CELL), j = Math.round((z - Z0) / CELL); return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : this.W[j * NX + i]; }
  /** The place on the track nearest to x, z, looking around sample i. */
  find(x, z, i, reach = 14) { const { N, X, Z, TX, TZ } = this; let best = 1e9, b = i; for (let k = -reach; k <= reach; k++) { const j = (i + k + N) % N, q = (X[j] - x) ** 2 + (Z[j] - z) ** 2; if (q < best) { best = q; b = j; } } const dx = x - X[b], dz = z - Z[b]; return { i: b, s: b * this.ds + dx * TX[b] + dz * TZ[b], d: -dx * TZ[b] + dz * TX[b] }; }
  at(s, d = 0) { const i = ((Math.round(s / this.ds) % this.N) + this.N) % this.N; return { i, x: this.X[i] - this.TZ[i] * d, z: this.Z[i] + this.TX[i] * d, yaw: Math.atan2(this.TX[i], this.TZ[i]) }; }
  /** The fast line: how far from the middle, and how quickly it can be driven. */
  line() {
    const { N, X, Z, TX, TZ, ds } = this, D = this.lane = new Float32Array(N), px = X.slice(), pz = Z.slice(), m = 3.1;
    for (let r = 0; r < 900; r++) for (let i = r % 2; i < N; i += 2) { const g = 8, a = (i + N - g) % N, b = (i + g) % N, mx = (px[a] + px[b]) / 2 - X[i], mz = (pz[a] + pz[b]) / 2 - Z[i]; D[i] = Math.max(-m, Math.min(m, D[i] * .5 + .5 * (-mx * TZ[i] + mz * TX[i]))); px[i] = X[i] - TZ[i] * D[i]; pz[i] = Z[i] + TX[i] * D[i]; }
    const v = this.pace = new Float32Array(N); for (let i = 0; i < N; i++) { const a = (i + N - 8) % N, b = (i + 8) % N, ax = px[i] - px[a], az = pz[i] - pz[a], bx = px[b] - px[i], bz = pz[b] - pz[i], la = Math.hypot(ax, az), lb = Math.hypot(bx, bz), k = Math.abs(ax * bz - az * bx) / la / lb / ((la + lb) / 2); v[i] = Math.min(30, Math.sqrt(12.5 / Math.max(k, .004))); }
    for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % N] ** 2 + 2 * 7 * ds));
  }
}

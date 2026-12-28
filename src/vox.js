import * as THREE from 'three';

export const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// The light is painted into the colours once, so the headset never has to compute it.
const SUN = new THREE.Vector3(-.5, .65, .57).normalize();
const shade = (n) => .58 + .22 * Math.max(0, n.y) - .12 * Math.max(0, -n.y) + .08 * Math.abs(n.z) + .3 * Math.max(0, n.dot(SUN));

const F = [
  { k: 'r', n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { k: 'l', n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { k: 'u', n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { k: 'd', n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { k: 'f', n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { k: 'b', n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

/** Collects coloured faces and turns them into one mesh. */
export class Geo {
  constructor(seed = 1) { this.p = []; this.c = []; this.i = []; this.R = rng(seed); this._c = new THREE.Color(); this._v = new THREE.Vector3(); this._n = new THREE.Vector3(); }
  _face(pts, hex, light) {
    const b = this.p.length / 3; this._c.set(hex);
    for (const q of pts) { this.p.push(q[0], q[1], q[2]); this.c.push(this._c.r * light, this._c.g * light, this._c.b * light); }
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  box(p, s, hex, { r, skip = '', vary = .03 } = {}) {
    const e = r && new THREE.Euler(...r), k = 1 - vary + this.R() * vary * 2;
    for (const f of F) {
      if (skip.includes(f.k)) continue;
      const pts = f.c.map((q) => { this._v.set((q[0] - .5) * s[0], (q[1] - .5) * s[1], (q[2] - .5) * s[2]); if (e) this._v.applyEuler(e); return [this._v.x + p[0], this._v.y + p[1], this._v.z + p[2]]; });
      this._n.set(...f.n); if (e) this._n.applyEuler(e);
      this._face(pts, hex, shade(this._n) * k);
    }
    return this;
  }
  /** fn(x,y,z,random) returns a colour for a filled cube, or nothing. Only visible faces are kept. */
  vox(fn, [ax, bx, ay, by, az, bz], size, { at = [0, 0, 0], vary = .04 } = {}) {
    const K = new Map(), key = (x, y, z) => ((x + 64) << 16) | ((y + 64) << 8) | (z + 64);
    for (let x = ax; x <= bx; x++) for (let y = ay; y <= by; y++) for (let z = az; z <= bz; z++) { const c = fn(x, y, z, this.R); if (c) K.set(key(x, y, z), [x, y, z, c]); }
    for (const [x, y, z, c] of K.values()) {
      const k = 1 - vary + this.R() * vary * 2;
      for (const f of F) {
        if (K.has(key(x + f.n[0], y + f.n[1], z + f.n[2]))) continue;
        this._n.set(...f.n);
        this._face(f.c.map((q) => [(x + q[0] - .5) * size + at[0], (y + q[1] - .5) * size + at[1], (z + q[2] - .5) * size + at[2]]), c, shade(this._n) * k);
      }
    }
    return this;
  }
  flat(x, y, z, w, d, hex, light = 1) { this._face([[x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2]], hex, light); return this; }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
export const paint = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
export const solid = (geo, mat = paint) => new THREE.Mesh(geo, mat);

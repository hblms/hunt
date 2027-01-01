import * as THREE from 'three';
import { SEA, isSea } from './real/place.js'; import { way } from './real/road.js'; import { stock, tex } from './real/stock.js'; import { real } from './real/film.js'; import { L } from './lang.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, T = { Float32Array, Int8Array, Uint8Array, Uint16Array };
/** A friend in the sky: a Mustang that is called once in a wave, crosses the whole beach and fires rockets at everything that stands there. */
export class Strike {
  constructor(beach) { this.b = beach; this.left = 1; this.on = false; this.side = -1; this.s = 0; this.p = V(0, -400, 0); this.d = V(1, 0, 0); this.me = { k: 'plane', p: this.p, now: 2.2 }; }
  /** The plane arrives with the later files; the first call before that simply waits for the next press. */
  async ready() { if (this.m || this.asked || !stock.open) return; this.asked = true; try { const b = await stock.open('p51.bin'), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), a = (k) => new T[h[k][0]](b, 4 + n + h[k][1], h[k][2]), g = new THREE.BufferGeometry(), nor = a('nor'), c = new Uint8Array(nor.length); for (let i = 0; i < nor.length; i += 4) { c[i] = c[i + 1] = c[i + 2] = 90 + Math.max(0, nor[i + 3]) * 1.3; c[i + 3] = 255; } g.setAttribute('position', new THREE.BufferAttribute(a('pos'), 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(nor, 4), 3, 0, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(a('uv'), 2)); g.setIndex(new THREE.BufferAttribute(a('idx'), 1));
      const pl = this.b.place, m = new THREE.Mesh(g, pl.shine(real(new THREE.MeshStandardMaterial({ map: tex('p51_d'), vertexColors: true, roughness: .38, metalness: .35, envMap: pl.env })))), disc = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28), new THREE.MeshBasicMaterial({ color: '#1c1e20', transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false })); disc.position.set(0, -.23, -3.35); m.add(disc); m.scale.setScalar(1.35); m.castShadow = true; m.frustumCulled = false; m.position.set(0, -400, 0); this.b.g.scene.add(m); this.m = m; this.warm = 3; } catch (e) { this.asked = false; console.warn('the plane did not come', e); } }
  get can() { return !!this.m && this.b.on && !this.b.ride && !way.on && !this.b.g.net?.on && !this.on; }
  call() {
    if (!this.can || this.left < 1) { if (this.b.on && !this.b.ride) this.b.g.sound.empty(); return false; } this.left--; this.on = true; this.side *= -1; this.s = -235; this.n = 0; this.b.dirty = true; this.b.g.fx.text(V(0, 3.9, -9), L('מוסטנג בדרך!', 'Mustang coming in!'), '#9fe0ff', .9, 'rtl'); this.b.g.sound.pilot(); return true;
  }
  /** Everything worth a rocket, the heavy ones first; a warship takes several. */
  aims() { const W = { ship: 4, tank: 3, heli: 2.6, boat: 2, plane: 1.5, jeep: 1 }, A = []; for (const f of this.b.foes) { if (f.k === 'crate' || f.k === 'shell' || !W[f.k] || (f.k === 'boat' && f.step === 'out')) continue; const c = this.b.centres(f); for (let i = 0; i < (f.k === 'ship' ? 3 : f.k === 'tank' ? 2 : 1); i++) A.push({ f, w: W[f.k] - i, c: c[Math.min(c.length - 1, 1 + i * 2)] || f.c }); } return A.sort((a, b) => b.w - a.w).slice(0, 9); }
  stop() { this.on = false; this.p.y = -400; this.m?.position.copy(this.p); }
  update(dt) {
    if (!this.m) { if (stock.all) this.ready(); return; } if (!this.on) { if (this.warm > 0) { /* drawn for a moment far under the ground, so that the first call does not stop the game */ this.warm--; } this.m.visible = this.warm > 0; return; }
    const B = this.b.blast, s = this.s += dt * 74, e = this.side, x = s * e, u = clamp(s / 120, -1.6, 1.6), y = 12.5 + 8.5 * u * u, z = -50 - 9 * Math.cos(s / 90); const q = V(x, y, z); this.d.copy(q).sub(this.p).normalize(); const jump = this.p.y < -100; this.p.copy(q); if (jump) this.d.set(e, 0, 0);
    this.m.visible = true; this.m.position.copy(this.p); this.m.up.set(0, 1, Math.sin(s / 60) * .25 + .3).normalize(); this.m.lookAt(V().copy(this.p).sub(this.d)); this.m.updateMatrixWorld();
    if (s > -105 && this.n < 9 && s > -105 + this.n * 11) { const A = this.aims(), t = A[this.n % Math.max(1, A.length)], from = V(this.n % 2 ? 2.4 : -2.4, -.5, -1).applyMatrix4(this.m.matrixWorld); this.n++; const to = t ? V().copy(t.c).add(V(rnd(-.8, .8), 0, rnd(-.8, .8))) : V(clamp(x + e * rnd(10, 45), -42, 42), 0, rnd(-52, -24)); if (!t) to.y = isSea(to.x, to.z) ? SEA : .2; this.b.launch(this.b.guns[0], from, to, t?.f); B.glow(from, 2.4, [2.6, 1.6, .7]); this.b.g.sound.rocket?.(); }
    /* its guns rake the water and the sand in front of it */ if (s > -90 && s < 60 && Math.random() < dt * 26) { const g = V(x + e * rnd(22, 40), 0, z + rnd(-4, 9)), sea = isSea(g.x, g.z); g.y = sea ? SEA : .2; this.b.streak(this.p.clone(), g, 260, [2.4, 1.7, .9], .05); sea ? B.hitSea(g, 40) : B.hitSand(g, 40); }
    if (s > 250) this.stop();
  }
}
/** Star shells: on a dark night they hang over the sea on their parachutes, and the whole beach is seen. */
export class Stars {
  constructor(beach) { this.b = beach; this.L = []; this.next = 0; this.v = 0; }
  clear() { this.L = []; this.next = 0; }
  update(dt) {
    const pl = this.b.place, night = !this.b.ride && (pl.now?.star || 0) > .5 && this.b.blast.g.visible, B = this.b.blast; let light = 0;
    if (night && (this.next -= dt) < 0) { this.next = 8.5; this.k = -(this.k || 1); this.L.push({ p: V(this.k * rnd(9, 25), 1, rnd(-66, -56)), t: 0, top: rnd(20, 24) }); }
    for (const f of [...this.L]) { f.t += dt; if (f.t > 20 || !night) { this.L.splice(this.L.indexOf(f), 1); continue; } if (f.t < 1.1) { f.p.y = 1 + (f.top - 1) * (1 - (1 - f.t / 1.1) ** 2); B.glow(f.p, .7, [2, 1.3, .6], .7); if (Math.random() < .6) B.trail(f.p, .25, [.5, .5, .52], .9, .3); continue; }
      const k = Math.min(1, (f.t - 1.1) * 3, (20 - f.t) * .6), w = k * (.93 + .05 * Math.sin(f.t * 37) + .04 * Math.sin(f.t * 23.7)); f.p.y -= dt * .62; f.p.x += dt * .5; B.glow(f.p, 9 * w, [1.5, 1.25, .85], .55); B.glow(f.p, 1.5 * w, [3.2, 3, 2.6], 1); if (Math.random() < dt * 7) B.trail(V(f.p.x, f.p.y + .7, f.p.z), .35, [.62, .62, .64], 2.6, .3); light += w; }
    const v = Math.min(1.35, light); if (Math.abs(v - this.v) > .003 || v) { this.v = v; pl.stars(v); } else if (this.v) { this.v = 0; pl.stars(0); }
  }
}

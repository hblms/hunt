// The escape on the back of the pickup: the same gun and the same machines, but the enemy comes from behind along the coast road, and there is a place to reach.
import * as THREE from 'three';
import { H, isSea } from './real/place.js'; import { bend, slope, way } from './real/road.js';
const rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp, pick = (a) => a[Math.floor(Math.random() * a.length)], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const SPEED = 15, LONG = 2000, AFTER = 26;
// where a jeep can settle behind the truck: metres to the side, metres back
const SLOTS = [[-1.8, 15], [1.9, 19], [-1.9, 25], [1.8, 30], [0, 37], [-2, 44], [2, 50]];
// seconds between two enemies, at the beginning and near the harbour
const EVERY = [[7.4, 4.6], [5.6, 2.9], [5.2, 2.7]];

export class Ride {
  constructor(beach) { this.b = beach; this.left = LONG; this.v = 0; this.next = 2.5; this.n = 0; this.t = 0; this.crate = LONG * .68; this.crates = 0; this.end = 0; this.list = []; }
  /** 0 at the bunker, 1 at the harbour. */
  get share() { return clamp(1 - this.left / LONG, 0, 1); }
  /** What comes next. It always starts with jeeps; the sky joins later. */
  who() {
    const k = this.share, b = this.b, has = (q) => b.foes.filter((f) => f.k === q).length, two = b.duo ? 2 : 1; if (this.n < 2) return 'jeep'; if (!this.list.length) this.list = k < .3 ? ['jeep', 'plane', 'jeep'] : k < .6 ? ['jeep', 'heli', 'jeep', 'plane'] : ['jeep', 'jeep', 'heli', 'plane', 'jeep']; const q = this.list.shift(); return q === 'heli' && has('heli') >= two ? 'jeep' : q === 'plane' && has('plane') > two ? 'jeep' : q;
  }
  update(dt) {
    const b = this.b, g = b.g, run = way.run; this.t += dt; const stop = this.left < 0; this.v = stop ? Math.max(0, SPEED * Math.min(1, (this.left + AFTER + 1) / 18)) : Math.min(SPEED, this.v + dt * 5); if (stop && this.left <= -AFTER) this.v = 0; this.left -= this.v * dt; way.run = run + this.v * dt; this.roll(dt); b.time += dt;
    const near = this.left < 90; if (!near && (this.next -= dt) < 0) { const [a, z] = EVERY[b.level], most = Math.round((3 + this.share * 3 + (b.level > 1 ? 1 : 0)) * (b.duo ? 1.5 : 1)); if (b.foes.filter((f) => f.k !== 'shell' && f.k !== 'crate').length < most) { this.add(this.who()); this.n++; this.next = (a + (z - a) * this.share) * rnd(.85, 1.15) / (b.duo ? 1.6 : 1); } else this.next = .7; }
    if (this.left < this.crate && !near) { this.crate -= LONG * .3; this.drop(); }
    if ((b.away = (b.away ?? 3) - dt) < 0) { b.away = rnd(5, 12); g.sound.far(V(rnd(-200, 200), 6, -340)); }
    for (const f of [...b.foes]) { this.move(f, dt, near); if (!b.on) return; }
    const m = Math.ceil(this.left / 10); if (m !== this.m) { this.m = m; b.dirty = true; } for (const at of [1000, 500]) if (this.said !== at && this.left <= at && this.left > at - 30) { this.said = at; g.fx.text(V(0, 3.4, -9), `עוד ${at} מטר`, '#6fb8ff', .8, 'rtl'); g.sound.radio(); }
    if (stop && !this.v && !this.end) { this.end = 1; b.arrive(); }
  }
  /** The world moves by. Also on the device that only watches. */
  roll(dt) { this.b.blast.drift = this.v; this.b.place.road.move(dt, this.left); }
  add(k) {
    const b = this.b, pace = b.pace; if (k === 'jeep') { const slot = SLOTS.find((s) => !b.foes.some((f) => f.slot === s)) || pick(SLOTS), f = b.add('jeep', { slot, lane: slot[0], d: 0, now: 6, yaw: 0, wait: rnd(.6, 1.6) }); f.p.z = -165; this.put(f); } else if (k === 'plane') { const x = rnd(-45, 55), f = b.add('plane', { from: V(x, rnd(22, 28), -170), to: V(clamp(x * .25, -8, 8), 13, 0), v: 27 * pace }); f.p.copy(f.from); } else { const s = pick([-1, 1]); b.add('heli', { a: s * .75, want: s * rnd(.1, .5), d: 95, h: rnd(10, 13), wait: 2.5, va: 0 }).p.set(s * 60, 12, -70); }
  }
  put(f) { const z = f.p.z, x = bend(z) + f.lane; f.p.set(x, H(x, z), z); }
  /** Help comes down behind the truck and stays in sight for a few seconds. */
  drop() { const f = this.b.add('crate'); f.p.set(rnd(-7, 7), 13, -10); f.back = 4.2; this.b.g.sound.radio(); }
  move(f, dt, near) {
    const b = this.b, g = b.g; if (f.k === 'jeep') {
      f.age += dt; f.wait -= dt; const [side, gap] = f.slot, far = -f.p.z, want = near ? 190 : gap + Math.sin(f.age * .7 + f.s) * 2.5, v = clamp((far - want) * .55, near ? -9 : -4, 15 * b.pace) * Math.min(1, f.age); f.d = damp(f.d, v, 3, dt); f.p.z += f.d * dt; let to = side + Math.sin(f.age * .9 + f.s) * .8;
      for (const q of b.falls) { const z = q.m.position.z - f.p.z, x = q.m.position.x - bend(q.m.position.z); if (q.wreck && z > -4 && z < 26 && Math.abs(x - to) < 2.6) to = x + (to >= x ? 1 : -1) * 2.9; } const old = f.lane; f.lane += clamp((clamp(to, -4, 4) - f.lane) * 1.8, -3, 3) * dt; this.put(f); const m = f.m, turn = dt ? (f.lane - old) / dt / SPEED : 0; f.yaw = damp(f.yaw, Math.atan(slope(f.p.z)) + turn * 1.3, 9, dt); f.p.y += Math.abs(Math.sin(f.age * 11 + f.s)) * .03; m.rotation.set(Math.sin(f.age * 8 + f.s) * .014 - (f.d > 6 ? .02 : 0), f.yaw, Math.sin(f.age * 6.3 + f.s) * .018 - turn * .3); f.now = 5;
      if (Math.random() < dt * 24) b.blast.puff(V(f.p.x + pick([-.7, .7]), f.p.y + .3, f.p.z - 1.7), { c: [.62, .5, .36], s: .7, to: rnd(3.2, 5), life: rnd(1, 1.6), v: V(rnd(-.6, .6), rnd(.4, 1), 6), a: .4, drag: 1.2 });
      if (!near && far < 62 && f.wait < 0) { f.wait = rnd(2, 3); f.n = 3; } if (f.n > 0 && (f.gap = (f.gap || 0) - dt) < 0) { f.gap = .13; f.n--; b.strafe(V(f.p.x, f.p.y + 1.95, f.p.z).addScaledVector(b.toMe(f.p), 1), .8); }
      m.position.copy(f.p); f.c.copy(f.p); f.c.y += f.up; if (f.hp < f.max * .5 && Math.random() < dt * 5) b.blast.puff(f.c, { c: [.13, .125, .12], s: .7, to: 3, life: 1.4, v: V(.4, 1.5, 4), a: .6, drag: .5 }); m.lod(f.p.lengthSq() > 2000); if (far > 185) b.drop(f); return;
    }
    if (near && f.k === 'heli') { f.wait = 9; f.h += dt * 7; f.d += dt * 16; if (f.d > 150) return b.drop(f); } if (f.k === 'crate') f.p.z -= f.back * dt; b.move(f, dt);
  }
  /** What fell off the road stays behind; a burning jeep rolls on for a moment. */
  leave(f, dt) {
    const p = f.m.position, z = p.z; if (f.wreck) { f.gs = (f.gs ?? this.v) * Math.exp(-dt * 1.5); p.z -= (this.v - f.gs) * dt; p.x += bend(p.z) - bend(z); if (f.goal) f.goal.copy(p); } else p.z -= this.v * dt * Math.min(1, f.t * .8); return p.z < -230;
  }
}
export { isSea };

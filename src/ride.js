// The escape on the back of the pickup: the same gun and the same machines, but the enemy comes from behind along the coast road, and there is a place to reach.
import * as THREE from 'three';
import { H, SEA as SEA0 } from './real/place.js'; import { wave } from './real/ocean.js'; import { bend, slope, way } from './real/road.js';
const rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp, pick = (a) => a[Math.floor(Math.random() * a.length)], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const SPEED = 15, LONG = 2000, AFTER = 26;
// where a jeep can settle behind the truck: metres to the side, metres back
const SLOTS = [[-1.8, 15], [1.9, 19], [-1.9, 25], [1.8, 30], [0, 37], [-2, 44], [2, 50]];
// seconds between two enemies, at the beginning and near the harbour
const EVERY = [[7.4, 4.6], [5.6, 2.9], [5.2, 2.7]];

export class Ride {
  constructor(beach) { this.b = beach; this.long = LONG; this.top = SPEED; this.end0 = AFTER; this.left = LONG; this.v = 0; this.next = 2.5; this.n = 0; this.t = 0; this.crate = LONG * .68; this.crates = 0; this.end = 0; this.list = []; }
  /** 0 at the bunker, 1 at the harbour. */
  get share() { return clamp(1 - this.left / this.long, 0, 1); }
  every() { const [a, z] = EVERY[this.b.level]; return a + (z - a) * this.share; }
  /** What comes next. It always starts with jeeps; the sky joins later. */
  who() {
    const k = this.share, b = this.b, has = (q) => b.foes.filter((f) => f.k === q).length, two = b.duo ? 2 : 1; if (this.n < 2) return 'jeep'; if (!this.list.length) this.list = k < .3 ? ['jeep', 'plane', 'jeep'] : k < .6 ? ['jeep', 'heli', 'jeep', 'plane'] : ['jeep', 'jeep', 'heli', 'plane', 'jeep']; const q = this.list.shift(); return q === 'heli' && has('heli') >= two ? 'jeep' : q === 'plane' && has('plane') > two ? 'jeep' : q;
  }
  update(dt) {
    const b = this.b, g = b.g, run = way.run; this.t += dt; const stop = this.left < 0; this.v = stop ? Math.max(0, this.top * Math.min(1, (this.left + this.end0 + 1) / 18)) : Math.min(this.top, this.v + dt * 5); if (stop && this.left <= -this.end0) this.v = 0; this.left -= this.v * dt; way.run = run + this.v * dt; this.roll(dt); b.time += dt;
    const near = this.left < 90; if (!near && (this.next -= dt) < 0) { const most = Math.round((3 + this.share * 3 + (b.level > 1 ? 1 : 0)) * (b.duo ? 1.5 : 1)); if (b.foes.filter((f) => f.k !== 'shell' && f.k !== 'crate').length < most) { this.add(this.who()); this.n++; this.next = this.every() * rnd(.85, 1.15) / (b.duo ? 1.6 : 1); } else this.next = .7; }
    if (this.left < this.crate && !near) { this.crate -= this.long * .3; this.drop(); }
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

const S2 = [[-17, -36], [15, -40], [-30, -54], [28, -58], [0, -66], [-10, -80]], PT = [[10, 6.8], [8.8, 5.4], [7.6, 4.4]], TWO = [1, 2, 3], turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** The voyage to the island: fast boats, torpedoes that have to be shot before they reach the ship, and a submarine. */
export class Voyage extends Ride {
  constructor(beach) { super(beach); this.ship = true; this.long = this.left = 1350; this.top = 9.5; this.end0 = 40; this.crate = this.long * .66; this.subs = [.72, .3]; this.first = true; }
  who() { const k = this.share, b = this.b, has = (q) => b.foes.filter((f) => f.k === q).length; if (this.n < 2) return 'pt'; if (!this.list.length) this.list = k < .3 ? ['pt', 'plane', 'pt'] : ['pt', 'heli', 'pt', 'plane', 'pt']; const q = this.list.shift(); return q === 'heli' && has('heli') ? 'plane' : q; }
  every() { const [a, z] = PT[this.b.level]; return a + (z - a) * this.share; }
  update(dt) {
    if (this.subs.length && this.left < this.long * this.subs[0]) { this.subs.shift(); this.rise(); } if ((this.lap = (this.lap || 0) - dt) < 0) { this.lap = rnd(3.5, 6); this.b.g.sound.wash(V(rnd(-9, 9), -2.6, -7)); } super.update(dt);
  }
  roll(dt) { const b = this.b; b.blast.drift = this.v; b.g.world.ocean.move(dt, this.left, b.foes); for (const f of b.foes) if (f.k === 'torp') { /* where to look: the arrow stays over it until it is gone */ b.warn.hit(f.p); f.seen ??= (b.g.sound.alert(true), b.g.fx.text(V(clamp(f.p.x * .3, -4, 4), 3.1, -9), 'טורפדו במים!', '#ff5a43', .8, 'rtl'), 1); } for (const q of b.boils) q.p.z -= this.v * dt; }
  add(k) {
    const b = this.b, pace = b.pace; if (k === 'pt') { const slot = S2.find((s) => !b.foes.some((f) => f.slot === s)) || pick(S2), f = b.add('pt', { snd: 'boat', slot, v: V(), now: 5, wait: rnd(.8, 1.8), fish: rnd(5, 8), yaw: 0 }); f.p.set(slot[0] * 3 + rnd(-25, 25), SEA0, -175); } else if (k === 'plane') { const x = rnd(-45, 45), f = b.add('plane', { from: V(x, rnd(20, 27), -170), to: V(clamp(x * .25, -8, 8), 12.5, 0), v: 26 * pace }); f.p.copy(f.from); } else { const s = pick([-1, 1]); b.add('heli', { a: s * .75, want: s * rnd(.1, .5), d: 90, h: rnd(9, 12), wait: 2.5, va: 0 }).p.set(s * 60, 12, -70); }
  }
  rise() { const b = this.b, s = pick([-1, 1]), f = b.add('sub', { snd: 'boat', side: s, up: 3, sunk: -9.5, wait: 4.4, fish: 7, now: 2 }); f.p.set(s * 36, SEA0 - 9.5, -56); b.g.sound.radio(); b.g.fx.text(V(s * 3, 3.4, -9), s < 0 ? 'צוללת משמאל!' : 'צוללת מימין!', '#ffe14a', .85, 'rtl'); if (!this.told) { this.told = 1; b.g.after(1.6, () => b.on && b.g.fx.text(V(0, 2.7, -9), 'פגז אחד במגדל!', '#ffffff', .7, 'rtl')); } }
  drop() { const f = this.b.add('crate'); f.p.set(rnd(-8, 8), 13, -13); f.back = 2.6; this.b.g.sound.radio(); }
  /** A torpedo leaves its tube. It runs straight to the stern. */
  fish(f) { const b = this.b; if (b.foes.filter((q) => q.k === 'torp').length >= TWO[b.level] + (b.duo ? 1 : 0)) return false; const t = b.add('torp', { v: (this.first ? 7.5 : 9.5) * b.pace, aim: V(rnd(-1.6, 1.6), SEA0, -3.6), by: f.p.clone(), jump: 1.5 }); this.first = false; t.p.set(f.p.x, SEA0, f.p.z + 2); for (let i = 0; i < 6; i++) b.blast.foam(V(f.p.x + rnd(-1, 1), SEA0 + .3, f.p.z + rnd(1, 5)), 1.2); b.g.sound.once?.('splash', .7, { p: f.p }); return true; }
  spray(f, a) { const c = Math.cos(a), n = Math.sin(a), e = pick([-1, 1]), w = rnd(4.5, 7); this.b.blast.puff(V(f.p.x + e * 1.5 * c + w * n, SEA0 + .5, f.p.z - e * 1.5 * n + w * c), { c: [.93, .96, .98], s: .6, to: rnd(2.2, 3.6), life: rnd(.5, .9), v: V(e * c * rnd(3, 6), rnd(1.8, 3.6), -e * n * rnd(3, 6) + this.v), a: .55, g: 6, drag: .8 }); }
  move(f, dt, near) {
    const b = this.b, g = b.g, m = f.m, p = f.p, B = b.blast;
    if (f.k === 'pt') {
      f.age += dt; f.wait -= dt; f.fish -= dt; const [sx, sz] = f.slot, tx = near ? sx * 6 : sx + Math.sin(f.age * .55 + f.s) * 9, tz = near ? -260 : sz + Math.sin(f.age * .37 + f.s * 2) * 6, k = 21 * b.pace, vx = clamp((tx - p.x) * .5, -9, 9), vz = clamp((tz - p.z) * .45, near ? -14 : -6, k); f.v.x += clamp(vx - f.v.x, -7 * dt, 7 * dt); f.v.z += clamp(vz - f.v.z, -8 * dt, 8 * dt); p.x += f.v.x * dt; p.z += f.v.z * dt; p.y = SEA0 + wave(p.x, p.z) + .28;
      const want = Math.atan2(f.v.x, Math.max(2.5, f.v.z + this.v)), old = f.yaw; f.yaw += clamp(turnTo(f.yaw, want) * 2.5, -1, 1) * dt; f.lean = damp(f.lean || 0, dt ? clamp((f.yaw - old) / dt * .35, -.24, .24) : 0, 4, dt); m.rotation.set(-.075 + Math.sin(f.age * 3.1 + f.s) * .028, f.yaw, Math.sin(f.age * 2.3 + f.s) * .025 - f.lean); m.updateMatrixWorld(); const far = Math.hypot(p.x, p.z); if (far < 150 && Math.random() < dt * 34) this.spray(f, f.yaw);
      if (!near && far < 92 && f.wait < 0) { f.wait = rnd(2.2, 3.2); f.n = 3; } if (f.n > 0 && (f.gap = (f.gap || 0) - dt) < 0) { f.gap = .13; f.n--; b.strafe(m.localToWorld(V(0, 3.1, 7.4)), .8); } if (!near && far < 80 && f.fish < 0) f.fish = this.fish(f) ? rnd(10, 14) : 2; if (far > 215) return b.drop(f); f.up = 1.6;
    } else if (f.k === 'torp') {
      f.age += dt; const dx = f.aim.x - p.x, dz = f.aim.z - p.z, l = Math.hypot(dx, dz), s = f.v * dt; if (l < s + .6) { b.drop(f); const q = V(p.x, SEA0 - .2, -5); B.boom(q, .8, 'sea'); this.column(q, 13); g.sound.blow(q, 'sea'); b.hurt(12, 1, f.by); b.place.shake(1); return; } p.x += dx / l * s; p.z += dz / l * s; f.jump = Math.max(0, 1.5 - f.age * f.age * 9); p.y = SEA0 + wave(p.x, p.z) - .05 + f.jump; m.rotation.set(0, Math.atan2(dx / l * f.v, dz / l * f.v + this.v), 0); if (Math.random() < dt * 22) B.puff(V(p.x + rnd(-.3, .3), SEA0 + .25, p.z - 2), { c: [.95, .98, 1], s: .3, to: 1.1, life: .5, v: V(rnd(-.4, .4), 1.1, 0), a: .5, g: 3 }); f.up = .1;
    } else if (f.k === 'sub') {
      f.age += dt; f.wait -= dt; f.fish -= dt; const down = f.age > 19 || near; f.sunk = down ? f.sunk - dt * 2.6 : Math.min(-.1, f.sunk + dt * Math.min(4, 1 + (-f.sunk) * .8)); p.x += -f.side * dt * .75; p.z += dt * (near ? -8 : Math.sin(f.age * .25) * .5); p.y = SEA0 + f.sunk + wave(p.x, p.z) * .4; const a = f.side < 0 ? .95 : -.95; m.rotation.set(-.1 * clamp(-f.sunk / 5, 0, 1) * (down ? -1 : 1), a, Math.sin(f.age * .8) * .02); m.updateMatrixWorld(); const c = Math.cos(a), n = Math.sin(a);
      if (f.sunk > -8 && (f.sunk < -.6 || f.age < 7)) for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) { const w = rnd(-22, 25), e = pick([-1, 1]); B.puff(V(p.x + w * n + e * 1.8 * c, SEA0 + rnd(.1, 1), p.z + w * c - e * 1.8 * n), { c: [.94, .97, .99], s: rnd(.7, 1.4), to: rnd(2, 3.6), life: rnd(.6, 1.1), v: V(e * c * 1.6, rnd(.6, 2.4), -e * n * 1.6 + this.v * .6), a: .5, g: 3 }); }
      if (!down && f.sunk > -1 && f.wait < 0) { f.wait = rnd(5, 6.4); b.lob(m.localToWorld(V(0, 2.4, 13.8)), 26, 8, 'sub'); } if (!down && f.sunk > -1 && f.fish < 0) f.fish = this.fish(f) ? 11 : 2; if (down && f.sunk < -10) return b.drop(f);
    } else { if (near && f.k === 'heli') { f.wait = 9; f.h += dt * 7; f.d += dt * 16; if (f.d > 150) return b.drop(f); } if (f.k === 'crate') f.p.z -= f.back * dt; return b.move(f, dt); }
    m.position.copy(p); f.c.copy(p); f.c.y += f.up; if (f.hp < f.max * .5 && f.k !== 'torp' && Math.random() < dt * 5) B.puff(f.c, { c: [.13, .125, .12], s: .9, to: 3.6, life: 1.6, v: V(.4, 1.5, 0), a: .6, drag: .5 }); m.lod(p.lengthSq() > 3600);
  }
  /** A pillar of water. */
  column(p, s) { this.b.blast.films?.add(V(p.x, SEA0 + s * .46, p.z), s, 2, 2.2); }
  leave(f, dt) { const p = f.m.position; f.gs = (f.gs ?? this.v) * Math.exp(-dt * .9); p.z -= (this.v - f.gs) * dt; return p.z < -260; }
}

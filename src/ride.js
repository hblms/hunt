// The escape on the back of the pickup: the same gun and the same machines, but the enemy comes from behind along the coast road, and there is a place to reach.
import * as THREE from 'three';
import { H, SEA as SEA0 } from './real/place.js'; import { wave } from './real/ocean.js'; import { bend, slope, way } from './real/road.js'; import { CLOUDS } from './real/sky.js';
const rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp, pick = (a) => a[Math.floor(Math.random() * a.length)], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const SPEED = 15, LONG = 2000, AFTER = 26;
// where a jeep can settle behind the truck: metres to the side, metres back
const SLOTS = [[-1.8, 15], [1.9, 19], [-1.9, 25], [1.8, 30], [0, 37], [-2, 44], [2, 50]];
// seconds between two enemies, at the beginning and near the harbour
// seconds until the next one when nobody is left
const LULL = [2.4, 1.1, .7];
const EVERY = [[7.4, 4.6], [5.6, 2.9], [5.2, 2.7]];

export class Ride {
  constructor(beach) { this.b = beach; this.long = LONG; this.top = SPEED; this.end0 = AFTER; this.close = 90; this.marks = [1000, 500]; this.left = LONG; this.v = 0; this.next = 2.5; this.n = 0; this.t = 0; this.crate = LONG * .68; this.crates = 0; this.end = 0; this.list = []; this.rests = [.7, .36]; this.lull = 0; }
  /** 0 at the bunker, 1 at the harbour. */
  get share() { return clamp(1 - this.left / this.long, 0, 1); }
  every() { const [a, z] = EVERY[this.b.level]; return a + (z - a) * this.share; }
  /** What comes next. It always starts with jeeps; the sky joins later. */
  who() {
    const k = this.share, b = this.b, has = (q) => b.foes.filter((f) => f.k === q).length, two = b.duo ? 2 : 1; if (this.n < 2) return 'jeep'; if (!this.list.length) this.list = k < .3 ? ['jeep', 'plane', 'jeep'] : k < .6 ? ['jeep', 'heli', 'jeep', 'plane'] : ['jeep', 'jeep', 'heli', 'plane', 'jeep']; const q = this.list.shift(); return q === 'heli' && has('heli') >= two ? 'jeep' : q === 'plane' && has('plane') > two ? 'jeep' : q;
  }
  update(dt) {
    const b = this.b, g = b.g, run = way.run; this.t += dt; const stop = this.left < 0; this.v = this.air ? this.top : stop ? Math.max(0, this.top * Math.min(1, (this.left + this.end0 + 1) / 18)) : Math.min(this.top, this.v + dt * 5); if (stop && this.left <= -this.end0 && !this.air) this.v = 0; this.left -= this.v * dt; way.run = run + this.v * dt; this.roll(dt); b.time += dt;
    /* twice on the way the enemy falls back for a moment, and there is an upgrade to pick */
    if (this.rests.length && this.left < this.long * this.rests[0]) { const at = this.long * this.rests.shift(); if (this.left > at - this.long * .05 && !this.lull) this.lull = .001; } if (this.lull) { this.lull += dt; const last = b.foes.filter((f) => !f.out || f.p.length() < 110); if (this.lull > 13 || !last.some((f) => ['shell', 'crate', 'mis', 'torp', 'ball'].includes(f.k) || f.p.length() < 110)) return b.rest(); }
    const near = this.left < this.close || this.lull > 4.5, calm = near || this.lull > 0; /* an empty road is boring: whoever clears it gets the next one sooner, and sometimes two */ if (!calm && this.n && this.t > 6 && !b.foes.some((f) => !['shell', 'crate', 'drum', 'mis', 'torp', 'ball'].includes(f.k) && !f.out)) { if (!this.bare) { this.bare = true; this.next = Math.min(this.next, LULL[b.level] * (this.ship ? 1.7 : 1)); this.twin = b.level > 0 && !this.ship && this.share > .2 && Math.random() < .3 + this.share * .4; } } else this.bare = false;
    if (!calm && (this.next -= dt) < 0) { const most = Math.round((3 + this.share * 3 + (b.level > 1 ? 1 : 0)) * (b.duo ? 1.5 : 1)); if (b.foes.filter((f) => !['shell', 'crate', 'drum', 'ball'].includes(f.k)).length < most) { this.add(this.who()); this.n++; this.next = this.every() * rnd(.85, 1.15) / (b.duo ? 1.6 : 1); if (this.twin) { this.twin = false; this.next = Math.min(this.next, 1); } } else this.next = .7; }
    if (this.left < this.long * .93 && !calm && !this.ship && !this.air && !this.bell && (this.tip = (this.tip ?? 1) - dt) < 0) this.tip = this.shed() ? rnd(13, 18) : 1.5;
    if (this.left < this.crate && !calm) { this.crate -= this.long * .3; this.drop(); }
    if ((b.away = (b.away ?? 3) - dt) < 0) { b.away = rnd(5, 12); g.sound.far(V(rnd(-200, 200), 6, -340)); }
    for (const f of [...b.foes]) { this.move(f, dt, near); if (!b.on) return; }
    const m = Math.ceil(this.left / this.long * 150); if (m !== this.m) { this.m = m; b.dirty = true; } for (const at of this.marks) if (this.said !== at && this.left <= at && this.left > at - 90) { this.said = at; this.tell(V(0, 3.4, -9), `עוד ${at} מטר`, '#6fb8ff', .8); g.sound.radio(); }
    if (stop && (this.air ? this.left < -this.end0 : !this.v) && !this.end) { this.end = 1; b.arrive(); }
  }
  /** A free place for a new enemy: near ones first, but never the same side twice in a row, so that they do not all come from one direction. */
  seat(all) { const free = all.filter((s) => !this.b.foes.some((f) => f.slot === s)), L = free.length ? free : all, other = L.filter((s) => !this.last || Math.sign(s[0]) !== this.last), s = pick((other.length ? other : L).slice(0, 3)); this.last = Math.sign(s[0]) || pick([-1, 1]); return s; }
  /** A word over the battle. weak: only when nothing else is being said; the arrow and the alarm are there anyway. */
  tell(p, t, c, k, weak = false) { const n = performance.now(); if (weak && n - (this.spoke ?? -1e5) < 2600) return; this.spoke = n; this.b.g.fx.text(p, t, c, k, 'rtl'); }
  /** The world moves by. Also on the device that only watches. */
  roll(dt) { this.b.blast.drift = this.v; this.b.place.road.move(dt, this.left); }
  /** On the way with nobody around: while an upgrade is picked. */
  glide(dt) { if (this.end && !this.air) return; this.left -= this.v * dt; way.run += this.v * dt; this.roll(dt); }
  add(k) {
    const b = this.b, pace = b.pace; if (k === 'jeep') { const slot = this.seat(SLOTS), f = b.add('jeep', { slot, lane: slot[0], d: 0, now: 6, yaw: 0, wait: rnd(.6, 1.6) }); f.p.z = -165; this.put(f); } else if (k === 'plane') { const x = rnd(-45, 55), f = b.add('plane', { from: V(x, rnd(22, 28), -170), to: V(clamp(x * .25, -8, 8), 13, 0), v: 27 * pace }); f.p.copy(f.from); } else { const s = pick([-1, 1]); b.add('heli', { a: s * .75, want: s * rnd(.1, .5), d: 95, h: rnd(10, 13), wait: 2.5, va: 0 }).p.set(s * 60, 12, -70); }
  }
  put(f) { const z = f.p.z, x = bend(z) + f.lane; f.p.set(x, H(x, z), z); }
  /** Help comes down behind the truck and stays in sight for a few seconds. */
  drop() { const f = this.b.add('crate'); f.p.set(rnd(-7, 7), 13, -10); f.back = 4.2; this.b.g.sound.radio(); }
  /** A drum of fuel rolls off the truck when a jeep is close enough behind. One bullet, and whatever is next to it goes up too. */
  shed() { const b = this.b, near = b.foes.find((f) => f.k === 'jeep' && f.p.z > -48 && f.p.z < -13); if (!near) return false; /* on the side where the jeep drives, and not behind the gun */ const f = b.add('drum', { lane: (Math.sign(near.slot[0]) || pick([-1, 1])) * rnd(1.35, 1.75), v: 0, fall: .75, vy: 0 }); f.p.set(bend(-4) + f.lane, H(0, -4) + .3 + f.fall, -4); b.g.sound.clang(f.p); if (!this.told) { this.told = 1; this.tell(V(0, 3.2, -9), 'חבית דלק!', '#ffe14a', .85); b.g.after(1.1, () => b.on && this.tell(V(0, 2.5, -9), "יורים בה כשג'יפ לידה", '#ffffff', .62)); } return true; }
  move(f, dt, near) {
    const b = this.b, g = b.g; if (f.k === 'drum') { f.age += dt; f.v = Math.min(8.5, f.v + dt * 7); f.p.z -= f.v * dt; f.vy -= 9.8 * dt; f.fall += f.vy * dt; if (f.fall < 0) { if (f.vy < -1.5) g.sound.clang(f.p); f.fall = 0; f.vy = f.vy < -1 ? -f.vy * .4 : 0; } f.p.x = bend(f.p.z) + f.lane; f.p.y = H(f.p.x, f.p.z) + .3 + f.fall; f.m.position.copy(f.p); f.m.rotation.set(f.age * -13, 0, 0); f.c.copy(f.p); if (Math.random() < dt * 9 && !f.fall) b.blast.puff(V(f.p.x, f.p.y - .2, f.p.z), { c: [.62, .5, .36], s: .3, to: 1.3, life: .7, a: .35 }); if (f.p.z < -75) b.drop(f); return; }
    if (f.k === 'jeep') {
      f.age += dt; f.wait -= dt; const [side, gap] = f.slot, far = -f.p.z, want = near ? 190 : gap + Math.sin(f.age * .7 + f.s) * 2.5, v = clamp((far - want) * .55, near ? this.lull ? -20 : -9 : -4, (far > 85 ? 27 : 15) * b.pace) * Math.min(1, f.age); f.d = damp(f.d, v, 3, dt); f.p.z += f.d * dt; let to = side + Math.sin(f.age * .9 + f.s) * .8;
      for (const q of b.falls) { const z = q.m.position.z - f.p.z, x = q.m.position.x - bend(q.m.position.z); if (q.wreck && z > -4 && z < 26 && Math.abs(x - to) < 2.6) to = x + (to >= x ? 1 : -1) * 2.9; } const old = f.lane; f.lane += clamp((clamp(to, -4, 4) - f.lane) * 1.8, -3, 3) * dt; this.put(f); const m = f.m, turn = dt ? (f.lane - old) / dt / SPEED : 0; f.yaw = damp(f.yaw, Math.atan(slope(f.p.z)) + turn * 1.3, 9, dt); f.p.y += Math.abs(Math.sin(f.age * 11 + f.s)) * .03; m.rotation.set(Math.sin(f.age * 8 + f.s) * .014 - (f.d > 6 ? .02 : 0), f.yaw, Math.sin(f.age * 6.3 + f.s) * .018 - turn * .3); f.now = 5;
      if (Math.random() < dt * 24) b.blast.puff(V(f.p.x + pick([-.7, .7]), f.p.y + .3, f.p.z - 1.7), { c: [.62, .5, .36], s: .7, to: rnd(3.2, 5), life: rnd(1, 1.6), v: V(rnd(-.6, .6), rnd(.4, 1), 6), a: .4, drag: 1.2 });
      if (!near && far < 62 && f.wait < 0) { f.wait = rnd(2, 3); f.n = 3; } if (f.n > 0 && (f.gap = (f.gap || 0) - dt) < 0) { f.gap = .13; f.n--; b.strafe(V(f.p.x, f.p.y + 1.95, f.p.z).addScaledVector(b.toMe(f.p), 1), .8, f); }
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
  constructor(beach) { super(beach); this.ship = true; this.long = this.left = 1350; this.top = 9.5; this.end0 = 40; this.crate = this.long * .66; this.subs = [.72, .3]; this.rests = [.84, .5]; this.first = true; }
  who() { const k = this.share, b = this.b, has = (q) => b.foes.filter((f) => f.k === q).length; if (this.n < 2) return 'pt'; if (!this.list.length) this.list = k < .3 ? ['pt', 'low', 'pt'] : ['pt', 'heli', 'low', 'pt', 'plane', 'pt']; const q = this.list.shift(); return q === 'heli' && has('heli') ? 'plane' : q; }
  every() { const [a, z] = PT[this.b.level]; return a + (z - a) * this.share; }
  update(dt) {
    if (!this.lull && this.subs.length && this.left < this.long * this.subs[0]) { this.share0 = this.subs.shift() - .05; this.rise(); } if ((this.lap = (this.lap || 0) - dt) < 0) { this.lap = rnd(3.5, 6); this.b.g.sound.wash(V(rnd(-9, 9), -2.6, -7)); } super.update(dt);
  }
  roll(dt) { const b = this.b; b.blast.drift = this.v; b.g.world.ocean.move(dt, this.left, b.foes); for (const f of b.foes) if (f.k === 'torp') { /* where to look: the arrow stays over it until it is gone */ b.warn.hit(f); f.seen ??= (b.g.sound.alert(true), this.tell(V(clamp(f.p.x * .3, -4, 4), 3.1, -9), 'טורפדו במים!', '#ff5a43', .8, true), 1); } for (const q of b.boils) q.p.z -= this.v * dt; }
  add(k) {
    const b = this.b, pace = b.pace; if (k === 'low') { const x = pick([-1, 1]) * rnd(18, 45), f = b.add('plane', { low: 1, v: 24 * pace, aim: rnd(-5, 5) }); f.p.set(x, SEA0 + 9, -185); if (!this.lows) { this.lows = 1; b.g.after(.3, () => b.on && this.tell(V(0, 3.3, -9), 'מטוס טורפדו! הוא טס נמוך', '#ffe14a', .75)); } } else if (k === 'pt') { const slot = this.seat(S2), f = b.add('pt', { snd: 'boat', slot, v: V(), now: 5, wait: rnd(.8, 1.8), fish: rnd(5, 8), yaw: 0 }); f.p.set(slot[0] * 3 + rnd(-25, 25), SEA0, this.bare ? -140 : -175); if (this.bare) f.v.z = 16; } else if (k === 'plane') { const x = rnd(-45, 45), f = b.add('plane', { from: V(x, rnd(20, 27), -170), to: V(clamp(x * .25, -8, 8), 12.5, 0), v: 26 * pace }); f.p.copy(f.from); } else { const s = pick([-1, 1]); b.add('heli', { a: s * .75, want: s * rnd(.1, .5), d: 90, h: rnd(9, 12), wait: 2.5, va: 0 }).p.set(s * 60, 12, -70); }
  }
  rise() { const b = this.b, s = pick([-1, 1]), f = b.add('sub', { snd: 'boat', side: s, up: 3, sunk: -9.5, wait: 4.4, fish: 7, now: 2 }); f.p.set(s * 36, SEA0 - 9.5, -56); b.g.sound.radio(); this.tell(V(s * 3, 3.4, -9), s < 0 ? 'צוללת משמאל!' : 'צוללת מימין!', '#ffe14a', .85); if (!this.told) { this.told = 1; b.g.after(1.6, () => b.on && this.tell(V(0, 2.7, -9), 'פגז אחד במגדל!', '#ffffff', .7)); } }
  drop() { const f = this.b.add('crate'); f.p.set(rnd(-8, 8), 13, -13); f.back = 2.6; this.b.g.sound.radio(); }
  /** A torpedo leaves its tube, or falls from a plane. It runs straight to the stern. */
  fish(f) { const b = this.b; if (b.foes.filter((q) => q.k === 'torp').length >= TWO[b.level] + (b.duo ? 1 : 0)) return false; const t = b.add('torp', { who: f, v: (this.first ? 7.5 : 9.5) * b.pace, aim: V(rnd(-1.6, 1.6), SEA0, -3.6), jump: 1.5, j0: Math.max(1.5, f.low ? f.p.y - SEA0 : 0) }); this.first = false; t.p.set(f.p.x, SEA0, f.p.z + 2); for (let i = 0; i < 6; i++) b.blast.foam(V(f.p.x + rnd(-1, 1), SEA0 + .3, f.p.z + rnd(1, 5)), 1.2); b.g.sound.once?.('splash', .7, { p: f.p }); return true; }
  spray(f, a) { const c = Math.cos(a), n = Math.sin(a), e = pick([-1, 1]), w = rnd(4.5, 7); this.b.blast.puff(V(f.p.x + e * 1.5 * c + w * n, SEA0 + .5, f.p.z - e * 1.5 * n + w * c), { c: [.93, .96, .98], s: .6, to: rnd(2.2, 3.6), life: rnd(.5, .9), v: V(e * c * rnd(3, 6), rnd(1.8, 3.6), -e * n * rnd(3, 6) + this.v), a: .55, g: 6, drag: .8 }); }
  move(f, dt, near) {
    const b = this.b, g = b.g, m = f.m, p = f.p, B = b.blast;
    if (f.low) { /* low over the water, one torpedo, and up over the ship */
      f.age += dt; f.wait -= dt; const far = -p.z, up = far < 58, vx = clamp((f.aim - p.x) * .35, -9, 9); f.u = damp(f.u || 0, up ? 9 : clamp((SEA0 + 4.6 - p.y) * 1.2, -4, 4), 1.8, dt); p.x += vx * dt; p.y += f.u * dt; p.z += f.v * dt; m.rotation.set(-Math.atan2(f.u, f.v), Math.atan2(vx, f.v), -vx * .05 + Math.sin(f.age * 1.7) * .03); if (!f.done && far < 88) { f.done = this.fish(f); if (!f.done && far < 62) f.done = true; } if (!f.done && far < 125 && f.wait < 0) { f.wait = .5; b.strafe(V(p.x + pick([-1.9, 1.9]), p.y - .3, p.z + 2), .43, f); } if (p.y < SEA0 + 6 && far < 130 && Math.random() < dt * 14) B.foam(V(p.x + rnd(-3, 3), SEA0 + .2, p.z - 4), 1.2);
      m.position.copy(p); f.c.copy(p); if (f.hp < f.max * .5 && Math.random() < dt * 12) B.puff(p, { c: [.13, .125, .12], s: .8, to: 3.6, life: 1.5, v: V(0, .8, 0), a: .6, drag: .5 }); m.lod(far > 60); if (p.z > 14) b.drop(f); return;
    }
    if (f.k === 'pt') {
      f.age += dt; f.wait -= dt; f.fish -= dt; const [sx, sz] = f.slot, tx = near ? sx * 6 : sx + Math.sin(f.age * .55 + f.s) * 9, tz = near ? -260 : sz + Math.sin(f.age * .37 + f.s * 2) * 6, k = 21 * b.pace, vx = clamp((tx - p.x) * .5, -9, 9), vz = clamp((tz - p.z) * .45, near ? this.lull ? -24 : -14 : -6, p.z < -95 ? k * 1.7 : k); f.v.x += clamp(vx - f.v.x, -7 * dt, 7 * dt); f.v.z += clamp(vz - f.v.z, -14 * dt, 14 * dt); p.x += f.v.x * dt; p.z += f.v.z * dt; p.y = SEA0 + wave(p.x, p.z) + .28;
      const want = Math.atan2(f.v.x, Math.max(2.5, f.v.z + this.v)), old = f.yaw; f.yaw += clamp(turnTo(f.yaw, want) * 2.5, -1, 1) * dt; f.lean = damp(f.lean || 0, dt ? clamp((f.yaw - old) / dt * .35, -.24, .24) : 0, 4, dt); m.rotation.set(-.075 + Math.sin(f.age * 3.1 + f.s) * .028, f.yaw, Math.sin(f.age * 2.3 + f.s) * .025 - f.lean); m.updateMatrixWorld(); const far = Math.hypot(p.x, p.z); if (far < 150 && Math.random() < dt * 34) this.spray(f, f.yaw);
      if (!near && far < 92 && f.wait < 0) { f.wait = rnd(2.2, 3.2); f.n = 3; } if (f.n > 0 && (f.gap = (f.gap || 0) - dt) < 0) { f.gap = .13; f.n--; b.strafe(m.localToWorld(V(0, 3.1, 7.4)), .8, f); } if (!near && far < 80 && f.fish < 0) f.fish = this.fish(f) ? rnd(10, 14) : 2; if (far > 215) return b.drop(f); f.up = 1.6;
    } else if (f.k === 'torp') {
      f.age += dt; const dx = f.aim.x - p.x, dz = f.aim.z - p.z, l = Math.hypot(dx, dz), s = f.v * dt; if (l < s + .6) { b.drop(f); const q = V(p.x, SEA0 - .2, -5); B.boom(q, .8, 'sea'); this.column(q, 13); g.sound.blow(q, 'sea'); b.hurt(12, 1, f.who); b.place.shake(1); return; } p.x += dx / l * s; p.z += dz / l * s; f.jump = Math.max(0, f.j0 - f.age * f.age * 9); p.y = SEA0 + wave(p.x, p.z) - .05 + f.jump; m.rotation.set(0, Math.atan2(dx / l * f.v, dz / l * f.v + this.v), 0); if (Math.random() < dt * 22) B.puff(V(p.x + rnd(-.3, .3), SEA0 + .25, p.z - 2), { c: [.95, .98, 1], s: .3, to: 1.1, life: .5, v: V(rnd(-.4, .4), 1.1, 0), a: .5, g: 3 }); f.up = .1;
    } else if (f.k === 'sub') {
      f.age += dt; f.wait -= dt; f.fish -= dt; const down = f.age > 19 || near; f.sunk = down ? f.sunk - dt * 2.6 : Math.min(-.1, f.sunk + dt * Math.min(4, 1 + (-f.sunk) * .8)); p.x += -f.side * dt * .75; p.z += dt * (near ? -8 : Math.sin(f.age * .25) * .5); p.y = SEA0 + f.sunk + wave(p.x, p.z) * .4; const a = f.side < 0 ? .95 : -.95; m.rotation.set(-.1 * clamp(-f.sunk / 5, 0, 1) * (down ? -1 : 1), a, Math.sin(f.age * .8) * .02); m.updateMatrixWorld(); const c = Math.cos(a), n = Math.sin(a);
      if (f.sunk > -8 && (f.sunk < -.6 || f.age < 7)) for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) { const w = rnd(-22, 25), e = pick([-1, 1]); B.puff(V(p.x + w * n + e * 1.8 * c, SEA0 + rnd(.1, 1), p.z + w * c - e * 1.8 * n), { c: [.94, .97, .99], s: rnd(.7, 1.4), to: rnd(2, 3.6), life: rnd(.6, 1.1), v: V(e * c * 1.6, rnd(.6, 2.4), -e * n * 1.6 + this.v * .6), a: .5, g: 3 }); }
      if (!down && f.sunk > -1 && f.wait < 0) { f.wait = rnd(5, 6.4); b.lob(m.localToWorld(V(0, 2.4, 13.8)), 26, 8, 'sub', f); } if (!down && f.sunk > -1 && f.fish < 0) f.fish = this.fish(f) ? 11 : 2; if (down && f.sunk < -10) return b.drop(f);
    } else { if (near && f.k === 'heli') { f.wait = 9; f.h += dt * 7; f.d += dt * 16; if (f.d > 150) return b.drop(f); } if (f.k === 'crate') f.p.z -= f.back * dt; return b.move(f, dt); }
    m.position.copy(p); f.c.copy(p); f.c.y += f.up; if (f.hp < f.max * .5 && f.k !== 'torp' && Math.random() < dt * 5) B.puff(f.c, { c: [.13, .125, .12], s: .9, to: 3.6, life: 1.6, v: V(.4, 1.5, 0), a: .6, drag: .5 }); m.lod(p.lengthSq() > 3600);
  }
  /** A pillar of water. */
  column(p, s) { this.b.blast.films?.add(V(p.x, SEA0 + s * .46, p.z), s, 2, 2.2); }
  leave(f, dt) { const p = f.m.position; f.gs = (f.gs ?? this.v) * Math.exp(-dt * .9); p.z -= (this.v - f.gs) * dt; return p.z < -260; }
}

const S3 = [[-14, 8, -50], [13, 5, -56], [0, 10, -64], [-24, 3, -72], [22, 11, -76], [6, -5, -60]], FT = [[9.5, 6.4], [7.7, 4.8], [6.5, 3.8]];
/** The flight home: fighters that settle behind the tail, missiles that have to be shot on the way, clouds that hide everything, and heavy bombers. */
export class Flight extends Ride {
  constructor(beach) { super(beach); this.air = true; this.long = this.left = 8600; this.top = 62; this.v = 62; this.end0 = 230; this.close = 420; this.marks = [4000, 2000]; this.crate = this.long * .7; this.bigs = CLOUDS.map((c) => c * this.long - 40); this.mist = CLOUDS.map((c) => c * this.long + 130); this.rests = [.82, .44]; this.first = true; }
  who() { return 'plane'; }
  every() { const [a, z] = FT[this.b.level]; return a + (z - a) * this.share; }
  update(dt) { const b = this.b, g = b.g; if (this.mist.length && this.left < this.mist[0]) { this.mist.shift(); this.tell(V(0, 3.2, -9), 'נכנסים לענן!', '#ffffff', .85); } if (!this.lull && this.bigs.length && this.left < this.bigs[0]) { this.bigs.shift(); this.heavy(); } super.update(dt); }
  /* after the end the plane flies on while the sign is read (glide) */
  roll(dt) {
    const b = this.b, B = b.blast, up = b.foes.filter((f) => f.k === 'mis'); B.drift = 30; const k = b.g.world.sky.move(dt, this.left, this.long, up.length > 0) || 0;
    for (const f of up) { b.warn.hit(f); f.seen ??= (b.g.sound.alert(true), performance.now() - (this.cry ?? -1e5) > 7000 && (this.cry = performance.now(), this.tell(V(clamp(f.p.x * .3, -4, 4), 4.1, -9), 'טיל!', '#ff5a43', .9, true)), 1); if ((f.tr = (f.tr || 0) - dt) < 0) { f.tr = .03; B.puff(V(f.p.x, f.p.y, f.p.z - 2), { c: [.3, .29, .29], s: .8, to: 3.4, life: 1.9, v: V(rnd(-.3, .3), rnd(-.2, .4), 0), a: .85, drag: .6 }); } B.glow(V(f.p.x, f.p.y, f.p.z + .4), 3, [3.2, 1.3, .35]); }
    if (Math.random() < dt * (3 + k * 60)) B.puff(V(rnd(-9, 9), rnd(-3, 7), -4), { add: .3, c: [1, 1.03, 1.06], s: rnd(2, 4), to: rnd(7, 11), life: .7, v: V(0, 0, -26), a: .09 }); /* our own engine smokes when things are bad */ if (b.health < 50 && Math.random() < dt * 16) B.puff(V(-7 + rnd(-.3, .3), 1.6, -1), { c: [.12, .115, .11], s: .8, to: 4, life: 1.6, v: V(0, .3, -14), a: b.health < 25 ? .75 : .45, drag: .3 });
  }
  add() { if (this.n && this.n % 4 === 3 && this.share > .12 && !this.b.foes.some((f) => f.head || f.k === 'big')) return this.wing(); return this.one(); }
  /** Three together. The two at the sides follow the first; when it is gone they lose their way for a while. */
  wing() { const b = this.b, g = b.g, f = this.one(); f.head = true; f.stay += 3; for (const e of [-1, 1]) { const w = this.one(); w.lead = f; w.off = V(e * 8.5, -1.2, -7); w.hp = w.max *= .6; w.wait = f.wait + .5; w.p.copy(f.p).add(w.off); w.stay = f.stay; } this.next += 6; if (!this.trio) { this.trio = 1; g.after(2.5, () => b.on && this.tell(V(0, 3.4, -9), 'שלושה ביחד! קודם את המוביל', '#ffe14a', .72)); } }
  one() { const b = this.b, slot = this.seat(S3), s = Math.sign(slot[0]) || pick([-1, 1]), f = b.add('plane', { slot, u: V(-s * 12, -8, 30), v: 6, now: 5, wait: rnd(1, 2), fish: rnd(3.2, 7), stay: rnd(13, 17) }); /* out of the side it will fight on, across from the other side, from high up, or up from under the clouds */ const how = Math.random(), e = how < .35 ? s : how < .65 ? -s : 0; f.p.set(e ? slot[0] + e * rnd(50, 90) : rnd(-22, 22), e ? rnd(8, 40) : how < .84 ? rnd(46, 60) : rnd(-48, -34), -210); f.u.set(-Math.sign(f.p.x) * (e ? 12 : 2), f.p.y > 5 ? -8 : 10, 30); return f; }
  heavy() { const b = this.b, g = b.g, s = pick([-1, 1]), f = b.add('big', { snd: 'plane', side: s, slot: [s * 13, 5, -58], u: V(), v: 5, now: 1, wait: 6, fish: 4.5, stay: 24 }); f.p.set(s * 62, -14, -165); g.sound.radio(); g.after(1.2, () => b.on && this.tell(V(s * 2.4, 4.4, -9), 'מפציץ כבד!', '#ffe14a', .85)); if (!this.told) { this.told = 1; g.after(3, () => b.on && this.tell(V(0, 3.5, -9), 'פגז אחד בכנף!', '#ffffff', .7)); } }
  drop() { const f = this.b.add('crate'); f.p.set(rnd(-7, 7), 12, -12); f.back = 2.2; this.b.g.sound.radio(); }
  /** A missile leaves the wing. It winds, and it is slow enough to be shot. */
  fish(f) { const b = this.b; if (b.foes.filter((q) => q.k === 'mis').length >= TWO[b.level] + (b.duo ? 1 : 0)) return false; const t = b.add('mis', { who: f, v: (this.first ? 11 : 14) * b.pace, to: V(rnd(-1.6, 1.6), rnd(.2, 1.6), -3), from: f.p.clone(), t: 0 }); this.first = false; t.p.copy(f.p); t.len = t.from.distanceTo(t.to); b.blast.muzzle(f.p, V(0, 0, 1), 5); b.g.sound.whistle?.(f.p, t.len / t.v); return true; }
  /** Pulls a plane towards a place, and leans it into the turn. */
  steer(f, x, y, z, k, a, dt, heavy = 1) {
    const u = f.u, p = f.p, was = u.x; u.x += clamp(clamp((x - p.x) * .6, -k, k) - u.x, -a * dt, a * dt); u.y += clamp(clamp((y - p.y) * .6, -k * .7, k * .7) - u.y, -a * dt, a * dt); u.z += clamp(clamp((z - p.z) * .55, -k, k * 1.7) - u.z, -a * 1.6 * dt, a * 1.6 * dt); p.addScaledVector(u, dt); f.lean = damp(f.lean || 0, dt ? clamp(-(u.x - was) / dt * .06, -1.1, 1.1) * heavy : 0, 3.5, dt); f.m.rotation.set(-Math.atan2(u.y, 45 + u.z * .5), Math.atan2(u.x, 45 + u.z * .5), f.lean + Math.sin(f.age * 2.1 + f.s) * .04 * heavy);
  }
  move(f, dt, near) {
    const b = this.b, g = b.g, m = f.m, p = f.p, B = b.blast, W = b.pace, far = p.length(); f.age += dt; f.wait -= dt; f.fish -= dt; const blind = g.world.sky.inside(this.left, this.long) > .5;
    if (f.k === 'plane') {
      const [x, y, z] = f.slot; if (near && !f.out) f.out = 2; if (f.age > f.stay && !f.out) { f.out = 1; f.over = rnd(-6, 6); g.sound.zip?.(p, V(f.over, 9, 0)); } if (f.out === 1) this.steer(f, f.over, 10.5, 60, 24 * W, 20, dt); else if (f.out) this.steer(f, x * 7, 40, -260, 26, 16, dt); else if (f.lead && b.foes.includes(f.lead) && !f.lead.out) this.steer(f, f.lead.p.x + f.off.x, f.lead.p.y + f.off.y, f.lead.p.z + f.off.z, 24 * W, 20 * W, dt); else if (f.lead) { f.lead = null; f.lost = 2.6; f.wait = Math.max(f.wait, rnd(3, 4)); f.fish = Math.max(f.fish, 5); this.steer(f, x * 2, y, z, 20, 15, dt); } else if ((f.lost = (f.lost || 0) - dt) > 0) this.steer(f, p.x + Math.sign(f.off.x) * 26, p.y + 10, p.z - 6, 22, 26, dt); else this.steer(f, x + Math.sin(f.age * .8 + f.s) * 11, y + Math.sin(f.age * .63 + f.s * 2) * 5, z + Math.sin(f.age * .41 + f.s) * 9, 20 * W, 15 * W, dt); if (p.z > 12 || f.out === 2 && far > 190) return b.drop(f);
      m.updateMatrixWorld(); if (f.out !== 2 && !blind && far < 105 && p.z < -22 && f.wait < 0) { f.wait = rnd(2, 3.1); f.n = 4; } if (f.n > 0 && (f.gap = (f.gap || 0) - dt) < 0) { f.gap = .11; f.n--; b.strafe(m.localToWorld(V(f.n % 2 ? 1.9 : -1.9, -.2, 2)), .52, f); } if (!f.out && !blind && far < 85 && f.fish < 0) f.fish = this.fish(f) ? rnd(11, 15) : 2;
    } else if (f.k === 'big') {
      const [x, y, z] = f.slot, away = f.age > f.stay || near; this.steer(f, away ? x * 5 : x + Math.sin(f.age * .3) * 6, away ? 25 : y + Math.sin(f.age * .4) * 2, away ? -260 : z, 15, 7, dt, .35); if (away && far > 190) return b.drop(f); m.updateMatrixWorld(); if (!away && !blind && far < 110) { if (f.wait < 0) { f.wait = rnd(5, 6.4); b.lob(m.localToWorld(V(0, -1.4, 10)), 28, 7, 'big', f); } if ((f.gun = (f.gun || 2) - dt) < 0) { f.gun = rnd(1.7, 2.6); f.n = 4; } if (f.n > 0 && (f.gap = (f.gap || 0) - dt) < 0) { f.gap = .14; f.n--; b.strafe(m.localToWorld(V(0, f.n % 2 ? 1.6 : -1.4, f.n % 2 ? 1.4 : 9)), .6, f); } if (f.fish < 0) f.fish = this.fish(f) ? 12 : 2; }
    } else if (f.k === 'mis') {
      f.t += f.v * dt / f.len; f.v = Math.min(f.v + dt * 3, 22 * W); const k = Math.min(1, f.t), w = Math.min(1, k * 4) * (1 - k), old = (f.old ||= V()).copy(p); p.lerpVectors(f.from, f.to, k); p.x += Math.sin(f.age * 3.3 + f.s) * 8 * w; p.y += Math.cos(f.age * 2.7 + f.s) * 5 * w; if (dt > 0) m.rotation.set(-Math.atan2(p.y - old.y, Math.hypot(p.x - old.x, p.z - old.z)), Math.atan2(p.x - old.x, p.z - old.z), f.age * 3); m.scale.setScalar(1.5);
      if (k >= 1) { b.drop(f); const q = V(p.x, p.y, -4.5); B.boom(q, .7, 'air'); g.sound.blow(q, 'shell'); b.hurt(9, 1, f.who); b.place.shake(1); return; }
    } else if (f.k === 'crate') { f.age -= dt; f.wait += dt; p.z -= f.back * dt; if (p.y < -16) return b.drop(f); return b.move(f, dt); } else { f.age -= dt; f.wait += dt; return b.move(f, dt); }
    m.position.copy(p); f.c.copy(p); if (f.hp < f.max * .5 && f.k !== 'mis' && Math.random() < dt * 14) B.puff(f.k === 'big' ? m.localToWorld(V(9, .4, 0)) : p, { c: [.13, .125, .12], s: .8, to: 3.8, life: 1.6, v: V(0, .6, 0), a: .6, drag: .5 }); m.lod(far > 95);
  }
  /** What was hit falls away behind and below. */
  leave(f, dt) { const p = f.m.position; p.z -= Math.min(34, 4 + f.t * 11) * dt; return p.z < -330 || f.t > 9; }
}

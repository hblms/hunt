// The flight along the river, in the open door of a helicopter: jeeps and tanks on the road, boats on the water, helicopters around us, missiles from the hills, a rescue, and the base at the end.
// Here the world does not come from behind: it passes sideways, from right to left.
import * as THREE from 'three';
import { Ride } from './ride.js'; import { H, SEA } from './real/place.js'; import { way } from './real/road.js'; import { BASE, DECK } from './real/bell.js'; import { bank, river, track, wide } from './real/river.js';
const rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp, pick = (a) => a[Math.floor(Math.random() * a.length)], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// where they settle: metres to the side. Left and right take turns (see seat)
const ROAD = [[-15, 1.3], [17, -1.2], [-31, -1.2], [33, 1.3], [2, 0], [-46, 1], [47, -1]], WATER = [[-12, 1], [14, 8], [-30, 8], [32, 1]], SKY = [[-16, -1, -35], [18, 2, -39], [-29, 5, -46], [31, -3, -42], [2, 7, -50]], EV = [[7.4, 4.8], [5.6, 3.1], [5, 2.6]], TWO = [1, 2, 3], HIGH = 11.5, LOWER = 8, STAY = 21;

export class Chopper extends Ride {
  constructor(beach) { super(beach); this.bell = true; this.end0 = 40; this.long = this.left = BASE - this.end0; this.top = this.fast = 20; this.crate = this.long * .76; this.lz = [.55]; this.boss = [.33]; this.rests = [.74, .42]; this.close = 170; this.sam = 9; this.dump = 7; way.alt = HIGH; this.first = true; }
  get place() { return this.b.g.world.bell; }
  every() { const [a, z] = EV[this.b.level]; return (a + (z - a) * this.share) * (this.stay ? .62 : 1); }
  who() {
    const k = this.share, b = this.b, has = (q) => b.foes.filter((f) => f.k === q).length, two = b.duo ? 3 : 2; if (this.n < 2) return this.n ? 'pt' : 'jeep'; if (!this.list.length) this.list = k < .25 ? ['heli', 'jeep', 'pt', 'jeep'] : k < .6 ? ['tank', 'pt', 'heli', 'jeep', 'plane', 'pt', 'jeep'] : ['jeep', 'heli', 'tank', 'pt', 'jeep', 'heli', 'plane', 'jeep'];
    const q = this.list.shift(); return (q === 'heli' && has('heli') >= two) || (q === 'plane' && has('plane') >= 2) || (q === 'tank' && has('tank') >= two) || (q === 'pt' && has('pt') >= 2) ? 'jeep' : q;
  }
  update(dt) {
    const b = this.b, g = b.g; if (this.stay) this.hover(dt); else if (this.lz.length && !this.lull && this.left < this.long * this.lz[0]) { this.lz.shift(); this.stay = .001; this.tell(V(0, 3.6, -9), 'יורדים לחלץ כוח שלנו!', '#8fe14f', .85); g.sound.radio(); g.after(1.8, () => b.on && this.tell(V(0, 2.9, -9), 'מגינים עליהם עד שכולם בפנים', '#ffffff', .66)); }
    if (this.boss.length && !this.lull && !this.stay && this.left < this.long * this.boss[0]) { this.boss.shift(); this.gunship(); }
    if (this.left > this.close && !this.lull) { if ((this.sam -= dt) < 0) this.sam = this.share > .16 && this.missile() ? rnd(12, 18) / b.pace : 2; if (!this.stay && (this.dump -= dt) < 0) { this.dump = rnd(15, 21); this.barrels(); } }
    this.top = this.stay ? (this.stay > STAY ? Math.min(this.fast, this.top + dt * 7) : Math.max(0, this.top - dt * 6)) : this.fast; super.update(dt);
  }
  /** It stays over one place while people of ours climb in on the other side. */
  hover(dt) { const b = this.b, g = b.g, was = this.stay; this.stay += dt; if (was < STAY && this.stay >= STAY) { const pts = 1000; g.score += pts; b.guns[0].score += pts; b.health = Math.min(100, b.health + [15, 10, 8][b.level]); b.dirty = true; this.tell(V(0, 3.4, -9), 'כולם בפנים! +1,000', '#8fe14f', .9); g.sound.good(); } if (this.stay > STAY + 3) this.stay = 0; else if (this.stay < STAY) this.next = Math.min(this.next, 2.6); }
  /** The world moves by. Also on the device that only watches. */
  roll(dt) {
    const b = this.b, B = b.blast, g = b.g, watch = g.net?.guest, was = way.alt; if (watch) way.alt = damp(way.alt, this.slide ?? way.alt, 6, dt); else { /* a game that was saved in the middle goes on over the same place */ const at = this.long - this.left; if (Math.abs(way.run - at) > .5) way.run = at; const end = DECK + 1.09, goal = this.left < 150 ? end + (HIGH - end) * THREE.MathUtils.smoothstep(this.left, -this.end0, 150) : this.stay && this.stay < STAY ? LOWER + Math.sin(this.t * .8) * .25 : HIGH + Math.sin(this.t * .23) * 1.7; way.alt = damp(way.alt, goal, this.left < 150 ? 4 : .8, dt); this.slide = way.alt; }
    const up = way.alt - was; B.drift = 0; B.side = this.v; B.rise = -up; const wash = clamp((13 - way.alt) / 5, 0, 1) * clamp(1.15 - this.v / 24, 0, 1); this.place.move(dt, this.left, this.long, wash); if (up) for (const f of b.falls) f.m.position.y -= up; for (const q of b.boils || []) q.p.x -= this.v * dt; { const W = this.place.wake?.value; let n = 0; if (W) { for (const f of b.foes) if (f.k === 'pt' && n < 3) { const d = Math.sin(f.m.rotation.y) < 0 ? -1 : 1; W[n++].set(f.p.x + d * 5, f.p.z, d, clamp((f.now || 0) / 3, 0, 1)); } for (; n < 3; n++) W[n].w = 0; } }
    for (const f of b.foes) if (f.k === 'mis') { b.warn.hit(f); f.seen ??= (g.sound.alert(true), performance.now() - (this.cry ?? -1e5) > 7000 && (this.cry = performance.now(), this.tell(V(clamp(f.p.x * .2, -4, 4), 4, -9), 'טיל!', '#ff5a43', .9, true)), 1); if ((f.tr = (f.tr || 0) - dt) < 0) { f.tr = .03; B.puff(f.p, { c: [.42, .41, .4], s: .5, to: 2.7, life: 1.9, v: V(rnd(-.3, .3), rnd(-.2, .4), 0), a: .8, drag: .6 }); } B.glow(f.p, 2.4, [3.2, 1.3, .35]); }
    if (wash > .35 && !this.place.camp.visible && Math.random() < dt * 40 * wash) { const a = rnd(-1.3, 1.3), r = rnd(5, 15), x = Math.sin(a) * r, z = -Math.cos(a) * r, wet = bank(x + way.run, -z) < 0; B.puff(V(x, (wet ? SEA : H(x, z)) + .3, z), { c: wet ? [.86, .9, .88] : [.4, .36, .24], s: .5, to: rnd(2, 3.4), life: rnd(.7, 1.2), v: V(Math.sin(a) * 8, rnd(.2, .9), -Math.cos(a) * 8), a: wet ? .28 : .22, drag: 1.2 }); }
    /* green smoke shows where our people are */ if (this.v < 9 && this.left > 300 && Math.random() < dt * 22) B.puff(V(-7 - (this.top || 0) * .4, H(-7, -5) + .3, -5), { c: [.16, .62, .2], s: .5, to: rnd(3, 5), life: rnd(1.6, 2.6), v: V(rnd(-2.5, -.6), rnd(.8, 2), rnd(-3, -1)), a: .6, drag: .5 });
    if (b.health < 50 && Math.random() < dt * 14) B.puff(V(-4 + rnd(-.4, .4), 3.1, -.6), { c: [.12, .115, .11], s: .7, to: 3.4, life: 1.5, v: V(-6, .5, -2), a: b.health < 25 ? .7 : .42, drag: .3 });
  }
  add(k) {
    const b = this.b, pace = b.pace; if (k === 'jeep' || k === 'pt' || k === 'tank') {
      const slot = this.seat(k === 'pt' ? WATER : ROAD), s = this.stay ? pick([-1, 1]) : Math.sign(slot[0]) || pick([-1, 1]), f = b.add(k, { slot, snd: k === 'pt' ? 'boat' : k, lane: slot[1], d: 0, now: 5, yaw: Math.PI / 2, wait: rnd(.8, 1.8), fish: rnd(7, 11), up: k === 'pt' ? 1.6 : undefined }); if (f.up === undefined) f.up = k === 'jeep' ? .9 : 1.2; f.p.x = s * (k === 'tank' ? 118 : 135); this.put(f); f.enter = s;
    } else if (k === 'heli') { const slot = this.seat(SKY), s = Math.random() < .3 ? 0 : Math.sign(slot[0]) || 1, f = b.add('heli', { slot, u: V(-s * 14, 0, s ? 0 : 16), wait: rnd(2, 3), fish: rnd(7, 11) }); /* from the front, from behind us, or over the hills */ f.p.set(s ? s * 125 : rnd(-30, 30), s ? rnd(2, 12) : 42, s ? rnd(-85, -55) : -195); }
    else { const s = this.wing2 = -(this.wing2 || pick([-1, 1])), x = s * rnd(25, 60), f = b.add('plane', { from: V(x, rnd(24, 30), -180), to: V(-s * rnd(2, 9), 13, 0), v: 26 * pace }); f.p.copy(f.from); }
  }
  /** On the road, or on the river, at this place of the valley. */
  put(f) { const X = f.p.x + way.run; f.p.z = f.k === 'pt' ? -(river(X) + clamp(f.lane, 2.5 - wide(X), wide(X) - 2.5)) : -(track(X) + f.lane); f.p.y = f.k === 'pt' ? SEA + .22 + Math.sin(f.age * 2.3 + f.s) * .07 : H(f.p.x, f.p.z); }
  /** A helicopter that is made for this: it takes a lot, and it fires missiles. */
  gunship() { const b = this.b, g = b.g, s = pick([-1, 1]), f = b.add('heli', { boss: true, slot: [s * 13, 1, -34], u: V(-s * 12, 0, 0), wait: 4, fish: 5.5, r: 3 }); f.hp = f.max *= 2.4; f.p.set(s * 110, 14, -80); g.sound.radio(); g.after(1, () => b.on && this.tell(V(s * 2.4, 4.1, -9), 'מסוק קרב משוריין!', '#ffe14a', .85)); g.after(2.8, () => b.on && this.tell(V(0, 3.3, -9), 'עליו יורים טילים!', '#ffffff', .7)); }
  drop() { const f = this.b.add('crate'); f.p.set(rnd(9, 15), 15, -rnd(17, 23)); f.back = 2.1; this.b.g.sound.radio(); }
  shed() { return true; }
  /** Everybody looks down from here, so the words hang lower. */
  tell(p, ...a) { super.tell(V(p.x, p.y - 1.5, p.z), ...a); }
  /** Fuel by the side of the road. A burst into it takes along whoever drives past. */
  barrels() { const b = this.b, L = 132; for (let i = 0; i < 3; i++) { const f = b.add('drum', { lane: 4.4 + (i % 2) * 1.5, r: 1.7, age: i }); f.m.scale.setScalar(1.9); f.p.set(L + i * 1.7, 0, 0); this.put(f); f.p.y += .8; f.yaw = rnd(0, 6); } if (!this.told) { this.told = 1; b.g.after(3.4, () => b.on && this.tell(V(0, 3.3, -9), 'חביות דלק ליד הדרך!', '#ffe14a', .8)); b.g.after(4.7, () => b.on && this.tell(V(0, 2.6, -9), 'יורים בהן כשהאויב לידן', '#ffffff', .62)); } }
  /** A missile from the hills, or from a helicopter. It climbs first, and then it comes. */
  missile(from, who) {
    const b = this.b; if (b.foes.filter((q) => q.k === 'mis').length >= TWO[b.level] + (b.duo ? 1 : 0)) return false; const free = !from; if (free) { const x = (this.hill = -(this.hill || pick([-1, 1]))) * rnd(12, 48), z = -rnd(78, 112); from = V(x, H(x, z) + 1.5, z); for (let i = 0; i < 9; i++) b.blast.puff(V(x + rnd(-2, 2), from.y, z + rnd(-1, 2)), { c: [.62, .6, .56], s: 1.4, to: rnd(5, 8), life: rnd(1.4, 2.4), v: V(rnd(-4, 4), rnd(.5, 2), rnd(-1, 3)), a: .6, drag: 1 }); }
    const t = b.add('mis', { who, from: from.clone(), to: V(rnd(-1.6, 1.6), rnd(-.4, 1.2), -3), v: (this.first ? 13 : 17) * b.pace, t: 0, arc: free ? rnd(9, 15) : 2 }); this.first = false; t.p.copy(from); t.len = t.from.distanceTo(t.to); b.blast.muzzle(from, V(0, 1, 0), 6); b.g.sound.whistle(from, t.len / t.v); return true;
  }
  /** What a boat throws up on both sides. */
  spray(f) { const e = pick([-1, 1]), w = rnd(-6, 5); this.b.blast.puff(V(f.p.x + w, SEA + .3, f.p.z + e * 1.6), { c: [.84, .88, .84], s: .5, to: rnd(1.8, 3), life: rnd(.5, 1), v: V(-1, rnd(1, 2.6), e * rnd(2, 5)), a: .5, g: 5, drag: .8 }); }
  move(f, dt, near) {
    const b = this.b, g = b.g, m = f.m, p = f.p, B = b.blast; near = near && !this.stay;
    if (f.k === 'drum') { f.age += dt; p.x -= this.v * dt; this.put(f); p.y += .82; m.position.copy(p); m.rotation.set(0, f.yaw, Math.PI / 2); f.c.copy(p); m.lod(true); if (p.x < -135) b.drop(f); return; }
    if (f.k === 'crate') { p.x -= f.back * dt; return b.move(f, dt); } if (f.k === 'plane' || f.k === 'shell') return b.move(f, dt);
    f.age += dt; f.wait -= dt; f.fish -= dt; const far = p.length();
    if (f.k === 'mis') {
      f.t += f.v * dt / f.len; f.v = Math.min(f.v + dt * 4, 26 * b.pace); const k = Math.min(1, f.t), w = Math.min(1, k * 4) * (1 - k), old = (f.old ||= V()).copy(p); p.lerpVectors(f.from, f.to, k); p.x += Math.sin(f.age * 3.1 + f.s) * 7 * w; p.y += Math.cos(f.age * 2.6 + f.s) * 3 * w + Math.sin(Math.min(1, k * 1.15) * Math.PI) * f.arc * (1 - k * .5); if (dt > 0) m.rotation.set(-Math.atan2(p.y - old.y, Math.hypot(p.x - old.x, p.z - old.z)), Math.atan2(p.x - old.x, p.z - old.z), f.age * 3); m.scale.setScalar(1.5); m.position.copy(p); f.c.copy(p); m.lod(far > 60);
      if (k >= 1) { b.drop(f); const q = V(p.x, p.y, -4.5); B.boom(q, .7, 'air'); g.sound.blow(q, 'shell'); b.hurt(9, 1, f.who); b.place.shake(1); } return;
    }
    if (f.k === 'heli') {
      const [x, y, z] = f.slot, u = f.u, W = b.pace, cap = f.boss ? 13 : 17, a = f.boss ? 9 : 12, tx = near ? x * 6 : x + Math.sin(f.age * .5 + f.s) * (f.boss ? 20 : 11), ty = near ? 34 : y + Math.sin(f.age * .63 + f.s * 2) * 3.4, tz = near ? -190 : z + Math.sin(f.age * .37 + f.s) * 7, ux = u.x, uz = u.z, far1 = p.distanceTo(V(tx, ty, tz)) > 45 ? 2 : 1; for (const [c, t, k] of [['x', tx, cap], ['y', ty, cap * .55], ['z', tz, cap]]) u[c] += clamp(clamp((t - p[c]) * .7, -k * far1, k * far1) * W - u[c], -a * dt, a * dt); p.addScaledVector(u, dt); { const y0 = H(p.x, p.z) + 5; if (p.y < y0) { p.y = damp(p.y, y0, 4, dt); u.y = Math.max(u.y, 1); } }
      const face = Math.atan2(-p.x, -p.z), want = near || !f.boss && far > 90 ? Math.atan2(u.x, u.z) : face; f.yaw = (f.yaw ?? want) + clamp(turnTo(f.yaw ?? want, want) * 3, -2.2, 2.2) * dt; const ax = dt ? (u.x - ux) / dt : 0, az = dt ? (u.z - uz) / dt : 0, c = Math.cos(f.yaw), s = Math.sin(f.yaw); f.tip = damp(f.tip || 0, clamp((ax * s + az * c) * .03 + (u.x * s + u.z * c) * .012, -.35, .35), 3, dt); f.lean = damp(f.lean || 0, clamp(-(ax * c - az * s) * .03 - (u.x * c - u.z * s) * .014, -.5, .5), 3, dt); m.rotation.set(.05 + f.tip, f.yaw, f.lean); m.updateMatrixWorld();
      if (!near && far < 100) { if (f.wait < 0) { f.wait = f.boss ? rnd(1.7, 2.4) : rnd(2.6, 3.8); f.n = f.boss ? 5 : 3; } if (f.n > 0 && (f.gap = (f.gap || 0) - dt) < 0) { f.gap = .12; f.n--; b.strafe(m.localToWorld(V(f.n % 2 ? 1.2 : -1.2, -.6, 2.4)), f.boss ? .7 : .75, f); } if (f.fish < 0) { if (f.boss) f.fish = this.missile(m.localToWorld(V(pick([-1.6, 1.6]), -.5, 1.5)), f) ? 7.5 : 2; else { f.fish = rnd(8, 11); b.lob(m.localToWorld(V(pick([-1.6, 1.6]), -.5, 1.5)), 22, 6, 'heli', f); } } } if (near && far > 180) return b.drop(f);
    } else {
      const tank = f.k === 'tank', boat = f.k === 'pt', [side] = f.slot, still = this.v < 8, want = near ? -190 : side + Math.sin(f.age * .6 + f.s) * 4, slow = tank && !still, v = slow ? 7.5 - this.v : clamp((want - p.x) * .5, -(near ? this.v : tank ? 8 : 15), (Math.abs(p.x) > 80 ? 26 : tank ? 8 : 13) * b.pace); f.d = damp(f.d, v, tank ? 1.6 : 2.4, dt); const zx = p.z, on = this.v + f.d; p.x += f.d * dt; if (!tank) f.lane = f.slot[1] + Math.sin(f.age * .9 + f.s) * (boat ? 2.4 : .5); this.put(f);
      for (const q of b.falls) if (!boat && q.wreck && Math.abs(q.m.position.x - p.x) < 9) { f.dodge = 1; break; } f.dodge = Math.max(0, (f.dodge || 0) - dt * .8); if (f.dodge > 0) { f.aside = damp(f.aside || 0, 3.4, 4, dt); } else f.aside = damp(f.aside || 0, 0, 2, dt); if (f.aside > .02) { p.z += f.aside; p.y = H(p.x, p.z); }
      const dz = dt ? (p.z - zx) / dt : 0, dir = Math.abs(on) < 1 ? f.yaw : Math.atan2(on, dz * .7), old = f.yaw; f.yaw += clamp(turnTo(f.yaw, dir) * 4, -2.4, 2.4) * dt; const bend = dt ? (f.yaw - old) / dt : 0; f.now = clamp(Math.abs(on) / 4, 0, 5);
      if (boat) { m.rotation.set(-.07 * clamp(on / 12, 0, 1) + Math.sin(f.age * 3.1 + f.s) * .02, f.yaw, Math.sin(f.age * 2.3 + f.s) * .03 - bend * .2); if (Math.random() < dt * 34 * clamp(on / 14, .1, 1)) this.spray(f); }
      else { const s = Math.sin(f.yaw), L = tank ? 1.9 : 1.2; m.rotation.set(Math.atan((H(p.x - s * L, p.z) - H(p.x + s * L, p.z)) / (2 * L)) + Math.sin(f.age * 9 + f.s) * (tank ? .005 : .014), f.yaw, Math.sin(f.age * 6.3 + f.s) * .018 + bend * .08); if (Math.abs(on) > 3 && Math.random() < dt * 22) B.puff(V(p.x - (on > 0 ? 1.9 : -1.9), p.y + .3, p.z + rnd(-.9, .9)), { c: [.44, .3, .18], s: .7, to: rnd(3, 4.8), life: rnd(1, 1.7), v: V(rnd(-1, 1), rnd(.4, 1.1), rnd(-.6, .6)), a: .4, drag: 1.2 }); }
      m.updateMatrixWorld(); if (tank) { const w = Math.atan2(-p.x, -p.z) - f.yaw; m.top.rotation.y += clamp(turnTo(m.top.rotation.y, w) * 3, -1, 1) * dt; if (!near && Math.abs(p.x) < 72 && f.wait < 0 && Math.abs(turnTo(m.top.rotation.y, w)) < .2) { f.wait = rnd(3.8, 5); const mz = m.mz || [2.2, 5.3]; b.lob(V(p.x, p.y + mz[0], p.z).addScaledVector(b.toMe(p), mz[1]), 25, 8, 'snow', f); f.back = 1; } if (f.back > 0) { f.back -= dt * 1.6; m.top.position.z = (m.top.z0 ?? .1) - Math.max(0, f.back) ** 2 * .28; } }
      else { if (!near && Math.abs(p.x) < 66 && f.wait < 0) { f.wait = rnd(2.1, 3.2); f.n = 3; } if (f.n > 0 && (f.gap = (f.gap || 0) - dt) < 0) { f.gap = .13; f.n--; b.strafe(boat ? m.localToWorld(V(0, 3.1, 3)) : V(p.x, p.y + 1.95, p.z).addScaledVector(b.toMe(p), 1), .78, f); } }
      if (Math.abs(p.x) > 165 || tank && p.x < -125 && f.age > 5) return b.drop(f); if (!boat) B.shade(p.x, p.z, tank ? 7.4 : 5, tank ? 5 : 3.2, 0, .5);
    }
    m.position.copy(p); f.c.copy(p); f.c.y += f.up; if (f.hp < f.max * .5 && Math.random() < dt * (f.k === 'heli' ? 14 : 6)) B.puff(f.c, { c: [.13, .125, .12], s: .7, to: 3.2, life: 1.5, v: V(-3, 1.5, 0), a: .6, drag: .5 }); m.lod(far > 58);
  }
  /** What was hit stays where it is, and the flight goes on. */
  leave(f, dt) { const p = f.m.position, air = ['heli', 'plane', 'part'].includes(f.k); f.gs = (f.gs ?? (f.wreck || f.sea || air ? this.v * .85 : 0)) * Math.exp(-dt * (air ? .35 : 1.6)); const s = (this.v - f.gs) * dt; p.x -= s; if (f.goal) f.goal.copy(p); return p.x < -190; }
}

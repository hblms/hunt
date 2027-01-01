// The armoured train through the desert: rail cars behind us on the same track, jeeps in the sand on both sides, aircraft, a tunnel that an enemy train comes out of, and a bridge that can be blown up behind us.
import * as THREE from 'three';
import { Ride } from './ride.js'; import { H } from './real/place.js'; import { bend, slope, way } from './real/road.js'; import { CUTS, LEN, MID, RAIL, TUBE, TWO } from './real/desert.js';
const rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp, pick = (a) => a[Math.floor(Math.random() * a.length)], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const DUST = [.86, .62, .42], J4 = [[-8.5, 22], [12, 24], [-11, 31], [15, 33], [-9, 40], [12.5, 43]], R4 = [[TWO, 18], [0, 22], [TWO, 29], [0, 34], [0, 43]], EV = [[6.8, 4.4], [5.2, 2.9], [4.7, 2.5]], LAST = CUTS[1], STEP = 12.6;

export class Express extends Ride {
  constructor(beach) { super(beach); this.rail = true; this.long = this.left = 2600; this.top = 20; this.end0 = 28; this.crate = this.long * .8; this.boss = [.645]; this.rests = [.755, .4]; this.slide = 0; this.charge = null; this.horn = 0; this.first = true; }
  get place() { return this.b.g.world.rail; }
  every() { const [a, z] = EV[this.b.level]; return (a + (z - a) * this.share) * (this.engine ? 1.5 : 1); }
  get at() { return this.long - this.left; }
  /** Where the next thing is that only rails can cross, behind us or close in front: nothing can drive beside the train there. */
  get shut() { const s = this.at; return [...CUTS.map((c) => c + 8), TUBE + 8].some((c) => c > s - 190 && c < s + 110); }
  /** The sky is closed while the train is under the mountain. */
  get under() { const s = this.at; return s > TUBE - 190 && s < TUBE + 116; }
  get engine() { return this.b.foes.find((f) => f.k === 'loco'); }
  who() {
    const k = this.share, b = this.b, has = (q) => b.foes.filter((f) => f.k === q).length, two = b.duo ? 2 : 1, land = this.shut ? 'trol' : 'jeep'; if (this.n < 2) return this.n ? land : 'trol'; if (!this.list.length) this.list = k < .25 ? ['jeep', 'plane', 'trol', 'jeep'] : k < .6 ? ['jeep', 'heli', 'trol', 'jeep', 'plane', 'trol'] : ['trol', 'jeep', 'plane', 'jeep', 'heli', 'trol', 'jeep'];
    let q = this.list.shift(); if ((q === 'heli' && has('heli') >= two) || (q === 'plane' && has('plane') >= two) || (this.under && (q === 'heli' || q === 'plane'))) q = land; if (q === 'jeep' && this.shut) q = 'trol'; if (q === 'trol' && has('trol') > 3) q = this.shut ? 'plane' : 'jeep'; return this.under && q === 'plane' ? 'trol' : q;
  }
  update(dt) {
    const b = this.b, g = b.g, s = this.at; if (!this.lull && this.boss.length && this.left < this.long * this.boss[0]) { this.boss.shift(); this.enemy(); }
    /* over the last bridge the train goes slowly, and the charges under it can be shot as soon as we are off it */ const on = s > LAST - 70 && s < LAST + 112; this.top = on ? Math.max(12, this.top - dt * 5) : Math.min(20, this.top + dt * 4); if (on && !this.convoy && s > LAST - 40) { this.convoy = true; for (const q of [[0, 30], [TWO, 37], [0, 46], [TWO, 54]].slice(0, 3 + (b.level > 0 ? 1 : 0))) this.add('trol', q); this.tell(V(0, 3.6, -9), 'שיירה מאחורינו!', '#ff5a43', .9); g.sound.alert(false); }
    if (!this.slide && !this.charge && !this.missed && s > LAST + LEN - 6 && s < LAST + 100) this.arm(); if (this.charge && !b.foes.includes(this.charge)) { if (this.charge.hp <= 0) this.collapse(); else this.missed = true; this.charge = null; }
    if (this.chain?.length && (this.chain[0].t -= dt) < 0) { const { f } = this.chain.shift(); if (b.foes.includes(f)) b.kill(f, this.by || b.guns[0]); } super.update(dt);
  }
  /** The enemy's train comes out of the tunnel behind us, on the other track. */
  enemy() { const b = this.b, g = b.g, L = b.add('loco', { snd: 'tank', lane: TWO, d: 0, yaw: 0, wait: 2.5, gap: 21, now: 5 }); L.p.z = -150; this.put(L); let front = L; this.cars = []; const n = b.level > 0 ? 3 : 2; for (let i = 0; i < n; i++) { const w = b.add('wag', { snd: 'tank', lane: TWO, yaw: 0, wait: 3.5 + i * 1.7, front, now: 5 }); w.p.z = L.p.z - STEP * (i + 1); this.put(w); this.cars.push(w); front = w; } g.sound.horn([196, 247, 294], 1.5, .32); this.tell(V(2, 3.8, -9), 'רכבת משוריינת!', '#ff5a43', 1); g.after(1.8, () => b.on && this.tell(V(1.5, 3, -9), 'פגזים על הקטר מפוצצים את כולה', '#ffffff', .68)); }
  /** Red barrels under the middle of the bridge that we have just crossed. */
  arm() { const b = this.b, f = this.charge = b.add('drum', { bomb: LAST + LEN / 2, lane: MID }); f.r = 2.6; f.m.scale.setScalar(3.5); this.tell(V(0, 4.5, -9), 'יורים בחביות על הגשר!', '#ffe14a', 1); b.g.sound.alert(true); }
  collapse() {
    const b = this.b, g = b.g, pts = 2000; this.slide = 1; this.place.blow(1); const z = LAST - way.run, bang = (u) => { const p = V(bend(z + u) + MID + rnd(-3, 3), rnd(-7, -1), z + u); b.blast.boom(p, 1.9, 'air'); g.sound.blow(p, 'ship'); b.place.shake(.6); }; bang(LEN / 2); for (const [t, u] of [[.25, 18], [.5, 44], [.8, 8], [1.1, 54]]) g.after(t, () => bang(u - this.v * t)); g.score += pts; b.guns[0].score += pts; b.dirty = true; g.after(.5, () => this.tell(V(0, 4.9, -9), 'הגשר נפל! +2,000', '#8fe14f', 1)); for (const f of [...b.foes]) if (f.k === 'trol' && f.p.z > z - 4 && f.p.z < z + LEN + 2) b.kill(f, b.guns[0]);
  }
  /** The world moves by. Also on the device that only watches. */
  roll(dt) {
    const b = this.b, B = b.blast, g = b.g, S = this.place; if (!g.net?.guest && Math.abs(way.run - this.at) > .6) way.run = this.at; B.drift = this.v; if (this.slide && !S.fell[1]) S.blow(1); S.move(dt, this.left);
    /* the wheels over the joints of the rails */ const j = Math.floor(way.run / 13); if (j !== this.joint) { this.joint = j; if (this.v > 3) { const t = 2.2 / this.v; for (const [w, k] of [[0, 1], [t, .8], [6.5 / this.v, .55], [6.5 / this.v + t, .45]]) g.sound.joint?.(w, k * (this.in ? 1.6 : 1)); } }
    const s = way.run, was = this.in; this.in = s > TUBE + 6 && s < TUBE + 112; if (s > TUBE - 42 && s < TUBE && !this.horn) { this.horn = 1; g.sound.horn([233, 277, 349], 1.3, .3); } if (this.in && !was) g.sound.thud(V(0, 2, 0)); const bomb = b.foes.find((f) => f.k === 'drum' && f.p.z < -6 && f.m.scale.x > 2); if (bomb) { B.glow(V(bomb.p.x, bomb.p.y + .6, bomb.p.z + 1), 3.4 + Math.sin(performance.now() * .012) * 1.3, [3.2, .7, .2], .9); b.warn.hit(bomb); }
    if ((this.sand = (this.sand || 0) - dt) < 0 && this.v > 4 && !this.in) { this.sand = .09; const e = pick([-1, 1]); B.puff(V(e * rnd(1.5, 2.1), RAIL - .1, -2.4), { c: DUST, s: .3, to: rnd(1.4, 2.6), life: rnd(.7, 1.2), v: V(e * rnd(.4, 1.4), rnd(.3, .9), 3), a: .26, drag: .8 }); }
    if (this.in) for (const f of b.foes) if (['trol', 'loco', 'wag'].includes(f.k) && f.k !== 'wag') for (const e of [-1, 1]) B.glow(V(f.p.x + e * .7, f.p.y + 1.3, f.p.z + (f.k === 'loco' ? 6.2 : 2)), 2, [2, 1.7, 1.2], .8);
  }
  add(k, slot) {
    const b = this.b; if (k === 'trol') { if (!slot) { const free = R4.filter((q) => !(this.engine && q[0]) && !b.foes.some((f) => f.slot === q)); slot = (free.length ? free : R4.slice(0, 1))[0]; } const f = b.add('trol', { snd: 'jeep', slot, lane: slot[0], d: 0, yaw: 0, now: 6, wait: rnd(.8, 1.8) }); f.p.z = -150 - slot[1] * .4; this.put(f); return f; }
    if (k === 'jeep') { const slot = this.seat(J4), side = Math.sign(slot[0]), out = Math.random() < .5, f = b.add('jeep', { slot, lane: out ? side * rnd(26, 32) : slot[0] * 1.15, d: out ? 8 : 0, now: 6, yaw: 0, hop: 0, vy: 0, jump: rnd(2, 5), wait: rnd(.6, 1.6) }); f.p.z = out ? -100 : -160; this.put(f); return f; }
    return super.add(k);
  }
  put(f) { const z = f.p.z, x = bend(z) + f.lane; f.p.set(x, ['trol', 'loco', 'wag'].includes(f.k) ? RAIL : H(x, z), z); }
  /** Barrels of fuel roll off onto the track when a rail car is close enough behind. */
  shed() { const b = this.b, near = b.foes.find((f) => f.k === 'trol' && f.lane < 1 && f.p.z > -44 && f.p.z < -14); if (!near || this.charge || (this.at > LAST - 130 && this.at < LAST + 120)) return false; const f = b.add('drum', { lane: rnd(-.3, .3), v: 0, fall: .75, vy: 0 }); f.p.set(bend(-4) + f.lane, H(0, -4) + .3 + f.fall, -4); b.g.sound.clang(f.p); if (!this.told) { this.told = 1; this.tell(V(0, 3.2, -9), 'חבית דלק!', '#ffe14a', .85); b.g.after(1.1, () => b.on && this.tell(V(0, 2.5, -9), 'יורים בה כשהאויב לידה', '#ffffff', .62)); } return true; }
  /** What drives in the sand stops at the edge of a canyon and at the foot of the mountain. */
  edge(f) { for (const c of [...CUTS, TUBE]) { const z = c + 5 - way.run; if (f.p.z < z + 24 && f.p.z > z - 3) { f.p.z = z - 3; f.stuck = true; return; } } }
  move(f, dt, near) {
    const b = this.b, B = b.blast, m = f.m, p = f.p, t = Math.abs(f.lane - MID) > 6 ? 0 : 1;
    if (f.bomb) { f.age += dt; p.z = f.bomb - way.run; p.x = bend(p.z) + MID; p.y = RAIL + 1.3; m.position.copy(p); m.rotation.set(0, 1.57, 0); f.c.copy(p); if (p.z < -125) b.drop(f); return; }
    if (f.k === 'heli' && (this.under || this.lull)) return super.move(f, dt, true); if (f.k === 'plane' && this.at > TUBE - 30 && this.at < TUBE + 116) return b.drop(f);
    if (f.k === 'jeep') {
      f.age += dt; f.wait -= dt; const [side, gap] = f.slot, far = -p.z, gone = near || f.stuck, want = gone ? 200 : gap + Math.sin(f.age * .7 + f.s) * 4, v = clamp((far - want) * .55, near ? -22 : -6, (far > 85 ? 28 : 16) * b.pace) * Math.min(1, f.age * 1.5); f.d = f.stuck ? -this.v : damp(f.d, v, 3, dt); p.z += f.d * dt; const old = f.lane, to = side + Math.sin(f.age * .9 + f.s) * 1.8 + Math.sin(f.age * 2.2 + f.s * 3) * .6; if (!f.stuck) { f.lane += clamp((to - f.lane) * 1.6, -11, 11) * dt; this.edge(f); } this.put(f);
      if (!f.stuck && (f.jump -= dt) < 0 && !f.hop) { f.jump = rnd(3, 7); f.vy = rnd(2.4, 4.2); } f.vy -= 9.8 * dt; f.hop = Math.max(0, f.hop + f.vy * dt); if (f.air && !f.hop) { for (let i = 0; i < 4; i++) B.dust(V(p.x + rnd(-1, 1), p.y + .1, p.z), 1.1); f.dip = 1; } f.air = f.hop > .02; if (!f.hop) f.vy = Math.max(0, f.vy); f.dip = (f.dip || 0) * Math.exp(-dt * 6); p.y += f.hop;
      const turn = dt ? (f.lane - old) / dt / this.top : 0, e = 1.3, up = (H(p.x, p.z - e) - H(p.x, p.z + e)) / (2 * e), tip = (H(p.x + 1, p.z) - H(p.x - 1, p.z)) / 2; f.yaw = damp(f.yaw, Math.atan(slope(p.z)) + turn * 1.1, 8, dt); f.px = damp(f.px || 0, clamp(up, -.4, .4), 8, dt); f.pz = damp(f.pz || 0, clamp(tip, -.4, .4), 8, dt); m.rotation.set(f.px + (f.air ? clamp(-f.vy * .07, -.3, .25) : f.dip * .1) + Math.sin(f.age * 9 + f.s) * .014, f.yaw, f.pz - turn * .5); f.now = f.stuck ? 0 : 6; B.shade(p.x, p.z, 3.2, 5, f.yaw, .5);
      if (!f.stuck && Math.random() < dt * 26) B.puff(V(p.x + pick([-.7, .7]), p.y + .3, p.z - 1.7), { c: DUST, s: .7, to: rnd(3.4, 5.6), life: rnd(1, 1.7), v: V(rnd(-.8, .8), rnd(.5, 1.3), 6), a: .46, drag: 1.1 }); if (!near && far < 66 && f.wait < 0) { f.wait = rnd(2.1, 3.1); f.n = 3; } this.rattle(f, dt, 1.95, 1, .8);
      m.position.copy(p); f.c.copy(p); f.c.y += f.up; this.smoke(f, dt); m.lod(p.lengthSq() > 2000); if (far > 190) b.drop(f); return;
    }
    if (f.k !== 'trol' && f.k !== 'loco' && f.k !== 'wag') return super.move(f, dt, near);
    f.age += dt; f.wait -= dt; const far = -p.z;
    if (f.k === 'wag' && f.front && b.foes.includes(f.front) && !f.loose) p.z = f.front.p.z - STEP; else { /* whoever lost what pulled it rolls out */ if (f.k === 'wag') f.loose = true; const gone = near || f.loose || (f.k === 'loco' && f.age > 34), want = gone ? 220 : f.k === 'loco' ? f.gap + Math.sin(f.age * .45) * 3.5 : f.slot[1] + Math.sin(f.age * .6 + f.s) * 2, v = f.loose ? -Math.min(15, (f.roll = (f.roll || 0) + dt * 5)) : clamp((far - want) * .5, near ? -22 : -9, (far > 80 ? 27 : 13) * b.pace); f.d = damp(f.d || 0, v, 2.4, dt); p.z += f.d * dt; }
    if (this.slide && p.z < LAST + LEN - way.run && p.z > LAST - way.run) { /* nothing is left to drive on */ b.kill(f, b.guns[0]); return; }
    this.put(f); f.yaw = Math.atan(slope(p.z)); const q = Math.sin(f.age * 9 + f.s) * .006; m.rotation.set(q, f.yaw, Math.sin(f.age * 3.1 + f.s) * .008); p.y += Math.abs(Math.sin(f.age * 10 + f.s)) * .012; f.now = 5; B.shade(p.x, p.z, 3.4, f.k === 'trol' ? 4.6 : 12, f.yaw, .6);
    if (f.k === 'trol') { if (!near && far < 62 && f.wait < 0) { f.wait = rnd(2, 3.1); f.n = 4; } this.rattle(f, dt, 2.1, .9, .7); }
    else if (f.k === 'loco') { if (!near && far < 70 && f.wait < 0) { f.wait = rnd(2.4, 3.4); f.n = 6; } this.rattle(f, dt, 4.2, 3, .55); if (Math.random() < dt * 16) B.puff(V(p.x + pick([-.5, .5]), p.y + 3.8, p.z - 1), { c: [.16, .15, .14], s: .5, to: rnd(2.4, 3.8), life: rnd(1, 1.7), v: V(rnd(-.3, .3), 2.4, -3), a: .5, drag: .6 }); }
    else { const w = Math.atan2(-p.x, -p.z) - f.yaw, e = Math.atan2(Math.sin(w - m.top.rotation.y), Math.cos(w - m.top.rotation.y)); m.top.rotation.y += clamp(e * 3, -.9, .9) * dt; if (!near && !f.loose && far < 78 && f.wait < 0 && Math.abs(e) < .15) { f.wait = rnd(4.6, 6); b.lob(V(p.x, p.y + 3.45, p.z).addScaledVector(b.toMe(p), 5), 21, 7, 'rail', f); f.back = 1; } if (f.back > 0) { f.back -= dt * 1.6; m.top.position.z = (m.top.z0 ?? 0) - Math.max(0, f.back) ** 2 * .28; } }
    m.position.copy(p); f.c.copy(p); f.c.y += f.up; this.smoke(f, dt); m.lod(p.lengthSq() > 2600); void t; if (far > 215) b.drop(f);
  }
  rattle(f, dt, y, out, dmg) { const b = this.b; if (f.n > 0 && (f.gun = (f.gun || 0) - dt) < 0) { f.gun = .13; f.n--; b.strafe(V(f.p.x, f.p.y + y, f.p.z).addScaledVector(b.toMe(f.p), out), dmg, f); } }
  smoke(f, dt) { if (f.hp < f.max * .5 && Math.random() < dt * 7) this.b.blast.puff(f.c, { c: [.13, .125, .12], s: .8, to: 3.4, life: 1.4, v: V(.4, 1.5, 3), a: .6, drag: .5 }); }
  /** When the locomotive goes, one wagon after the other follows it. */
  lost(f, w) { if (f.k !== 'loco' || !this.cars) return; this.by = w; this.chain = this.cars.filter((q) => this.b.foes.includes(q) && !q.loose).map((q, i) => ({ f: q, t: i ? .34 : .4 })); }
}

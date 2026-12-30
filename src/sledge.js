// The flight through the snow: armoured snowmobiles and snow planes behind the sledge, white tanks out of the forest, a storm that hides everything, and an avalanche.
import * as THREE from 'three';
import { Ride } from './ride.js'; import { H } from './real/place.js'; import { LOW, bend, slope } from './real/road.js';
const rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp, pick = (a) => a[Math.floor(Math.random() * a.length)], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const WHITE = [1.3, 1.5, 1.78], S4 = [[-4.2, 15], [4.6, 18], [-7, 25], [6.8, 29], [1.6, 34], [-3.4, 41], [5, 47]], A4 = [[-5.5, 34], [6, 38], [0, 46]], EV = [[7, 4.3], [5.3, 2.8], [4.9, 2.6]], TWO = [2, 3, 4];

export class Sledge extends Ride {
  constructor(beach) { super(beach); this.snow = true; this.long = this.left = 2200; this.top = 17; this.crate = this.long * .74; this.tanks = [.86, .52]; this.slides = [.3]; this.mist = [.61]; this.rests = [.72, .37]; this.slide = -400; this.first = true; }
  get place() { return this.b.g.world.snow; }
  every() { const [a, z] = EV[this.b.level]; return a + (z - a) * this.share; }
  who() {
    const k = this.share, b = this.b, has = (q) => b.foes.filter((f) => f.k === q).length, two = b.duo ? 2 : 1; if (this.slip) return has('plane') ? 'sled' : 'plane'; if (this.n < 2) return 'sled'; if (!this.list.length) this.list = k < .22 ? ['sled', 'plane', 'sled'] : k < .6 ? ['aero', 'sled', 'heli', 'sled', 'plane', 'sled'] : ['sled', 'aero', 'plane', 'sled', 'heli', 'aero', 'sled'];
    const q = this.list.shift(); return (q === 'heli' && has('heli') >= two) || (q === 'plane' && has('plane') >= two) || (q === 'aero' && has('aero') > two) ? 'sled' : q;
  }
  update(dt) {
    const b = this.b, g = b.g; if (this.mist.length && this.left < this.long * this.mist[0]) { this.mist.shift(); this.tell(V(0, 3.4, -9), 'סופת שלג!', '#ffffff', .85); }
    if (!this.lull && this.tanks.length && this.left < this.long * this.tanks[0]) { this.tanks.shift(); this.heavy(); } if (!this.lull && this.slides.length && this.left < this.long * this.slides[0]) { this.slides.shift(); this.slip = .001; this.balls = 1.2; g.sound.alert(true); this.tell(V(0, 3.6, -9), 'מפולת שלגים!', '#ff5a43', .95); g.after(1.7, () => b.on && this.tell(V(0, 2.9, -9), 'יורים בכדורי השלג!', '#ffffff', .7)); }
    if (this.slip) this.fall(dt); super.update(dt);
  }
  /** The avalanche comes up from behind, stays close for a while, and runs out. */
  fall(dt) {
    const b = this.b, g = b.g, t = this.slip += dt, sm = THREE.MathUtils.smoothstep; this.slide = t < 7 ? -300 + 246 * sm(t, 0, 7) : t < 17 ? -54 + Math.sin((t - 7) * 1.1) * 5 : -54 - 290 * ((t - 17) / 8) ** 1.7; const near = clamp(1 - (-this.slide - 50) / 230, 0, 1); b.place.shake(near * .28); if ((this.rum = (this.rum || 0) - dt) < 0) { this.rum = rnd(.5, .9); g.sound.far(V(rnd(-60, 60), 3, this.slide)); if (near > .5 && Math.random() < .5) g.sound.thud(V(rnd(-20, 20), 0, this.slide)); }
    if (t > 5 && t < 16.5 && (this.balls -= dt) < 0 && b.foes.filter((f) => f.k === 'ball').length < TWO[b.level] + (b.duo ? 1 : 0)) { this.balls = rnd(1.1, 1.9) / b.pace; this.ball(); }
    /* whoever is too slow is swallowed */ for (const f of [...b.foes]) if (['sled', 'aero', 'tank', 'drum'].includes(f.k) && f.p.z < this.slide - 1 && this.slide > -150 && t < 17) { for (let i = 0; i < 6; i++) b.blast.puff(V(f.p.x + rnd(-2, 2), f.p.y + rnd(0, 2), f.p.z + 2), { c: WHITE, s: 1.5, to: rnd(4, 7), life: 1.1, v: V(rnd(-3, 3), rnd(2, 5), 6), a: .8, g: 3 }); b.drop(f); } if (t > 25) { this.slip = 0; this.slide = -400; }
  }
  ball() { const s = rnd(.8, 1.35), b = this.b, f = b.add('ball', { r: s * 1.05, size: s, v: rnd(12, 15) * b.pace, lane: rnd(-13, 13), aim: rnd(-1.3, 1.3), hop: rnd(1, 4), vy: 0 }); f.m.scale.setScalar(s); f.p.z = this.slide + 2; f.p.x = bend(f.p.z) + f.lane; f.p.y = LOW + 3; }
  /** The world moves by. Also on the device that only watches. */
  roll(dt) {
    const b = this.b, B = b.blast, S = this.place; B.drift = this.v; S.slide = this.slide; S.move(dt, this.left, this.long); const k = this.v / this.top; for (const f of b.foes) if (f.k === 'ball') { b.warn.hit(f); f.seen ??= (b.g.sound.alert(true), 1); } if ((this.spray = (this.spray || 0) - dt) < 0 && k > .2) { this.spray = .055; for (const e of [-1, 1]) B.puff(V(e * rnd(.85, 1.15), LOW + .12, -2.5), { c: WHITE, s: .22, to: rnd(1, 1.8), life: rnd(.5, .9), v: V(e * rnd(.5, 1.8), rnd(.8, 1.9), 9 * k), a: .42 * k, g: 3.4, drag: .8 }); }
    if (S.k > .3 && Math.random() < dt * 9 * S.k) B.puff(V(rnd(-13, 13), rnd(-.5, 5), rnd(-22, -9)), { c: WHITE, s: rnd(2, 4), to: rnd(7, 10), life: 1.1, v: V(rnd(2, 6), 0, 4), a: .13 });
  }
  add(k) {
    const b = this.b; if (k === 'sled' || k === 'aero') { const slot = this.seat(k === 'sled' ? S4 : A4), side = Math.sign(slot[0]) || pick([-1, 1]), out = Math.random() < .45, f = b.add(k, { snd: k, slot, lane: out ? side * rnd(24, 30) : slot[0] * 1.4, d: out ? 9 : 0, yaw: 0, now: 6, up: k === 'sled' ? .85 : 1.3, wait: rnd(.6, 1.6), fish: rnd(4, 7), hop: 0, vy: 0, jump: rnd(2, 6) }); f.p.z = out ? -105 : -165; this.put(f); } else super.add(k);
  }
  /** A white tank breaks out of the trees. */
  heavy() { const b = this.b, g = b.g, s = pick([-1, 1]), f = b.add('tank', { snd: 'tank', slot: [s * 6.5, 46], lane: s * 30, d: 6, yaw: 0, now: 2.5, wait: 4, stay: 24, hop: 0, vy: 0, jump: 1e9 }); f.hp = f.max *= .8; f.p.z = -92; this.put(f); g.sound.radio(); this.tell(V(s * 3, 3.6, -9), s < 0 ? 'טנק לבן משמאל!' : 'טנק לבן מימין!', '#ffe14a', .85); if (!this.told2) { this.told2 = 1; g.after(1.6, () => b.on && this.tell(V(0, 2.8, -9), 'עליו יורים פגזים!', '#ffffff', .7)); } }
  /** A drum of fuel rolls off the sledge when somebody is close enough behind. */
  shed() { const b = this.b, near = b.foes.find((f) => (f.k === 'sled' || f.k === 'aero') && f.p.z > -48 && f.p.z < -13); if (!near || this.slip) return false; const f = b.add('drum', { lane: (Math.sign(near.slot[0]) || pick([-1, 1])) * rnd(1.5, 2.6), v: 0, fall: .75, vy: 0 }); f.p.set(bend(-4) + f.lane, H(0, -4) + .3 + f.fall, -4); b.g.sound.clang(f.p); if (!this.told) { this.told = 1; this.tell(V(0, 3.2, -9), 'חבית דלק!', '#ffe14a', .85); b.g.after(1.1, () => b.on && this.tell(V(0, 2.5, -9), 'יורים בה כשהאויב לידה', '#ffffff', .62)); } return true; }
  /** White clouds behind whatever drives fast through the snow. */
  plume(f, dt, w, back, k) { if (Math.random() < dt * 30 * k) { const e = pick([-1, 1]), c = Math.cos(f.yaw), s = Math.sin(f.yaw); this.b.blast.puff(V(f.p.x + e * w * c - s * back, f.p.y + .25, f.p.z - e * w * s * -1 - c * back), { c: WHITE, s: .6 * k, to: rnd(2.6, 4.4) * k, life: rnd(.8, 1.4), v: V(e * rnd(.6, 2.4), rnd(1.2, 3), 7), a: .6, g: 1.6, drag: 1 }); } }
  move(f, dt, near) {
    const b = this.b, g = b.g, B = b.blast, m = f.m, p = f.p;
    if (f.k === 'ball') {
      f.age += dt; const far = -p.z; p.z += f.v * dt; f.lane = damp(f.lane, f.aim, far < 34 ? 1.3 : .35, dt); f.vy -= 15 * dt; f.hop += f.vy * dt; const y = LOW + f.size * .92; if (f.hop < 0) { f.hop = 0; if (f.vy < -2) { for (let i = 0; i < 3; i++) B.dust(V(p.x + rnd(-.6, .6), LOW + .2, p.z), .8); if (far < 30) g.sound.thud(p); } f.vy = rnd(3, 6.5); } p.x = bend(p.z) + f.lane; p.y = Math.max(y, H(p.x, p.z) + f.size * .9) + f.hop; m.rotation.x += (f.v + this.v) / f.size * dt * .5; m.rotation.z = Math.sin(f.age * 1.7 + f.s) * .5; if (Math.random() < dt * 20) B.puff(p, { c: WHITE, s: f.size, to: f.size * 2.2, life: .6, v: V(rnd(-1, 1), 1, -2), a: .4, g: 2 }); m.position.copy(p); f.c.copy(p); m.lod(far > 30);
      if (p.z > -3.6) { b.drop(f); this.crumble(V(p.x, p.y, -3.6), f.size * 1.4); g.sound.thud(p); g.sound.clang(p); b.hurt(8, 1, f.who); b.place.shake(1); } return;
    }
    if (f.k !== 'sled' && f.k !== 'aero' && f.k !== 'tank') return super.move(f, dt, near);
    f.age += dt; f.wait -= dt; f.fish -= dt; const heavy = f.k === 'tank', air = f.k === 'aero', [side, gap] = f.slot, far = -p.z, gone = near || (heavy && f.age > f.stay), push = this.slip && this.slide > -170 ? 9 : 0, want = gone ? 200 : gap - Math.min(push, gap - 13) + Math.sin(f.age * .7 + f.s) * 3, v = clamp((far - want) * .55, gone ? this.lull ? -22 : -10 : -5, (far > 85 ? 28 : 16) * b.pace) * Math.min(1, f.age * 1.5); f.d = damp(f.d, v, 3, dt); p.z += f.d * dt;
    let to = side + Math.sin(f.age * (heavy ? .4 : .95) + f.s) * (heavy ? .8 : 2.6) + Math.sin(f.age * 2.3 + f.s * 3) * (heavy ? 0 : .6); for (const q of b.falls) { const z = q.m.position.z - p.z, x = q.m.position.x - bend(q.m.position.z); if (q.wreck && z > -4 && z < 26 && Math.abs(x - to) < 2.8) to = x + (to >= x ? 1 : -1) * 3.2; } const old = f.lane; f.lane += clamp((to - f.lane) * 1.7, heavy ? -7 : -11, heavy ? 7 : 11) * dt;
    /* over the bumps they leave the ground */ if (!heavy && (f.jump -= dt) < 0 && !f.hop) { f.jump = rnd(3, 8); f.vy = rnd(2.6, air ? 3.4 : 4.6); } f.vy -= 9.8 * dt; f.hop = Math.max(0, f.hop + f.vy * dt); if (f.air && !f.hop) { for (let i = 0; i < 4; i++) B.dust(V(p.x + rnd(-1, 1), p.y + .1, p.z), 1.1); f.dip = 1; } f.air = f.hop > .02; if (!f.hop) f.vy = Math.max(0, f.vy); f.dip = (f.dip || 0) * Math.exp(-dt * 6);
    this.put(f); const turn = dt ? (f.lane - old) / dt / this.top : 0; f.yaw = damp(f.yaw, Math.atan(slope(p.z)) + turn * (heavy ? .7 : 1.1), 8, dt); p.y += f.hop + Math.abs(Math.sin(f.age * 12 + f.s)) * (heavy ? .012 : .035); const up = f.air ? clamp(-f.vy * .07, -.3, .25) : f.dip * .1; m.rotation.set(up + Math.sin(f.age * 8 + f.s) * .015, f.yaw, Math.sin(f.age * 5.3 + f.s) * .02 - turn * (heavy ? .1 : .75)); f.now = heavy ? 3 : 6;
    if (!f.air) this.plume(f, dt, heavy ? 1.4 : air ? 1.1 : .5, heavy ? 2.6 : air ? 1.6 : 1, (heavy || air ? 1.25 : 1) * (far < 70 ? 1 : .7));
    if (heavy) { B.shade(p.x, p.z, 5, 7.4, f.yaw, .5); const w = Math.atan2(-p.x, -p.z) - f.yaw; m.top.rotation.y += clamp(Math.atan2(Math.sin(w - m.top.rotation.y), Math.cos(w - m.top.rotation.y)) * 3, -.8, .8) * dt; if (!gone && far < 75 && f.wait < 0) { f.wait = rnd(4.4, 5.6); const mz = m.mz || [2.2, 5.3]; b.lob(V(p.x, p.y + mz[0], p.z).addScaledVector(b.toMe(p), mz[1]), 21, 8, 'snow', f); f.back = 1; } if (f.back > 0) { f.back -= dt * 1.6; m.top.position.z = (m.top.z0 ?? .1) - Math.max(0, f.back) ** 2 * .28; } }
    else { B.shade(p.x, p.z, air ? 3 : 2, air ? 6 : 3.6, f.yaw, .42); if (!gone && far < 64 && f.wait < 0) { f.wait = air ? rnd(2.4, 3.4) : rnd(2, 3); f.n = air ? 5 : 3; } if (f.n > 0 && (f.gap = (f.gap || 0) - dt) < 0) { f.gap = .12; f.n--; b.strafe(V(p.x, p.y + (air ? 2.4 : 1.85), p.z).addScaledVector(b.toMe(p), 1.4), air ? .7 : .75, f); } if (air && !gone && far < 60 && f.fish < 0) { f.fish = rnd(8, 11); b.lob(V(p.x + pick([-1, 1]), p.y + 1.5, p.z + 1), 20, 6, 'heli', f); } }
    if (this.place.k > .15 && !heavy) /* in the storm one sees their lamps first */ for (const e of [-1, 1]) B.glow(V(p.x + e * (air ? .3 : .24), p.y + (air ? 1.2 : .85), p.z + (air ? 2.9 : 1.5)), 1.5 + this.place.k, [1.7, 1.5, 1.1], .75 * this.place.k);
    m.position.copy(p); f.c.copy(p); f.c.y += f.up; if (f.hp < f.max * .5 && Math.random() < dt * 6) B.puff(f.c, { c: [.13, .125, .12], s: .7, to: 3, life: 1.4, v: V(.4, 1.5, 4), a: .6, drag: .5 }); m.lod(p.lengthSq() > 2000); if (far > 190) b.drop(f);
  }
  /** A ball of snow bursts. */
  crumble(p, s = 1) { const B = this.b.blast; for (let i = 0; i < 9; i++) B.puff(V(p.x + rnd(-.5, .5) * s, p.y + rnd(-.4, .4) * s, p.z), { c: WHITE, s: .7 * s, to: rnd(1.8, 3.4) * s, life: rnd(.6, 1.2), v: V(rnd(-4, 4), rnd(.5, 4.5), rnd(-2, 3)), a: .8, g: 3.5, drag: 1.2 }); }
}

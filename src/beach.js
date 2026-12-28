import * as THREE from 'three';
import { Board, SHELL } from './pixel.js';
import { machine } from './army.js';
import { H, SHORE, SEA, SLOTS } from './shore.js';

const rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, pick = (a) => a[Math.floor(Math.random() * a.length)], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const K = { boat: { hp: 24, r: 2.2, up: 1.1, pts: 300 }, jeep: { hp: 5, r: 1.2, up: .9, pts: 150 }, tank: { hp: 40, r: 1.7, up: 1.1, pts: 500 }, plane: { hp: 8, r: 2.2, up: 0, pts: 400 }, heli: { hp: 22, r: 2, up: 0, pts: 600 }, ship: { hp: 140, r: 3.6, up: 3.4, pts: 2500 }, shell: { hp: 1, r: .6, up: 0, pts: 50 }, crate: { hp: 1, r: 1.3, up: 1, pts: 100 } };
const HP = [.75, 1, 1.2], HURT = [.5, 1, 1.4], HELP = [.02, .011, .005], PACE = [.85, 1, 1.12], GAP = [1.3, 1, .9];
export const PIVOT = V(0, 1.17, -.92); const FIRE = ['#ffe14a', '#ff9a2e', '#ff5a2e', '#fff6c8', '#6d6866'], NONE = new THREE.Matrix4().makeScale(0, 0, 0);
const NEWS = { 2: ['מטוסים!', 'ארגז במצנח = פגזים ותיקון'], 3: ['טנקים!', 'צריך פגזים. יורים גם בפגזים שלהם'], 4: ['מסוקים!', 'לא לתת להם לרחף'], 5: ['אוניית מלחמה!', 'כל הכוח עליה'] };

/** The bunker on the beach. The game around it keeps the score, the signs and the turns. */
export class Beach {
  constructor(game) {
    const s = game.scene; this.g = game; this.foes = []; this.falls = []; this.balls = []; this.shots = []; this.queue = []; this.on = false; this.health = 100; this.ammo = 5; this.heat = 0; this.hot = false; this.trigger = false; this.cool = this.big = this.kick = this.flash = this.red = 0; this.side = 0; this.o = V(0, 1.6, 0); this.d = V(0, 0, -1); this.far = 60; this.point = V(0, 1, -60);
    this.dash = new Board(300, 78, .0027, { posts: 0 }); this.dash.position.set(-.8, 1.17, -1.58); this.dash.rotation.set(-.4, .42, 0, 'YXZ'); this.radar = new Board(100, 66, .0043, { posts: 0 }); this.radar.position.set(.76, 1.19, -1.58); this.radar.rotation.set(-.4, -.42, 0, 'YXZ'); s.add(this.dash, this.radar);
    this.streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ fog: false }), 90); this.streaks.frustumCulled = false; const c = new THREE.Color(); for (let i = 0; i < 90; i++) { this.streaks.setMatrixAt(i, NONE); this.streaks.setColorAt(i, c.set('#fff')); } s.add(this.streaks); this.q = Array.from({ length: 90 }, () => ({ left: 0, p: V(), d: V(), v: 0, w: 0 })); this.n = 0; this.tmp = new THREE.Object3D(); this.col = c;
    this.glow = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.2, 2, 1.7), fog: false }); this.alarm = new THREE.Mesh(new THREE.SphereGeometry(.6, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false })); this.alarm.renderOrder = 30; this.alarm.visible = false; s.add(this.alarm); this.visible(false);
  }
  visible(v) { this.dash.visible = this.radar.visible = this.streaks.visible = v; if (!v) this.alarm.visible = false; }
  get level() { return this.g.level; }
  /** Everything gets a little quicker with every wave. */
  get pace() { return PACE[this.level] * Math.min(1.5, 1 + (this.g.round - 1) * .03); }
  clear() { for (const f of [...this.foes, ...this.falls, ...this.balls]) this.g.scene.remove(f.m); this.foes = []; this.falls = []; this.balls = []; this.queue = []; this.on = false; this.trigger = false; this.heat = 0; this.hot = false; this.red = 0; for (const q of this.q) q.left = 0; }
  reset() { this.health = 100; this.ammo = 5; }

  // ---- waves
  plan(n) {
    const Q = [], tanks = Math.floor(n / 3), boats = Math.min(3 + Math.floor((n - 1) / 2), 8); for (let i = 0; i < boats; i++) Q.push({ k: 'boat', load: i < tanks ? ['tank'] : ['jeep', ...(Math.random() < .15 + n * .1 ? ['jeep'] : []), ...(n > 6 && Math.random() < .5 ? ['jeep'] : [])] });
    if (n > 1) for (let i = 0; i < 1 + Math.floor(n / 2.5); i++) Q.push({ k: 'plane' }); if (n > 3) for (let i = 0; i < Math.floor((n - 1) / 3); i++) Q.push({ k: 'heli' }); for (let i = Q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [Q[i], Q[j]] = [Q[j], Q[i]]; }
    const b = Q.findIndex((q) => q.k === 'boat'); if (b > 0) [Q[0], Q[b]] = [Q[b], Q[0]]; if (n % 5 === 0) Q.unshift({ k: 'ship' }); if (n > 1) Q.splice(Math.ceil(Q.length * .4), 0, { k: 'crate' }); if (n > 3) Q.splice(Math.ceil(Q.length * .8), 0, { k: 'crate' }); return Q;
  }
  wave() {
    const g = this.g, n = g.round; this.clear(); if (g.cup) this.reset(); else if (n > 1) { this.ammo = Math.min(9, this.ammo + 2); this.health = Math.min(100, this.health + 15); }
    g.state = 'play'; this.queue = this.plan(n); this.next = 1.6; this.time = 0; this.on = true; g.show(g.big); g.sound.begin(); g.world.hour(n); this.draw();
    const t = NEWS[n] || (n === 1 ? [g.vr ? 'להחזיק את ההדק = אש' : 'להחזיק את העכבר = אש', g.vr ? 'ההדק ביד השנייה = פגז' : 'רווח או לחצן ימני = פגז'] : ['', n % 5 ? 'הם חזרו, ויותר' : 'עוד אוניית מלחמה!']);
    g.say((p) => { p.text(`גל ${n}`, 160, 38, 54, g.cup ? g.team()[1] : '#ffe14a'); p.text(t[0], 160, 87, 26, '#ff7a3a'); p.text(t[1], 160, 123, 24, '#ffffff'); }); g.after(n < 3 ? 4 : 3, () => { if (this.on) g.big.visible = false; });
  }
  done() {
    const g = this.g, bonus = 500 + Math.round(this.health) * 5; this.on = false; this.trigger = false; g.score += bonus; this.draw(); g.show(g.big); g.sound[this.health > 89 ? 'perfect' : 'good'](); g.say((p) => { p.text('הגל נהדף!', 160, 46, 50, '#8fe14f'); p.text(`בונוס ${bonus.toLocaleString('en-US')} נקודות`, 160, 108, 28, '#ffffff'); }); g.after(.3, () => { g.beaverT = 0; g.sound.cheer(g.beaver.position); }); g.after(3.4, () => (g.cup ? g.turnOver() : (g.round++, g.newRound())));
  }
  fall() {
    const g = this.g; this.on = false; this.trigger = false; this.health = 0; this.draw(); for (let i = 0; i < 4; i++) g.after(i * .16, () => { const p = V(rnd(-4, 4), rnd(.3, 2), rnd(-7, -5)); g.fx.burst(p, FIRE, 26, 5, { size: .3, life: 1.2 }); g.sound.boom(p, .7); }); for (const f of this.foes) { if (f.k !== 'ship') g.fx.burst(f.c, ['#ffffff', '#e8e0c4'], 6, 2, { size: .3 }); g.scene.remove(f.m); } this.foes = [];
    if (!g.cup) { g.after(.7, () => g.finale(`הבונקר נפל בגל ${g.round}`)); return; } g.after(.7, () => { g.show(g.big); g.sound.over(); g.say((p) => { p.text('הבונקר נפל!', 160, 40, 42, g.team()[1]); p.text(g.score.toLocaleString('en-US'), 160, 100, 52, '#ffffff', { dir: 'ltr' }); }); }); g.after(4, () => g.turnOver());
  }

  // ---- the machines
  add(k, o = {}) {
    const q = K[k], m = machine(k, this.g.world.foe), hp = q.hp * (q.hp > 1 ? HP[this.level] * (1 + (this.g.round - 1) * .03) : 1), f = { k, m, p: V(), c: V(), hp, max: hp, r: q.r, up: q.up, age: 0, hit: 0, wait: rnd(1, 2), ...o }; this.g.scene.add(m); this.foes.push(f); return f;
  }
  spawn(q) {
    const pace = this.pace;
    if (q.k === 'boat') { const free = SLOTS.filter((x) => !this.foes.some((f) => f.k === 'boat' && f.slot === x)); if (!free.length) return false; const slot = pick(free), f = this.add('boat', { slot, load: [...q.load], v: 9.5 * pace, step: 'in' }); f.p.set(slot * 1.9 + rnd(-8, 8), SEA, -140); f.from = f.p.clone(); }
    else if (q.k === 'plane') { const x = rnd(-60, 60), f = this.add('plane', { from: V(x, rnd(20, 27), -160), to: V(clamp(x * .25, -9, 9), 12.5, 0), v: 24 * pace }); f.p.copy(f.from); this.g.sound.whoosh(f.p); }
    else if (q.k === 'heli') { const s = pick([-1, 1]); this.add('heli', { a: s * 1.15, want: s * rnd(.1, .6), d: 62, h: rnd(8, 11), wait: 3 }).p.set(s * 60, 10, -30); }
    else if (q.k === 'ship') { const s = pick([-1, 1]), f = this.add('ship', { way: s, wait: 5 }); f.p.set(-s * 105, SEA, -104); }
    else { const a = rnd(-.55, .55), d = rnd(17, 24), f = this.add('crate', { s: rnd(0, 6) }); f.p.set(Math.sin(a) * d, 17, -Math.cos(a) * d); this.g.sound.gold(f.p); }
    return true;
  }
  /** A place on the sand that nobody has taken yet. */
  post(x, near, far) { for (let i = 0; i < 14; i++) { const d = rnd(near, far), a = clamp(Math.atan2(x, SHORE) + rnd(-.3, .3), -.75, .75), p = V(Math.sin(a) * d, 0, -Math.cos(a) * d); if (i === 13 || !this.foes.some((f) => f.goal && f.goal.distanceTo(p) < 4)) return p; } }
  land(k, boat) { const x = boat.p.x, f = this.add(k, { v: (k === 'jeep' ? 6.5 : 2.6) * this.pace, goal: k === 'jeep' ? this.post(x, 12, 19) : this.post(x, 20, 27), s: rnd(0, 6), yaw: 0 }); f.p.set(x, H(x, -SHORE), boat.p.z + 5.5); return f; }
  drive(f, dt) {
    const dx = f.goal.x - f.p.x, dz = f.goal.z - f.p.z, l = Math.hypot(dx, dz); let yaw = 0; if (l > .4) { const w = f.k === 'jeep' ? Math.sin(f.age * 2.2 + f.s) * Math.min(.6, l * .05) : 0; yaw = Math.atan2(dx, dz) + w; const v = f.v * Math.min(1, .25 + l * .25) * dt; f.p.x += Math.sin(yaw) * v; f.p.z += Math.cos(yaw) * v; if (Math.random() < dt * 9) this.g.fx.add(V(f.p.x, f.p.y + .2, f.p.z - 1.4), V(rnd(-.5, .5), rnd(.5, 1.2), -1), .3, '#e8d2a4', .6, 1); } else yaw = Math.atan2(-f.p.x, -f.p.z);
    let e = yaw - f.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); f.yaw += e * Math.min(1, dt * 5); const y = H(f.p.x, f.p.z), y2 = H(f.p.x + Math.sin(f.yaw), f.p.z + Math.cos(f.yaw)); f.p.y = y; f.m.rotation.set(-Math.atan(y2 - y), f.yaw, 0, 'YXZ'); return l < .5;
  }
  lob(from, v, dmg) { const f = this.add('shell', { from: from.clone(), to: V(rnd(-1.6, 1.6), .5, -2.5), v: v * this.pace, dmg, t: 0 }); f.p.copy(from); f.len = f.from.distanceTo(f.to); this.g.sound.boom(from, .45); this.g.fx.burst(from, ['#fff6c8', '#ff9a2e', '#d8d8e0'], 9, 3, { size: .3, life: .5, g: 0 }); }
  /** Tracers end on the wall, to the side of the player, never in the face. */
  strafe(from, dmg) { const s = pick([-1, 1]), to = V(s * rnd(1, 2.6), rnd(.3, .95), -2.05); this.streak(from, to, 75, '#ff6a4a', .09); this.g.sound.zip(from); this.g.after(from.distanceTo(to) / 75, () => { if (!this.on) return; this.g.fx.burst(to, ['#bcb6a5', '#e8dcc2'], 4, 1.6, { size: .07, life: .4 }); this.hurt(dmg, .3); }); }
  hurt(n, k = 1) { if (!this.on) return; this.health -= n * HURT[this.level] * (1 + (this.g.round - 1) * .07); this.red = Math.max(this.red, k); if (k > .5) this.g.sound.hurt(); this.g.onHurt?.(k); this.dirty = true; if (this.health <= 0) this.fall(); }
  move(f, dt) {
    const g = this.g, m = f.m; f.age += dt; f.hit -= dt; f.wait -= dt;
    if (f.k === 'boat') {
      if (f.step === 'in') { const k = clamp((f.p.z + 140) / (140 - SHORE - 1.5), 0, 1), x = THREE.MathUtils.lerp(f.from.x, f.slot, k * (2 - k)); m.rotation.y = Math.atan2(x - f.p.x, f.v * dt || 1) * .9; f.p.x = x; f.p.z += f.v * dt * (k > .93 ? .55 : 1); if (Math.random() < dt * 10) g.fx.add(V(f.p.x + rnd(-2, 2), SEA + .3, f.p.z + 4.5), V(rnd(-2, 2), rnd(1, 3), 2), .4, '#ffffff', .6, 5); if (k >= 1) { f.step = 'open'; f.wait = 1; g.sound.thud(f.p); } }
      else if (f.step === 'open') { m.rotation.y *= 1 - dt * 3; m.ramp.rotation.x = Math.min(1.75, m.ramp.rotation.x + dt * 1.9); if (f.wait < 0) { const k = f.load.shift(); if (k) { this.land(k, f); f.wait = k === 'jeep' ? 1.2 : 2.6; } else f.step = 'out'; } }
      else { m.ramp.rotation.x = Math.max(0, m.ramp.rotation.x - dt * 1.5); f.p.z -= 8 * dt; if (f.p.z < -125) return this.drop(f); }
      f.p.y = SEA - .15 + Math.sin(f.age * 1.4 + f.slot) * .1; m.rotation.z = Math.sin(f.age * 1.1 + f.slot) * .03; m.rotation.x = f.step === 'in' ? -.05 : 0;
    } else if (f.k === 'jeep') { if (this.drive(f, dt) && f.wait < 0) { f.wait = rnd(1.9, 2.8); f.n = 2; } if (f.n > 0 && (f.gap = (f.gap || 0) - dt) < 0) { f.gap = .16; f.n--; this.strafe(V(f.p.x, f.p.y + 1.8, f.p.z).addScaledVector(this.toMe(f.p), .8), 1); } }
    else if (f.k === 'tank') { this.drive(f, dt); m.top.rotation.y = Math.atan2(-f.p.x, -f.p.z) - f.yaw; if (f.age > 4 && f.wait < 0) { f.wait = rnd(4.4, 5.6); this.lob(V(f.p.x, f.p.y + 1.8, f.p.z).addScaledVector(this.toMe(f.p), 3.4), 13, 9); f.back = 1; } if (f.back > 0) { f.back -= dt * 3; m.top.position.z = -Math.max(0, f.back) * .35; } }
    else if (f.k === 'plane') { const d = V().copy(f.to).sub(f.from).normalize(); f.p.addScaledVector(d, f.v * dt); m.rotation.set(Math.atan2(-d.y, Math.hypot(d.x, d.z)), Math.atan2(d.x, d.z), Math.sin(f.age * 1.3 + f.from.x) * .22, 'YXZ'); m.prop.rotation.z += dt * 30; const l = Math.hypot(f.p.x, f.p.z); if (l < 78 && l > 30 && f.wait < 0) { f.wait = .42; this.strafe(V().copy(f.p).addScaledVector(d, 3), 1.2); } if (f.p.z > 6) return this.drop(f); }
    else if (f.k === 'heli') { f.d = Math.max(32, f.d - dt * 9); if (Math.abs(f.want - f.a) < .03) f.want = clamp(-Math.sign(f.a) * rnd(.15, .62), -.62, .62); const va = clamp((f.want - f.a) * 1.6, -.17, .17) * this.pace; f.a += va * dt * (f.d > 34 ? 2.6 : 1); f.p.set(Math.sin(f.a) * f.d, f.h + Math.sin(f.age * 1.3) * .8, -Math.cos(f.a) * f.d); m.rotation.set(.1, Math.atan2(-f.p.x, -f.p.z), va * 1.6, 'YXZ'); m.prop.rotation.y += dt * 26; if ((f.beat = (f.beat || 0) - dt) < 0) { f.beat = .17; g.sound.chop(f.p); } if (f.d < 34 && f.wait < 0) { f.wait = rnd(3.8, 5); this.lob(V(f.p.x, f.p.y - .6, f.p.z).addScaledVector(this.toMe(f.p), 2), 15, 7); } }
    else if (f.k === 'ship') { f.p.x += f.way * 3.6 * dt; f.p.z = Math.min(-64, f.p.z + dt * .9); if (Math.abs(f.p.x) > 62 && Math.sign(f.p.x) === f.way) f.way *= -1; let e = f.way * Math.PI / 2 - (f.yaw ??= f.way * Math.PI / 2); f.yaw += clamp(e, -dt * .5, dt * .5); f.p.y = SEA - .6 + Math.sin(f.age * .7) * .15; m.rotation.set(0, f.yaw, Math.sin(f.age * .6) * .02, 'YXZ'); for (const q of m.guns) q.rotation.y = Math.atan2(-f.p.x, -f.p.z) - f.yaw; if (f.wait < 0 && Math.abs(f.p.x) < 70) { f.n = 3; f.wait = 7.5; } if (f.n > 0 && (f.gap = (f.gap || 0) - dt) < 0) { f.gap = .55; f.n--; const q = m.guns[f.n % 2].getWorldPosition(V()); q.y += 1; this.lob(q.addScaledVector(this.toMe(f.p), 4), 24, 7); } }
    else if (f.k === 'crate') { f.p.y -= 1.7 * dt; f.p.x += Math.sin(f.age * .9 + f.s) * dt * .5; m.rotation.set(0, f.age * .3, Math.sin(f.age * 1.4) * .1); if (f.p.y < H(f.p.x, f.p.z) + .5) { g.fx.burst(f.p, ['#e8d2a4', '#ffffff'], 10, 2, { size: .2 }); return this.drop(f); } }
    else { f.t += f.v * dt / f.len; f.p.lerpVectors(f.from, f.to, Math.min(1, f.t)); f.p.y += Math.sin(Math.min(1, f.t) * Math.PI) * f.len * .13; m.rotation.x += dt * 7; if (Math.random() < dt * 26) g.fx.add(f.p, V(), .22, '#8d8782', .6, -.4); if (f.t >= 1) { this.drop(f); g.fx.burst(V(f.p.x, 1, -3.4), FIRE, 26, 4, { size: .2, life: .8 }); g.sound.boom(V(f.p.x, 1, -4), .5); this.hurt(f.dmg); return; } }
    m.position.copy(f.p); f.c.copy(f.p); f.c.y += f.up; if (f.hp < f.max * .45 && Math.random() < dt * 12) g.fx.add(f.c, V(rnd(-.3, .3), 1.6, rnd(-.3, .3)), f.k === 'ship' ? 1.3 : .5, pick(['#4a4744', '#6d6866', '#8d8782']), 1.3, -1.2);
    const mat = f.hit > 0 ? this.glow : g.world.foe; if (f.mat !== mat) { f.mat = mat; for (const x of m.children) x.material = mat; }
  }
  toMe(p) { return V(-p.x, 0, -p.z).normalize(); }
  drop(f) { const i = this.foes.indexOf(f); if (i >= 0) this.foes.splice(i, 1); this.g.scene.remove(f.m); }
  centres(f) { if (f.k !== 'ship') return [f.c]; const a = f.m.rotation.y; return [-13, -7, 0, 7, 13].map((q) => V(f.p.x + Math.sin(a) * q, f.p.y + (q ? 2 : 5), f.p.z + Math.cos(a) * q)); }
  /** The first thing a line meets: a machine, the sand or the sea. */
  meet(o, d) {
    let t = 170, f = null; const v = this._v ||= V(); for (const q of this.foes) for (const c of this.centres(q)) { v.copy(c).sub(o); const l = v.length(); if (l < t && v.angleTo(d) < Math.atan(q.r / l) + HELP[this.level]) { t = l; f = q; } }
    let g = null; if (d.y < -.004) { let u = (o.y - SEA) / -d.y; for (let i = 0; i < 6; i++) { const z = o.z + d.z * u, y = -z > SHORE ? SEA : H(o.x + d.x * u, z); u = (o.y - y) / -d.y; } if (u < t) { t = u; f = null; g = -(o.z + d.z * u) > SHORE ? 'sea' : 'sand'; } } return { t, f, g };
  }

  // ---- the twin gun and the cannon
  muzzle(k) { const d = V().copy(this.point).sub(PIVOT).normalize(), s = V(-d.z, 0, d.x).normalize(); return V().copy(PIVOT).addScaledVector(d, 1.4).addScaledVector(s, k * .085); }
  streak(a, b, v, col, w) { const q = this.q[this.n = (this.n + 1) % 90]; q.p.copy(a); q.d.copy(b).sub(a); q.left = q.d.length(); q.d.normalize(); q.v = v; q.w = w; this.streaks.setColorAt(this.n, this.col.set(col)); this.streaks.instanceColor.needsUpdate = true; }
  bullet() {
    const { t, f, g } = this.meet(this.o, this.d), at = V().copy(this.o).addScaledVector(this.d, t), fx = this.g.fx; this.side ^= 1; this.kick = 1; this.flash = .045; this.streak(this.muzzle(this.side ? 1 : -1), at, 230, '#fff0a8', .045); this.g.sound.rat(); this.g.onRat?.();
    if (f) { const p = f.c; if (this.damage(f, 1)) return; f.hit = .05; for (let i = 0; i < 3; i++) fx.add(f.k === 'ship' ? at : p, V().randomDirection().multiplyScalar(4), .16 + t * .003, pick(FIRE), .35, 3); if (Math.random() < .5) this.g.sound.tink(p); } else if (g) for (let i = 0; i < 3; i++) fx.add(at, V(rnd(-1, 1), rnd(2, 4), rnd(-1, 1)), .1 + t * .004, g === 'sea' ? '#ffffff' : '#e8d2a4', .5, 7);
  }
  /** One shell from the middle barrel. It explodes where the mark was, or follows the machine that was under it. */
  cannon() {
    if (!this.on || this.big > 0) return false; if (this.ammo < 1) { this.g.sound.empty(); return false; } this.ammo--; this.big = .75; this.kick = 1.8; this.dirty = true; const { t, f } = this.meet(this.o, this.d), to = V().copy(this.o).addScaledVector(this.d, Math.min(t, 120)), m = machine('shell', this.g.world.foe), p = this.muzzle(0); m.position.copy(p); this.g.scene.add(m); this.balls.push({ m, from: p, to, f, t: 0, T: Math.max(.12, p.distanceTo(to) / 85) }); this.g.fx.burst(p, ['#fff6c8', '#ffd24a', '#d8d8e0'], 14, 2.2, { size: .09, life: .5, g: 0 }); this.g.sound.cannon(); return true;
  }
  boom(p, target) {
    const g = this.g; g.fx.burst(p, FIRE, 44, 9, { size: .75, life: 1.1, g: 3 }); g.sound.boom(p); if (-p.z > SHORE && p.y < SEA + 1.5) g.fx.burst(p, ['#ffffff', '#dff5f0'], 20, 11, { size: .6, life: 1, g: 9 }); this.sum = 0; this.got = 0;
    for (const f of [...this.foes]) { if (f.k === 'crate' && f !== target) continue; const d = Math.min(...this.centres(f).map((c) => c.distanceTo(p))) - f.r; if (f === target || d < 4) { f.hit = .12; this.damage(f, f === target ? 32 : 26 - d * 4); } }
    if (this.got) { const pts = this.sum * this.got; g.score += pts; this.dirty = true; g.fx.text(V(p.x, p.y + 2.5, p.z), (this.got > 1 ? `x${this.got}  ` : '') + '+' + pts, this.got > 1 ? '#ff7a3a' : '#ffe14a', clamp(p.length() / 11, .8, 7)); } this.sum = null;
  }
  damage(f, n) { if (!this.foes.includes(f)) return true; f.hp -= n; if (f.hp > 0) return false; this.kill(f); return true; }
  kill(f) {
    const g = this.g, pts = K[f.k].pts, big = f.k === 'ship' ? 2.2 : f.k === 'shell' ? .4 : 1; this.foes.splice(this.foes.indexOf(f), 1); this.dirty = true; if (this.sum == null) { g.score += pts; if (f.k !== 'shell') g.fx.text(V(f.c.x, f.c.y + 2.2, f.c.z), '+' + pts, '#ffe14a', clamp(f.c.length() / 11, .8, 7)); } else { this.sum += pts; this.got++; } g.onHit?.();
    if (f.k === 'crate') { g.scene.remove(f.m); g.fx.burst(f.c, f.m.colors, 26, 4, { size: .25 }); this.health = Math.min(100, this.health + 20); this.ammo = Math.min(9, this.ammo + 3); g.sound.streak(); g.fx.text(V(f.c.x, f.c.y + 4, f.c.z), 'תיקון ופגזים!', '#8fe14f', clamp(f.c.length() / 13, 1, 3), 'rtl'); return; }
    g.fx.burst(f.c, FIRE, f.k === 'shell' ? 10 : 24, 6 * big, { size: .5 * big, life: 1, g: 3 }); g.fx.burst(f.c, f.m.colors, f.k === 'shell' ? 4 : 16, 7 * big, { size: .42 * big, life: 1.3, g: 9 }); g.sound.boom(f.c, f.k === 'shell' ? .4 : f.k === 'ship' ? 1.4 : .85); for (const x of f.m.children) x.material = g.world.foe;
    if (f.k === 'shell') { g.scene.remove(f.m); return; } const sea = f.k === 'boat' || f.k === 'ship', air = f.k === 'plane' || f.k === 'heli'; this.falls.push({ m: f.m, k: f.k, sea, air, t: 0, v: sea ? V(0, -.5, 0) : air ? V(-f.p.x * .1, 1, f.k === 'plane' ? 9 : 2) : V(rnd(-1.5, 1.5), 7.5, -2), spin: V(rnd(-1, 1), rnd(-1.5, 1.5), pick([-1, 1]) * rnd(1, 2)) });
  }

  // ---- every frame
  update(dt) {
    const g = this.g, fx = g.fx; if (this.on) {
      this.time += dt; this.next -= dt; const alive = this.foes.filter((f) => f.k !== 'crate' && !(f.k === 'boat' && f.step === 'out')).length; if (!alive && this.queue.length) this.next = Math.min(this.next, .5);
      if (this.next <= 0 && this.queue.length) { if (this.spawn(this.queue[0])) { this.queue.shift(); this.next = clamp(6 - g.round * .38, 1.7, 6) * GAP[this.level]; } else this.next = .5; } for (const f of [...this.foes]) { this.move(f, dt); if (!this.on) break; }
      if (this.on && !this.queue.length && !alive && this.time > 3 && !this.foes.some((f) => f.k === 'crate')) this.done();
    }
    const see = this.meet(this.o, this.d); this.far = Math.min(see.t, 90); this.aimed = see.f; this.point.copy(this.o).addScaledVector(this.d, Math.max(6, this.far));
    this.big -= dt; this.flash -= dt; this.kick = Math.max(0, this.kick - dt * 9); const firing = this.trigger && this.on && !this.hot; if (!firing) { this.heat = Math.max(0, this.heat - dt * .36); this.cool = Math.max(0, this.cool - dt); if (this.hot && this.heat < .3) { this.hot = false; g.sound.close(); } }
    else { this.cool -= dt; while (this.cool <= 0 && !this.hot && this.on) { this.cool += .11; this.heat += .024; this.bullet(); if (this.heat >= 1) { this.hot = true; this.heat = 1; g.sound.steam(); } } } if (this.hot && Math.random() < dt * 30) fx.add(this.muzzle(pick([-1, 1])), V(rnd(-.1, .1), rnd(.5, 1), rnd(-.1, .1)), .06, '#e4e6ee', .7, -.5);
    for (const b of [...this.balls]) { b.t += dt; if (b.f && this.foes.includes(b.f)) b.to.copy(b.f.k === 'ship' ? b.to : b.f.c); const k = Math.min(1, b.t / b.T); b.m.position.lerpVectors(b.from, b.to, k); b.m.scale.setScalar(.35 + k * .9); b.m.rotation.x += dt * 9; fx.add(b.m.position, V(), .1 + k * .3, '#d8d8e0', .5, -.3); if (k >= 1) { this.balls.splice(this.balls.indexOf(b), 1); g.scene.remove(b.m); this.boom(b.to, this.foes.includes(b.f) ? b.f : null); } }
    for (const f of [...this.falls]) { const m = f.m; f.t += dt; m.position.addScaledVector(f.v, dt); if (f.sea) { m.rotation.x += dt * (f.k === 'ship' ? .09 : .22); m.rotation.z += dt * .1; f.v.y -= dt * .35; if (Math.random() < dt * 14) fx.add(V(m.position.x + rnd(-2, 2), SEA + 1, m.position.z + rnd(-2, 2)), V(0, 2, 0), .6, pick(['#6d6866', '#4a4744', '#ff9a2e']), 1.2, -1); } else { f.v.y -= (f.air ? 6 : 13) * dt; m.rotation.x += f.spin.x * dt * 1.6; m.rotation.z += f.spin.z * dt * 1.6; if (Math.random() < dt * 24) fx.add(m.position, V(rnd(-.4, .4), .8, rnd(-.4, .4)), .5, pick(['#6d6866', '#4a4744', '#ff9a2e']), 1, -1); }
      const p = m.position, y = -p.z > SHORE ? SEA : H(p.x, p.z), end = f.sea ? f.t > (f.k === 'ship' ? 6 : 3.4) : f.t > .3 && p.y < y + .3; if (end || p.z > -4) { this.falls.splice(this.falls.indexOf(f), 1); g.scene.remove(m); if (!f.sea && p.z < -4) { const wet = -p.z > SHORE; fx.burst(p, wet ? ['#ffffff', '#dff5f0', '#4cb0b5'] : [...FIRE, '#e8d2a4'], 24, 7, { size: .5, life: 1, g: 7 }); g.sound.boom(p, .5); } } }
    for (let i = 0; i < 90; i++) { const q = this.q[i]; if (q.left === -1) continue; if (q.left <= 0) { q.left = -1; this.streaks.setMatrixAt(i, NONE); continue; } const s = Math.min(q.v * dt, q.left); q.p.addScaledVector(q.d, s); q.left -= s; const len = Math.min(q.v * .018, q.left + .3), o = this.tmp; o.position.copy(q.p); o.lookAt(q.p.x + q.d.x, q.p.y + q.d.y, q.p.z + q.d.z); o.scale.set(q.w * (1 + q.p.length() * .03), q.w * (1 + q.p.length() * .03), len); o.updateMatrix(); this.streaks.setMatrixAt(i, o.matrix); } this.streaks.instanceMatrix.needsUpdate = true;
    this.red = Math.max(0, this.red - dt * 2.2); const low = this.on && this.health < 25 ? .1 + Math.sin(g.time * 5) * .05 : 0; this.alarm.material.opacity = Math.max(this.red * .3, low); this.alarm.visible = this.alarm.material.opacity > .01; this.alarm.position.copy(g.eye); if ((this.tick = (this.tick || 0) - dt) < 0) { this.tick = .2; this.sweep(); if (this.dirty) this.draw(); }
  }
  draw() {
    this.dirty = false; const g = this.g, h = clamp(this.health / 100, 0, 1), col = h > .5 ? '#8fe14f' : h > .25 ? '#ffe14a' : '#ff5a43'; this.dash.draw((p) => { p.text(g.cup ? g.team()[0] : `גל ${g.round}`, 292, 17, 25, g.cup ? g.team()[1] : '#ffe14a', { align: 'right' }); p.text(g.score.toLocaleString('en-US'), 8, 17, 27, '#ffffff', { align: 'left', dir: 'ltr' }); p.text('בונקר', 292, 45, 21, '#ffffff', { align: 'right' }); p.rect(8, 38, 214, 14, '#50505e').rect(222 - Math.round(214 * h), 38, Math.round(214 * h), 14, col); p.text('פגזים', 292, 67, 21, '#ffffff', { align: 'right' }); for (let i = 0; i < 9; i++) p.icon(SHELL, 206 - i * 24, 59, i < this.ammo ? '#ff7a3a' : '#50505e', 2); });
  }
  sweep() {
    this.radar.draw((p) => { p.rect(0, 0, 100, 66, '#12302f'); for (const r of [20, 38, 56]) for (let a = -1.1; a <= 1.1; a += 2.4 / r) p.rect(Math.round(50 + Math.sin(a) * r), Math.round(62 - Math.cos(a) * r), 1, 1, '#4fa58d'); p.rect(48, 60, 5, 5, '#d9fff0'); for (const f of this.foes) { const a = Math.atan2(f.p.x, -f.p.z), r = Math.min(58, Math.sqrt(Math.hypot(f.p.x, f.p.z)) * 5), s = f.k === 'ship' ? 8 : f.k === 'shell' ? 2 : 4; p.rect(Math.round(50 + Math.sin(a) * r - s / 2), Math.round(62 - Math.cos(a) * r - s / 2), s, f.k === 'ship' ? 4 : s, { boat: '#ffffff', ship: '#ffffff', crate: '#8fe14f', plane: '#ffe14a', heli: '#ffe14a' }[f.k] || '#ff6a4a'); } });
  }
}

import * as THREE from 'three';
import { Board, DUCK, PLATE, SHELL, CROSS } from './pixel.js';
import { makeDuck, makePlate, makeBeaver, DUCKS } from './models.js';
import { TRAPS } from './world.js';

const PER = 8, SPREAD = .026, rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp;
export const need = (r) => (r < 3 ? 4 : r < 6 ? 5 : r < 9 ? 6 : 7);
export const waves = (r) => (r === 1 ? [1, 1, 1, 1, 2, 2] : r === 2 ? [1, 1, 2, 2, 2] : r < 6 ? [2, 2, 2, 2] : r < 9 ? [2, 3, 3] : [4, 4]);
const W = '#ffffff', G = '#8fe14f', Y = '#ffe14a', DIM = '#50505e', O = '#ff7a3a';
const store = { get: (k) => { try { return +localStorage.getItem('hunt-' + k) || 0; } catch { return 0; } }, set: (k, v) => { try { localStorage.setItem('hunt-' + k, v); } catch { /* private browsing */ } } };
const num = (n) => n.toLocaleString('en-US');

export class Game {
  constructor({ scene, world, fx, sound }) {
    Object.assign(this, { scene, world, fx, sound }); this.state = 'menu'; this.mode = 'ducks'; this.targets = []; this.jobs = []; this.shells = 2; this.score = 0; this.round = 1; this.results = []; this.vr = false; this.eye = new THREE.Vector3(0, 1.66, 0); this.time = 0; this.birds = 3;
    const add = (b, p, ry = 0, rx = 0) => { b.position.set(...p); b.rotation.set(rx, ry, 0, 'YXZ'); scene.add(b); return b; };
    this.panel = add(new Board(400, 72, .0095), [-1.02, .98, -4.3], 0, -.2);
    this.title = add(new Board(300, 80, .0165, { posts: 0 }), [0, 3.3, -6.6]).draw((p) => { p.text('ציד בקוביות', 150, 28, 48, Y); p.text('לירות בשלט כדי להתחיל', 150, 64, 23, W); });
    this.bDucks = add(new Board(150, 74, .0165), [1.45, 1.62, -6.3]).draw((p) => { p.text('ברווזים', 75, 21, 30, G); p.icon(DUCK, 58, 42, O, 3); });
    this.bPlates = add(new Board(150, 74, .0165), [-1.45, 1.62, -6.3]).draw((p) => { p.text('צלחות', 75, 21, 30, G); p.icon(PLATE, 58, 44, O, 3); });
    this.help = add(new Board(320, 190, .0088), [4.15, 1.75, -4.9], -.62); this.best = add(new Board(190, 130, .0112), [-4.15, 1.75, -4.9], .62);
    this.big = add(new Board(320, 150, .0155, { posts: 0 }), [0, 3.1, -6.4]);
    this.bAgain = add(new Board(150, 50, .0155), [1.4, 1.42, -6.1]).draw((p) => p.text('עוד פעם', 75, 25, 28, G)); this.bMenu = add(new Board(150, 50, .0155), [-1.4, 1.42, -6.1]).draw((p) => p.text('תפריט', 75, 25, 28, Y));
    this.beaver = makeBeaver(); this.beaver.position.set(3.7, -2, -8.4); this.beaver.rotation.y = -.4; scene.add(this.beaver); this.beaverT = -1;
    this.menu();
  }
  after(s, f) { this.jobs.push({ t: s, f }); }
  show(...b) { for (const x of [this.panel, this.title, this.bDucks, this.bPlates, this.help, this.best, this.big, this.bAgain, this.bMenu]) { const on = b.includes(x); if (on && !x.visible) x.t = 0; x.visible = on; } }
  clear() { for (const t of this.targets) this.scene.remove(t.m); this.targets = []; this.jobs = []; this.beaverT = -1; this.beaver.position.y = -2; }
  menu() {
    this.clear(); this.state = 'menu'; this.world.theme('ducks'); this.shells = 2; this.show(this.title, this.bDucks, this.bPlates, this.help, this.best);
    this.best.draw((p) => { p.text('השיאים שלך', 95, 20, 24, Y); [['ברווזים', 'ducks', 58], ['צלחות', 'plates', 96]].forEach(([t, k, y]) => { p.text(t, 180, y, 22, G, { align: 'right' }); p.text(num(store.get(k)), 12, y, 24, W, { align: 'left', dir: 'ltr' }); }); });
    const L = this.vr ? [['ירי', 'ההדק'], ['טעינה', 'להטות את הקנה למטה'], ['ייצוב', 'לאחוז בקנה עם כפתור הצד'], ['תפריט', 'כפתור B או Y']] : [['ירי', 'לחיצה'], ['טעינה', 'לחיצה כשהרובה ריק'], ['תפריט', 'מקש Esc']];
    this.help.draw((p) => { p.text('איך משחקים', 160, 22, 30, Y); L.forEach(([a, b], i) => { p.text(a, 310, 64 + i * 36, 22, G, { align: 'right' }); p.text(b, 238, 64 + i * 36, 21, W, { align: 'right' }); }); });
  }
  start(mode) { this.clear(); this.mode = mode; this.world.theme(mode); this.score = 0; this.round = 1; this.shells = 2; this.newRound(); }
  newRound() {
    this.state = 'play'; this.results = []; this.combo = 0; this.queue = waves(this.round); this.show(this.panel, this.big); this.drawPanel(); this.sound.begin();
    this.big.draw((p) => { p.text(`סיבוב ${this.round}`, 160, 56, 62, Y); p.text(`צריך לפגוע ב-${need(this.round)} מתוך ${PER}`, 160, 114, 26, W); });
    this.after(2.1, () => { this.big.visible = false; }); this.after(2.6, () => this.wave());
  }
  wave() {
    const n = this.queue.shift(); if (!n) return this.endRound(); this.waveHits = 0; this.waveLeft = n; const side = Math.random() < .5 ? 0 : 1;
    for (let i = 0; i < n; i++) this.after(i * (this.mode === 'ducks' ? .35 : rnd(.1, .7)), () => (this.mode === 'ducks' ? this.duck() : this.plate((side + i) % 2)));
  }
  duck() {
    const kind = Math.floor(Math.random() * 3), m = makeDuck(kind), sp = Math.min(3.6 + this.round * .5, 8.5), dir = Math.random() < .5 ? -1 : 1;
    const t = { type: 'duck', m, a: rnd(-.55, .55), d: rnd(8.4, 9.4), h: .5, va: dir, vh: 1, sp, age: 0, turn: rnd(.7, 1.1), life: Math.max(4.2, 7.6 - this.round * .35), flap: rnd(9, 12), r: .72, p: new THREE.Vector3(), last: null }; this.place(t); this.scene.add(m); this.targets.push(t); this.sound.quack(t.p);
  }
  place(t) { t.p.set(Math.sin(t.a) * t.d, t.h, -Math.cos(t.a) * t.d); t.m.position.copy(t.p); }
  plate(side) {
    const o = TRAPS[side], k = 1 + (this.round - 1) * .07, m = makePlate(), p = new THREE.Vector3(...o), v = new THREE.Vector3((side ? -1 : 1) * rnd(.6, 4.6), rnd(8.2, 9.8), -rnd(7, 11)).multiplyScalar(k);
    this.targets.push({ type: 'plate', m, p, v, g: 5.6 * k * k, age: 0, r: .5, trail: 0 }); m.position.copy(p); this.scene.add(m); this.sound.fling(p); this.fx.burst(p, ['#ffffff', '#ffcf4a'], 8, 2, { size: .1, life: .5 });
  }
  finish(t, hit) {
    const i = this.targets.indexOf(t); if (i < 0) return; this.targets.splice(i, 1); this.scene.remove(t.m); this.results.push(hit); if (hit) this.waveHits++; this.waveLeft--; this.drawPanel();
    if (this.waveLeft > 0) return; const none = this.waveHits === 0; if (none) this.after(.25, () => { this.beaverT = 0; this.sound.laugh(this.beaver.position); }); this.after(none ? 2.5 : .95, () => this.wave());
  }
  endRound() {
    const n = this.results.filter(Boolean).length, ok = n >= need(this.round), all = n === PER; this.show(this.panel, this.big);
    if (ok) {
      if (all) this.score += 1000; this.drawPanel(); this.sound[all ? 'perfect' : 'good'](); this.big.draw((p) => { p.text(all ? 'מושלם!' : 'כל הכבוד!', 160, 52, 56, all ? Y : G); p.text(all ? 'בונוס 1,000 נקודות' : `${n} פגיעות מתוך ${PER}`, 160, 112, 28, W); }); if (all) this.fx.burst(new THREE.Vector3(0, 4.4, -6.2), [Y, O, G, '#6fb8ff'], 90, 5, { life: 1.8, size: .15 });
      this.after(3, () => { this.round++; this.newRound(); }); return;
    }
    const old = store.get(this.mode), rec = this.score > old; if (rec) store.set(this.mode, this.score); this.state = 'over'; this.sound.over(); this.shells = 2;
    this.big.draw((p) => { p.text(`נגמר בסיבוב ${this.round}`, 160, 24, 28, O); p.text(num(this.score), 160, 74, 62, W, { dir: 'ltr' }); p.text(rec ? 'שיא חדש!' : `השיא שלך: ${num(old)}`, 160, 126, 26, rec ? Y : G); });
    if (rec) this.after(.4, () => this.fx.burst(new THREE.Vector3(0, 4.4, -6.2), [Y, O, G, '#6fb8ff'], 90, 5, { life: 1.8, size: .15 }));
    this.after(1.1, () => { if (this.state === 'over') this.show(this.big, this.bAgain, this.bMenu); });
  }
  drawPanel() {
    const ic = this.mode === 'ducks' ? DUCK : PLATE, nd = need(this.round);
    this.panel.draw((p) => {
      p.text('ניקוד', 50, 18, 24, G); p.text(num(this.score), 50, 49, this.score > 99999 ? 22 : 29, W, { dir: 'ltr' }); p.text(`סיבוב ${this.round}`, 347, 18, 24, Y); p.rect(100, 8, 2, 56, DIM).rect(295, 8, 2, 56, DIM); p.text('פגיעות', 198, 16, 24, G);
      if (this.shells > 0) for (let i = 0; i < 2; i++) p.icon(SHELL, 329 + i * 20, 38, i < 2 - this.shells ? DIM : '#ff5a43', 3); else p.text('טעינה!', 347, 49, 24, '#ff5a43');
      for (let i = 0; i < PER; i++) { const x = Math.round(105 + (PER - 1 - i) * 23.6), r = this.results[i]; if (r === false) p.icon(CROSS, x + 4, 38, '#f7f3e3', 2); else p.icon(ic, x, this.mode === 'ducks' ? 37 : 40, r ? O : DIM, 2); if (i < nd) p.rect(x, 59, 21, 4, G); }
    });
  }
  /** One shot. Returns what it met, so the controller can answer. */
  shoot(o, d) {
    if (this.state !== 'play') {
      let b = null, t = 1e9; for (const x of [this.bDucks, this.bPlates, this.bAgain, this.bMenu]) { const h = x.hit(o, d, .25); if (h > 0 && h < t) { t = h; b = x; } } if (!b) return false;
      const p = o.clone().addScaledVector(d, t); this.fx.burst(p, ['#f7f3e3', '#74432a', Y], 34, 3.4, { life: .8 }); this.sound.smash(p); this.show(); this.jobs = []; this.state = 'wait'; this.after(.45, () => (b === this.bDucks ? this.start('ducks') : b === this.bPlates ? this.start('plates') : b === this.bAgain ? this.start(this.mode) : this.menu())); return true;
    }
    this.shells--; const got = [], v = new THREE.Vector3(); for (const t of this.targets) { v.copy(t.p).sub(o); const l = v.length(); if (v.angleTo(d) < Math.atan(t.r / l) + SPREAD) got.push(t); }
    for (const t of got) { let pts = 100 + (this.round - 1) * 10; if (t.age < 1.6) pts += 50; if (got.length > 1) pts *= 2; this.score += pts; const p = t.p.clone(); this.fx.burst(p, t.m.colors, t.type === 'duck' ? 46 : 54, t.type === 'duck' ? 3.2 : 5, { g: t.type === 'duck' ? 2.6 : 6, life: 1.2, size: .16 }); this.fx.text(p.add(new THREE.Vector3(0, 1.1, 0)), (got.length > 1 ? 'x2  ' : '') + '+' + pts, got.length > 1 ? O : Y, clamp(p.distanceTo(o) / 11, .8, 2.2)); this.sound[t.type === 'duck' ? 'puff' : 'smash'](t.p); }
    for (const t of got) this.finish(t, true); if (!got.length) this.drawPanel(); if (this.beaverT >= 0 && v.copy(this.beaver.position).setY(1.4).sub(o).angleTo(d) < .09) { this.beaverT = Math.max(this.beaverT, 1.75); this.fx.burst(v.add(o), ['#9a6238', '#e0b080'], 16, 2.4); }
    return got.length > 0;
  }
  reload() { this.shells = 2; if (this.state === 'play') this.drawPanel(); }
  update(dt) {
    this.time += dt; for (const j of [...this.jobs]) { j.t -= dt; if (j.t <= 0) { const i = this.jobs.indexOf(j); if (i >= 0) { this.jobs.splice(i, 1); j.f(); } } }
    for (const b of [this.title, this.bDucks, this.bPlates, this.help, this.best, this.big, this.bAgain, this.bMenu]) if (b.visible) { b.t = Math.min(1, b.t + dt * 4); const e = 1 - (1 - b.t) ** 3; b.scale.setScalar(.6 + .4 * e); }
    for (const t of [...this.targets]) { t.age += dt; (t.type === 'duck' ? this.fly : this.arc).call(this, t, dt); }
    if (this.beaverT >= 0) { this.beaverT += dt; const q = this.beaverT, up = clamp(Math.min(q / .22, (2.05 - q) / .22), 0, 1); this.beaver.position.y = -1.6 + up * 2.75 + (q > .25 && q < 1.6 ? Math.abs(Math.sin(q * 20)) * .1 : 0); this.beaver.rotation.z = Math.sin(q * 10) * .05; if (q > 2.05) { this.beaverT = -1; this.beaver.position.y = -2; } }
    if ((this.birds -= dt) < 0) { this.birds = rnd(4, 9); if (this.mode === 'ducks') this.sound.bird(); }
  }
  fly(t, dt) {
    const px = t.p.x, py = t.p.y, pz = t.p.z, out = t.age > t.life;
    if (out) { t.vh = 1.7; t.va *= 1 - dt; } else if (t.age < .7) t.vh = 1.25; else { if ((t.turn -= dt) < 0) { t.turn = rnd(.5, 1.3); t.va = (Math.random() < .55 ? -Math.sign(t.va || 1) : Math.sign(t.va || 1)) * rnd(.65, 1); t.vh = rnd(-.75, .75); } if (t.a > .85) t.va = -Math.abs(t.va); if (t.a < -.85) t.va = Math.abs(t.va); if (t.h > 7) t.vh = -Math.abs(t.vh) - .1; if (t.h < 2.4) t.vh = Math.abs(t.vh) + .15; }
    t.ca = THREE.MathUtils.damp(t.ca ?? t.va, t.va, 7, dt); t.ch = THREE.MathUtils.damp(t.ch ?? t.vh, t.vh, 6, dt); t.a += t.ca * t.sp / t.d * dt; t.h += t.ch * t.sp * .75 * dt; t.d = Math.min(13, t.d + dt * .35); this.place(t);
    const x = t.p.x - px, y = t.p.y - py, z = t.p.z - pz, f = Math.hypot(x, z); t.yaw = Math.atan2(-z, x); let e = t.yaw - t.m.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); t.m.rotation.y += e * Math.min(1, dt * 12); t.m.tilt.rotation.z = THREE.MathUtils.damp(t.m.tilt.rotation.z, clamp(Math.atan2(y, f), -.7, .9), 8, dt); t.m.flap(Math.sin(t.age * t.flap * 1.9) * .75 + .15);
    if (out && t.h > 11.5) this.finish(t, false);
  }
  arc(t, dt) {
    t.v.y -= t.g * dt; t.p.addScaledVector(t.v, dt); t.m.position.copy(t.p); t.m.lookAt(this.eye); t.m.rotateX(.62); t.m.spin.rotation.y += dt * 14;
    if ((t.trail -= dt) < 0) { t.trail = .07; this.fx.add(t.p, new THREE.Vector3(0, 0, 0), .11, '#fff2dc', .5, 0); } if (t.p.y < .3) { this.fx.burst(t.p, ['#8fa84a', '#6b5a3a'], 10, 1.6); this.finish(t, false); }
  }
}

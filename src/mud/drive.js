// How a quad drives, jumps, slides and lands, and how the rivals think. No drawing here.
import { HALF } from './track.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), TAU = Math.PI * 2; export const G = 11.5;
/** One quad: where it is, how it moves, and what has just happened to it (ev: taken and cleared by whoever draws). */
export class Quad {
  constructor(track, n) { this.t = track; this.n = n; this.in = { gas: 0, brake: 0, steer: 0, lean: 0, boost: false }; this.ev = []; this.power = 1; }
  /** On the grid, or back on the track after a fall. */
  put(s, d, v = 0) { const p = this.t.at(s, d); Object.assign(this, { x: p.x, z: p.z, yaw: p.yaw, i: p.i, s, d, vx: Math.sin(p.yaw) * v, vz: Math.cos(p.yaw) * v, vy: 0, y: this.t.h(p.x, p.z), pitch: 0, roll: 0, spin: 0, turn: 0, air: 0, on: true, down: 0, safe: 1.6, slip: 0, steer: 0, squat: 0, dive: 0, flip: 0, top: 0, wet: 0, impact: 0, stuck: 0, rev: 0, ghost: 0 }); this.feel(); this.pitch = Math.atan(this.gf); }
  grid(place, lapS) { this.put(lapS, 0); this.lap = 0; this.dist = 0; this.nitro = .35; this.done = 0; this.flips = 0; this.falls = 0; this.best = 0; this.lapAt = 0; this.cleans = 0; this.put(this.t.zero - 5 - Math.floor(place / 4) * 4.4, (place % 4 - 1.5) * 2.3 + (place > 3 ? .6 : 0)); this.run = this.s - this.t.zero; }
  /** The ground under the four wheels. */
  feel() { const { t, x, z, yaw } = this, s = Math.sin(yaw), c = Math.cos(yaw), F = .68, R = .5, h = (f, r) => t.h(x + s * f - c * r, z + c * f + s * r), a = this.w = [h(F, -R), h(F, R), h(-F, -R), h(-F, R)]; this.g = (a[0] + a[1] + a[2] + a[3]) / 4; this.gf = (a[0] + a[1] - a[2] - a[3]) / 4 / F; this.gr = (a[1] + a[3] - a[0] - a[2]) / 4 / R; }
  get v() { return this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw); }
  fall(why) { if (this.down || this.safe > 0) return; this.down = 2.1; this.falls++; this.ev.push(['fall', why]); this.boosting = false; }
  step(dt) {
    const I = this.in, t = this.t; this.safe = Math.max(0, this.safe - dt); this.ghost = Math.max(0, this.ghost - dt); let sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), v = this.vx * sy + this.vz * cy, l = -this.vx * cy + this.vz * sy; // l: to the right
    if (this.down) { this.down -= dt; v *= Math.exp(-2.2 * dt); l *= Math.exp(-2.2 * dt); if (this.down <= 0) { this.down = 0; const s = this.s; this.put(s, clamp(this.t.lane[this.i] * .6, -2, 2), 7); this.safe = 2; this.ghost = 2; this.ev.push(['back']); return; } }
    const gas = this.down ? 0 : I.gas, steer = this.down ? 0 : clamp(I.steer, -1, 1); this.steer += (steer - this.steer) * Math.min(1, dt * 10); this.feel(); this.wet = t.wetAt(this.x, this.z);
    const nitro = this.boosting = !this.down && I.boost && this.nitro > 0 && gas > 0; if (nitro) this.nitro = Math.max(0, this.nitro - dt * .4);
    const vs = v * this.gf + l * this.gr, gap = this.y - this.g; this.on = gap < .1 && this.vy - vs < 1.6 && this.air < .22;
    if (this.on) {
      const edge = clamp((Math.abs(this.d) - HALF + .8) / 1, 0, 1), soft = Math.max(this.wet * .8, edge * .9), top = (nitro ? 27 : 20.5) * this.power, r = v / top;
      let a = gas * (nitro ? 15 : 10.5) * this.power * (r < 0 ? 1 : 1 - r * r) * (1 - soft * .3) - (v > 0 ? 1 : -1) * Math.min(Math.abs(v) * 4, .5 + Math.abs(v) * .035 + soft * (1.2 + Math.abs(v) * .16)) - G * .8 * this.gf / (1 + this.gf * this.gf); if (I.brake && !this.down) a -= v > .4 ? 13 * I.brake : v > -4 ? 5 * I.brake : 0;
      const slide = I.brake && Math.abs(steer) > .3 && v > 6, grip = (slide ? 2.1 : 5.2) * (1 - .45 * this.wet - .15 * t.def.wet), bank = clamp(-this.gr * Math.sign(this.steer), 0, .6), lim = 10.8 + bank * 15, want = this.steer * Math.min(Math.abs(v) / 2.9, lim / Math.max(Math.abs(v), 1)) * (slide ? 1.45 : 1) * Math.sign(v || 1);
      this.turn += (want - this.turn) * Math.min(1, dt * 9); this.yaw -= this.turn * dt; v += a * dt; l = l * Math.exp(-grip * dt) - G * .35 * this.gr * dt; const yaw1 = -this.turn * dt; { const q = l; l = q - v * -yaw1; v = v + q * -yaw1; } // the ground turns under the machine, the speed keeps its way
      const tp = Math.atan(this.gf), tr = Math.atan(this.gr); this.pitch += wrap(tp - this.pitch) * Math.min(1, dt * 16); this.roll += (tr - this.roll) * Math.min(1, dt * 14); this.spin = 0; this.flip = 0; this.slip = Math.atan2(l, Math.max(3, Math.abs(v)));
      if (!this.down) this.nitro = Math.min(1, this.nitro + dt * (Math.abs(this.slip) > .22 && v > 7 ? .1 : .012));
    } else {
      const k = this.down ? 0 : I.lean; if (Math.abs(k) > .25) this.spin += (k * 6.7 - this.spin) * Math.min(1, dt * 5);
      else { const way = Math.atan2(this.vy, Math.max(4, Math.abs(v))) * .75, round = Math.round((this.pitch - way) / TAU) * TAU, off = way + round - this.pitch, big = Math.abs(this.flip) > 1; this.spin += (clamp(off * (big ? 6 : 3.2), -6.7, 6.7) - this.spin) * Math.min(1, dt * (big ? 8 : 6)); }
      this.pitch += this.spin * dt; this.flip += this.spin * dt; this.roll += (-this.steer * -.1 - this.roll) * Math.min(1, dt * 2.5); this.turn *= Math.exp(-1.5 * dt); this.yaw -= (this.turn * .5 + this.steer * .55) * dt; this.slip *= .99;
    }
    sy = this.on ? Math.sin(this.yaw) : sy; cy = this.on ? Math.cos(this.yaw) : cy; this.vx = sy * v - cy * l; this.vz = cy * v + sy * l;
    this.vy -= G * dt; this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt; this.feel(); const v2 = this.v, l2 = -this.vx * Math.cos(this.yaw) + this.vz * Math.sin(this.yaw), vs2 = v2 * this.gf + l2 * this.gr;
    if (this.y <= this.g) {
      const hit = vs2 - this.vy, T = this.air; if (hit > 2.5) { this.squat = Math.min(1, hit / 12); this.impact = hit; }
      if (T > .22) {
        const turns = Math.round((this.pitch - Math.atan(this.gf)) / TAU), off = Math.abs(this.pitch - turns * TAU - Math.atan(this.gf)); this.pitch -= turns * TAU; const bad = off > (this.safe ? 9 : 1.08);
        if (bad) this.fall('pitch'); else { const f = clamp((hit - 6.5) / 26, 0, .4) + clamp(off - .45, 0, .5) * .35; this.vx *= 1 - f; this.vz *= 1 - f; const n = Math.abs(this.flip) > 4.4 ? Math.max(1, Math.abs(turns)) : 0, clean = off < .3 && T > .6 && hit < 9; if (n) { this.flips += n; this.nitro = Math.min(1, this.nitro + .5 * n); } else if (clean) { this.cleans++; this.nitro = Math.min(1, this.nitro + .16); } this.ev.push(['land', hit, T, n, clean, off]); }
      } else if (hit > 4) { const f = clamp((hit - 4) / 40, 0, .12); this.vx *= 1 - f; this.vz *= 1 - f; this.ev.push(['bump', hit]); }
      this.y = this.g; this.vy = Math.max(this.vy, Math.min(vs2, 13)); this.air = 0; this.top = 0;
    } else if (this.y - this.g > .1) { if (!this.air) this.ev.push(['jump', this.vy]); this.air += dt; this.top = Math.max(this.top, this.y - this.g); }
    this.squat *= Math.exp(-7 * dt); this.dive += ((this.on ? I.brake * .7 - gas * .5 : 0) - this.dive) * Math.min(1, dt * 7);
    // along the track, and its soft edge
    const p = t.find(this.x, this.z, this.i), m = HALF + .7; if (Math.abs(p.d) > m) { const q = p.d - Math.sign(p.d) * m, rx = -t.TZ[p.i], rz = t.TX[p.i]; this.x -= rx * q; this.z -= rz * q; const o = this.vx * rx + this.vz * rz; if (o * Math.sign(p.d) > 0) { this.vx -= rx * o * 1.25; this.vz -= rz * o * 1.25; const f = Math.exp(-dt * 1.2) * (1 - Math.min(.25, Math.abs(o) * .012)); this.vx *= f; this.vz *= f; if (Math.abs(o) > 2.5) this.ev.push(['edge', Math.abs(o), Math.sign(p.d)]); } p.d = Math.sign(p.d) * m; }
    this.i = p.i; let ds = p.s - this.s; if (ds > t.L / 2) ds -= t.L; if (ds < -t.L / 2) ds += t.L; this.run += ds; this.s = p.s; this.d = p.d; const along = this.vx * t.TX[p.i] + this.vz * t.TZ[p.i];
    this.stuck = !this.down && gas > .3 && along < 1.2 ? this.stuck + dt : 0; if (this.stuck > 2.6) { this.put(this.s, 0, 6); this.ghost = 2; this.ev.push(['back']); } this.wrong = Math.cos(this.yaw - Math.atan2(t.TX[p.i], t.TZ[p.i])) < -.3;
    this.rev += ((gas * .35 + clamp(Math.abs(this.v) / 21, 0, 1.2) * .65 + (this.on ? 0 : gas * .25)) - this.rev) * Math.min(1, dt * 6);
  }
}
/** Two quads that touch push each other away. */
export function touch(L) { for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.ghost || b.ghost || a.down || b.down || Math.abs(a.y - b.y) > 1.1) continue; const x = b.x - a.x, z = b.z - a.z, q = Math.hypot(x, z), R = 1.55; if (q > R || q < .001) continue; const nx = x / q, nz = z / q, o = (R - q) / 2; a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o; const r = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (r > 0) { const k = r * .6; a.vx -= nx * k; a.vz -= nz * k; b.vx += nx * k; b.vz += nz * k; if (r > 1.5) { a.ev.push(['knock', r, b.n]); b.ev.push(['knock', r, a.n]); } } } }
/** A rider that is not a person. skill 0 to 1. */
export class Rider {
  constructor(q, skill, seed = 0) { this.q = q; this.skill = skill; this.t = seed * 7.3; this.seed = seed; this.side = 0; this.trick = 0; }
  think(dt, all) {
    const q = this.q, t = q.t, v = Math.max(0, q.v), I = q.in; this.t += dt; const ahead = 4.5 + v * .42, j = (q.i + Math.round(ahead / t.ds)) % t.N, now = (q.i + Math.round((2 + v * .15) / t.ds)) % t.N;
    let want = 0; for (const o of all) { if (o === q || o.down) continue; let g = o.run - q.run; if (g > .3 && g < 7 && Math.abs(o.d - q.d) < 1.8 && v > o.v - 1) want += (q.d >= o.d ? 1 : -1) * (1.9 - Math.abs(o.d - q.d)); } this.side += (clamp(want, -2.5, 2.5) - this.side) * Math.min(1, dt * 3);
    const d = clamp(t.lane[j] * (.75 + .25 * this.skill) + this.side + Math.sin(this.t * .7 + this.seed) * (1.1 - this.skill * .8) + ((this.seed % 3) - 1) * .7, -4, 4), x = t.X[j] - t.TZ[j] * d, z = t.Z[j] + t.TX[j] * d, a = wrap(Math.atan2(x - q.x, z - q.z) - q.yaw); I.steer = clamp(-a * 2.6, -1, 1);
    const lim = t.pace[now] * (.8 + .2 * this.skill); I.gas = v < lim ? 1 : v < lim + 1 ? .35 : 0; I.brake = v > lim + 2.2 ? clamp((v - lim - 1.5) / 4, 0, 1) : 0; if (Math.abs(a) > .5 && v > 11) I.gas *= .4;
    I.boost = q.nitro > .5 ? t.pace[j] > 24 && Math.abs(t.ks[j]) < .01 && this.skill > .3 : q.boosting && t.pace[j] > 24 && q.nitro > .05;
    // now and then somebody shows off
    if (q.air > .12 && q.air < .2 && !this.trick) this.trick = q.vy > 4.6 && Math.sin(this.t * 13.7 + this.seed * 5) > .75 ? 1 : -1; if (q.on) this.trick = 0; I.lean = this.trick > 0 && Math.abs(q.flip) < 3.6 ? 1 : 0;
  }
}
/** A whole race: the player is number 0. */
export const LEVELS = [{ skill: [-.1, .2], power: .83, pull: .0024 }, { skill: [.35, .6], power: .955, pull: .0013 }, { skill: [.8, 1], power: 1.01, pull: .0007 }];
export class Race {
  constructor(track, level = 1, laps = 3, rivals = 5) { this.t = track; this.laps = laps; this.level = level; this.q = []; const L = LEVELS[level]; for (let i = 0; i <= rivals; i++) this.q.push(new Quad(track, i)); this.r = this.q.slice(1).map((q, i) => { const f = rivals > 1 ? i / (rivals - 1) : .5; const r = new Rider(q, L.skill[0] + (L.skill[1] - L.skill[0]) * f, i + 1); r.power = L.power - (1 - f) * .05; q.power = r.power; return r; }); this.reset(); }
  reset() { this.auto = null; this.q.forEach((q) => { q.ev.length = 0; Object.assign(q.in, { gas: 0, brake: 0, steer: 0, lean: 0, boost: false }); }); this.q.forEach((q, i) => { let place = i ? [0, 1, 2, 4, 5][i - 1] : 3; q.grid(place, this.t.zero); }); this.time = 0; this.going = false; this.ended = 0; this.order = this.q.slice(); }
  /** drive(q): whatever moves the player's quad. */
  step(dt) {
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, me = this.q[0], T = this.t; if (!this.going) return; for (let k = 0; k < n; k++) {
      this.time += h; for (const r of this.r) { const g = r.q.run - me.run; r.q.power = r.power * (me.done ? 1 : 1 - clamp(g - 6, -45, 70) * LEVELS[this.level].pull); r.think(h, this.q); } if (me.done || this.demo) { this.auto ||= new Rider(me, .5, 9); this.auto.think(h, this.q); me.in.lean = 0; if (this.halt && me.done) { me.in.gas = 0; me.in.boost = false; me.in.brake = me.v > .4 ? .6 : 0; me.ghost = 1; if (me.v < .4 && me.on) { me.vx *= .9; me.vz *= .9; } } }
      for (const q of this.q) { q.step(h); const lap = Math.floor(q.run / T.L); if (lap > q.lap) { q.lap = lap; const tm = this.time - q.lapAt; q.lapAt = this.time; q.last = tm; q.best = q.best ? Math.min(q.best, tm) : tm; if (lap >= this.laps && !q.done) { q.done = this.time; q.place = this.q.filter((o) => o.done).length; q.ev.push(['finish', q.place]); } else q.ev.push(['lap', lap, tm]); } } touch(this.q);
    } this.order.sort((a, b) => (a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.run - a.run)); this.order.forEach((q, i) => { if (!q.done) q.place = i + 1; });
  }
}

// The end of a ride that was lost. The plane dives in black smoke, the ship goes down with explosions, the pickup loses the road and turns over; then it goes dark, and from there one sees what is left of it burning.
// The world stays level: what tilts is the vehicle with the player in it. main.js moves them by `q` and `p` just before every picture, and puts them back after it.
import * as THREE from 'three';
import { machine } from './real/machines.js'; import { H, SEA } from './real/place.js'; import { height } from './real/river.js'; import { LOW, way } from './real/road.js'; import { U as FU } from './real/film.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, BLACK = [.05, .047, .045], still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** What is left: the model, where, how it lies (pitch, turn, roll), and how large everything around it is. */
const GONE = new THREE.MeshBasicMaterial({ visible: false }), REST = { air: ['big', [23.5, SEA + 1.5, -34], [.75, 2.5, .35], 2], ship: ['ship', [31, SEA - 1, -49], [-.3, 1.9, .3], 3], road: ['jeep', [7, LOW + 1.25, -11.5], [.05, .9, 2.6], 1], snow: ['sled', [5.6, LOW + 1.1, -9.5], [.1, .8, 2.5], 1], rail: ['trol', [6.8, LOW - .4, -12.5], [.06, .8, 2.3], 1.2], bell: ['heli', [6.6, 1.5, -11], [.12, 2.5, 1.15], 1.3] };

export class Wreck {
  /** soft: in a headset the body feels every turn that the eyes see, so there it leans only a little and gets dark sooner. */
  constructor(beach, kind) {
    this.b = beach; this.kind = kind; this.soft = beach.g.vr || still(); this.k = this.soft ? .3 : 1; this.t = 0; this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.p = V(); this.black = 0; this.after = false; this.fire = 0; this.s = Math.random() < .5 ? -1 : 1; this.v = beach.ride?.v || 0;
    this.long = { air: this.soft ? 4 : 5, ship: this.soft ? 5.2 : 6.4, road: this.soft ? 2.5 : 3.5, snow: this.soft ? 2.6 : 3.8, rail: this.soft ? 2.6 : 3.8, bell: this.soft ? 3.6 : 4.4 }[kind]; this.bangs = { air: [0, .4, 1.1, 2.1, 3.1, 4], ship: [0, .5, 1.1, 1.8, 2.7, 3.6, 4.6], road: [0, .5], snow: [0, .6], rail: [0, .6, 1.5], bell: [0, .7, 1.9, 3] }[kind].filter((t) => t < this.long - .3); if (kind === 'ship') this.water();
  }
  /** Under the surface: blue-green water around the eyes, deeper blue further off. The sea itself hides it from above. */
  water() {
    const G = this.sea = new THREE.Group(); for (const [r, a, c] of [[60, 1, '#0b3546'], [5, .5, '#0d4456'], [.3, .45, '#0f5061']]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 40, 32, 1), new THREE.MeshBasicMaterial({ color: c, transparent: a < 1, opacity: a, side: THREE.BackSide, depthWrite: a === 1, fog: false })); m.position.set(0, SEA - 20.25, 0); m.renderOrder = a === 1 ? 0 : 20; m.near = r < 1; G.add(m); } this.b.g.scene.add(G);
  }
  /** When the score may be shown. */
  get end() { return this.long + 2.8; }
  /** A place on the vehicle, as it leans now. */
  at(x, y, z) { return V(x, y, z).applyQuaternion(this.q).add(this.p); }
  bang(p, k, on) { const { b } = this; b.blast.boom(p, k, on); b.g.sound.blow(p, on === 'sea' ? 'sea' : 'crash'); b.place.shake(1); b.red = Math.max(b.red, .6); }
  update(dt, far) {
    const { b, kind } = this, net = b.g.net; this.t += dt; if (net) net.deep++; /* both devices show their own */
    try { if (this.after) this.burn(dt); else { this[kind === 'snow' || kind === 'rail' ? 'road' : kind](dt, this.t, far); if (this.t >= this.long) this.rest(); } } finally { if (net) net.deep--; }
    const T = this.t - this.long; this.black = this.after ? 1 - sm(.35, 1.2, T) : sm(this.soft || kind === 'ship' ? -.9 : -.4, -.06, T);
  }
  run(dt, v, far) { this.v = v; if (this.b.ride) this.b.ride.v = v; if (!far) way.run += v * dt; if (way.bell) this.b.blast.side = v; else this.b.blast.drift = v; }

  /** The nose goes down and the tail goes up; it rolls over, and the sea comes. */
  air(dt, t, far) {
    const { b, k, s } = this, B = b.blast, S = b.g.world.sky, L = this.long; this.run(dt, 62 + 9 * t, far); B.drift = 30; this.e.set(k * (.3 * sm(0, 1.3, t) - 1 * sm(1.5, L, t)), k * .5 * s * sm(1, L, t), k * 1.2 * s * sm(.4, L * .85, t)); this.q.setFromEuler(this.e);
    S.fall = (288 - S.lift) * (t / L) ** 2; S.move(dt, b.ride.left, b.ride.long, true);
    if ((this.fire -= dt) < 0) { this.fire = .03; for (const e of [-1, 1]) { const p = this.at(e * rnd(4, 6.5), rnd(.5, 3), -3.5); B.puff(p, { c: BLACK, s: rnd(1.3, 2.1), to: rnd(7, 11), life: rnd(1.5, 2.3), v: V(rnd(-1, 1), rnd(0, 2), -4), a: .88, drag: .3 }); if (Math.random() < .4) B.flame(p, 1.2); } B.puff(this.at(rnd(-2.4, 2.4), rnd(-.6, .4), -3.6), { c: [.1, .095, .09], s: 1, to: 6, life: 1.5, v: V(rnd(-2, 2), 1, -3), a: .6 }); }
    if (t > this.bangs[0]) { this.bangs.shift(); this.bang(this.at(rnd(4, 8) * (this.bangs.length % 2 ? 1 : -1), rnd(0, 4), rnd(-12, -8)), 1.5, 'air'); if (!this.cry) { this.cry = true; b.g.sound.whistle(V(0, 3, -6), L); b.g.sound.alert(true); } } b.g.sound.wind(.5 + t * .22);
  }
  /** Hit along its side, it slows down, leans, and the water climbs over the deck. */
  ship(dt, t, far) {
    const { b, k, s } = this, B = b.blast, O = b.g.world.ocean, L = this.long; this.run(dt, this.v * Math.exp(-dt * .7), far); this.e.set(-.2 * k * sm(.8, L, t), 0, .24 * k * s * sm(.5, L, t)); this.q.setFromEuler(this.e); this.p.y = -5.1 * (t / L) ** 1.9; O.move(dt, Math.max(150, b.ride.left), []); { const e = b.g.eye.clone().applyQuaternion(this.q).add(this.p); for (const m of this.sea.children) if (m.near) { m.position.x = e.x; m.position.z = e.z; } }
    if ((this.fire -= dt) < 0) { this.fire = .05; for (const e of [-1, 1]) { const p = this.at(e * rnd(3.4, 5), rnd(0, 1), rnd(-6, -3)); if (p.y < SEA + .2) p.y = SEA + .2; B.flame(p, 1.2); B.puff(p, { c: BLACK, s: .9, to: rnd(4, 6.5), life: rnd(1.6, 2.6), v: V(rnd(-.4, .8), rnd(1.6, 3), -1), a: .7, drag: .3 }); } const near = this.p.y < -1; for (let i = 0; i < (near ? 3 : 1); i++) B.foam(V(rnd(-4, 4), SEA + .15, rnd(-8, -3.2)), near ? 1.5 : .8); }
    if (t > this.bangs[0]) { this.bangs.shift(); const e = this.bangs.length % 2 ? 1 : -1, q = V(e * rnd(4, 9), SEA + rnd(.4, 2.5), rnd(-11, -6)); this.bang(q, 1.3, 'sea'); if (this.bangs.length % 2) b.ride.column?.(q, 12); }
  }
  /** A wheel is gone: it swings from side to side, leaves the road towards the beach, and turns over. */
  road(dt, t, far) {
    const { b, k } = this, B = b.blast, L = this.long, turn = L * .4, u = Math.max(0, (t - turn) / (L - turn)); this.run(dt, Math.max(3, this.v - dt * (t > turn ? 7 : 2)), far); this.e.set(-.1 * k * Math.sin(u * 3.14), k * (.2 * Math.sin(t * 6) * sm(0, .5, t) * (1 - u) + .45 * u), k * (.05 * Math.sin(t * 11) - (this.soft ? 1.1 : 3.5) * u ** 1.35)); this.q.setFromEuler(this.e);
    this.p.set(3.4 * sm(turn * .4, L, t), 1.5 * Math.sin(Math.min(1, u * 1.1) * Math.PI) + .5 * u, 0); /* it turns about its own middle, not about the feet */ const c = V(0, .5, 0); this.p.add(c).sub(c.applyQuaternion(this.q)); { const R = this.on = b.g.world.here; R.move(dt, b.ride.left, b.ride.long); R.kick = Math.max(R.kick, .8); }
    if ((this.fire -= dt) < 0) { this.fire = .04; const g = LOW + .15; for (const e of [-1, 1]) { B.dust(V(this.p.x + e * rnd(.8, 1.3), g, rnd(-3, -1.6)), 1.1); if (u < .8) B.spark(V(this.p.x + e, g, -2.2), 1, .5); } const p = this.at(rnd(-1, 1), .3, -2.6); B.flame(p, .8); B.puff(p, { c: BLACK, s: .6, to: rnd(3, 5), life: 1.5, v: V(0, 1.5, -2), a: .7, drag: .4 }); }
    if (t > this.bangs[0]) { this.bangs.shift(); this.bang(V(rnd(1.5, 3), LOW + .4, -4), 1.1, 'sand'); } for (const at of [.02, .45, .8]) if (u > at && (this.hits || 0) < at) { this.hits = at; b.g.sound.clang(V(0, 0, -2)); b.g.sound.thud(V(0, 0, -2)); b.place.shake(1); }
  }

  /** The tail is gone: it turns round and round, and comes down on the bank of the river. */
  bell(dt, t, far) {
    const { b, k, s } = this, B = b.blast, L = this.long, u = t / L, was = way.alt, S = b.g.world.bell; this.high ??= way.alt; if (!far) this.run(dt, this.v * Math.exp(-dt * .55), far); else B.side = this.v; const low = height(way.run, 0) + 1.25; way.alt = this.high + (low - this.high) * u ** 1.7; B.rise = was - way.alt; S.move(dt, b.ride.left, b.ride.long, u * .8);
    this.e.set(k * .16 * Math.sin(t * 2.1) * sm(0, .6, t), k * s * 7.4 * u ** 1.9 * sm(0, .5, t), k * (.2 * Math.sin(t * 2.7) * sm(0, .5, t) + .22 * s * sm(L * .6, L, t))); this.q.setFromEuler(this.e);
    if ((this.fire -= dt) < 0) { this.fire = .04; const p = this.at(rnd(-3.2, -2.4), rnd(1.5, 2.6), rnd(-2, -1)); B.puff(p, { c: BLACK, s: rnd(.7, 1.2), to: rnd(4, 7), life: rnd(1.4, 2.2), v: V(rnd(-1, 1), rnd(1, 3), rnd(-3, -1)), a: .8, drag: .3 }); if (Math.random() < .5) B.flame(p, .9); if (Math.random() < .3) B.spark(this.at(rnd(-1.6, 1.6), 2.5, -1.7), 1, .5); }
    if (t > this.bangs[0]) { this.bangs.shift(); this.bang(this.at(-4.5, 1.5, -5), .9, 'air'); if (!this.cry) { this.cry = true; b.g.sound.whistle(V(0, 3, -6), L); b.g.sound.alert(true); } } b.g.sound.wind(.3 + u * .4);
  }

  /** It is over. The player looks from outside at what is left. It lies to the right, where the sign with the score does not hide it. */
  rest() {
    const { b, kind } = this, W = b.g.world, B = b.blast, G = this.left = new THREE.Group(), M = b.M; this.after = true; this.fire = 0; this.q.identity(); this.p.set(0, 0, 0); for (const q of B.P) q.life = 0; B.films?.clear(); B.drift = 0; this.run(0, 0, true); b.g.sound.wind(.1);
    const [model, at, turn, size] = REST[kind], m = this.hulk = machine(model, M); this.size = size; m.position.set(...at); m.rotation.set(...turn, 'YXZ'); const bell = kind === 'bell', land = kind === 'road' || kind === 'snow' || kind === 'rail' || bell; if (bell) { /* the eyes are where somebody stands on the ground */ W.bell.bare = true; way.alt = height(way.run, 0) + .15; W.bell.move(0, 1e4); m.position.y += H(at[0], at[2]); } this.o = V(at[0], bell ? m.position.y - .3 : land ? LOW + .5 : SEA + .6, at[2]);
    for (const x of m.crew || []) x.visible = false; if (m.wing) m.wing.visible = false;
    m.traverse((x) => { if (!x.isMesh) return; const old = x.material; x.onBeforeRender = () => {}; if (old.transparent) { x.material = GONE; return; } /* a propeller that stands still */ x.material = !M.scorched ? M.burnt : old === M.hull ? M.scorched('hull') : old === M.planks ? M.scorched('planks') : old === M.iron ? old : M.scorched(model); }); G.add(m);
    if (land) W.here.bed.visible = false; else { if (kind === 'air') { W.sky.g.visible = false; W.ocean.make(); W.ocean.g.visible = true; FU.uGnd.value = -2.75; W.ocean.move(0); } else this.sea.visible = false; W.ocean.deck.visible = false; this.oil = Array.from({ length: 7 }, () => V(this.o.x + rnd(-5, 4) * size, SEA + .2, this.o.z + rnd(-1, 4) * size)); }
    b.g.scene.add(G); this.bang(this.o.clone(), 1.2 + size * .5, land ? 'sand' : 'sea');
  }
  burn(dt) {
    const { b, o, size: s, hulk: m } = this, B = b.blast, sea = this.oil; if (sea) { const d = Math.min(1, dt); m.position.y -= .035 * s * d; m.rotation.z += .004 * d; b.g.world.ocean.move(dt, 1e4, []); }
    if ((this.fire -= dt) > 0) return; this.fire = .1; for (let i = 0; i < 2; i++) B.flame(V(o.x + rnd(-1, 1) * s, o.y + rnd(.2, .8) * s, o.z + s * .6), 1.1 * s);
    B.puff(V(o.x + rnd(-.6, .6) * s, o.y + s, o.z), { c: BLACK, s: 1.3 * s, to: rnd(4.5, 6.5) * s, life: rnd(5, 7.5), v: V(rnd(.2, .7) * s, rnd(1.9, 2.6) * s, 0), a: .75, drag: .12, in: .08 });
    if (sea) { const p = sea[Math.floor(Math.random() * 7)]; B.flame(p, .8 * s); if (Math.random() < .3) B.soot(p, .7 * s); B.foam(V(o.x + rnd(-3, 3) * s, SEA + .1, o.z + rnd(1, 2) * s), .7 * s); }
    B.glow(V(o.x, o.y + .5 * s, o.z + s), 3 * s, [1.5, .6, .18], .4);
  }
  /** Everything back in its place, for the next game. */
  clear() { const W = this.b.g.world; this.left?.removeFromParent(); this.sea?.removeFromParent(); this.sea?.children.forEach((m) => { m.geometry.dispose(); m.material.dispose(); });  if (W.sky) W.sky.fall = 0; for (const x of [W.ocean?.deck, W.road?.bed, W.snow?.bed, W.bell?.bed, W.rail?.bed]) if (x) { x.visible = true; x.position.set(0, 0, 0); x.rotation.set(0, 0, 0); } this.b.g.sound.wind(0); }
}

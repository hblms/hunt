import * as THREE from 'three';
import { Geo, solid, rng } from './vox.js';
import { swimmer } from './models.js';

// Everything that waits behind the player: a pond, a cabin, a campfire and a windmill.
const POND = [-7.6, 4.6, 3.3], CABIN = [5.4, 9.6], FIRE = [-.9, 6.3], MILL = [19, 5];
const toMe = ([x, z]) => Math.atan2(-x, -z), turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** No tall grass here: it would hide the view. a is the direction from the player, d the distance. */
export const clear = (x, z) => { const a = Math.atan2(x, -z), d = Math.hypot(x, z), at = (p) => Math.atan2(p[0], -p[1]); return turn(a, at(POND)) < .47 || turn(a, at(CABIN)) < .27 || (turn(a, at(FIRE)) < .33 && d < 8.4); };
export const wet = (x, z, more = 0) => Math.hypot(x - POND[0], z - POND[1]) < POND[2] + more;
export const SHADOWS = [[CABIN[0] + 1.3, CABIN[1] - 1.6, 2.7], [MILL[0] + 1.4, MILL[1] - 1.8, 2.3]];
/** A builder that works in the thing's own directions; +z looks at the player. */
const local = (L, [x, z], ry) => (p, s, c, rz = 0, o = {}) => L.box([x + p[0] * Math.cos(ry) + p[2] * Math.sin(ry), p[1], z - p[0] * Math.sin(ry) + p[2] * Math.cos(ry)], s, c, { r: [0, ry, rz], ...o });

export function yard(L, P) {
  const R = rng(31);
  // the pond, in half-metre tiles with a sandy edge
  const [px, pz, pr] = POND; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const x = i * .5, z = j * .5, a = Math.atan2(z, x), r = Math.hypot(x, z) - pr - Math.sin(a * 3) * .3 - Math.sin(a * 5 + 1) * .18; if (r < 0) L.flat(px + x, .03, pz + z, .5, .5, P.water[(Math.floor(j / 1.5) + (R() > .8 ? 1 : 0) + 9) % 3]); else if (r < .55) L.flat(px + x, .02, pz + z, .5, .5, R() > .4 ? '#e0c98a' : '#d3b974'); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 1.1 + (i % 4) * .55, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r; L.box([x, .05, z], [.44, .03, .36], i % 2 ? '#3f9e4a' : '#56b655', { r: [0, a, 0] }); if (i % 3 === 0) L.box([x, .12, z], [.17, .12, .17], '#ff8fb0').box([x, .19, z], [.08, .05, .08], '#ffe14a'); }
  for (let i = 0; i < 34; i++) { const a = 1.5 + R() * 3.1, r = pr + .1 + R() * .5, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r, h = .7 + R() * .7; L.box([x, h / 2, z], [.05, h, .05], P.grass[i % 3], { r: [0, a, (R() - .5) * .16], skip: 'd' }); if (i % 2) L.box([x, h, z], [.1, .26, .1], '#7a4a2a'); }
  // the beaver's lodge at the far bank
  for (let i = 0; i < 46; i++) { const k = i / 46, a = R() * 6.28, r = (1 - k) * 1.35; L.box([px - 1.9 + Math.cos(a) * r, .1 + k * 1.05, pz + 1.7 + Math.sin(a) * r], [1.2 - k * .6, .11, .11], ['#8d5c34', '#74432a', '#a06c3e'][i % 3], { r: [0, a + 1.57, (R() - .5) * .5] }); }
  // the cabin
  { const b = local(L, CABIN, toMe(CABIN)), W = 4.4, D = 3.8, log = ['#a8693a', '#b67844'];
    for (let i = 0; i < 8; i++) { b([0, .15 + i * .3, 0], [W, .3, D], log[i % 2], 0, { skip: 'ud', vary: .02 }); for (const x of [-1, 1]) for (const z of [-1, 1]) b([x * W / 2, .15 + i * .3, z * D / 2], [.34, .24, .34], i % 2 ? '#8d5630' : '#c98a55'); }
    for (let i = 0; i < 6; i++) b([0, 2.5 + i * .25, 0], [W * (1 - (i + .6) / 6.4), .25, D - .02], log[i % 2], 0, { skip: 'ud', vary: .02 }); const s = .6; for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const q = .24 + i * .5; b([k * Math.cos(s) * q, 4.1 - Math.sin(s) * q + (i % 2) * .03, 0], [.54, .13, D + .9], i % 2 ? '#b5483a' : '#c95a48', -k * s); }
    b([1.15, 3.95, -.7], [.55, 1.5, .55], '#8a8f9c'); b([1.15, 4.72, -.7], [.68, .12, .68], '#6f7480'); b([0, .86, D / 2 + .03], [.95, 1.72, .08], '#5a3220'); b([.3, .85, D / 2 + .09], [.09, .09, .06], '#ffcf4a'); b([0, 1.77, D / 2 + .05], [1.15, .12, .12], '#f3ead6'); b([0, .06, D / 2 + .55], [1.7, .12, 1], '#8d5c34');
    for (const x of [-1.45, 1.45]) { b([x, 1.4, D / 2 + .02], [.96, .96, .06], '#f3ead6'); b([x, .84, D / 2 + .16], [1, .18, .26], '#74432a'); for (let i = -1; i < 2; i++) b([x + i * .28, 1, D / 2 + .18], [.17, .16, .17], P.flowers[(i + 4) % P.flowers.length]); } }
  // stepping stones from the stand to the door
  for (let i = 0; i < 9; i++) { const k = i / 8; L.box([1.5 + k * 2.6 + Math.sin(i * 2) * .2, .02, 1.9 + k * 4.4], [.52, .05, .4], i % 2 ? '#a9adb8' : '#959aa6', { r: [0, i, 0] }); }
  // the campfire with two logs to sit on
  const [fx, fz] = FIRE; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; L.box([fx + Math.cos(a) * .52, .09, fz + Math.sin(a) * .52], [.27, .2, .22], i % 2 ? '#8a8f9c' : '#a5a9b5', { r: [0, -a, 0] }); } for (const a of [.4, 1.5, 2.6]) L.box([fx, .16, fz], [.85, .13, .13], '#5a3220', { r: [0, a, .12] }); for (const [x, a] of [[-1.5, 1.2], [1.5, -1.2]]) L.box([fx + x, .2, fz + .4], [1.5, .36, .38], '#8d5c34', { r: [0, a, 0] });
  // the windmill
  { const b = local(L, MILL, toMe(MILL)); for (let i = 0; i < 9; i++) b([0, .45 + i * .9, 0], [3.5 - i * .19, .9, 3.5 - i * .19], i % 2 ? '#f3ead6' : '#e8dcc2', 0, { skip: 'd' }); b([0, 8.5, 0], [2.4, .9, 2.4], '#b5483a'); b([0, 9.1, 0], [1.6, .5, 1.6], '#c95a48'); b([0, 1.05, 1.76], [1.1, 2.1, .1], '#5a3220'); b([0, 7.6, 1.25], [.4, .4, 1], '#74432a'); b([0, 4.6, 1.42], [.95, 1.1, .1], '#74432a'); }
}

/** The parts that move or glow. There is one set for both worlds. */
export class Life {
  constructor(scene, mat) {
    this.g = new THREE.Group(); scene.add(this.g); this.mat = mat; const W = new Geo(2), c = local(W, CABIN, toMe(CABIN)), m = local(W, MILL, toMe(MILL)); for (const x of [-1.45, 1.45]) for (const i of [-1, 1]) for (const j of [-1, 1]) c([x + i * .2, 1.4 + j * .2, 1.94], [.35, .35, .03], '#ffffff', 0, { vary: 0 }); for (const i of [-1, 1]) m([i * .2, 4.6, 1.49], [.34, .85, .04], '#ffffff', 0, { vary: 0 });
    this.win = new THREE.MeshBasicMaterial({ fog: false }); this.g.add(solid(W.build(), this.win)); this.day = new THREE.Color('#9fd0ee'); this.lit = new THREE.Color('#ffd36a');
    const S = new Geo(7); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, s = Math.sin(a), q = Math.cos(a), at = (x, y) => [x * q - y * s, x * s + y * q, 0]; S.box(at(0, 2.2), [.2, 4.4, .14], '#74432a', { r: [0, 0, a] }).box(at(.55, 2.6), [.9, 3.4, .05], '#fffbe8', { r: [0, 0, a] }); for (let i = 0; i < 4; i++) S.box(at(.55, 1.2 + i * .95), [1, .08, .09], '#a06c3e', { r: [0, 0, a] }); }
    const ry = toMe(MILL); this.sails = solid(S.build(), mat); this.sails.position.set(MILL[0] + Math.sin(ry) * 1.8, 7.6, MILL[1] + Math.cos(ry) * 1.8); this.sails.rotation.set(0, ry, 0, 'YXZ'); this.g.add(this.sails); this.wind = .45; this.spin = 0;
    // a mother duck with three ducklings, and one more on its own
    this.ducks = [[2, .8, 0, 1], [3, .4, -.62, 1], [3, .4, -1.06, 1], [3, .4, -1.5, 1], [0, .8, 2.6, -1]].map(([k, s, off, way]) => { const d = solid(swimmer(k), mat); d.scale.setScalar(s); this.g.add(d); return { m: d, s, off, way, r: way > 0 ? 2.15 : 1.05, hop: 0 }; });
    const gm = new THREE.BufferGeometry(), gp = [], gi = []; for (const [r, y] of [[2.9, 0], [2.1, .004], [1.3, .008]]) { const b = gp.length / 3; gp.push(0, y, 0); for (let i = 0; i <= 16; i++) gp.push(Math.cos(i / 8 * Math.PI) * r, y, -Math.sin(i / 8 * Math.PI) * r); for (let i = 1; i <= 16; i++) gi.push(b, b + i, b + i + 1); } gm.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gm.setIndex(gi); this.warm = new THREE.Mesh(gm, new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0, depthWrite: false, fog: false })); this.warm.position.set(FIRE[0], .035, FIRE[1]); this.g.add(this.warm);
    const n = this.n = { fire: 10, smoke: 6, fly: 30 }, R = rng(5); this.bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ fog: false }), n.fire + n.smoke + n.fly); this.bits.frustumCulled = false; this.g.add(this.bits); this.o = new THREE.Object3D(); this.seed = Array.from({ length: this.bits.count }, () => [R(), R(), R(), R()]); const col = new THREE.Color(); for (let i = 0; i < this.bits.count; i++) this.bits.setColorAt(i, col.set(i < n.fire ? ['#ffe14a', '#ff9a2e', '#ff5a2e'][i % 3] : i < n.fire + n.smoke ? '#e4e6ee' : '#eaff7a'));
    const cr = toMe(CABIN), lx = 1.15, lz = -.7; this.top = new THREE.Vector3(CABIN[0] + lx * Math.cos(cr) + lz * Math.sin(cr), 4.8, CABIN[1] - lx * Math.sin(cr) + lz * Math.cos(cr));
  }
  update(t, dt, night) {
    this.wind += (.45 - this.wind) * Math.min(1, dt * .4); this.spin += this.wind * dt; this.sails.rotation.z = this.spin; this.win.color.copy(this.day).lerp(this.lit, Math.min(1, night * 1.4)); this.warm.material.opacity = night * (.12 + Math.sin(t * 9) * .015); this.warm.visible = night > .05;
    for (const d of this.ducks) { const a = (t * .16 / (d.r / 2) * d.way) + d.off / (d.r / 2) , x = POND[0] + Math.cos(a) * d.r, z = POND[1] + Math.sin(a) * d.r; d.hop = Math.max(0, d.hop - dt * 1.6); d.m.position.set(x, .27 * d.s / .8 + Math.sin(t * 2 + d.off * 5) * .015 + Math.sin(d.hop * Math.PI) * .7, z); d.m.rotation.y = -a - Math.PI / 2 * d.way + (d.hop > 0 ? d.hop * 6.283 : 0); }
    const { fire, smoke } = this.n, o = this.o; for (let i = 0; i < this.bits.count; i++) { const [a, b, c, e] = this.seed[i]; o.rotation.set(0, a * 6, 0);
      if (i < fire) { const k = (t * (1.1 + b * .5) + c) % 1, s = .24 * (1 - k); o.position.set(FIRE[0] + (a - .5) * .4 * (1 - k * .6) + Math.sin(t * 7 + i) * .02, .2 + k * .72, FIRE[1] + (e - .5) * .4 * (1 - k * .6)); o.scale.setScalar(s); }
      else if (i < fire + smoke) { const k = (t * .13 + (i - fire) / smoke) % 1; o.position.set(this.top.x + k * 1.4 + Math.sin(t + i) * .08, this.top.y + k * 2.6, this.top.z + k * .3); o.scale.setScalar(Math.sin(Math.min(1, k * 1.15) * Math.PI) * .42); }
      else { const front = i % 5 === 0, w = (front ? (a - .5) * 1.8 : 1 + a * 4.28) + Math.sin(t * .3 + c * 9) * .12, d = 3.2 + b * 6, on = Math.max(0, Math.sin(t * (1.1 + e) + c * 20)) * Math.min(1, Math.max(0, night - .3) * 2); o.position.set(Math.sin(w) * d, (front ? .5 : .7) + e * (front ? .5 : 1.7) + Math.sin(t * .9 + a * 20) * .2, -Math.cos(w) * d); o.scale.setScalar(on * .055); } o.updateMatrix(); this.bits.setMatrixAt(i, o.matrix); } this.bits.instanceMatrix.needsUpdate = true;
  }
  /** Shots that land behind: ducks on the pond hop and complain, the windmill spins faster. */
  poke(o, d) {
    const v = this._v ||= new THREE.Vector3(); for (const q of this.ducks) { v.copy(q.m.position); v.y += .15; v.sub(o); const l = v.length(); if (v.angleTo(d) < Math.atan(.5 / l)) { if (!q.hop) q.hop = 1; return { what: 'duck', p: q.m.position.clone() }; } }
    v.copy(this.sails.position).sub(o); if (v.angleTo(d) < Math.atan(3.6 / v.length())) { this.wind = Math.min(9, this.wind + 3); return { what: 'mill', p: this.sails.position.clone() }; } return null;
  }
}

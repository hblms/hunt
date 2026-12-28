import * as THREE from 'three';
import { Geo, solid } from './vox.js';
import { ell } from './models.js';

// Machines only. They all look towards +z.
const box = (x, y, z, a, b, c, d, e, f) => x >= a && x <= b && y >= c && y <= d && z >= e && z <= f;
const hull = new Geo(4).vox((x, y, z) => {
  const ax = Math.abs(x); if (box(ax, y, z, 0, 3, 7, 11, -14, -10)) return y === 9 && (z === -10 || ax === 3) ? '#20303a' : y === 11 ? '#4d5b62' : '#93a4ab'; if (box(ax, y, z, 0, 0, 12, 16, -13, -13)) return '#4d5b62';
  if (ax > 7 || y < 0 || z < -15) return; if (y <= 1) return ax <= 7 - (z > 12 ? 1 : 0) ? (y === 0 ? '#a8432f' : '#5d6f78') : null; if (y <= 6 && (ax >= 6 || z <= -14)) return y === 6 ? '#4d5b62' : (z + 30) % 6 === 0 ? '#6a7c85' : '#7d8f98';
}, [-7, 7, 0, 16, -15, 14], .3).build();
const ramp = new Geo(4).vox((x, y) => (Math.abs(x) <= 6 && y <= 8 ? (y === 8 || Math.abs(x) === 6 ? '#ffcf4a' : y % 3 === 1 ? '#5d6f78' : '#4d5b62') : null), [-6, 6, 0, 8, 0, 0], .3).build();
const jeep = new Geo(4).vox((x, y, z) => {
  const ax = Math.abs(x), w = Math.min(Math.hypot(y - 2.5, z - 7), Math.hypot(y - 2.5, z + 7)); if (ax >= 5 && ax <= 7 && w <= 3) return w < 1.3 ? '#c9c2a4' : '#26282a'; if (ax > 6) return;
  if (z === 11 && y >= 3 && y <= 6) return ax >= 3 && ax <= 4 && y >= 4 && y <= 5 ? '#fff2b0' : ax < 2 && y > 3 ? '#3a4228' : '#6f7d3f'; if (box(ax, y, z, 0, 6, 3, 5, -11, 10)) return y === 3 ? '#4f5a2e' : '#7d8c48'; if (box(ax, y, z, 0, 5, 6, 6, 2, 10)) return ax <= 1 && z > 4 && z < 8 ? '#ffffff' : '#8a9a52';
  if (z === 1 && y >= 6 && y <= 10) return ax === 5 || y === 10 ? '#4f5a2e' : '#bfe0ea'; if (y === 6 && z < 1 && (ax === 6 || z === -11)) return '#6f7d3f'; if (z === -4 && x === 0 && y >= 6 && y <= 10) return '#39422f'; if (x === 0 && y === 11 && z >= -6 && z <= 4) return '#2c3242'; if (ax <= 1 && y >= 10 && y <= 12 && z >= -6 && z <= -4) return '#39422f';
}, [-7, 7, 0, 12, -11, 11], .165).build();
const tankBody = new Geo(4).vox((x, y, z) => {
  const ax = Math.abs(x), az = Math.abs(z); if (ax >= 6 && ax <= 8 && y <= 5 && az <= 12 - (y < 2 ? 3 - y : 0) - (y === 5 ? 1 : 0)) return y > 0 && y < 5 && ax === 8 && (z + 30) % 5 < 3 && y < 4 ? '#7a7f64' : (z + y + 40) % 2 ? '#2b2e27' : '#383c32';
  if (ax <= 6 && y >= 3 && y <= 6 && az <= 11) return z === 11 && y > 4 && ax >= 4 ? '#fff2b0' : y === 6 ? '#6e7a42' : '#5d6838'; if (ax <= 8 && y === 6 && az <= 11) return '#77844a';
}, [-8, 8, 0, 6, -12, 12], .2).build();
const tankTop = new Geo(4).vox((x, y, z) => { const ax = Math.abs(x); if (y >= 0 && y <= 3 && ell(x, y, z, 0, 0, -1, 5.4, 4.6, 6)) return y === 3 ? '#77844a' : '#6e7a42'; if (y === 4 && Math.hypot(x - 1, z + 2) < 2.1) return '#4b552d'; if (ax <= 1 && (y === 1 || y === 2) && z >= 4 && z <= 16) return z > 14 ? '#2b2e27' : '#4b552d'; if (y === 1 && z === 4 && ax > 2 && ax < 5) return '#ffcf4a'; }, [-6, 6, 0, 4, -8, 16], .2).build();
const planeBody = new Geo(4).vox((x, y, z) => {
  const ax = Math.abs(x); if (z >= 11 && z <= 12 && Math.hypot(x, y) < 1.6) return '#ffcf4a'; if (y >= 2 && y <= 3 && ax <= 1 && z >= -2 && z <= 3) return z === 0 ? '#5d6b72' : '#bfe8f4'; if (ell(x, y, z, 0, 0, 0, 2.8, 2.7, 12)) return z > 8 ? '#c8412f' : y < -1 ? '#c3ccd0' : '#8b98a0';
  if (y === -1 && ax <= 16 && z >= (ax > 13 ? 1 : 0) && z <= 5 - (ax > 10 ? 1 : 0)) return Math.hypot(ax - 11, z - 2.5) < 1.9 ? '#c8412f' : ax === 16 ? '#ffcf4a' : '#8b98a0'; if (y === 0 && ax <= 6 && z >= -12 && z <= -10) return '#7a878f'; if (x === 0 && y >= 0 && y <= 6 && z >= -12 && z <= -9 + (y < 3 ? 1 : 0)) return y > 3 ? '#c8412f' : '#7a878f';
}, [-16, 16, -3, 6, -12, 12], .28).build();
const prop = new Geo(4).box([0, 0, 0], [2.7, .2, .06], '#39454b', { vary: 0 }).box([0, 0, 0], [.2, 2.7, .06], '#39454b', { vary: 0 }).build();
const heliBody = new Geo(4).vox((x, y, z) => {
  const ax = Math.abs(x); if (ell(x, y, z, 0, 0, 0, 4.4, 4.6, 7.4)) return z > 2 && y > -2 ? (ax === 0 || y === 1 ? '#4a5738' : '#bfe8f4') : y > 2 ? '#7c8d58' : '#69794a'; if (ax <= 1 && y >= 0 && y <= 2 && z < 0 && z >= -23) return z % 6 === 0 ? '#ffcf4a' : '#69794a'; if (x === 0 && y >= 0 && y <= 7 && z <= -21 && z >= -23) return '#4a5738'; if (ax <= 4 && y === 1 && z <= -20 && z >= -21) return '#4a5738';
  if (ax === 4 && y === -7 && z >= -6 && z <= 7) return '#2f3626'; if (ax >= 3 && ax <= 4 && y < -3 && y > -7 && (z === -3 || z === 4)) return '#2f3626'; if (x === 0 && z === 0 && y > 4 && y < 8) return '#2f3626'; if (ax >= 5 && ax <= 6 && Math.abs(y + 1) <= 1 && z >= -3 && z <= 4) return z === 4 ? '#c8412f' : '#3e4a30';
}, [-6, 6, -7, 7, -23, 8], .23).build();
const rotor = new Geo(4).box([0, 0, 0], [8.6, .07, .34], '#2f3626', { vary: 0 }).box([0, 0, 0], [.34, .07, 8.6], '#2f3626', { vary: 0 }).box([0, -.06, 0], [.5, .16, .5], '#4a5738', { vary: 0 }).build();
const shipBody = new Geo(4).vox((x, y, z) => {
  const ax = Math.abs(x), w = z > 10 ? 4 - (z - 10) * .3 : z < -18 ? 3 : 4; if (y >= 0 && y <= 4 && ax <= w - (y === 0 ? 1 : 0) && z <= 21 + y * .5) return y === 0 ? '#a8432f' : y === 4 ? '#6d7b82' : '#84939a'; if (box(ax, y, z, 0, 3, 5, 7, -7, 6)) return y === 6 && (z + 20) % 3 === 0 ? '#ffe9a8' : '#9aa8ae'; if (box(ax, y, z, 0, 2, 8, 10, -1, 5)) return y === 9 ? '#20303a' : '#9aa8ae';
  if (box(ax, y, z, 0, 1, 8, 12, -6, -4)) return y > 10 ? '#26282a' : '#c8412f'; if (x === 0 && z === 1 && y > 10 && y < 17) return '#4d5b62'; if (ax <= 2 && z === 1 && y === 14) return '#4d5b62';
}, [-4, 4, 0, 16, -22, 23], .8).build();
const shipGun = new Geo(4).box([0, .6, 0], [3, 1.5, 3], '#5d6b72').box([-.6, .9, 3], [.42, .42, 4], '#39454b').box([.6, .9, 3], [.42, .42, 4], '#39454b').build();
const crate = new Geo(4).vox((x, y, z) => { const e = [x, y, z].filter((v) => Math.abs(v) === 3).length; return e > 1 ? '#74432a' : (Math.abs(x) <= 1) !== (Math.abs(y) <= 1) || (Math.abs(x) <= 1 && Math.abs(y) <= 1) ? '#8fe14f' : '#c98a4a'; }, [-3, 3, -3, 3, -3, 3], .2).vox((x, y, z) => { const r = Math.hypot(x, z); if (y >= 0 && Math.abs(Math.hypot(x, y * 1.25, z) - 8) < .62) return Math.floor((Math.atan2(z, x) + 3.15) / .7854) % 2 ? '#ffffff' : '#ff5a43'; return null; }, [-9, 9, 0, 8, -9, 9], .24, { at: [0, 2.7, 0] }).box([-.95, 1.7, 0], [.04, 2.3, .04], '#fffbe8', { r: [0, 0, .5] }).box([.95, 1.7, 0], [.04, 2.3, .04], '#fffbe8', { r: [0, 0, -.5] }).build();
const shell = new Geo(4).vox((x, y, z) => (Math.hypot(x, y, z) <= 3.3 ? (Math.abs(y) < 1 ? '#ff5a43' : '#26282a') : null), [-3, 3, -3, 3, -3, 3], .13).build();

/** mat is the shared material, so the hour of the day tints every machine. */
export function machine(k, mat) {
  const g = new THREE.Group(), add = (geo, x = 0, y = 0, z = 0) => { const m = solid(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  if (k === 'boat') { add(hull); g.ramp = add(ramp, 0, .3, 4.35); g.colors = ['#7d8f98', '#5d6f78', '#a8432f', '#ffcf4a']; } else if (k === 'jeep') { add(jeep); g.colors = ['#7d8c48', '#26282a', '#bfe0ea', '#fff2b0']; } else if (k === 'tank') { add(tankBody); g.top = add(tankTop, 0, 1.4, 0); g.colors = ['#6e7a42', '#2b2e27', '#77844a', '#ffcf4a']; }
  else if (k === 'plane') { add(planeBody); g.prop = add(prop, 0, 0, 3.6); g.colors = ['#8b98a0', '#c8412f', '#c3ccd0', '#ffcf4a']; } else if (k === 'heli') { add(heliBody); g.prop = add(rotor, 0, 1.85, 0); g.colors = ['#69794a', '#bfe8f4', '#2f3626', '#ffcf4a']; } else if (k === 'ship') { add(shipBody); g.guns = [add(shipGun, 0, 4, 11.5), add(shipGun, 0, 4, -13)]; g.colors = ['#84939a', '#6d7b82', '#a8432f', '#20303a']; }
  else if (k === 'crate') { add(crate); g.colors = ['#c98a4a', '#8fe14f', '#ffffff', '#ff5a43']; } else { add(shell); g.colors = ['#26282a', '#ff5a43', '#ff9a2e']; } return g;
}
export const KINDS = ['boat', 'jeep', 'tank', 'plane', 'heli', 'ship', 'crate', 'shell'];

/** The twin gun on its post. The origin is the pivot, -z is forward. */
export function makeTurret() {
  const g = new THREE.Group(), O = { vary: 0 }, gm = '#5d6b76', gd = '#333d45', b = new Geo(), hot = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), arms = new THREE.Group(), q = new Geo();
  b.box([0, -.01, -.1], [.27, .13, .4], '#66703f', O).box([0, .07, -.12], [.15, .05, .3], gd, O).box([0, -.12, -.1], [.12, .12, .16], gd, O).box([0, -.085, -.55], [.075, .075, .75], '#4a555d', O).box([0, -.085, -.95], [.1, .1, .1], gd, O); for (const x of [-.17, .17]) b.box([x, .02, .17], [.034, .16, .034], '#3a2a20', O).box([x * .72, -.05, .13], [.1, .02, .1], gd, O).box([x * .72, .09, .13], [.1, .02, .1], gd, O); const hn = new Geo(); for (const x of [-.17, .17]) hn.box([x, .02, .185], [.075, .1, .08], '#f2b38a', O).box([x * 1.02, 0, .25], [.085, .09, .08], '#3f7fd6', O); g.hands = solid(hn.build()); g.add(g.hands);
  b.box([-.2, .0, -.12], [.12, .15, .22], '#4f5a2e', O).box([.2, .0, -.12], [.12, .15, .22], '#4f5a2e', O).box([0, .13, -.24], [.012, .07, .012], gd, O); for (const [x, y, w, h] of [[-.05, .2, .012, .1], [.05, .2, .012, .1], [0, .25, .1, .012], [0, .155, .1, .012]]) b.box([x, y, -.24], [w, h, .012], gd, O); g.add(solid(b.build()));
  for (const x of [-.085, .085]) { q.box([x, .02, -.75], [.05, .05, 1.0], gm, O).box([x, .02, -.5], [.085, .085, .42], gd, O).box([x, .02, -1.27], [.075, .075, .1], gd, O).box([x, .02, -1.322], [.03, .03, .004], '#0b0c12', O); for (let i = 0; i < 4; i++) q.box([x, .02, -.76 - i * .1], [.07, .07, .025], '#77858f', O); } arms.add(solid(q.build(), hot)); g.add(arms);
  const fl = new Geo().box([0, 0, -.06], [.16, .16, .16], '#fff6c8', O).box([0, 0, -.2], [.09, .09, .22], '#ffd24a', O).box([.1, 0, -.04], [.09, .05, .05], '#ff9a2e', O).box([-.1, 0, -.04], [.09, .05, .05], '#ff9a2e', O).box([0, .1, -.04], [.05, .09, .05], '#ff9a2e', O).build(); g.flash = [-.085, .085].map((x) => { const m = solid(fl); m.position.set(x, .02, -1.36); m.visible = false; g.add(m); return m; });
  // the heat of the barrels, as a bar of light right in front of the eyes
  const bar = new THREE.MeshBasicMaterial({ fog: false }), m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), bar), back = new THREE.Mesh(new THREE.BoxGeometry(.226, .034, .01), new THREE.MeshBasicMaterial({ color: '#17171f', fog: false })); back.position.set(0, .115, .06); g.add(back, m); const red = new THREE.Color('#ff5030'), wh = new THREE.Color('#ffffff'), c1 = new THREE.Color('#8fe14f'), c2 = new THREE.Color('#ffb03a');
  g.heat = (h, locked) => { hot.color.copy(wh).lerp(red, Math.max(0, h - .35) * 1.2); const w = Math.max(.002, h * .214); m.scale.set(w, .022, .012); m.position.set(-.107 + w / 2, .115, .063); bar.color.copy(locked ? red : c1).lerp(c2, locked ? 0 : h); }; g.arms = arms; return g;
}

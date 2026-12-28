import * as THREE from 'three';
import { Geo, solid } from './vox.js';

export const ell = (x, y, z, cx, cy, cz, a, b, c) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 + ((z - cz) / c) ** 2 <= 1;
export const DUCKS = [
  { head: '#1f8f5a', chest: '#8a4b2d', back: '#5b4a44', wing: '#3667c9' },
  { head: '#7a3fa0', chest: '#d9b04a', back: '#3d3a52', wing: '#e2574c' },
  { head: '#d2472f', chest: '#f0d9a8', back: '#6f7480', wing: '#2b2f3c' },
  { head: '#ffdc3a', chest: '#ffb81f', back: '#f7a90c', wing: '#fff3b0' },
];
const DS = .082;
const duckGeo = DUCKS.map((P, n) => {
  const body = new Geo(5 + n).vox((x, y, z) => {
    const az = Math.abs(z);
    if (x >= 11 && x <= 14 && y >= 4 && y <= 5 && az <= 1) return y === 5 && x < 13 ? '#ffb03a' : '#f08a1e';
    if (x >= 9 && x <= 10 && y >= 6 && y <= 7 && az >= 2 && az <= 3) return az === 3 || ell(x, y, z, 9, 5.4, 0, 3.2, 3.3, 3.2) ? (x === 10 && y === 6 ? '#16161c' : '#ffffff') : null;
    if (ell(x, y, z, 9, 5.4, 0, 3, 3.1, 2.9)) return P.head;
    if (x >= 5 && x <= 7 && y >= 1 && y <= 4 && az <= 2) return x === 6 ? '#ffffff' : (y > 2 ? P.head : P.chest);
    if (ell(x, y, z, 0, 0, 0, 7.6, 3.5, 3.5)) return x > 3 ? P.chest : y < -1 ? '#f2e6cc' : P.back;
    if (x <= -6 && x >= -10 && az <= 2 && y >= 0 && y <= 1 + (-6 - x) * .4) return x < -8 ? '#ffffff' : P.back;
    if (x >= -6 && x <= -4 && y <= -3 && y >= -5 && (az === 1 || az === 2)) return '#f08a1e';
  }, [-11, 14, -6, 9, -4, 4], DS).build();
  const wing = (k) => new Geo(9).vox((x, y, z) => {
    const a = z * k; if (a < 0 || a > 10) return; if (y !== 0 && !(y === 1 && a < 4)) return;
    if (x >= -4 + (a > 7 ? a - 7 : 0) && x <= 3 - (a > 5 ? (a - 5) * .7 : 0)) return x <= -3 || a > 8 ? '#ffffff' : a > 5 ? P.wing : P.back;
  }, [-5, 4, 0, 1, -10, 10], DS).build();
  return { body, l: wing(1), r: wing(-1) };
});
/** Faces +x. Call flap(t) every frame. */
export function makeDuck(kind) {
  const g = new THREE.Group(), q = duckGeo[kind], tilt = new THREE.Group(), l = solid(q.l), r = solid(q.r); tilt.add(solid(q.body), l, r); l.position.set(0, .1, 3 * DS); r.position.set(0, .1, -3 * DS); g.add(tilt);
  g.tilt = tilt; g.flap = (a) => { l.rotation.x = -a; r.rotation.x = a; }; g.colors = ['#ffffff', DUCKS[kind].back, '#ffe9b8', DUCKS[kind].head, '#ffffff', DUCKS[kind].wing]; return g;
}
/** A duck sitting on the water with its wings folded, in one piece. */
export function swimmer(kind) {
  const q = duckGeo[kind], pos = [], col = [], idx = [], v = new THREE.Vector3(); for (const [geo, z, a] of [[q.body, 0, 0], [q.l, 3.2 * DS, 1.42], [q.r, -3.2 * DS, -1.42]]) { const b = pos.length / 3, p = geo.attributes.position, c = geo.attributes.color; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (a) { v.x -= .08; v.multiplyScalar(.72); v.applyAxisAngle(new THREE.Vector3(1, 0, 0), a); v.y += .14; v.z += z; } pos.push(v.x, v.y, v.z); col.push(c.getX(i), c.getY(i), c.getZ(i)); } for (const i of geo.index.array) idx.push(i + b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
const PLATES = { plate: ['#26222a', '#ff6f1f', '#ff8433', '#ffa95c'], gold: ['#8a5a00', '#ffc21f', '#ffdc3a', '#fff3b0'], rabbit: ['#ffffff', '#3f7fd6', '#6fb8ff', '#ffffff'], tower: ['#26222a', '#e23d6d', '#ff6f91', '#ffd0dc'] };
const plateGeo = {}; for (const k in PLATES) { const c = PLATES[k]; plateGeo[k] = new Geo(2).vox((x, y, z) => { const r = Math.hypot(x, z); if (y === 0 && r <= 6.4) return r > 5 ? c[0] : c[1]; if (y === 1 && r <= 4.6) return c[2]; if (y === 2 && r <= 2.4) return c[3]; }, [-7, 7, 0, 2, -7, 7], .078).build(); }
export function makePlate(kind = 'plate') { const g = new THREE.Group(), m = solid(plateGeo[kind]); g.add(m); g.spin = m; g.colors = [...PLATES[kind]]; return g; }

const bullGeo = new Geo(3).vox((x, y, z) => { const r = Math.hypot(x, y); if (r > 7.4) return y < -6 && y > -30 && Math.abs(x) <= 0 && z === 0 ? '#74432a' : null; if (z === 1) return r < 2.3 ? '#ffe14a' : null; return r < 2.3 ? '#ffe14a' : r < 4.2 ? '#fffbe8' : r < 6 ? '#e5483a' : '#fffbe8'; }, [-8, 8, -30, 8, 0, 1], .078).build();
/** A round tin target on a stick. */
export function makeBull() { const g = new THREE.Group(); g.add(solid(bullGeo)); g.colors = ['#e5483a', '#fffbe8', '#ffe14a']; return g; }
export const tree = (geo, at, size, blobs, H, cols) => geo.vox((x, y, z, R) => {
  for (const [cx, cy, cz, a, b] of blobs) if (ell(x, y, z, cx, cy, cz, a + (R() - .5) * .9, b, a)) return y < cy - b * .25 ? cols[0] : R() > .72 ? cols[2] : cols[1];
  const t = 2.4 + Math.max(0, 5 - y) * .35; if (y <= H && Math.abs(x) <= t && Math.abs(z) <= t) return R() > .7 ? '#5a3220' : '#74432a';
}, [-20, 20, 0, 44, -12, 12], size, { at });

export function makeBeaver() {
  const g = new Geo(8).vox((x, y, z) => {
    const ax = Math.abs(x);
    if (z >= 5 && z <= 7 && ax <= 1 && y >= 4 && y <= 6) return x === 0 && y < 6 ? '#e8e0c4' : '#fffbe8';
    if (z >= 6 && z <= 7 && ax <= 1 && y >= 9 && y <= 10) return '#241a18';
    if (z >= 3 && z <= 6 && ax <= 4 && ell(x, y, z, 0, 7.6, 3, 4.6, 2.7, 4)) return '#e0b080';
    if (z >= 4 && z <= 5 && ax >= 2 && ax <= 4 && y >= 11 && y <= 13) return ax === 3 && y <= 12 ? '#1d1413' : '#ffffff';
    if (ell(ax, y, z, 5.4, 15, 0, 1.9, 1.9, 1.3)) return z > 0 ? '#e0a08a' : '#5e371f';
    if (ell(x, y, z, 0, 9, 0, 6.6, 6.3, 5.2)) return '#9a6238';
    if (ell(ax, y, z, 4.5, 1, 5, 2, 2, 2)) return '#6f4326';
    if (ell(x, y, z, 0, -3, 0, 7, 8, 5)) return z > 3 && ax < 4 ? '#e0b080' : '#8f5a34';
  }, [-9, 9, -10, 18, -6, 8], .08).build();
  return solid(g);
}

export function makeGun() {
  const g = new THREE.Group(), body = new THREE.Group(), barrel = new THREE.Group(), O = { vary: 0 }, gm = '#5b6780', gd = '#2c3242', wd = '#a8592b', wl = '#c97538';
  // the origin is where the trigger finger sits, -z is forward
  barrel.add(solid(new Geo().box([-.016, .012, -.4], [.028, .028, .66], gm, O).box([.016, .012, -.4], [.028, .028, .66], gm, O).box([0, .029, -.4], [.01, .008, .66], gd, O).box([0, .038, -.72], [.014, .014, .014], '#ffe14a', O).box([-.016, .012, -.7305], [.018, .018, .002], '#0b0c12', O).box([.016, .012, -.7305], [.018, .018, .002], '#0b0c12', O).box([0, -.018, -.24], [.052, .036, .24], wl, O).build()));
  body.add(solid(new Geo().box([0, .004, -.01], [.06, .046, .13], '#ffcf4a', O).box([0, 0, .09], [.046, .046, .08], wd, O).box([0, -.02, .16], [.044, .06, .08], wl, O).box([0, -.04, .25], [.044, .09, .11], wd, O).box([0, -.034, .0], [.01, .03, .012], gd, O).box([0, -.048, .02], [.012, .008, .06], gd, O).build()));
  const hand = solid(new Geo().box([0, -.045, .07], [.075, .07, .085], '#f2b38a', O).box([0, -.05, .125], [.085, .085, .05], '#3f7fd6', O).build()); body.add(hand);
  const pivot = new THREE.Group(); pivot.position.set(0, -.015, -.07); barrel.position.set(0, .015, .066); pivot.add(barrel); g.add(body, pivot);
  const flash = solid(new Geo().box([0, 0, 0], [.13, .13, .13], '#fff6c8', O).box([0, 0, -.12], [.08, .08, .16], '#ffd24a', O).box([.09, 0, 0], [.08, .05, .05], '#ff9a2e', O).box([-.09, 0, 0], [.08, .05, .05], '#ff9a2e', O).box([0, .09, 0], [.05, .08, .05], '#ff9a2e', O).build()); flash.position.set(0, .015, -.82); flash.visible = false; g.add(flash);
  g.hinge = pivot; g.flash = flash; g.muzzle = new THREE.Vector3(0, .015, -.75); return g;
}
const wingGeo = ['#ff8a3c', '#6fb8ff', '#ffe14a'].map((c) => new Geo().box([.03, 0, 0], [.06, .006, .07], c, { vary: 0 }).box([.035, .004, .012], [.025, .004, .03], '#ffffff', { vary: 0 }).build());
export function makeButterfly(i) { const g = new THREE.Group(), a = solid(wingGeo[i % 3]), b = solid(wingGeo[i % 3]); b.rotation.y = Math.PI; const p = new THREE.Group(), q = new THREE.Group(); p.add(a); q.add(b); g.add(p, q, solid(new Geo().box([0, 0, 0], [.012, .012, .07], '#2b2430', { vary: 0 }).build())); g.flap = (v) => { p.rotation.z = v; q.rotation.z = -v; }; return g; }
export const makeHand = () => solid(new Geo().box([0, 0, 0], [.08, .06, .1], '#f2b38a', { vary: 0 }).box([.045, .012, -.02], [.03, .03, .05], '#e8a47a', { vary: 0 }).box([0, 0, .07], [.09, .08, .05], '#3f7fd6', { vary: 0 }).build());

import * as THREE from 'three';
import { Geo, solid, rng } from './vox.js';
import { Pix, DUCK } from './pixel.js';

// The beach, seen from inside a bunker. The sea is in front (-z) and everything arrives from there.
export const SHORE = 38, SEA = -2.6, SLOTS = [-27, -18, -9, 0, 9, 18, 27];
/** Height of the sand. */
export const H = (x, z) => { const s = Math.min(1, Math.max(0, (-z - 8) / (SHORE - 8))); return -.25 - s * 2.2 + Math.sin(x * .21 + z * .3) * .14 * Math.sin(s * Math.PI) - Math.max(0, -z - SHORE) * .1; };

const palm = (L, [x, z], h, lean) => {
  const y0 = H(x, z); let px = x; for (let i = 0; i < 9; i++) { const k = i / 8; px = x + lean * k * k; L.box([px, y0 + (k * .89 + .055) * h, z], [.34 - k * .1, h / 8.4, .34 - k * .1], i % 2 ? '#8d6238' : '#a3743f'); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + x; for (let j = 0; j < 4; j++) { const r = .35 + j * .5, drop = [.12, .16, -.02, -.42][j]; L.box([px + Math.cos(a) * r, y0 + h + drop, z + Math.sin(a) * r], [.58, .09, .42 - j * .07], ['#3f9e4a', '#57b84e', '#7fce5a'][(i + j) % 3], { r: [0, -a, [.12, -.1, -.5, -.85][j]] }); } }
  for (let i = 0; i < 3; i++) L.box([px + Math.cos(i * 2.1) * .24, y0 + h - .2, z + Math.sin(i * 2.1) * .24], [.2, .2, .2], '#5a3a22');
};

/** Everything that stands still, in one mesh, plus the sea and the foam that move by themselves. */
export function shore(g, P, land, swell) {
  const L = new Geo(3), R = rng(52), S = P.sand;
  for (let z = -2.5; z > -SHORE - 4; z -= 1.5) for (let x = -63; x <= 63; x += 1.5) { if (Math.abs(x) > 8 - z * 1.7) continue; const y = Math.round(H(x, z) / .12) * .12, wet = -z > SHORE - 4.5 + Math.sin(x * .3) * 1.4; L.flat(x, y, z, 1.5, 1.5, wet ? S[3] : S[Math.floor(R() * 2.4)], .96 + R() * .06); }
  for (let i = 0; i < 70; i++) { const z = -9 - R() * 27, x = (R() - .5) * -z * 2.4, k = .1 + R() * .16; L.box([x, H(x, z) + k * .3, z], [k * 1.4, k, k], i % 3 ? '#b9a27a' : '#fff6e4', { r: [0, i, 0] }); }
  // steel crosses between the landing places
  for (const x of [-31, -22.5, -13.5, -4.5, 4.5, 13.5, 22.5, 31]) for (const dx of [-1.1, 1.1]) { const q = x + dx, z = -29 + Math.sin(x * 3 + dx) * 2.4, y = H(q, z) + .55; for (const r of [[.8, 0, .6], [-.8, .9, 0], [0, .4, -.9]]) L.box([q, y, z], [.17, 1.9, .17], '#6b4a3c', { r }); }
  palm(L, [-14.5, -9], 5.4, 1.1); palm(L, [15.5, -9.5], 5.9, -1.2); palm(L, [-17, -11], 4.4, -.8); palm(L, [-37, -22], 6, 1.4); palm(L, [38, -23], 5.6, 1); palm(L, [41, -25], 6.4, -1.2);
  // islands on the horizon
  for (const [cx, cz, w, h] of [[-118, -150, 62, 17], [-70, -190, 40, 9], [96, -170, 74, 21], [36, -205, 30, 7]]) for (let i = -4; i <= 4; i++) { const k = 1 - (Math.abs(i) / 4.6) ** 2, hh = Math.max(2, Math.round(h * k * (.72 + R() * .4) / 2) * 2); L.box([cx + i * w / 9, SEA + hh / 2 - .5, cz + Math.abs(i)], [w / 8.6, hh + 1, 12], P.hills[(i + 5) % 2], { skip: 'db' }); if (hh > 11) L.box([cx + i * w / 9, SEA + hh + .6, cz + Math.abs(i)], [w / 8.6, 1.6, 12], P.far, { skip: 'db' }); }
  room(L, R); g.add(solid(L.build(), land));
  const W = new Geo(8); for (let z = -SHORE + 1; z > -205;) { const s = 1.5 + (-z - SHORE) * .045; for (let x = -Math.ceil(-z * 1.75 / s) * s; x < -z * 1.75; x += s) W.flat(x, SEA, z - s / 2, s, s, R() < .035 ? '#e9fbf5' : P.water[Math.floor(R() * 3)], .97 + R() * .06); z -= s; }
  g.seaMat = new THREE.MeshBasicMaterial({ vertexColors: true }); g.seaMat.onBeforeCompile = (s) => { s.uniforms.uT = swell; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += sin(uT*1.1 + position.x*.22 + position.z*.31) * .11 + sin(uT*.7 - position.x*.13 + position.z*.17) * .09;'); }; g.add(solid(W.build(), g.seaMat));
  const F = new Geo(5); for (let x = -62; x < 62; x += .8) { const e = Math.sin(x * .23) * .8 + Math.sin(x * .61) * .5; F.flat(x, 0, e, .84, .5 + R() * .7, '#fffdf5'); if (R() < .4) F.flat(x, .01, e - 1.6 - R(), .8, .3, '#dff5f0'); } g.foam = solid(F.build(), land); g.foam.position.set(0, SEA + .3, -SHORE); g.add(g.foam);
  // the lamp and the poster inside
  g.lamp = new THREE.MeshBasicMaterial({ fog: false, color: '#ffe9b0' }); const lm = new THREE.Mesh(new THREE.BoxGeometry(.2, .16, .2), g.lamp); lm.position.set(-1.7, 2.5, .3); g.add(lm);
  const po = new Pix(60, 44, .02).draw((p) => { p.rect(0, 0, 60, 44, '#efe4c8'); p.rect(3, 3, 54, 38, '#c8412f'); p.icon(DUCK, 13, 10, '#ffe14a', 3); }); po.mesh.position.set(.2, 1.85, 2.24); po.mesh.rotation.y = Math.PI; g.add(po.mesh);
}

/** The bunker: a sill in front, a roof, and a small room behind. */
function room(L, R) {
  const out = ['#a39d8f', '#989284', '#aea897'], inn = ['#827d71', '#79746a', '#8b8679'], c = (a) => a[Math.floor(R() * 3)], O = { vary: .02 };
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) L.box([-2.97 + i * .66, -.3 + j * .45, -1.78], [.65, .44, .5], c(out), O); L.box([0, .99, -1.8], [6.7, .1, .66], '#bcb6a5', O);
  for (let i = 0; i < 7; i++) L.box([-3 + i, 3.2, -1.75], [.99, .5, .56], c(out), O); for (const k of [-1, 1]) for (let j = 0; j < 4; j++) L.box([k * 2.98, 1.28 + j * .49, -1.78], [.54, .48, .52], c(out), O);
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) L.box([k * 3.35, .3 + j * .6, -1 + i], [.3, .59, .99], c(inn), O); for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) L.box([-3 + i, .3 + j * .6, 2.42], [.99, .59, .3], c(inn), O);
  for (let i = 0; i < 9; i++) L.box([0, -.04, -1.3 + i * .44], [6.6, .08, .43], i % 2 ? '#7a5636' : '#6d4c2f', O); for (let i = 0; i < 7; i++) L.box([-3 + i, 3.02, .4], [.98, .1, 4], c(inn), O); for (const z of [-.9, .5, 1.8]) L.box([0, 2.88, z], [6.5, .18, .2], '#5f4227', O);
  L.box([-1.7, 2.7, .3], [.03, .3, .03], '#2c2622', O).box([-1.7, 2.6, .3], [.34, .05, .34], '#3b4a3a', O);
  // sandbags on both ends of the sill
  for (const k of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 3 - r; i++) L.box([k * (1.72 + (i + r * .5) * .42), 1.12 + r * .16, -1.84], [.4, .16, .3], ['#c4a873', '#b79a68', '#d0b684'][(i + r) % 3], { r: [0, (R() - .5) * .2, 0] });
  // the post under the gun, a shelf of shells, crates, a table with a radio
  L.box([0, .5, -.92], [.17, 1.06, .17], '#39444a', O).box([0, .05, -.92], [.6, .1, .6], '#2f373c', O);
  L.box([2.9, 1.0, .9], [.5, .06, 1.7], '#74432a', O).box([2.9, 1.7, .9], [.5, .06, 1.7], '#74432a', O); for (let i = 0; i < 12; i++) { const y = i < 6 ? 1.03 : 1.73, z = .25 + (i % 6) * .26; L.box([2.88, y + .15, z], [.13, .3, .13], '#d8a43a', O).box([2.88, y + .36, z], [.1, .12, .1], '#c8412f', O); }
  L.box([2.3, .33, 1.9], [.7, .66, .6], '#9a6a3a').box([2.3, .33, 1.59], [.5, .12, .02], '#ffcf4a', O).box([1.55, .24, 1.95], [.6, .48, .5], '#8d5c34').box([-2.6, .8, 1.1], [.9, .07, 1.5], '#8d5c34', O); for (const z of [.45, 1.75]) L.box([-2.3, .4, z], [.08, .78, .08], '#74432a', O);
  L.box([-2.72, 1.03, 1.1], [.4, .4, .62], '#5b6a4a', O).box([-2.51, 1.08, 1.1], [.02, .16, .4], '#ffdca0', O).box([-2.51, .92, .98], [.03, .07, .07], '#e9e2cc', O).box([-2.51, .92, 1.22], [.03, .07, .07], '#e9e2cc', O).box([-2.75, 1.5, .86], [.02, .6, .02], '#c9c9d2', O);
}

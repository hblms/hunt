import * as THREE from 'three';
import { Geo, solid, paint, rng } from './vox.js';
import { tree } from './models.js'; import { Place } from './real/place.js'; import { stock } from './real/stock.js'; import { Meadow } from './real/meadow.js'; import { Road, way } from './real/road.js'; import { U as FU } from './real/film.js'; import { Ocean } from './real/ocean.js'; import { Sky } from './real/sky.js'; import { Bell } from './real/bell.js'; import { Rail } from './real/rail.js'; import { setSea } from './real/place.js'; import { Snow } from './real/snow.js'; import { yard, clear, wet, SHADOWS, Life } from './yard.js';

const T = {
  ducks: { sky: ['#5fa8f0', '#74b6f5', '#8cc5f8', '#a9d6fa'], ground: ['#7ccf3f', '#86d646', '#74c63b'], far: '#4fae58', hills: ['#58b06a', '#4a9c74', '#7fb7c4'], snow: '#ffffff', cloud: '#ffffff', flowers: ['#ff6f91', '#ffffff', '#b58cff', '#ff9a3c'], a: ['#2f8a3c', '#4fb548', '#8ede5a'], b: ['#2a7a48', '#3f9f55', '#6fce62'], water: ['#3f8fd8', '#4b9de0', '#5fb0ea'], grass: ['#3f9e33', '#57ba3c', '#8fe14f', '#c6f27a'] },
  plates: { sky: ['#4b57a6', '#8d63ad', '#e27f86', '#ffb870'], ground: ['#6f9a4a', '#77a24f', '#688f46'], far: '#7a6a6a', hills: ['#7a5f7f', '#94648a', '#b9718c'], snow: '#ffdcc8', cloud: '#ffd0b8', flowers: ['#ffd0b8', '#ff8a5c', '#e2574c'], a: ['#8a3f3a', '#c9603c', '#f09a4a'], b: ['#5b4a63', '#7d5f72', '#a87c80'], water: ['#5f6bb0', '#7a78b8', '#d68f90'], grass: ['#476b3c', '#5d8547', '#93a955', '#e0b765'] },
};
// the day moves on every two rounds: sky bands, the colour of the light, sun or moon and its height, stars
const HOURS = {
  ducks: [[T.ducks.sky, '#ffffff', '#fff3b0', 62, 0], [['#4a86d8', '#7db2ec', '#ffdca6', '#ffeccb'], '#ffedc8', '#ffe08a', 34, 0], [['#41519c', '#a568a9', '#f08d7c', '#ffc475'], '#f3bfa2', '#ff9a5c', 13, 0], [['#0f1838', '#182752', '#243c70', '#35548c'], '#6d84c4', '#eef3ff', 50, 1], [['#5b6fc0', '#a58fd0', '#ffb7a8', '#ffe0b8'], '#e8cfe0', '#ffd0a0', 11, 0]],
  plates: [[T.plates.sky, '#ffffff', '#ffb060', 14, 0], [['#232c66', '#4b3f86', '#a05a8c', '#e88a6c'], '#b69ac4', '#ff8a4c', 7, .5], [['#0d1430', '#171f4a', '#262f66', '#3a4680'], '#7484c8', '#eef3ff', 46, 1], [['#6a78c4', '#b69ad0', '#ffc0a4', '#ffe6bc'], '#ffe2dc', '#ffe0a0', 12, 0], [['#4f9ae6', '#7dbaf2', '#a6d4f8', '#d2ecfb'], '#fff8ee', '#fff3b0', 58, 0]],
};
const sway = { value: 0 };
const grassMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), land = new THREE.MeshBasicMaterial({ vertexColors: true });
grassMat.onBeforeCompile = (s) => { s.uniforms.uT = sway; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x += sin(uT*1.6 + position.x*.7 + position.z*.5) * position.y * .045;'); };

// kept clear in front, so that nothing hides the targets
const TREES = [[-8.3, -12.5, .17, 0], [10.8, -16, .15, 1], [-14.5, -19, .13, 1], [15.6, -19, .12, 0], [17, -5, .16, 0], [-18, -3, .15, 1], [12, 11, .17, 1], [-11, 12, .16, 0], [1, 19, .15, 1]];
const SHAPES = [[[[0, 34, 0, 11, 8], [-10, 25, 0, 8, 6], [10, 27, 0, 8.5, 6]], 26], [[[0, 27, 0, 9.5, 11]], 18]];

function heavens(P, g) {
  // sky in flat bands, like the old games
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const q = cv.getContext('2d'); [[0, 84], [84, 20], [104, 14], [118, 138]].forEach(([y, h], i) => { q.fillStyle = P.sky[i]; q.fillRect(0, y, 4, h); });
  g.bands = (c) => { [[0, 84], [84, 20], [104, 14], [118, 138]].forEach(([y, h], i) => { q.fillStyle = '#' + c[i].getHexString(); q.fillRect(0, y, 4, h); }); st.needsUpdate = true; };
  const st = new THREE.CanvasTexture(cv); st.colorSpace = THREE.SRGBColorSpace; st.magFilter = st.minFilter = THREE.NearestFilter; st.generateMipmaps = false;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(260, 24, 32), new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide, depthWrite: false, fog: false })); sky.renderOrder = -10; g.add(sky);
  const clouds = new THREE.Group(); g.add(clouds); g.clouds = clouds; g.cloudMat = new THREE.MeshBasicMaterial({ color: P.cloud, fog: false }); g.cloudBase = new THREE.Color(P.cloud);
  const cl = (a, y, k) => [[0, 0, 15, 4], [-3, 3, 8, 3], [4, 2.6, 6, 3], [1, -2.6, 20, 2.2]].forEach(([x, b, w, h]) => { const e = a + x * k / 120; const m = new THREE.Mesh(new THREE.BoxGeometry(w * k, h * k, 3), g.cloudMat); m.position.set(Math.sin(e) * 120, y + b * k, -Math.cos(e) * 120); m.rotation.y = -e; clouds.add(m); });
  [[-.34, 33, 1], [.15, 44, 1.2], [.52, 31, .9], [-1.3, 40, 1.2], [1.6, 36, 1], [2.7, 42, 1.3], [-2.4, 34, 1]].forEach((c) => cl(...c));
}
function theme(P, plates) {
  const g = new THREE.Group(), R = rng(77);
  heavens(P, g);
  const far = new THREE.Mesh(new THREE.CircleGeometry(150, 40), g.farMat = new THREE.MeshBasicMaterial({ color: P.ground[0] })); g.farBase = new THREE.Color(P.ground[0]); far.rotation.x = -Math.PI / 2; far.position.y = -.12; g.add(far);
  const L = new Geo(3);
  for (let x = -27; x <= 27; x++) for (let z = -27; z <= 27; z++) { if (Math.hypot(x, z) > 27.5) continue; let li = 1; for (const [tx, tz, s] of TREES) if (Math.hypot(x - tx - s * 9, z - tz + s * 6) < s * 13) li = .8; for (const [sx, sz, r] of SHADOWS) if (Math.hypot(x - sx, z - sz) < r) li = .8; L.flat(x, 0, z, 1, 1, P.ground[Math.floor(R() * 3)], li); }
  // hills all the way around
  [[46, 5, 3, 0], [68, 11, 4.5, 1], [100, 22, 8, 2]].forEach(([D, hh, w, k], j) => { const n = Math.round(Math.PI * 2 * D / w); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, u = a * (3 + j), h = Math.max(w * .5, Math.round(hh * (.55 + .3 * Math.sin(u + j * 2.1) + .22 * Math.sin(u * 2 + 1 + j)) / w * 2) * w / 2), p = [Math.sin(a) * D, h / 2 - 1.5, -Math.cos(a) * D], r = [0, -a, 0]; L.box(p, [w * 1.12, h + 3, w], P.hills[k], { r, skip: 'db', vary: .02 }); if (j === 2 && h > 15) L.box([p[0], h + 1, p[2]], [w * 1.12, 2.4, w], P.snow, { r, skip: 'db', vary: 0 }); } });
  yard(L, P); TREES.forEach(([x, z, s, k]) => tree(L, [x, 0, z], s, SHAPES[k][0], SHAPES[k][1], k ? P.b : P.a));
  if (plates) TRAPS.forEach(([x, , z]) => { L.box([x, .42, z], [1.5, .85, 1], '#4a4f7a').box([x, .95, z], [1.75, .2, 1.25], '#ffcf4a').box([x, .62, z + .51], [.9, .3, .02], '#1b1d33', { vary: 0 }); });
  // a shooting stand within arm's reach: the closer things are, the stronger the depth
  L.box([0, .93, -1.02], [2.7, .07, .16], '#b98350').box([0, .52, -1.04], [2.6, .06, .07], '#a06c3e'); for (const x of [-1.28, 1.28]) L.box([x, .46, -1.04], [.1, .92, .1], '#8d5c34').box([x, .46, -.1], [.1, .92, .1], '#8d5c34').box([x, .93, -.5], [.13, .07, 1.0], '#b98350');
  for (let i = 0; i < 5; i++) L.box([.62 + i * .075, 1.005, -1.02], [.036, .08, .036], '#e5483a').box([.62 + i * .075, .975, -1.02], [.04, .022, .04], '#ffcf4a');
  for (let i = 0; i < 46; i++) { const a = (R() - .5) * 4.4, d = 1.9 + R() * 3, x = Math.sin(a) * d, z = -Math.cos(a) * d, h = .2 + R() * .22, c = P.flowers[i % P.flowers.length]; L.box([x, h / 2, z], [.03, h, .03], P.grass[0], { skip: 'd' }).box([x, h, z], [.11, .05, .11], c).box([x, h + .035, z], [.045, .03, .045], '#ffe14a'); }
  g.add(solid(L.build(), land));
  // tall grass that the ducks burst out of
  const W = new Geo(6), c = () => P.grass[Math.floor(R() * R() * 4)];
  for (let i = 0; i < 1450; i++) { const front = i < 1050, a = front ? (R() - .5) * 2.5 : 1.25 + R() * 3.78, row = i % 5, d = 4.9 + row * .72 + R() * .55, h = (.26 + row * .2) * (.75 + R() * .6), hide = !front && clear(Math.sin(a) * d, -Math.cos(a) * d); W.box([Math.sin(a) * d, h / 2, -Math.cos(a) * d], hide ? [0, 0, 0] : [.1, h, .1], c(), { r: [0, -a + (R() - .5) * .5, (R() - .5) * .3], skip: hide ? 'rludfb' : 'db', vary: .05 }); }
  for (let i = 0; i < 300; i++) { const a = R() * 6.283, d = 1.6 + R() * 5.4, h = .14 + R() * .22, hide = wet(Math.sin(a) * d, -Math.cos(a) * d, .6); W.box([Math.sin(a) * d, h / 2, -Math.cos(a) * d], [.07, h, .07], c(), { r: [0, -a, 0], skip: hide ? 'rludfb' : 'db', vary: .05 }); }
  g.add(solid(W.build(), grassMat)); return g;
}
export const TRAPS = [[-4.1, 1.0, -5.5], [4.1, 1.0, -5.5]];
export class World {
  constructor(scene, renderer) { this.fog = scene.fog = new THREE.Fog('#a9d6fa', 22, 190); if (stock.ok) { this.place = new Place(scene, renderer); this.life = this.mead = new Meadow(scene, this.place); this.road = this.place.road = new Road(scene, this.place); this.ocean = new Ocean(scene, this.place); this.sky = new Sky(scene, this.place); this.snow = this.place.snow = new Snow(scene, this.place); this.bell = this.place.bell = new Bell(scene, this.place); this.rail = this.place.rail = new Rail(scene, this.place); this.set = {}; this.theme('beach'); return; }
    this.set = { ducks: theme(T.ducks, false), plates: theme(T.plates, true) }; scene.add(this.set.ducks, this.set.plates); this.place = new Place(scene, renderer); 
    const R = rng(12), S = new Geo(5); for (let i = 0; i < 260; i++) { const a = R() * 6.283, e = .12 + R() * 1.35, d = 230, k = .7 + R() * R() * 2; S.box([Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, -Math.cos(a) * Math.cos(e) * d], [k, k, k], R() > .8 ? '#ffdcb0' : '#ffffff', { r: [0, -a, 0], skip: 'dblru', vary: 0 }); }
    this.starMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0, depthWrite: false }); this.stars = solid(S.build(), this.starMat); this.stars.renderOrder = -9; scene.add(this.stars);
    this.orbMat = new THREE.MeshBasicMaterial({ fog: false, depthWrite: false }); this.orb = new THREE.Group(); for (const [w, h] of [[16, 24], [24, 16], [20, 20]]) this.orb.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.orbMat)); this.orb.children.forEach((m) => { m.renderOrder = -8; }); scene.add(this.orb);
    const c = (n) => new THREE.Color(n); this.now = { sky: [c(), c(), c(), c()], tint: c(), orb: c(), h: 60, star: 0 }; this.k = 1; this.life = new Life(scene, land); this.theme('ducks'); }
  /** Moves the light to the hour that belongs to this round. */
  hour(round, quick = false) { if (this.name === 'beach') return this.place.hour(round, quick); if (this.mead) return this.place.hour(round, quick, this.name === 'plates' ? [2, 3, 4, 0, 1] : null); const L = HOURS[this.name], w = L[Math.floor((round - 1) / 2) % L.length]; this.goal = { sky: w[0].map((n) => new THREE.Color(n)), tint: new THREE.Color(w[1]), orb: new THREE.Color(w[2]), h: w[3], star: w[4] }; this.k = 0; if (quick) this.light(1); }
  light(f) {
    const a = this.now, b = this.goal, g = this.set[this.name]; a.sky.forEach((c, i) => c.lerp(b.sky[i], f)); a.tint.lerp(b.tint, f); a.orb.lerp(b.orb, f); a.h += (b.h - a.h) * f; a.star += (b.star - a.star) * f;
    g.bands(a.sky); land.color.copy(a.tint); grassMat.color.copy(a.tint); g.farMat.color.copy(g.farBase).multiply(a.tint); g.cloudMat.color.copy(g.cloudBase).multiply(a.tint); this.fog.color.copy(a.sky[2]); this.orbMat.color.copy(a.orb); this.starMat.opacity = a.star; this.stars.visible = a.star > .02; this.orb.position.set(-70, a.h * 1.9, -190); this.orb.lookAt(0, 1.6, 0);
  }
  /** From the bunker to the back of the pickup ('road'), to the ship ('ship'), to the plane ('air'), or back again (nothing). */
  ride(to) { if (!this.road) return; this.wreck?.clear(); this.wreck = null; const on = !!to, ship = to === 'ship', up = to === 'air', cold = to === 'snow', bell = to === 'bell', rail = to === 'rail', S = this.here = rail ? this.rail : bell ? this.bell : up ? this.sky : ship ? this.ocean : cold ? this.snow : this.road; way.on = on; way.ship = ship; way.air = up; way.bell = bell; way.rail = rail; this.rail.whole(); FU.uCave.value.set(1, 0, 0, 0); way.alt = 1.2; if (!bell) setSea(); this.bell.bare = false; way.snow = this.place.white = cold; this.fog.near = rail ? 80 : 45; this.fog.far = rail ? 520 : 430; this.snow.slide = -400; way.run = 0; FU.uRide.value = on ? 1 : 0; FU.uGnd.value = up ? -2000 : ship ? -2.75 : rail ? -2.05 : -1.05; FU.uRun.value = 0; if (on) { S.g.visible = true; S.make(); S.move(0); } this.place.fort.visible = !on; this.road.g.visible = on && S === this.road; this.snow.g.visible = cold; this.bell.g.visible = bell; this.rail.g.visible = rail; this.ocean.g.visible = ship; this.sky.g.visible = up; this.place.focus(false); this.place.renderer.shadowMap.needsUpdate = true; }
  theme(n) { if (this.mead) { this.ride(false); const sea = n === 'beach'; this.name = n; this.place.g.visible = sea; this.mead.show(sea ? null : n); this.place.focus(!sea); this.fog.near = sea ? 45 : 40; this.fog.far = sea ? 430 : 420; this.hour(1, true); return; } for (const k in this.set) this.set[k].visible = k === n; this.name = n; const sea = n === 'beach'; this.place.g.visible = sea; this.life.g.visible = this.orb.visible = !sea; if (sea) this.stars.visible = false; this.fog.near = sea ? 45 : 22; this.fog.far = sea ? 430 : 190; this.hour(1, true); }
  update(t, dt = 0) { if (this.mead || this.name === 'beach') { if (this.name !== 'beach') this.mead.update(t, dt, null, this.blast); this.place.update(t, dt); this.fog.color.copy(this.place.haze); return; } sway.value = t; this.set[this.name].clouds.rotation.y = t * .004; this.life.update(t, dt, this.now.star); if (this.k < 1) { this.k += dt / 2.2; this.light(this.k >= 1 ? 1 : Math.min(1, dt * 2.6)); } }
}

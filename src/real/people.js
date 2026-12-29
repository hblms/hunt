import * as THREE from 'three';
import { Kit } from './kit.js';

// The people of the beach: a jeep's crew and pilots with parachutes. Nobody can be hit. Every pose is one ready shape, so a person costs one drawing step.
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = (a) => V(...a), STEPS = 14;
const SUITS = {
  crew: { top: '#7d745c', legs: '#6f6853', boots: '#2b231c', hand: '#a87c5e', hat: '#55523f', belt: '#43362a' },
  pilot: { top: '#62452e', legs: '#6d6a5a', boots: '#2a2019', hand: '#4a3524', hat: '#3f2c1d', belt: '#c79a36', flyer: true },
};
/** Where the elbow or the knee goes when the ends are known. */
function bend(a, b, l1, l2, pole) { const d = V().subVectors(b, a), l = Math.min(d.length(), (l1 + l2) * .999); d.normalize(); b = a.clone().addScaledVector(d, l); const k = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return [a.clone().addScaledVector(d, k).addScaledVector(p, h), b]; }
/** A round skin along a path of [point, width, depth]; side is the direction of the width. */
function sleeve(k, rows, col, side, n = 10, folds = 0) {
  if (Kit.low) n = Math.max(3, Math.ceil(n * .55)); if (folds && !Kit.low) { const R = []; rows.forEach((q, i) => { R.push(q); const z = rows[i + 1]; if (z) for (const t of [.25, .5, .75]) { const f = 1 + folds * Math.sin((i * 4 + t * 4) * 2.4 + q[1] * 90); R.push([q[0].clone().lerp(z[0], t), (q[1] + (z[1] - q[1]) * t) * f, ((q[2] ?? q[1]) + ((z[2] ?? z[1]) - (q[2] ?? q[1])) * t) * f]); } }); rows = R; }
  const u = side.clone(), d = V(), w = V(); k.skin(rows.map(([p, rx, rz], i) => { d.subVectors(rows[Math.min(i + 1, rows.length - 1)][0], rows[Math.max(0, i - 1)][0]).normalize(); u.addScaledVector(d, -u.dot(d)).normalize(); w.crossVectors(d, u); return Array.from({ length: n }, (_, j) => { const a = j / n * 6.2832, c = Math.cos(a) * rx, s = Math.sin(a) * (rz ?? rx); return [p.x + u.x * c + w.x * s, p.y + u.y * c + w.y * s, p.z + u.z * c + w.z * s]; }); }), col);
}
/** hip: its place; lean: how far the body tips forward; feet and hands: where they are, right (-x) first; toes: how far each foot points down. */
function figure(suit, { hip, lean = 0, turn = 0, feet, hands, toes = [0, 0], elbows = V(0, -1, -.35), knees = V(0, .15, 1), nod = 0, harness = false }) {
  const S = SUITS[suit], k = new Kit(6, (v, n, c) => c.multiplyScalar((.6 + .4 * THREE.MathUtils.smoothstep(n.y, -1, .7)) * (1 + .07 * Math.sin(v.x * 41 + v.y * 23) * Math.sin(v.y * 37 - v.z * 29)))), h = A(hip), up = V(0, Math.cos(lean), Math.sin(lean)), fw = V(0, -Math.sin(lean), Math.cos(lean)), X = V(1, 0, 0), sx = V(Math.cos(turn), 0, -Math.sin(turn)), at = (t, f = 0, x = 0) => h.clone().addScaledVector(up, t).addScaledVector(fw, f).addScaledVector(sx, x);
  sleeve(k, [[at(-.1), .1, .08], [at(-.05), .155, .115], [at(.05), .168, .124], [at(.12), .152, .115]], S.legs, X, 14); sleeve(k, [[at(.07), .16, .118], [at(.1), .172, .126], [at(.2), .165, .125], [at(.33), .19, .138], [at(.43), .195, .128], [at(.49), .15, .1], [at(.53), .075, .07]], S.top, sx, 14, .022); sleeve(k, [[at(.085), .172, .13], [at(.125), .172, .13]], S.belt, X, 14);
  const H = at(.69, .025 + nod * .1), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(lean * .35 + nod, turn * .4, 0)), P = (x, y, z) => { const v = V(x, y, z).applyQuaternion(q).add(H); return [v.x, v.y, v.z]; }; sleeve(k, [[at(.49), .055], [A(P(0, -.06, -.01)), .052]], S.hand === '#4a3524' ? '#b28768' : S.hand, X, 10);
  const skin = '#b28768'; k.ball(1, skin, P(0, 0, 0), [.078, .108, .092], { q, n: 14, m: 10 }).ball(1, skin, P(0, -.018, .092), [.013, .022, .018], { q, n: 6, m: 5 });
  if (S.flyer) { k.add(new THREE.SphereGeometry(1, 14, 8, 0, 6.2832, 0, 1.75), S.hat, { p: P(0, .012, -.016), s: [.09, .114, .1], q }).ball(1, S.hat, P(.082, -.01, 0), [.02, .042, .034], { q, n: 8, m: 6 }).ball(1, S.hat, P(-.082, -.01, 0), [.02, .042, .034], { q, n: 8, m: 6 }); for (const e of [-1, 1]) k.ball(1, '#1d2326', P(e * .034, .062, .083), [.03, .023, .016], { q, n: 10, m: 6 }); for (const e of [-1, 1]) sleeve(k, [[at(.16, .115, e * .075), .05, .03], [at(.3, .14, e * .08), .058, .035], [at(.43, .115, e * .075), .05, .03], [at(.5, .02, e * .085), .04, .03]], '#c79a36', X, 8); }
  else { k.add(new THREE.SphereGeometry(1, 16, 7, 0, 6.2832, 0, 1.6), S.hat, { p: P(0, .025, -.006), s: [.122, .118, .138], q }).add(new THREE.CylinderGeometry(1, 1.12, .022, 16, 1, true), S.hat, { p: P(0, .016, -.006), s: [.122, 1, .138], q }); sleeve(k, [[at(.14, .13, -.09), .045, .03], [at(.21, .135, -.09), .045, .03]], S.belt, X, 6); sleeve(k, [[at(.14, .13, .09), .045, .03], [at(.21, .135, .09), .045, .03]], S.belt, X, 6); }
  if (!S.flyer) { k.b(.25, .24, .1, '#6a5f47', [...at(.31, -.17)], [lean, turn, 0], { b: .03 }); for (const e of [-1, 1]) sleeve(k, [[at(.14, .128, e * .09), .018, .006], [at(.33, .143, e * .095), .018, .006], [at(.47, .07, e * .1), .018, .008], [at(.475, -.06, e * .1), .018, .008], [at(.4, -.14, e * .09), .018, .006]], S.belt, X, 6); }
  for (const i of [0, 1]) {
    const e = i ? 1 : -1, a = h.clone().addScaledVector(X, e * .09).addScaledVector(up, -.03), kn = knees.clone(); kn.x += e * .12; const [m, b] = bend(a, A(feet[i]).add(V(0, .09, 0)), .44, .43, kn), mid = a.clone().lerp(m, .5), low = m.clone().lerp(b, .35); sleeve(k, [[a, .092], [mid, .083], [m, .064], [low, .068], [m.clone().lerp(b, .62), .058]], S.legs, X, 10, .035); sleeve(k, [[m.clone().lerp(b, .56), .064], [m.clone().lerp(b, .8), .054], [b, .05], [b.clone().add(V(0, -.05, 0)), .052]], S.boots, X, 9); const t = toes[i]; k.b(.095, .085, .27, S.boots, [b.x, b.y - .045 - Math.sin(t) * .06, b.z + .06 * Math.cos(t)], [t, e * .1, 0], { b: .03 });
    const s = at(.44, 0, e * .185), po = elbows.clone(); po.x += e * .5; const [el, w] = bend(s, A(hands[i]), .29, .27, po); sleeve(k, [[at(.45, 0, e * .13), .07], [s, .07], [s.clone().lerp(el, .5), .055], [el, .048], [el.clone().lerp(w, .5), .046], [w, .036]], S.top, V(0, 0, 1), 9, .04); const d = V().subVectors(w, el).normalize(), c = w.clone().addScaledVector(d, .045); k.ball(1, S.hand, [c.x, c.y, c.z], [.036, .03, .055], { q: new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d), n: 8, m: 6 });
  }
  if (harness) for (const e of [-1, 1]) sleeve(k, [[at(.47, .02, e * .1), .012], [V(e * .17, h.y + 1.02, 0), .012]], '#d5cfb8', X, 4); return k.build();
}
/** One step of a run, u from 0 to 1. The shape stands on the ground, looking along +z. */
function stride(suit, u) {
  const foot = (p) => { p -= Math.floor(p); if (p < .36) { const t = p / .36; return [.34 - t * .72, 0, t > .7 ? (t - .7) * 1.6 : 0]; } const t = (p - .36) / .64, s = t * t * (3 - 2 * t); return [-.38 + s * .72, Math.sin(t * Math.PI) ** .8 * (.44 - t * .16), (1 - t) * 1.1 - .15 * t]; }, r = foot(u), l = foot(u + .5), b = Math.sin(u * 4 * Math.PI + .6) * .03, w = Math.sin(u * 2 * Math.PI + .9), y = .87 + b;
  const hand = (s, e) => [e * (.27 - Math.max(0, s) * .1), y + .22 + Math.max(0, s) * .16, .12 + s * .3]; return figure(suit, { hip: [0, y, 0], lean: .2, turn: w * .22, feet: [[-.08, r[1], r[0]], [.08, l[1], l[0]]], toes: [r[2], l[2]], hands: [hand(-w, -1), hand(w, 1)] });
}
const POSES = {
  drive: () => figure('crew', { hip: [0, .08, .02], lean: .1, feet: [[-.12, -.22, .72], [.13, -.22, .7]], toes: [-.5, -.5], hands: [[-.16, .5, .44], [.16, .5, .44]], elbows: V(0, -1, 0), knees: V(0, 1, .2) }),
  gun: () => figure('crew', { hip: [0, .77, -.1], lean: .24, feet: [[-.2, 0, -.12], [.2, 0, .14]], hands: [[-.085, 1.13, .4], [.085, 1.13, .4]], elbows: V(0, -.6, -.3), nod: -.12 }),
  leap: (s) => figure(s, { hip: [0, .95, 0], lean: .3, feet: [[-.13, .28, -.38], [.13, .3, .3]], toes: [.8, .1], hands: [[-.52, 1.42, .22], [.5, 1.36, .3]] }),
  hang: () => figure('pilot', { hip: [0, .9, 0], lean: -.04, feet: [[-.09, .07, .1], [.1, .12, .2]], toes: [.5, .4], hands: [[-.17, 1.76, .05], [.17, 1.76, .05]], elbows: V(0, -.3, .5), harness: true }),
  crouch: () => figure('pilot', { hip: [0, .52, -.14], lean: .6, feet: [[-.14, 0, -.06], [.14, 0, .12]], hands: [[-.3, .34, .42], [.32, .4, .4]] }),
}, made = {};
/** A ready shape: run0 to run13, leap, drive, gun, hang, crouch. */
export const pose = (n, suit = 'crew', far = false) => { const id = n + suit + (far ? '~' : ''); if (!made[id]) { Kit.low = far; made[id] = make(n, suit); Kit.low = false; } return made[id]; };
const make = (n, suit) => ( n.startsWith('run') ? stride(suit, +n.slice(3) / STEPS) : POSES[n](suit));
/** Which running shape fits the distance covered so far. */
export const step = (way) => 'run' + Math.floor(((way / 2.5) % 1) * STEPS);
/** The pilot's parachute: white, unlike the green one that carries the crate. Its origin is at the straps, over the pilot's shoulders. */
export function canopy() {
  if (made.chute) return made.chute; const k = new Kit(6, (v, n, c) => c.multiplyScalar(.8 + .2 * THREE.MathUtils.smoothstep(Math.abs(n.y), 0, 1))), G = 14, n = G * 4, m = 9, rows = [], R = 2.3, T = 3.5; for (let j = 0; j <= m; j++) { const t = .07 + j / m * 1.5; rows.push(Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, g = Math.abs(Math.sin(a * G / 2)), r = Math.sin(t) * R * (.94 + g * .06), y = T + Math.cos(t) * 1.45 * (.96 + g * .04) + g * .12 * (j / m) ** 3; return [Math.cos(a) * r, y, Math.sin(a) * r]; })); }
  k.skin(rows, (x, y, z) => (Math.floor((Math.atan2(z, x) + 6.2832) / 6.2832 * G) % 2 ? '#f1eee4' : '#dcd8ca'), { caps: false, hard: true }); for (let i = 0; i < G; i++) { const a = i / G * 6.2832, x = Math.cos(a), z = Math.sin(a), e = x > 0 ? .17 : -.17; sleeve(k, [[V(e, .1, 0), .009], [V(x * R * .94, T + .1, z * R * .94), .009]], '#d9d3bd', V(.3, .2, .9).normalize(), 3); } return (made.chute = k.build());
}
/** Makes all the shapes while the game loads, so that nothing stops in the middle of a battle. */
export function prepare() { for (const s of ['crew', 'pilot']) { for (let i = 0; i < STEPS; i++) pose('run' + i, s); pose('leap', s); } for (const p of ['drive', 'gun']) { pose(p); pose(p, 'crew', true); } for (const p of ['hang', 'crouch']) pose(p, 'pilot'); canopy(); }

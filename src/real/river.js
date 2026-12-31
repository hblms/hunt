// The shape of the river valley that the helicopter flies along. X is measured along the flight, d away from the open door; heights are above the water. It comes round again every 360 metres.
import { way } from './road.js';
const cl = (v) => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const PER = 360, W = Math.PI * 2 / PER;
/** The middle of the river, half of its width, and the middle of the dirt road on the other bank. */
export const river = (X) => 36 + 3.4 * Math.sin(X * W * 2) + 2 * Math.sin(X * W * 5 + 1), wide = (X) => 10.5 + 1.4 * Math.sin(X * W * 3 + 2), track = (X) => river(X) + wide(X) + 9.5 + 1.2 * Math.sin(X * W * 4);
/** Side arms of the river come out of the hills every GAP metres, slanting along with the flight: boats come down them from far away. arm: where along the flight the middle of an arm is, at the distance d. */
export const GAP = 90, FAR = 185, SLANT = .8; const wind = (d) => SLANT * (d - 50) - 5 * Math.sin(d * .06), mod = (a, n) => ((a % n) + n) % n; export const arm = (n, d) => (n + .5) * GAP - wind(d);
export const GLSL = `float river(float X){ return 36.+3.4*sin(X*${(W * 2).toFixed(7)})+2.*sin(X*${(W * 5).toFixed(7)}+1.); } float wide(float X){ return 10.5+1.4*sin(X*${(W * 3).toFixed(7)}+2.); }
float bank(float X,float d){ float r=river(X), a=abs(mod(X+${SLANT}*(d-50.)-5.*sin(d*.06),${GAP}.)-${GAP / 2}.)*.78-5.4-3.5*(1.-smoothstep(48.,75.,d)); return min(abs(d-r)-wide(X),max(a,max(r-d,d-${FAR}.))); }\n`;
const wob = (d, s) => Math.sin(d * .11 + s * W * 4) * .5 + Math.sin(d * .29 - s * W * 11 + 2) * .3 + Math.sin(d * .6 + s * W * 27 + 4) * .14 + Math.sin(d * .07 - s * W * 19 + 5) * .4;
/** How far from the edge of the water; less than nothing is in it. */
export const bank = (X, d) => { const r = river(X), a = Math.abs(mod(X + wind(d), GAP) - GAP / 2) * .78 - 5.4 - 3.5 * (1 - sm(48, 75, d)); return Math.min(Math.abs(d - r) - wide(X), Math.max(a, r - d, d - FAR)); };
export const height = (X, d) => {
  const q = bank(X, d); /* where the road meets an arm there is a ford */ if (q < 0) return d > river(X) + wide(X) ? Math.max(-1.9 * sm(0, -6, q), -.14 - 1.8 * sm(3.2, 6, Math.abs(d - track(X)))) : -1.9 * sm(0, -6, q); let h = 1.7 * sm(0, 5, q); if (d < river(X)) return h + sm(4, 12, q) * wob(d, X) * .5 + sm(-14, -90, d) * 22 * (.8 + .4 * wob(X * .02, X));
  const e = d - track(X); h += wob(d, X) * .45 * sm(3, 8, Math.abs(e)) * sm(2, 6, q); /* a wide green plain, and the hills far behind it */ const open = sm(0, 30, q); return h + open * (sm(88, 150, e) * 15 * Math.max(.25, .75 + .5 * wob(X * .02, X) + .25 * Math.sin(X * W * 6 + 1)) + sm(112, 340, e) * 92 * (.75 + .3 * Math.sin(X * W * 3 + 2) + .18 * Math.sin(X * W * 7)) + sm(88, 120, e) * wob(d * 1.7, X + 40) * 1.6); };
export const bellH = (x, z) => height(x + way.run, -z) - way.alt, bellSea = (x, z) => bank(x + way.run, -z) < -.3;

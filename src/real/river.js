// The shape of the river valley that the helicopter flies along. X is measured along the flight, d away from the open door; heights are above the water. It comes round again every 360 metres.
import { way } from './road.js';
const cl = (v) => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const PER = 360, W = Math.PI * 2 / PER;
/** The middle of the river, half of its width, and the middle of the dirt road on the other bank. */
export const river = (X) => 25 + 3.4 * Math.sin(X * W * 2) + 2 * Math.sin(X * W * 5 + 1), wide = (X) => 11.5 + 1.4 * Math.sin(X * W * 3 + 2), track = (X) => river(X) + wide(X) + 10.5 + 1.2 * Math.sin(X * W * 4);
export const GLSL = `float river(float X){ return 25.+3.4*sin(X*${(W * 2).toFixed(7)})+2.*sin(X*${(W * 5).toFixed(7)}+1.); } float wide(float X){ return 11.5+1.4*sin(X*${(W * 3).toFixed(7)}+2.); }\n`;
const wob = (d, s) => Math.sin(d * .11 + s * W * 4) * .5 + Math.sin(d * .29 - s * W * 11 + 2) * .3 + Math.sin(d * .6 + s * W * 27 + 4) * .14 + Math.sin(d * .07 - s * W * 19 + 5) * .4;
/** How far from the edge of the water; less than nothing is in it. */
export const bank = (X, d) => Math.abs(d - river(X)) - wide(X);
export const height = (X, d) => {
  const q = bank(X, d); if (q < 0) return -1.9 * sm(0, -6, q); let h = 1.7 * sm(0, 5, q); if (d < river(X)) return h + sm(4, 12, q) * wob(d, X) * .5 + sm(-14, -90, d) * 22 * (.8 + .4 * wob(X * .02, X));
  const e = d - track(X); h += wob(d, X) * .45 * sm(3, 8, Math.abs(e)) * sm(2, 6, q); return h + sm(8, 44, e) * 17 * Math.max(.25, .75 + .5 * wob(X * .02, X) + .25 * Math.sin(X * W * 6 + 1)) + sm(38, 190, e) * 74 * (.75 + .3 * Math.sin(X * W * 3 + 2) + .18 * Math.sin(X * W * 7)) + sm(12, 34, e) * wob(d * 1.7, X + 40) * 1.6; };
export const bellH = (x, z) => height(x + way.run, -z) - way.alt, bellSea = (x, z) => bank(x + way.run, -z) < -.3;

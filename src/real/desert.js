// The shape of the desert, without pictures: where the ground is, where the canyons are cut, and where the mountain with the tunnel stands. s: metres from the start of the ride, d: metres to the right of our track.
import { bend, way } from './road.js';
const cl = (v) => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, W = Math.PI * 2 / 180;
/** TWO: the second track. MID: between the two. BED: the stones under the sleepers. RAIL: the top of the rails. */
export const LEN = 60, TWO = 4.6, MID = TWO / 2, GAUGE = .75, SAND = -2.05, BED = -1.5, RAIL = -1.25, CUTS = [540, 1980], TUBE = 780, DEEP = 36;
const wob = (d, s) => Math.sin(d * .11 + s * W * 2) * .5 + Math.sin(d * .29 - s * W * 5 + 2) * .3 + Math.sin(d * .6 + s * W * 13 + 4) * .14 + Math.sin(d * .07 - s * W * 9 + 5) * .4;
/** Cliffs in steps: steep, a ledge, steep again. */
const step = (x) => .34 * sm(0, .09, x) + .1 * sm(.09, .32, x) + .3 * sm(.32, .4, x) + .08 * sm(.4, .7, x) + .18 * sm(.7, .78, x);
/** The open desert, which comes again every 180 metres. */
export const flat = (d, s) => {
  const e = Math.abs(d - MID) - 4.7; let h = SAND + (BED - SAND) * sm(1.9, 0, e); const o = Math.max(0, e - 2); h += (wob(d, s) * .55 + .25) * sm(0, 14, o) * .9 + wob(d * .4, s) * 1.3 * sm(14, 34, o);
  const left = d < MID, at = left ? 40 + 11 * Math.sin(s * W * 2 + 1) + 5 * Math.sin(s * W * 5) : 47 + 13 * Math.sin(s * W * 2 + 4) + 5 * Math.sin(s * W * 7 + 1), x = (o - at - wob(s * .35, s) * 1.2 - Math.abs(Math.sin(s * W * 9 + d * .05)) * 3) / 62, tall = left ? 34 + 11 * Math.sin(s * W * 3) : 27 + 15 * Math.sin(s * W + 2); return h + 3.2 * sm(-.16, 0, x) + tall * step(x); };
/** How much of a canyon there is here, 0 to 1. */
export const cut = (s, d = 0) => { for (const c of CUTS) { const z = s - c + Math.sin(d * .09) * 2.2 * sm(6, 20, Math.abs(d - MID)); if (z > 0 && z < LEN) return step(cl((z - 8) / 15) * .8) / .82 * step(cl((52 - z) / 15) * .8) / .82; } return 0; };
/** The mountain over the tunnel, 0 to 1. */
const hill = (s) => { const z = s - TUBE; return z > 7.5 && z < 112.5 ? Math.min(1, (z - 7.5) / 5, (112.5 - z) / 5) : 0; };
export const height = (d, s) => { let h = flat(d, s); const k = cut(s, d); if (k > 0) h += (-DEEP + wob(d, s) * 1.5 - h) * k; const q = hill(s); if (q > 0) { const z = Math.min(s - TUBE - 7.5, 112.5 - (s - TUBE)), side = sm(8, 15, Math.abs(d - MID)), top = 8.4 + (13 + wob(d, s) * 3) * Math.max(side, sm(4, 20, z)) + 9 * sm(12, 40, z); h += (Math.max(h, top) - h) * q; } return h; };
/** Inside the tunnel, or on a bridge that still stands, one stands on the track and not on the ground. */
export const railH = (x, z) => { const d = x - bend(z), s = z + way.run, near = Math.abs(d - MID) < 5.5; if (near) { const t = s - TUBE; if (t > 7 && t < 113) return BED; const i = CUTS.findIndex((c) => s > c && s < c + LEN); if (i >= 0 && !way.fell?.[i]) return BED; } return height(d, s); };

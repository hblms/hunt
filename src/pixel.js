import * as THREE from 'three';
import { Geo, solid } from './vox.js';
import { Kit } from './real/kit.js'; import { HE, tr } from './lang.js';

// calmer colours for the beach
const CALM = { '#ffe14a': '#f1d489', '#8fe14f': '#a9cc83', '#ff7a3a': '#e8955c', '#ffffff': '#f1ecdc', '#ff5a43': '#e2654c', '#50505e': '#3a3f3a', '#6fb8ff': '#8fbbe0' };

export const loadFont = () => Promise.all([document.fonts.load('800 24px Assistant', 'אבג'), document.fonts.load('800 24px Assistant', '0123')]);
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };

// Every word is turned into hard pixels once and then only copied, so a shot never makes the picture stutter.
const made = new Map(), ruler = document.createElement('canvas').getContext('2d');
function glyph(t, px, col, dir = 'ltr') {
  const k = t + '|' + px + col + dir; let c = made.get(k); if (c) return c; if (made.size > 400) made.delete(made.keys().next().value);
  const font = `800 ${px}px Assistant, sans-serif`; ruler.font = font; ruler.direction = dir; c = document.createElement('canvas'); c.adv = ruler.measureText(t).width; if (t.length === 1) c.adv = Math.round(c.adv); c.pad = 3; c.width = Math.ceil(c.adv) + 6; c.height = Math.ceil(px * 1.5); const q = c.getContext('2d', { willReadFrequently: true }); q.font = font; q.direction = dir; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff'; q.fillText(t, 3 + c.adv / 2, c.height / 2);
  const d = q.getImageData(0, 0, c.width, c.height), n = rgb(col); for (let i = 0; i < d.data.length; i += 4) { const on = d.data[i + 3] > 105; d.data[i] = n[0]; d.data[i + 1] = n[1]; d.data[i + 2] = n[2]; d.data[i + 3] = on ? 255 : 0; } q.putImageData(d, 0, 0); made.set(k, c); return c;
}

/** A low-resolution canvas shown with hard pixels. */
export class Pix {
  constructor(w, h, scale, { overlay = false, k = 1 } = {}) {
    this.k = k;
    this.w = w; this.h = h; this.cv = document.createElement('canvas'); this.cv.width = Math.round(w * k); this.cv.height = Math.round(h * k); this.g = this.cv.getContext('2d'); if (k > 1) this.g.scale(this.cv.width / w, this.cv.height / h);
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.magFilter = k > 1 ? THREE.LinearFilter : THREE.NearestFilter; this.tex.minFilter = THREE.LinearMipmapLinearFilter; this.tex.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * scale, h * scale), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: !overlay, depthWrite: false, fog: false })); if (overlay) this.mesh.renderOrder = 20;
  }
  draw(fn) { this.g.clearRect(0, 0, this.w, this.h); fn(this); this.tex.needsUpdate = true; return this; }
  /** In English a sign is laid out the other way round: what was on the right is on the left. */
  side(x, w = 0) { return HE ? x : this.w - x - w; }
  text(t, x, y, px, col, o = {}) {
    if (HE) return this.put(t, x, y, px, col, o); const s = tr(t), al = { left: 'right', right: 'left' }[o.align] || 'center'; x = this.w - x;
    ruler.font = `800 ${px}px Assistant, sans-serif`; ruler.direction = 'ltr'; const wide = ruler.measureText(s).width, room = (al === 'center' ? 2 * Math.min(x, this.w - x) : al === 'left' ? this.w - x : x) - (o.outline ? 6 : 8); if (wide > room + (s === t ? 8 : 0)) px = Math.max(9, px * room / wide); return this.put(s, x, y, this.k > 1 ? px : Math.floor(px), col, { ...o, align: al, dir: 'ltr' });
  }
  put(t, x, y, px, col, { align = 'center', dir = 'rtl', outline } = {}) {
    if (this.k > 1) { const g = this.g; g.font = `700 ${px * .94}px Assistant, sans-serif`; g.direction = dir; g.textAlign = align; g.textBaseline = 'middle'; if (outline) { g.lineJoin = 'round'; g.lineWidth = px * .16; g.strokeStyle = 'rgba(20,18,14,.8)'; g.strokeText(t, x, y + px * .04); } g.fillStyle = CALM[col] || col; g.fillText(t, x, y + px * .04); return this; }
    if (outline) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1]]) this.put(t, x + a, y + b, px, outline, { align, dir });
    if (/^[\d,+]+$/.test(t)) { const G = [...t].map((c) => glyph(c, px, col)), w = G.reduce((a, c) => a + c.adv, 0); let at = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x); for (const c of G) { this.g.drawImage(c, at - c.pad, Math.round(y - c.height / 2)); at += c.adv; } return this; }
    const c = glyph(t, px, col, dir), w = c.adv; this.g.drawImage(c, Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x) - c.pad, Math.round(y - c.height / 2)); return this;
  }
  rect(x, y, w, h, col) { x = this.side(x, w); this.g.fillStyle = this.k > 1 ? CALM[col] || col : col; this.g.fillRect(x, y, w, h); return this; }
  icon(rows, x, y, col, k = 1) { x = this.side(x, rows[0].length * k); this.g.fillStyle = col; if (this.k > 1 && FINE.has(rows)) { const g = this.g; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = CALM[col] || col; g.strokeStyle = g.fillStyle; FINE.get(rows)(g); g.restore(); return this; } rows.forEach((r, b) => [...r].forEach((v, a) => v === '#' && this.g.fillRect(x + a * k, y + b * k, k, k))); return this; }
}

/** A wooden sign: frame, posts and a pixel face. Signs can be shot at. */
export class Board extends THREE.Group {
  constructor(w, h, scale, { frame = '#f7f3e3', back = '#17171f', posts = 1.2 } = {}) {
    super(); this.half = [w * scale / 2 + .07, h * scale / 2 + .07]; const W = w * scale, H = h * scale, g = new Geo(4);
    g.box([0, 0, -.06], [W + .14, H + .14, .1], frame, { vary: 0 }).box([0, 0, -.045], [W + .03, H + .03, .1], back, { vary: 0 });
    if (posts) for (const k of [-1, 1]) g.box([k * W * .38, -H / 2 - posts / 2, -.09], [.14, posts, .1], '#74432a');
    this.wood = solid(g.build()); this.args = [w, h, scale, posts]; this.add(this.wood); this.pix = new Pix(w, h, scale); this.pix.mesh.position.z = .012; this.add(this.pix.mesh); this.base = null; this.t = 0;
  }
  draw(fn) { this.fn = fn; this.pix.draw(fn); return this; }
  /** On the beach the same sign is a painted steel plate with smooth letters. */
  real(on) {
    on = on || false; if (on === (this.isReal || false)) return; this.isReal = on; const wood = on === 'wood'; if (on && !this[wood ? 'timber' : 'plate']) { const [w, h, s, posts] = this.args, W = w * s, H = h * s, e = Math.min(.035, H * .09); if (wood) { /* planks, a frame around them, and posts */ const k = new Kit(1.6, null, true), n = Math.max(2, Math.round(H / .3)); for (let i = 0; i < n; i++) k.b(W + e * 2.4, (H + e * 2) / n - .008, .05, ['#6d4a30', '#5f3f28', '#745034'][i % 3], [0, H / 2 + e - (i + .5) * (H + e * 2) / n, -.032], [0, 0, 0], { b: .008 }); for (const y of [-1, 1]) k.b(W + e * 4.6, e * 1.5, .085, '#c9966a', [0, y * (H / 2 + e * 1.5), -.03], [0, 0, 0], { b: .01 }); for (const x of [-1, 1]) k.b(e * 1.5, H + e * 4.2, .08, '#bb895e', [x * (W / 2 + e * 1.6), 0, -.03], [0, 0, 0], { b: .01 }); if (posts) for (const x of [-1, 1]) k.c(.045, .055, posts + .1, '#a87a52', [x * W * .38, -H / 2 - posts / 2, -.09], [0, 0, 0], { n: 10 }); this.timber = new THREE.Mesh(k.build(), Board.wood); this.timber.castShadow = this.timber.receiveShadow = true; this.add(this.timber); } else { const k = new Kit(6); k.b(W + e * 3.2, H + e * 3.2, .05, '#4a5138', [0, 0, -.045], [0, 0, 0], { b: .012 }).b(W + e * .9, H + e * .9, .05, '#1d211c', [0, 0, -.028], [0, 0, 0], { b: .008 }); for (const x of [-1, 1]) for (const y of [-1, 1]) k.c(e * .36, e * .36, .02, '#8d9184', [x * (W / 2 + e * .95), y * (H / 2 + e * .95), -.016], [Math.PI / 2, 0, 0], { n: 10 }); if (posts) for (const x of [-1, 1]) k.b(.07, posts + .1, .06, '#3f4538', [x * W * .38, -H / 2 - posts / 2, -.08], [0, 0, 0], { b: .01 }); this.plate = new THREE.Mesh(k.build(), Board.paint); this.add(this.plate); } if (!this.fine) { this.fine = new Pix(w, h, s, { k: Math.min(3.2, 1100 / w) }); this.fine.mesh.position.z = .003; this.add(this.fine.mesh); this.crude = this.pix; } }
    if (!this.fine) return; this.wood.visible = this.crude.mesh.visible = !on; this.fine.mesh.visible = !!on; if (this.plate) this.plate.visible = !!on && !wood; if (this.timber) this.timber.visible = wood; this.pix = on ? this.fine : this.crude; if (this.fn) this.pix.draw(this.fn);
  }
  /** Distance along the ray where it meets the sign, or -1. */
  hit(origin, dir, extra = .1) {
    if (!this.visible) return -1; this.updateWorldMatrix(true, false); const inv = Board.m.copy(this.matrixWorld).invert(), o = Board.o.copy(origin).applyMatrix4(inv), d = Board.d.copy(dir).transformDirection(inv);
    if (d.z >= -1e-4) return -1; const t = -o.z / d.z; if (t < 0) return -1; const x = o.x + d.x * t, y = o.y + d.y * t; return Math.abs(x) <= this.half[0] + extra && Math.abs(y) <= this.half[1] + extra ? t : -1;
  }
}
Board.m = new THREE.Matrix4(); Board.o = new THREE.Vector3(); Board.d = new THREE.Vector3();

export const DUCK = ['......###..', '.....#####.', '.....######', '#....####..', '##########.', '.#########.', '..#######..', '...#####...'];
export const TANK = ['...####....', '...########', '..######...', '.#########.', '###########', '#.#.#.#.#.#', '.#########.'];
export const CLOCK = ['....###....', '.....#.....', '...#####.#.', '..#..#..#..', '.#...#...#.', '.#...###.#.', '.#.......#.', '..#.....#..', '...#####...'];
export const PLATE = ['...#####...', '.#########.', '###########', '###########', '.#########.', '...#####...'];
export const SHELL = ['.###.', '#####', '#####', '#####', '#####', '#####', '#####', '#####'];
export const CROSS = ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#.....#'];

// the same small pictures with smooth lines, for the signs that have smooth letters
const oval = (g, x, y, a, b, t = 0) => { g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fill(); };
const FINE = new Map([
  [DUCK, (g) => { oval(g, 5, 5.2, 4.6, 2.5); oval(g, 7.4, 2, 1.75, 1.75); g.beginPath(); g.moveTo(.2, 2.6); g.quadraticCurveTo(1, 5, 3, 5); g.lineTo(2, 7); g.fill(); g.beginPath(); g.moveTo(6, 2.4); g.lineTo(9, 2.4); g.lineTo(8.6, 5); g.lineTo(5.6, 5); g.fill(); g.beginPath(); g.moveTo(8.8, 1.3); g.lineTo(11, 2.2); g.lineTo(8.8, 2.9); g.fill(); }],
  [PLATE, (g) => { oval(g, 5.5, 3.4, 5.5, 2.1); oval(g, 5.5, 2.3, 3.2, 1.6); }],
  [CLOCK, (g) => { g.lineWidth = 1.1; g.lineCap = 'round'; g.beginPath(); g.arc(5.5, 5.4, 3.7, 0, 7); g.moveTo(4.4, .5); g.lineTo(6.6, .5); g.moveTo(5.5, 5.4); g.lineTo(5.5, 3.2); g.moveTo(5.5, 5.4); g.lineTo(7, 5.4); g.moveTo(9, 1.7); g.lineTo(9.5, 2.2); g.stroke(); }],
  [SHELL, (g) => { g.beginPath(); g.roundRect(.5, 0, 4, 5.6, [1.4, 1.4, 0, 0]); g.fill(); g.fillStyle = '#e0b04a'; g.fillRect(.2, 5.7, 4.6, 2.2); }],
  [CROSS, (g) => { g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(1, 1); g.lineTo(6, 6); g.moveTo(6, 1); g.lineTo(1, 6); g.stroke(); }],
]);

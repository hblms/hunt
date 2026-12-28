import * as THREE from 'three';
import { Geo, solid } from './vox.js';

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
  constructor(w, h, scale, { overlay = false } = {}) {
    this.w = w; this.h = h; this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.g = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.magFilter = THREE.NearestFilter; this.tex.minFilter = THREE.LinearMipmapLinearFilter; this.tex.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * scale, h * scale), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: !overlay, depthWrite: false, fog: false })); if (overlay) this.mesh.renderOrder = 20;
  }
  draw(fn) { this.g.clearRect(0, 0, this.w, this.h); fn(this); this.tex.needsUpdate = true; return this; }
  text(t, x, y, px, col, { align = 'center', dir = 'rtl', outline } = {}) {
    if (outline) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1]]) this.text(t, x + a, y + b, px, outline, { align, dir });
    if (/^[\d,+]+$/.test(t)) { const G = [...t].map((c) => glyph(c, px, col)), w = G.reduce((a, c) => a + c.adv, 0); let at = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x); for (const c of G) { this.g.drawImage(c, at - c.pad, Math.round(y - c.height / 2)); at += c.adv; } return this; }
    const c = glyph(t, px, col, dir), w = c.adv; this.g.drawImage(c, Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x) - c.pad, Math.round(y - c.height / 2)); return this;
  }
  rect(x, y, w, h, col) { this.g.fillStyle = col; this.g.fillRect(x, y, w, h); return this; }
  icon(rows, x, y, col, k = 1) { this.g.fillStyle = col; rows.forEach((r, b) => [...r].forEach((v, a) => v === '#' && this.g.fillRect(x + a * k, y + b * k, k, k))); return this; }
}

/** A wooden sign: frame, posts and a pixel face. Signs can be shot at. */
export class Board extends THREE.Group {
  constructor(w, h, scale, { frame = '#f7f3e3', back = '#17171f', posts = 1.2 } = {}) {
    super(); this.half = [w * scale / 2 + .07, h * scale / 2 + .07]; const W = w * scale, H = h * scale, g = new Geo(4);
    g.box([0, 0, -.06], [W + .14, H + .14, .1], frame, { vary: 0 }).box([0, 0, -.045], [W + .03, H + .03, .1], back, { vary: 0 });
    if (posts) for (const k of [-1, 1]) g.box([k * W * .38, -H / 2 - posts / 2, -.09], [.14, posts, .1], '#74432a');
    this.add(solid(g.build())); this.pix = new Pix(w, h, scale); this.pix.mesh.position.z = .012; this.add(this.pix.mesh); this.base = null; this.t = 0;
  }
  draw(fn) { this.pix.draw(fn); return this; }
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

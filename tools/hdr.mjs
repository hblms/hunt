// Reads a Radiance .hdr picture into linear numbers.
import fs from 'node:fs';
export function readHdr(f) {
  const b = fs.readFileSync(f); let p = 0, line = () => { let e = b.indexOf(10, p), s = b.toString('latin1', p, e); p = e + 1; return s; }, s; do s = line(); while (s !== ''); const [, h, , w] = line().split(' ').map((x, i) => (i % 2 ? +x : x)), W = +w, H = +h, D = new Float32Array(W * H * 3), row = new Uint8Array(W * 4);
  for (let y = 0; y < H; y++) { if (b[p] !== 2 || b[p + 1] !== 2) throw new Error('old format'); p += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < W;) { let n = b[p++]; if (n > 128) { n -= 128; const v = b[p++]; while (n--) row[c * W + x++] = v; } else while (n--) row[c * W + x++] = b[p++]; } for (let x = 0; x < W; x++) { const e = row[3 * W + x], k = e ? 2 ** (e - 136) : 0, o = (y * W + x) * 3; D[o] = row[x] * k; D[o + 1] = row[W + x] * k; D[o + 2] = row[2 * W + x] * k; } } return { W, H, D };
}

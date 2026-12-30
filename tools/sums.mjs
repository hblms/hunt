// The mark of every beach file, from what is in it: node tools/sums.mjs (npm run build does it). A new version of the game then fetches only the files that changed.
import fs from 'node:fs'; import { createHash } from 'node:crypto';
const out = {}; for (const d of ['', 'small/']) for (const f of fs.readdirSync('assets/' + d).sort()) if (/\.(bin|webp|mp3)$/.test(f)) { const b = fs.readFileSync('assets/' + d + f); out[d + f] = [createHash('sha256').update(b).digest('hex').slice(0, 8), b.length]; }
fs.writeFileSync('src/real/sums.js', '// Written by tools/sums.mjs: the mark and the size of every file in assets/.\nexport const SUMS = ' + JSON.stringify(out).replace(/\],/g, '],\n') + ';\n');
const h = fs.readFileSync('index.html', 'utf8'), n = h.replace(/assets\/(shapes|sky)\.bin\?[^"]*/g, (_, k) => `assets/${k}.bin?h=${out[k + '.bin'][0]}`); if (n !== h) fs.writeFileSync('index.html', n);

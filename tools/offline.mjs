// Writes the list of beach files into sw.js, so the game keeps them on the device: node tools/offline.mjs
import fs from 'node:fs'; import { files } from '../src/real/stock.js';
const v = fs.readFileSync('index.html', 'utf8').match(/game\.js\?v=(\d+)/)[1], sw = fs.readFileSync('sw.js', 'utf8').replace(/const V = [^;]*;/, `const V = '${v}';`).replace(/const ASSETS = [^;]*;/, `const ASSETS = ${JSON.stringify(files())};`);
fs.writeFileSync('sw.js', sw); console.log('version', v, files().length, 'files'); const extra = fs.readdirSync('assets').filter((f) => !f.startsWith('.') && !files().includes(f)); if (extra.length) console.log('not used:', extra.join(' '));

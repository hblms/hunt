// The sign of a saved game shows its whole text, for every game and in both languages: node test/savesign.mjs
import { open, wait } from './common.mjs'; let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'BAD ', n, x); };
for (const he of [false, true]) {
  const { page: p, errors, snap, close } = await open({ inject: `localStorage.setItem('hunt-lang','${he ? 'he' : 'en'}');` }); await p.click('#go'); await p.waitForFunction(() => hunt.beach.wheels, { timeout: 30000 });
  for (const k of ['beach', 'road', 'ship', 'air', 'snow', 'bell', 'rail', 'ducks', 'plates']) {
    const L = await p.evaluate((k) => { const ride = !['beach', 'ducks', 'plates'].includes(k), g = hunt.game, b = g.bSave, all = JSON.parse(localStorage.getItem('hunt-saves') || '{}'); const s = { mode: ride ? 'beach' : k, only: ride ? k : '', skill: 1, round: 28, score: 1234500, at: Date.now(), ...(ride ? { ride: { left: 750, long: 1000 } } : {}) }; localStorage.setItem('hunt-saves', JSON.stringify({ ...all, [k]: s })); const out = [], P = Object.getPrototypeOf(CanvasRenderingContext2D.prototype) && CanvasRenderingContext2D.prototype, old = P.fillText; P.fillText = function (t, x, y) { out.push([t, Math.round(this.measureText(t).width)]); return old.call(this, t, x, y); }; const r = g.saved(k); P.fillText = old; if (r.length) g.show(b); return out; }, k);
    ok(`${he ? 'he' : 'en'} ${k}`, L.length === 2 && L.every(([, w]) => w <= 322), JSON.stringify(L)); if (k === 'bell') { await wait(300); await snap(`savesign-${he ? 'he' : 'en'}`); }
  }
  ok('no errors', !errors.length, errors); await close();
}
console.log(bad ? bad + ' BAD' : 'all good');

// Where the enemies come from, and how much of the time our own machine hides them: node test/sides.mjs [address]
import { open, wait } from './common.mjs'; const url = process.argv.find((a) => a.startsWith('http')); let bad = 0; const { page: p, errors, close } = await open({ url, width: 1280, height: 720 });
try {
  await p.click('#go'); await wait(1500); const r = {}; for (const one of ['wave', 'road', 'ship', 'air', 'snow', 'bell', 'rail'].filter((k) => !process.argv[2] || process.argv[2].startsWith('http') || k === process.argv[2]))
  Object.assign(r, await p.evaluate((one) => { const { game: g, beach: b, world: w, cam } = hunt, out = {}, T = cam.position.constructor; b.hurt = () => {}; const ray = new hunt.THREE.Raycaster(), hides = (q) => { const eye = cam.getWorldPosition(new T()); ray.set(eye, q.clone().sub(eye).normalize()); ray.far = 30; return ray.intersectObjects(w.sky.g.children.filter((m) => m.isMesh && m.castShadow), false).length > 0; };
    const step = (s, f) => { for (let t = 0; t < s; t += 1 / 20) { w.update(t, 1 / 20); g.update(1 / 20); f?.(); } };
    for (const way of [one]) { const o = out[way] = { L: 0, C: 0, R: 0, run: 0, last: '', now: 0, seen: 0, hid: 0, one: 0, few: 0 };
      for (let k = 0; k < 3; k++) { g.only = way === 'wave' ? false : way; g.start('beach'); if (way === 'wave') { g.round = 6; b.clear(); g.jobs = []; b.wave(); } step(4); const been = new Set(), _ = 0;
        step(70, () => { g.state = g.state === 'over' ? 'over' : g.state; const L = b.foes.filter((f) => !['crate', 'mis', 'torp', 'drum', 'shell'].includes(f.k)); o.few++; if (L.length > 1 && (L.every((f) => f.p.x < -1) || L.every((f) => f.p.x > 1))) o.one++;
          for (const f of L) { if (f.age > 4 && !been.has(f)) { been.add(f); const a = f.p.x / Math.hypot(f.p.x, f.p.z), s = a < -.06 ? 'L' : a > .06 ? 'R' : 'C'; o[s]++; }
            if (way === 'air' && k === 0 && f.p.z < -20 && Math.random() < .2) { o.seen++; if ([-5, 0, 5].some((d) => hides(f.p.clone().setX(f.p.x + d)))) o.hid++; } }
          for (const f of [...L]) if (f.age > 4.3) b.damage(f, 99, b.mine); }); } }
    return out; }, one));
  for (const k in r) { const o = r[k], n = o.L + o.C + o.R, ok = n > 8 && Math.abs(o.L - o.R) / n < .34 && o.hid <= o.seen * .02; if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', k, `left ${o.L} middle ${o.C} right ${o.R}` + (o.seen ? `, hidden behind our own plane ${Math.round(o.hid / o.seen * 100)}%` : '')); } console.log(errors.length ? errors.slice(0, 3) : 'no errors');
} finally { await close(); } console.log(bad ? bad + ' BAD' : 'all good');

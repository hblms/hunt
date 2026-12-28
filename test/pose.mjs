// Pictures of chosen moments: node test/pose.mjs name "javascript run in the page" [seconds of game time]
import { open, wait } from './common.mjs';
const { page, errors, snap, close } = await open({ width: 1300, height: 850 }); await page.click('#go'); await wait(400); const a = process.argv.slice(2);
for (let i = 0; i + 2 < a.length + 0; i += 3) { await page.evaluate((js, s) => { const { game, THREE, world, fx } = hunt; new Function('game', 'THREE', 'world', 'fx', js)(game, THREE, world, fx); const n = Math.round(s * 60); for (let k = 0; k < n; k++) { game.update(1 / 60); fx.update(1 / 60, game.eye); } hunt.speed = 0.0001; }, a[i + 1], +a[i + 2]); await wait(120); await snap('pose-' + a[i]); await page.evaluate(() => { hunt.speed = 1; }); }
console.log('errors', errors); await close();

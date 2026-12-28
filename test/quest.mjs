import fs from 'node:fs'; import path from 'node:path'; import { open, wait, root } from './common.mjs';
const inject = fs.readFileSync(path.join(root, 'node_modules/iwer/build/iwer.min.js'), 'utf8') + `;(()=>{const d=new IWER.XRDevice(IWER.metaQuest2);d.installRuntime({forceInstall:true});window.dev=d;d.position.set(.3,HEAD,.4);d.quaternion.set(0,Math.sin(.5),0,Math.cos(.5));})();`;
const seated = process.argv.includes('seated'), url = process.argv.find((a) => a.startsWith('http'));
const { page, errors, snap, close } = await open({ url, inject: inject.replace('HEAD', seated ? '1.15' : '1.62'), width: 1200, height: 1200 }); const N = seated ? 'seated' : 'quest';
console.log('button:', await page.$eval('#go', (e) => e.textContent)); await page.click('#go'); await page.waitForFunction(() => hunt.renderer.xr.isPresenting, { timeout: 8000 }); await wait(1200);
// point the emulated right controller at a place in the game world
await page.evaluate(() => {
  const { rig, THREE, game } = hunt; window.hold = (hand, pos) => { const p = rig.worldToLocal(new THREE.Vector3(...pos)); dev.controllers[hand].position.set(p.x, p.y, p.z); return p; };
  window.point = (hand, from, to) => { const p = hold(hand, from), t = rig.worldToLocal(to.clone()), m = new THREE.Matrix4().lookAt(p, t, new THREE.Vector3(0, 1, 0)), q = new THREE.Quaternion().setFromRotationMatrix(m); dev.controllers[hand].quaternion.set(q.x, q.y, q.z, q.w); };
  window.R = [.18, 1.35, -.35]; window.L = [-.18, 1.3, -.4]; point('left', L, new THREE.Vector3(-.5, 1.6, -8)); point('right', R, new THREE.Vector3(0, 2, -8));
});
const press = async (hand, id, ms = 60) => { await page.evaluate((h, i) => dev.controllers[h].updateButtonValue(i, 1), hand, id); await wait(ms); await page.evaluate((h, i) => dev.controllers[h].updateButtonValue(i, 0), hand, id); await wait(40); };
const at = (js) => page.evaluate((js) => { const p = new Function('game', 'THREE', 'return ' + js)(hunt.game, hunt.THREE); if (p) point('right', R, p); return !!p; }, js);
await wait(200); console.log('rig', await page.evaluate(() => { const v = new hunt.THREE.Vector3(), d = new hunt.THREE.Vector3(); hunt.cam.getWorldPosition(v); hunt.cam.getWorldDirection(d); return { eye: v.toArray().map((n) => +n.toFixed(2)), dir: d.toArray().map((n) => +n.toFixed(2)) }; })); await snap(N + '-1-menu');
await at('game.bPlates.getWorldPosition(new THREE.Vector3())'); await wait(200); await press('right', 'trigger'); await wait(900); console.log('started', await page.evaluate(() => [hunt.game.state, hunt.game.mode])); await snap(N + '-2-round');
await page.waitForFunction(() => hunt.game.targets[0]?.age > .7, { timeout: 8000 }); for (let i = 0; i < 10; i++) { await at('game.targets[0]?.p.clone()'); await wait(20); } await snap(N + '-3-target'); await press('right', 'trigger'); await wait(90); await snap(N + '-4-hit'); console.log('after shot', await page.evaluate(() => ({ score: hunt.game.score, shells: hunt.game.shells, res: hunt.game.results })));
// empty the gun, then reload by lowering the barrel
await wait(300); if (await page.evaluate(() => hunt.game.shells) > 0) await press('right', 'trigger'); await wait(300); const empty = await page.evaluate(() => hunt.game.shells); await snap(N + '-5-empty'); await page.evaluate(() => point('right', R, new hunt.THREE.Vector3(.3, -3, -3))); await wait(700); console.log('reload by tilt', empty, '->', await page.evaluate(() => hunt.game.shells));
// second hand on the barrel
await page.evaluate(() => { point('right', [.12, 1.35, -.3], new hunt.THREE.Vector3(0, 3, -9)); hold('left', [.1, 1.41, -.62]); dev.controllers.left.updateButtonValue('squeeze', 1); }); await wait(400); await snap(N + '-6-twohands'); console.log('two hands aim', await page.evaluate(() => hunt.aim.d.toArray().map((n) => +n.toFixed(2)))); await page.evaluate(() => { dev.controllers.left.updateButtonValue('squeeze', 0); hold('left', L); }); await wait(150);
// left-handed switch, then the menu button
await press('left', 'trigger'); console.log('left hand holds the gun', await page.evaluate(() => hunt.gun.position.x < 0)); await press('left', 'y-button').catch((e) => console.log(e.message)); await wait(300); console.log('menu button', await page.evaluate(() => hunt.game.state));
console.log('draws', await page.evaluate(() => hunt.renderer.info.render)); await page.evaluate(() => hunt.renderer.xr.getSession().end()); await wait(400); console.log('left headset, page back:', await page.evaluate(() => !document.body.classList.contains('playing'))); console.log('errors', errors); await close();

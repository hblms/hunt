import * as THREE from 'three';
import { World } from './world.js'; import { Fx } from './fx.js'; import { Sound } from './sound.js'; import { Game } from './game.js'; import { Pix, loadFont } from './pixel.js'; import { makeGun, makeHand, makeDuck, makePlate, makeBull } from './models.js'; import { machine, makeTurret, KINDS } from './real/machines.js'; import { PIVOT } from './beach.js'; import { stock, load as loadStock } from './real/stock.js';

const load = (k, d) => { try { return JSON.parse(localStorage.getItem('hunt-' + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('hunt-' + k, JSON.stringify(v)); } catch { /* private browsing */ } };
const $ = (id) => document.getElementById(id), V = () => new THREE.Vector3();
const VER = new URL(document.currentScript?.src || location.href).search;
await_font();
async function await_font() {
  try { await loadFont(); } catch { /* the system font will do */ }
  // the photographs, shapes and recordings of the beach; without them the beach is drawn the old way
  const go = $('go'), v = VER; try { await Promise.race([loadStock('assets/', v, (s) => { go.textContent = `טוען… ${Math.round(s * 100)}%`; }), new Promise((_, no) => setTimeout(() => no(new Error('too slow')), 60000))]); } catch (e) { stock.late = true; stock.ok = false; console.warn('beach files', e); } go.textContent = 'טוען…';
  await new Promise((r) => setTimeout(r, 30)); boot();
}
function boot() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFramebufferScaleFactor(1.2); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); $('view').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(68, 1, .02, 600), rig = new THREE.Group(); rig.add(cam); scene.add(rig); cam.position.set(0, 1.66, 0);
  const world = new World(scene, renderer), fx = new Fx(scene), sound = new Sound(), game = new Game({ scene, world, fx, sound });
  const gun = makeGun(); scene.add(gun); const tur = makeTurret(world.place.M); tur.position.copy(PIVOT); scene.add(tur); game.beach.gx = tur.gx; const off = makeHand(); off.visible = false; scene.add(off);
  let dot = new Pix(15, 15, .02, { overlay: true }).draw((p) => { for (const [c, k] of [['#16161c', 1], ['#ffffff', 0]]) { p.rect(7 - k, 0, 1 + 2 * k, 5, c).rect(7 - k, 10, 1 + 2 * k, 5, c).rect(0, 7 - k, 5, 1 + 2 * k, c).rect(10, 7 - k, 5, 1 + 2 * k, c); } }).mesh; scene.add(dot); const pixDot = dot, ringDot = new Pix(40, 40, .0085, { overlay: true, k: 4 }).draw((p) => { const g = p.g; for (const [w, c] of [[3.4, 'rgba(10,10,8,.55)'], [1.7, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(20, 20, 13, 0, 7); g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(20, 20, w * .72, 0, 7); g.fill(); } }).mesh; ringDot.visible = false; scene.add(ringDot);
  const tip = new Pix(250, 38, .0009, { overlay: true }); scene.add(tip.mesh); tip.mesh.visible = false;

  // ---- show everything once behind the first page, so nothing has to be prepared in the middle of a game
  { const all = [...[0, 1, 2, 3].map(makeDuck), ...['plate', 'gold', 'rabbit', 'tower'].map(makePlate), makeBull(), ...KINDS.map((k) => machine(k, world.place.M)), ...KINDS.map((k) => { const m = machine(k, world.place.M); m.traverse((x) => { if (x.isMesh) x.material = x.burnt || world.place.M.burnt; }); return m; })], was = []; for (const m of all) { m.position.set(0, 2, -6); scene.add(m); } scene.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); fx.text(new THREE.Vector3(0, 2, -6), '+0123456789', '#ffe14a'); fx.text(new THREE.Vector3(0, 2, -6), '+0123456789', '#ff7a3a'); renderer.setSize(64, 64); renderer.render(scene, cam); for (const [o, v, c] of was) { o.visible = v; o.frustumCulled = c; } for (const m of all) scene.remove(m); fx.update(2, cam.position); }

  // ---- the gun
  const aim = { o: V(), d: new THREE.Vector3(0, 0, -1), q: new THREE.Quaternion(), pos: V() }, st = { cool: 0, kick: 0, brk: 0, loading: 0, dry: 0, flash: 0, mark: 0, pitch: load('pitch', 0) };
  const buzz = (c, v, ms) => { const h = c?.src?.gamepad?.hapticActuators?.[0]; try { h?.pulse?.(v, ms)?.catch?.(() => {}); } catch { /* no vibration */ } };
  function reload() { if (st.loading > 0 || game.shells >= 2) return; st.loading = .5; st.dry = 0; sound.open(); buzz(main, .35, 40); }
  // on the beach there is one big gun: hold to fire, and a second button for the cannon
  const fort = () => game.mode === 'beach' && game.state === 'play', beach = game.beach, big = () => { if (!(game.hold > 0) && beach.cannon()) { buzz(main, 1, 140); buzz(other(), 1, 140); } };
  game.onRat = () => { buzz(main, .4, 35); if (held) buzz(other(), .3, 35); }; game.onHurt = (k) => { buzz(main, k, 60 + k * 120); buzz(other(), k, 60 + k * 120); }; game.onHit = () => { st.mark = .22; sound.pling(); };
  function fire() {
    if (fort()) { beach.trigger = true; return; } if (world.name === 'beach') { if (st.cool > 0 || game.hold > 0 || game.state === 'wait') return; st.cool = .24; beach.salute(); buzz(main, .7, 60); if (game.shoot(aim.o, aim.d)) sound.pling(); return; }
    if (st.cool > 0 || st.loading > 0 || game.hold > 0) return; if (game.shells <= 0) { st.dry++; sound.empty(); buzz(main, .2, 20); if (!inVR || st.dry >= 3) reload(); return; }
    if (!game.live) game.shells = 3; st.cool = .24; st.kick = 1; st.flash = .05; sound.shot(); buzz(main, 1, 90); if (held) buzz(other(), .7, 70); const m = gun.localToWorld(gun.muzzle.clone()); for (let i = 0; i < 9; i++) fx.add(m, aim.d.clone().multiplyScalar(34).add(V().randomDirection().multiplyScalar(1.3)), .05, '#fff0b0', .22, 0); for (let i = 0; i < 7; i++) fx.add(m, aim.d.clone().multiplyScalar(2 + Math.random() * 3).add(V().randomDirection().multiplyScalar(.7)), .035 + Math.random() * .03, i % 2 ? '#ffffff' : '#d8d8e0', .5, -.6); if (game.shoot(aim.o, aim.d)) { if (game.live) st.mark = .22; sound.pling(); setTimeout(() => buzz(main, .8, 60), 120); }
  }

  // ---- headset controllers
  let inVR = false, main = null, held = false, paused = false; const hands = [0, 1].map((i) => { const ray = renderer.xr.getController(i), grip = renderer.xr.getControllerGrip(i), c = { ray, grip, src: null, sq: false, btn: {} }; rig.add(ray, grip);
    ray.addEventListener('connected', (e) => { c.src = e.data; if (!main || (e.data.handedness === load('hand', 'right') && !st.chosen)) main = c; }); ray.addEventListener('disconnected', () => { c.src = null; c.sq = false; if (main === c) beach.trigger = false; if (main === c) main = hands.find((h) => h.src) || null; });
    ray.addEventListener('selectstart', () => { if (paused) return; if (main !== c && fort()) return big(); if (main !== c && !held && game.live) return; if (main !== c && !held) { main = c; st.chosen = true; save('hand', c.src?.handedness || 'right'); aim.fresh = false; buzz(c, .4, 40); return; } if (main === c) fire(); }); ray.addEventListener('selectend', () => { if (main === c) beach.trigger = false; }); ray.addEventListener('squeezestart', () => { c.sq = true; if (main === c) (fort() ? big : reload)(); }); ray.addEventListener('squeezeend', () => { c.sq = false; }); return c; });
  const other = () => hands.find((h) => h !== main && h.src);
  const wp = V(), wq = new THREE.Quaternion(), op = V(), fw = V(), up = V(), mx = new THREE.Matrix4();
  function vrAim(dt) {
    if (!main?.src || !main.ray.visible) { gun.visible = dot.visible = off.visible = false; return; } gun.visible = true; main.ray.getWorldPosition(wp); main.ray.getWorldQuaternion(wq); fw.set(0, 0, -1).applyQuaternion(wq); up.set(0, 1, 0).applyQuaternion(wq);
    const b = other(); held = false; off.visible = false;
    if (b && b.ray.visible) { b.ray.getWorldPosition(op); const l = op.distanceTo(wp), dir = op.clone().sub(wp).normalize(); if (fort()) { const q = new THREE.Quaternion(); b.ray.getWorldQuaternion(q); dir.set(0, 0, -1).applyQuaternion(q); if (b.sq && dir.dot(fw) > .8) { held = true; fw.add(dir).normalize(); wp.lerp(op, .5); mx.lookAt(new THREE.Vector3(), fw, new THREE.Vector3(0, 1, 0)); wq.setFromRotationMatrix(mx); } } else if (b.sq && l > .12 && l < .85 && dir.dot(fw) > .55) { held = true; fw.copy(dir); mx.lookAt(wp, op, up); wq.setFromRotationMatrix(mx); } off.visible = true; if (held) { off.position.copy(wp).addScaledVector(fw, clampLen(l)).addScaledVector(up, -.05); off.quaternion.copy(wq); } else { off.position.copy(op); b.ray.getWorldQuaternion(off.quaternion); } }
    if (st.pitch) { wq.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), held && !fort() ? 0 : st.pitch)); }
    game.held = held; const k = held ? 1 - Math.exp(-dt * 26) : 1 - Math.exp(-dt * 45); if (aim.fresh) { aim.q.slerp(wq, k); aim.pos.copy(wp); } else { aim.q.copy(wq); aim.pos.copy(wp); aim.fresh = true; } aim.d.set(0, 0, -1).applyQuaternion(aim.q); aim.o.copy(aim.pos).addScaledVector(up.set(0, 1, 0).applyQuaternion(aim.q), .03);
    if (aim.d.y < -.62 && game.shells < 2 && !fort()) reload();
    for (const h of hands) { const bt = h.src?.gamepad?.buttons; if (!bt) continue; const a = !!bt[4]?.pressed, y = !!bt[5]?.pressed; if (a && !h.btn.a && h === main) (fort() ? big : reload)(); if (y && !h.btn.y && game.state !== 'menu') { sound.close(); game.menu(); } h.btn.a = a; h.btn.y = y; const s = h === main ? h.src.gamepad.axes[3] || 0 : 0; if (Math.abs(s) > .7 && !h.btn.s) { st.pitch = Math.max(-.6, Math.min(.6, st.pitch - Math.sign(s) * .035)); save('pitch', st.pitch); buzz(h, .3, 20); } h.btn.s = Math.abs(s) > .4; const c = !!bt[3]?.pressed; if (c && !h.btn.c) { settle = .01; buzz(h, .5, 40); } h.btn.c = c; }
  }
  const clampLen = (l) => Math.min(.34, Math.max(.2, l));

  // ---- facing forward, and lifting the view for whoever is sitting
  let settle = 0; const recenter = (frame) => { const p = frame?.getViewerPose(renderer.xr.getReferenceSpace()); if (!p) return false; const q = p.transform.orientation, h = p.transform.position, f = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w)), a = Math.atan2(-f.x, -f.z); rig.rotation.y = -a; const r = new THREE.Vector3(h.x, 0, h.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), -a); rig.position.set(-r.x, Math.min(.75, Math.max(0, 1.6 - h.y)), -r.z); return true; };
  renderer.xr.addEventListener('sessionstart', () => { inVR = game.vr = true; settle = .5; aim.fresh = false; document.body.classList.add('playing'); if (!game.unpark()) { if (load('lesson', 0)) game.menu(); else game.lesson(); } const rs = renderer.xr.getReferenceSpace(); rs?.addEventListener?.('reset', () => { settle = .15; }); const s = renderer.xr.getSession(); paused = false; s.addEventListener('visibilitychange', () => { const p = s.visibilityState !== 'visible'; if (paused && !p) game.comeBack(); paused = p; if (p) { beach.trigger = false; sound.engines([]); } }); });
  renderer.xr.addEventListener('sessionend', () => { inVR = game.vr = false; held = paused = false; rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); off.visible = false; gun.visible = true; document.body.classList.remove('playing'); game.park(); size(); });
  game.onTurn = () => { if (inVR) settle = .01; }; // the next player may be taller, or facing elsewhere

  // ---- without a headset: the mouse, or a finger
  const ptr = new THREE.Vector2(0, .1), ray = new THREE.Raycaster(); let look = 0;
  const point = (e) => { ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); };
  const flatAim = (dt) => {
    look = THREE.MathUtils.damp(look, document.body.classList.contains('playing') ? -ptr.x * (world.name === 'beach' ? .5 : .3) : Math.sin(performance.now() / 9000) * .12, 5, dt); cam.position.set(0, 1.66, 0); st.tilt = THREE.MathUtils.damp(st.tilt ?? .115, world.name === 'beach' ? .03 : .115, 4, dt); cam.rotation.set(st.tilt, look, 0, 'YXZ'); cam.updateMatrixWorld(); ray.setFromCamera(ptr, cam); const far = ray.ray.at(12, V());
    gun.visible = document.body.classList.contains('playing'); aim.pos.set(.17, -.19, -.42).applyMatrix4(cam.matrixWorld); mx.lookAt(aim.pos, far, up.set(0, 1, 0)); aim.q.setFromRotationMatrix(mx); aim.o.copy(ray.ray.origin); aim.d.copy(ray.ray.direction);
  };
  addEventListener('pointermove', point); renderer.domElement.addEventListener('pointerdown', (e) => { if (inVR || !document.body.classList.contains('playing')) return; if (fort() && !e.isPrimary) return big(); point(e); flatAim(0); if (e.button === 2) (fort() ? big : reload)(); else fire(); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (!inVR && e.isPrimary && e.button !== 2) beach.trigger = false; }); addEventListener('blur', () => { beach.trigger = false; }); addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => { if (e.code === 'KeyR' && !fort()) reload(); if (e.code === 'Space' && fort() && !e.repeat) big(); if (e.code === 'Escape' && !inVR) { if (game.state === 'menu') document.body.classList.remove('playing'); else game.menu(); } });
  const size = () => { if (inVR) return; cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 92 : 68; cam.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); }; addEventListener('resize', size); size();
  addEventListener('visibilitychange', () => { if (inVR) return; if (paused && !document.hidden) game.comeBack(); paused = document.hidden; if (paused) { beach.trigger = false; sound.engines([]); } });

  // ---- every frame
  const eye = V(), ef = V(); let last = 0; const pace = { n: 0, t: 0, step: 0 };
  // when the headset cannot keep up, soften the edges of the view first and then ask for a calmer rate
  const keepUp = (ms) => { if (ms > 200) return; pace.n++; pace.t += ms; if (pace.t < 3000) return; const fps = pace.n / pace.t * 1000, s = renderer.xr.getSession(), goal = s?.frameRate || 72; pace.n = pace.t = 0; if (fps > goal * .93 || pace.step > 3) return; const k = pace.step++; if (k === 0) { renderer.xr.setFoveation(1); beach.blast.room = 2.8; } else if (k === 1) { if (goal > 72) s.updateTargetFrameRate?.(72)?.catch?.(() => {}); beach.blast.room = 1.8; } else if (k === 2) world.place.flat(); else world.place.plain(); };
  renderer.setAnimationLoop((now, frame) => {
    const dt = Math.min(.05, (now - last) / 1000 || 0); if (inVR && !paused) keepUp(now - last); last = now; if (inVR && settle > 0 && (settle -= dt) <= 0 && !recenter(frame)) settle = .1; rig.updateMatrixWorld(true); if (inVR) vrAim(dt); else flatAim(dt);
    const at = fort(); if (game.level === 0 && game.shells <= 0 && st.loading <= 0) { if ((st.rest = (st.rest || 0) + dt) > .35) { st.rest = 0; reload(); } } else st.rest = 0; st.cool -= dt; st.flash -= dt; st.kick = Math.max(0, st.kick - dt * 5.5); if (st.loading > 0) { const was = st.loading; st.loading -= dt; if (was > .2 && st.loading <= .2) { sound.close(); buzz(main, .5, 40); } if (st.loading <= 0) game.reload(); } const open = st.loading > 0 ? Math.sin(Math.min(1, (.5 - st.loading) / .5) * Math.PI) : 0;
    gun.position.copy(aim.pos); gun.quaternion.copy(aim.q); gun.translateZ(st.kick * .07); gun.rotateX(st.kick * st.kick * .2); gun.hinge.rotation.x = -open * .75; gun.flash.visible = st.flash > 0; gun.flash.rotation.z = now;
    const sea = world.name === 'beach'; dot.visible = false; dot = sea ? ringDot : pixDot; tur.visible = sea; if (sea) { { beach.o.copy(aim.o); beach.d.copy(aim.d); tur.up.set(0, 1, 0); mx.lookAt(PIVOT, beach.point, tur.up); wq.setFromRotationMatrix(mx); tur.quaternion.slerp(wq, 1 - Math.exp(-dt * 30)); } tur.hands.visible = true; tur.arms.position.z = beach.kick * .05; tur.heat(beach.heat, beach.hot); } if (sea) gun.visible = off.visible = false;
    cam.getWorldPosition(eye); cam.getWorldDirection(ef); game.eye.copy(eye); sound.listen(eye, ef); dot.visible = inVR && (gun.visible || (sea && !!main?.src)); if (dot.visible) { st.far = 1 / THREE.MathUtils.damp(1 / (st.far || 11), 1 / game.depth(aim.o, aim.d), 18, dt); dot.position.copy(aim.o).addScaledVector(aim.d, st.far); dot.lookAt(eye); st.mark -= dt; const hot = st.mark > 0; dot.material.color.set(hot || (at && beach.aimed) ? '#ff7a3a' : '#ffffff'); dot.scale.setScalar((hot ? 1.9 : at ? 1.35 : 1) * st.far / 11); if (hot) dot.rotateZ(Math.PI / 4); }
    const empty = !sea && game.shells <= 0 && st.loading <= 0 && gun.visible; if (tip.vr !== inVR) { tip.vr = inVR; tip.draw((p) => p.text(inVR ? 'קנה למטה = טעינה' : 'לחיצה = טעינה', 125, 19, 28, '#ffe14a', { outline: '#16161c' })); } tip.mesh.visible = empty; if (empty) { tip.mesh.position.copy(gun.position).addScaledVector(aim.d, .3); tip.mesh.position.y += .1; tip.mesh.lookAt(eye); }
    if (!paused) { world.update(now / 1000, dt); if (world.name !== 'beach') sound.play(game.state === 'play' ? 1 : 0); for (let i = window.hunt?.speed || 1; i > 0; i--) game.update(dt); fx.update(dt, eye); } renderer.render(scene, cam);
  });

  // ---- the first page
  const go = $('go'), flat = $('flat'), note = $('note'); const start2d = () => { sound.start(); document.body.classList.add('playing'); game.menu(); };
  const enter = async () => { sound.start(); note.textContent = ''; try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] }); await renderer.xr.setSession(s); renderer.xr.setFoveation(.6); } catch (e) { note.textContent = 'הכניסה למשקפיים לא הצליחה. כדאי לרענן את הדף, ללחוץ שוב ולאשר אם מופיעה שאלה.'; console.warn(e); } };
  flat.onclick = start2d; document.body.classList.add('ready');
  Promise.resolve(navigator.xr?.isSessionSupported('immersive-vr')).catch(() => false).then((ok) => { if (ok) { go.textContent = 'כניסה למשחק'; go.onclick = enter; flat.hidden = /OculusBrowser|Quest/i.test(navigator.userAgent); note.textContent = 'אחרי הלחיצה המשחק מקיף אותך מכל הצדדים, בתלת-ממד.'; } else { go.textContent = 'לשחק כאן עם העכבר'; go.onclick = start2d; flat.hidden = true; note.textContent = 'במשקפיים: לפתוח את אותה כתובת בדפדפן של Quest.'; } go.disabled = false; });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (location.hash === '#test') window.hunt = { game, sound, world, fx, renderer, tur, beach, aim, gun, st, rig, hands, cam, fire, reload, THREE };
}

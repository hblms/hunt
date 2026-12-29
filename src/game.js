import * as THREE from 'three';
import { Board, DUCK, PLATE, CLOCK, TANK, SHELL, CROSS } from './pixel.js';
import { makeDuck, makePlate, makeBeaver, makeButterfly, makeBull } from './models.js';
import { TRAPS } from './world.js';
import { Beach } from './beach.js';

const PER = 8, rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp;
export const LEVELS = [{ name: 'קל', speed: .72, spread: .05, need: -1, life: 1.3 }, { name: 'רגיל', speed: 1, spread: .026, need: 0, life: 1 }, { name: 'קשה', speed: 1.2, spread: .014, need: 0, life: .85 }];
const SOUND = [['מלא', .8, 1], ['בלי מוזיקה', .8, 0], ['חלש', .3, 1], ['כבוי', 0, 0]];
export const need = (r, l = 1) => Math.min(8, (r < 3 ? 4 : r < 5 ? 5 : r < 8 ? 6 : 7) + LEVELS[l].need);
export const waves = (r) => (r === 1 ? [1, 1, 1, 1, 2, 2] : r === 2 ? [1, 1, 2, 2, 2] : r < 6 ? [2, 2, 2, 2] : r < 9 ? [2, 3, 3] : [4, 4]);
const W = '#ffffff', G = '#8fe14f', Y = '#ffe14a', DIM = '#50505e', O = '#ff7a3a';
const store = { get: (k) => { try { return +localStorage.getItem('hunt-' + k) || 0; } catch { return 0; } }, set: (k, v) => { try { localStorage.setItem('hunt-' + k, v); } catch { /* private browsing */ } } };
const has = (k) => { try { return localStorage.getItem('hunt-' + k) !== null; } catch { return false; } };
const TEAM = [['האדום', '#ff5a43'], ['הכחול', '#6fb8ff'], ['הירוק', '#8fe14f'], ['הצהוב', '#ffe14a']];
const num = (n) => n.toLocaleString('en-US');

export class Game {
  constructor({ scene, world, fx, sound }) {
    Object.assign(this, { scene, world, fx, sound }); Board.paint = world.place.M.paint; this.state = 'menu'; this.mode = 'ducks'; this.targets = []; this.jobs = []; this.shells = 2; this.score = 0; this.round = 1; this.results = []; this.vr = false; this.eye = new THREE.Vector3(0, 1.66, 0); this.time = 0; this.birds = 3; this.level = has('level') ? store.get('level') : 1; this.volume = store.get('volume'); this.players = clamp(store.get('players'), 1, 4); this.cup = null; sound.volume(...SOUND[this.volume].slice(1));
    const add = (b, p, ry = 0, rx = 0) => { b.position.set(...p); b.rotation.set(rx, ry, 0, 'YXZ'); scene.add(b); return b; };
    this.panel = add(new Board(400, 72, .0095), [-1.02, .98, -4.3], 0, -.2);
    this.title = add(new Board(300, 80, .0165, { posts: 0 }), [0, 3.3, -6.6]).draw((p) => { p.text('ציד בקוביות', 150, 28, 48, Y); p.text('יורים במשחק שרוצים', 150, 64, 23, W); });
    this.bDucks = add(new Board(150, 74, .0116), [2.85, 1.62, -6.3]).draw((p) => { p.text('ברווזים', 75, 21, 30, G); p.icon(DUCK, 58, 42, O, 3); });
    this.bPlates = add(new Board(150, 74, .0116), [.95, 1.62, -6.3]).draw((p) => { p.text('צלחות', 75, 21, 30, G); p.icon(PLATE, 58, 44, O, 3); });
    this.bMix = add(new Board(150, 74, .0116), [-.95, 1.62, -6.3]).draw((p) => { p.text('דקה אחת', 75, 21, 30, G); p.icon(CLOCK, 58, 41, O, 3); });
    this.bBeach = add(new Board(150, 74, .0116), [-2.85, 1.62, -6.3]).draw((p) => { p.text('הגנת החוף', 75, 21, 28, G); p.icon(TANK, 58, 44, O, 3); });
    this.help = add(new Board(320, 222, .0088), [4.55, 1.8, -4.7], -.7); this.best = add(new Board(190, 130, .0112), [-4.45, 1.75, -4.7], .7);
    this.big = add(new Board(320, 150, .0155, { posts: 0 }), [0, 3.1, -6.4]);
    this.bAgain = add(new Board(150, 50, .0155), [1.4, 1.42, -6.1]).draw((p) => p.text('עוד פעם', 75, 25, 28, G)); this.bMenu = add(new Board(150, 50, .0155), [-1.4, 1.42, -6.1]).draw((p) => p.text('תפריט', 75, 25, 28, Y));
    this.bSkip = add(new Board(120, 44, .0125), [3.5, 1.15, -5.4], -.5).draw((p) => p.text('דילוג', 60, 22, 26, Y)); const opt = (x) => add(new Board(146, 46, .0085, { posts: .5 }), [x, .86, -4.1], 0, -.2); this.oLevel = opt(2.01); this.oPlayers = opt(.67); this.oSound = opt(-.67); this.oPeople = opt(-2.01); this.people = store.get('people'); this.oNet = add(new Board(292, 46, .0085, { posts: .3 }), [-1.35, .4, -3.95], 0, -.3); this.oDuo = add(new Board(292, 46, .0085, { posts: .3 }), [-1.35, .4, -3.95], 0, -.3); this.duo = store.get('duo'); this.bNext = add(new Board(190, 50, .0155), [0, 1.42, -6.1]).draw((p) => p.text('מתחילים!', 95, 25, 30, G)); this.options(); this.boards = [this.panel, this.title, this.bDucks, this.bPlates, this.help, this.best, this.big, this.bAgain, this.bMenu, this.oLevel, this.oSound, this.oPlayers, this.oPeople, this.oDuo, this.oNet, this.bNext, this.bSkip, this.bMix, this.bBeach];
    this.beaver = makeBeaver(); this.beaver.position.set(3.7, -2, -8.4); this.beaver.rotation.y = -.4; scene.add(this.beaver); this.beaverT = -1; this.no = new Board(118, 32, .019, { posts: .5 }).draw((p) => p.text('לא לירות!', 59, 16, 25, '#ff5a43')); this.no.position.set(0, 2.2, 0); this.beaver.add(this.no);
    this.flies = [0, 1, 2, 3].map((i) => { const m = makeButterfly(i); scene.add(m); return { m, s: rnd(0, 50), r: 1.5 + i * .45, a: [-1.05, -.75, .75, 1.05][i] }; });
    const sm = new THREE.MeshBasicMaterial({ color: '#0c2a12', transparent: true, opacity: .34, depthWrite: false, fog: false }), sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2); this.shades = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(sg, sm); m.visible = false; m.position.y = .03; scene.add(m); return m; }); this.falling = [];
    this.beach = new Beach(this); this.menu();
  }
  /** Moves the player to another place. */
  go(n) { const sea = n === 'beach'; this.world.theme(n); for (const f of this.flies) f.m.visible = !sea; this.fx.floor = sea ? -2.55 : .06; this.fx.real = sea ? this.beach.blast : null; this.sound.real = sea; this.beaver.visible = !sea; for (const b of [this.big, this.bAgain, this.bMenu, this.bNext]) b.real(sea); this.beach.visible(sea); }
  team() { return TEAM[this.cup.who]; }
  options() { const o = (b, a, v) => b.draw((p) => { p.text(a, 137, 23, 21, W, { align: 'right' }); p.text(v, 9, 23, v.length > 7 ? 18 : 23, Y, { align: 'left' }); }); o(this.oPlayers, 'משתתפים', String(this.players)); o(this.oLevel, 'רמה', LEVELS[this.level].name); o(this.oSound, 'קול', SOUND[this.volume][0]); /* only the beach has people */ o(this.oPeople, 'אנשים', this.people ? 'עם' : 'בלי'); this.oDuo.draw((p) => { p.text('הגנת החוף: עוד שחקן במקלדת', 283, 23, 19, W, { align: 'right' }); p.text(this.duo ? 'עם' : 'בלי', 9, 23, 23, Y, { align: 'left' }); }); this.oNet.draw((p) => { p.text('הגנת החוף: יחד עם מחשב', 283, 23, 19, W, { align: 'right' }); p.text(this.net?.on ? 'לנתק' : 'לחבר', 9, 23, 21, this.net?.on ? O : Y, { align: 'left' }); }); }
  /** Two guns on the beach: a mouse and a keyboard at the same computer. */
  get two() { return this.mode === 'beach' && (!!this.net?.on || (!!this.duo && !this.vr)); }
  key(m = this.mode) { if (m === 'beach' && this.joint) m = 'beach-net'; else if (m === 'beach' && this.duo && !this.vr) m = 'beach-duo'; return this.level === 1 ? m : `${m}-${this.level}`; }
  /** Draws on the big board and remembers it, so a pause can put it back. */
  say(fn, theirs) { this.last = fn; this.big.draw(fn); this.net?.sign(theirs || fn); }
  /** The headset asks for a number, and waits for a computer that types it in. */
  invite() {
    this.show(this.big, this.bMenu); this.state = 'wait'; const put = (a, b, c, col = Y) => this.say((p) => { p.text(a, 160, 28, 27, W); p.text(b, 160, 78, /^\d/.test(b) ? 66 : 34, col, /^\d/.test(b) ? { dir: 'ltr' } : {}); p.text(c, 160, 128, 21, G); }); put('הגנת החוף עם מחשב', 'רגע…', 'מבקשים מספר');
    this.net.open((what, n) => {
      if (what === 'room') { this.code = n; put('המספר שלכם', n, 'במחשב: "להצטרף למשקפיים"'); } else if (what === 'back') put('המספר שלכם', this.code, 'במחשב: "להצטרף למשקפיים"'); else if (what === 'in') put('המספר נכון', 'מתחברים…', 'עוד רגע מתחילים', G);
      else if (what === 'met') { put('המחשב מחובר!', 'מתחילים', 'כל אחד בתותח שלו', G); this.sound.streak(); this.show(this.big); this.options(); this.after(1.8, () => this.start('beach')); } else if (what === 'fail') put('לא התחברנו', n === 'version' ? 'לרענן את הדף' : 'לנסות שוב', n === 'version' ? 'גם במשקפיים וגם במחשב' : n === 'path' ? 'שני המכשירים על אותה רשת Wi-Fi?' : 'יש חיבור לאינטרנט?', O);
    });
  }
  /** The computer left. The battle goes on with one gun. */
  alone() { this.options(); if (this.mode !== 'beach' || this.state === 'menu') return; this.beach.pair(false); this.beach.guns[1].rest(); if (this.state !== 'play') return; const was = this.big.visible; this.say((p) => { p.text('המחשב התנתק', 160, 52, 40, O); p.text('ממשיכים בתותח אחד', 160, 108, 27, W); }); this.show(this.big); if (!was) this.after(3, () => { if (this.state === 'play') this.big.visible = false; }); }
  get live() { return this.state === 'play' || this.state === 'lesson'; }
  /** Back from a pause: three seconds to lift the gun again. */
  comeBack() { if (!this.live) return; if (!(this.hold > 0)) this.was = this.big.visible; this.hold = 3; this.count = 0; }
  waiting(dt) {
    this.hold -= dt; const n = Math.ceil(this.hold); if (n !== this.count && n > 0) { this.count = n; this.big.visible = true; this.big.t = 1; this.big.scale.setScalar(1); this.big.draw((p) => { p.text('ממשיכים בעוד', 160, 34, 32, W); p.text(String(n), 160, 100, 84, Y); }); this.sound.empty(); }
    if (this.hold <= 0) { this.big.visible = this.was; if (this.was) this.big.draw(this.last); }
  }
  /** How far away is whatever the gun points at? The aiming mark sits there, so both eyes agree about it. */
  depth(o, d) {
    if (this.mode === 'beach' && this.state === 'play') return Math.max(3, this.beach.far); let t = 13; for (const b of this.boards) { const h = b.hit(o, d, .05); if (h > 0 && h < t) t = h; } const v = this._v ||= new THREE.Vector3(); for (const q of this.targets) { v.copy(q.p).sub(o); const l = v.length(); if (l < t && v.angleTo(d) < Math.atan(q.r / l) + .02) t = l; } return Math.max(1.5, t);
  }
  after(s, f) { this.jobs.push({ t: s, f }); }
  show(...b) { for (const x of this.boards) { const on = b.includes(x); if (on && !x.visible) x.t = 0; x.visible = on; } }
  clear() { this.hold = 0; this.beach.clear(); for (const t of [...this.targets, ...this.falling]) this.scene.remove(t.m); this.targets = []; this.falling = []; this.jobs = []; this.beaverT = -1; this.beaver.position.set(3.7, -2, -8.4); this.no.visible = false; }
  menu() {
    if (this.net && !this.net.on) this.net.leave(); this.joint = false; this.clear(); this.cup = null; this.state = 'menu'; this.go('ducks'); this.mode = this.mode === 'beach' ? 'ducks' : this.mode; this.shells = 2; this.show(this.title, this.bDucks, this.bPlates, this.bMix, this.bBeach, this.help, this.best, this.oLevel, this.oPlayers, this.oSound, this.oPeople, ...(this.vr ? [this.oNet] : [this.oDuo])); this.scores(); this.guide();
  }
  scores() {
    this.best.draw((p) => { p.text(`השיאים שלך: ${LEVELS[this.level].name}`, 95, 20, 20, Y); [['ברווזים', 'ducks', 45], ['צלחות', 'plates', 68], ['דקה אחת', 'mix', 91], ['הגנת החוף', 'beach', 114]].forEach(([t, k, y]) => { p.text(t, 182, y, 20, G, { align: 'right' }); p.text(num(store.get(this.key(k))), 9, y, 21, W, { align: 'left', dir: 'ltr' }); }); });
  }
  guide() {
    const L = this.vr ? [['ירי', 'ההדק'], ['טעינה', 'להטות את הקנה למטה'], ['ייצוב', 'לאחוז בקנה עם כפתור הצד'], ['זווית', 'הסטיק למעלה או למטה'], ['איפוס', 'לחיצה על הסטיק'], ['תפריט', 'כפתור B או Y']] : [['ירי', 'לחיצה'], ['טעינה', 'לחיצה כשהרובה ריק'], ['תפריט', 'מקש Esc']];
    this.help.draw((p) => { p.text('איך משחקים', 160, 22, 30, Y); L.forEach(([a, b], i) => { const y = (this.vr ? 54 : 70) + i * (this.vr ? 25 : 38); p.text(a, 310, y, 22, G, { align: 'right' }); p.text(b, 238, y, 21, W, { align: 'right' }); }); p.rect(20, 193, 280, 2, DIM); p.text('ירייה כאן = אימון קצר', 160, 207, 21, O); });
  }
  // ---- the first lesson
  lesson() { this.clear(); this.cup = null; this.state = 'lesson'; this.go('ducks'); this.shells = 2; this.streak = 0; this.round = 1; this.show(this.big, this.bSkip); this.steps = this.vr ? ['shoot', 'load', 'hold', 'plate', 'done'] : ['shoot', 'load', 'plate', 'done']; this.after(.6, () => this.step()); }
  step() {
    if (this.state !== 'lesson') return; const s = this.now = this.steps.shift(), v = this.vr; this.since = 0; if (s !== 'shoot') this.sound.streak();
    const T = { shoot: [v ? 'לוחצים על ההדק' : 'מכוונים ולוחצים', 'להפיל את שתי המטרות'], load: [v ? 'מטים את הקנה למטה' : 'לוחצים כשהרובה ריק', 'וכך טוענים שתי יריות'], hold: ['גם ביד השנייה', 'לקרב לקנה ולהחזיק את כפתור הצד'], plate: ['עכשיו באוויר!', 'לפגוע בצלחת אחת'], done: ['מוכנים!', 'חוזרים לתפריט'] }[s];
    this.say((p) => { p.text(T[0], 160, 54, T[0].length > 14 ? 33 : 46, s === 'done' ? G : Y); p.text(T[1], 160, 108, T[1].length > 26 ? 21 : 25, W); });
    if (s === 'shoot') for (const x of [-1.5, 1.5]) this.bull(x, 1.75, -6.2); if (s === 'load') this.shells = 0; if (s === 'done') { store.set('lesson', 1); this.fx.burst(new THREE.Vector3(0, 4.4, -6.2), [Y, O, G, '#6fb8ff'], 80, 5, { life: 1.8, size: .15 }); this.beaverT = 0; this.sound.cheer(this.beaver.position); this.after(2.6, () => this.menu()); }
  }
  teach(dt) { this.since += dt; const s = this.now; if (s === 'load' && this.shells > 0 && this.since > .4) this.step(); if (s === 'hold') { this.grip = this.held ? (this.grip || 0) + dt : 0; if (this.grip > .5 || this.since > 25) this.step(); } if (s === 'plate' && !this.targets.length && this.since > .8) { this.since = 0; this.plate(Math.random() < .5 ? 0 : 1, 'plate', .8); } }
  bull(x, y, z) { const m = makeBull(), t = { type: 'still', kind: 'still', m, p: new THREE.Vector3(x, y, z), r: .5, age: 0, up: y }; m.position.copy(t.p); m.lookAt(0, y, 0); this.scene.add(m); this.targets.push(t); return t; }
  start(mode) { this.clear(); this.mode = mode; this.joint = mode === 'beach' && !!this.net?.on; this.go(this.place0); this.score = 0; this.round = 1; this.shells = 2; this.streak = 0; this.beach.reset(); this.cup = this.players > 1 && !this.two ? { n: this.players, legs: mode === 'mix' ? [1] : mode === 'beach' ? [2, 4] : [1, 3, 5], leg: 0, who: 0, scores: Array(this.players).fill(0) } : null; if (this.cup) this.turn(); else this.newRound(); }
  // ---- a contest: everyone plays the same rounds, one after the other
  turn() {
    const c = this.cup, [name, col] = TEAM[c.who], first = !c.leg && !c.who; this.clear(); this.state = 'pass'; this.round = c.legs[c.leg]; this.score = c.scores[c.who]; this.shells = 2; this.streak = 0; this.results = []; this.show(this.big, this.bNext); this.world.hour(this.mode === 'mix' ? 9 : this.round);
    this.say((p) => { p.text(`התור של ${name}`, 160, 32, 42, col); p.text(first ? `תחרות בין ${c.n} משתתפים` : this.vr ? 'להעביר את המשקפיים' : 'להעביר את העכבר', 160, 76, 27, W); if (first) p.text(this.mode === 'mix' ? 'דקה אחת לכל אחד' : this.mode === 'beach' ? 'שני גלים לכל אחד' : 'שלושה סיבובים לכל אחד', 160, 118, 24, G); else c.scores.forEach((s, i) => { const w = 300 / c.n, x = 160 + ((c.n - 1) / 2 - i) * w; p.text(num(s), x, 116, 25, TEAM[i][1], { dir: 'ltr' }); if (i === c.who) p.rect(Math.round(x - w * .36), 134, Math.round(w * .72), 3, TEAM[i][1]); }); });
  }
  turnOver() { const c = this.cup; c.scores[c.who] = this.score; if (++c.who === c.n) { c.who = 0; c.leg++; } if (c.leg < c.legs.length) this.turn(); else this.ranking(); }
  ranking() {
    const c = this.cup, L = c.scores.map((s, i) => [s, ...TEAM[i]]).sort((a, b) => b[0] - a[0]), tie = L[0][0] === L[1][0]; this.clear(); this.state = 'over'; this.shells = 2; this.show(this.big); this.sound.perfect();
    this.say((p) => { p.text(tie ? 'תיקו!' : `${L[0][1]} ניצח!`, 160, 26, 40, tie ? Y : L[0][2]); const h = 96 / c.n; L.forEach(([s, n, col], k) => { const y = 52 + (k + .5) * h; p.text(String(k + 1), 290, y, 24, W); p.text(n, 262, y, 25, col, { align: 'right' }); p.text(num(s), 30, y, 25, W, { align: 'left', dir: 'ltr' }); }); });
    for (const [t, x] of [[.2, 0], [.8, -2.4], [1.3, 2.4]]) this.after(t, () => this.fx.burst(new THREE.Vector3(x, 4.5, -6.2), [L[0][2], '#ffffff', Y, L[0][2]], 80, 5, { life: 1.9, size: .15 })); this.after(.5, () => { this.beaverT = 0; this.sound.cheer(this.beaver.position); }); this.after(1.6, () => this.show(this.big, this.bAgain, this.bMenu));
  }
  /** The headset fell asleep between two players: keep the contest for a quarter of an hour. */
  park() { const k = this.cup && this.state !== 'over' ? { cup: this.cup, mode: this.mode, at: Date.now() } : null; this.menu(); this.kept = k; }
  unpark() { const k = this.kept; this.kept = null; if (!k || Date.now() - k.at > 9e5) return false; this.clear(); this.mode = k.mode; this.go(this.place0); this.cup = k.cup; this.turn(); return true; }
  get place0() { return this.mode === 'mix' ? 'plates' : this.mode; }
  // ---- one minute: everything at once, and the beaver in the way
  minute() {
    this.state = 'play'; this.results = []; this.hits = 0; this.clock = 60; this.ran = 0; this.run = false; this.nextIn = 0; this.goldIn = rnd(8, 12); this.beaverIn = rnd(9, 13); this.show(this.panel, this.big); this.drawPanel(); this.sound.begin(); this.world.hour(9); this.no.visible = true;
    this.say((p) => { p.text('דקה אחת!', 160, 42, 54, this.cup ? TEAM[this.cup.who][1] : Y); p.text('זהב מוסיף 3 שניות', 160, 92, 25, W); p.text('בבונה לא יורים!', 160, 124, 25, O); }); this.after(3, () => { this.big.visible = false; this.run = true; });
  }
  tick(dt) {
    const was = Math.ceil(this.clock); this.clock -= dt; this.ran += dt; const n = Math.ceil(this.clock); if (this.clock <= 0) return this.timeUp(); if (n !== was) { this.drawPanel(); if (n <= 10) this.sound.empty(); }
    this.round = Math.min(7, 1 + Math.floor(this.ran / 11)); const h = this.ran > 42 ? 3 : this.ran > 20 ? 1 : 9; if (h !== this.sun) { if (this.ran > 1) this.world.hour(h); this.sun = h; } this.goldIn -= dt; if ((this.beaverIn -= dt) < 0 && this.clock > 4) { this.beaverIn = rnd(8, 13); this.beaver.position.x = [3.7, -3.5, 1.1][Math.floor(Math.random() * 3)]; this.beaverT = 0; this.shot = false; }
    if (!this.targets.length) this.nextIn = Math.min(this.nextIn, .3); if ((this.nextIn -= dt) > 0 || this.targets.length > 3 || this.clock < 1.2) return; this.nextIn = (1.5 - .7 * Math.min(1, this.ran / 60)) * [1.2, 1, .9][this.level]; const q = Math.random(); if (q < .4 || this.goldIn < 0) this.duck(); else if (q < .75) this.plate(Math.random() < .5 ? 0 : 1);
    else { const free = [-3.3, -1.7, 0, 1.7, 3.3].filter((x) => !this.targets.some((t) => t.type === 'still' && Math.abs(t.m.position.x - x) < .5) && (this.beaverT < 0 || Math.abs(this.beaver.position.x - x) > 1.6)), t = this.bull(free[Math.floor(Math.random() * free.length)] ?? 0, rnd(1.7, 2.3), -rnd(6.4, 7.4)); t.life = rnd(2.4, 3) * LEVELS[this.level].life; this.sound.boing(t.p); }
  }
  timeUp() {
    this.clock = 0; this.run = false; for (const t of this.targets) { this.scene.remove(t.m); this.fx.burst(t.p, ['#ffffff', '#e8e0c4'], 10, 1.6); } this.targets = []; this.jobs = []; this.drawPanel(); this.show(this.panel, this.big);
    if (!this.cup) return this.finale('הזמן נגמר!'); this.state = 'wait'; this.sound.good(); this.say((p) => { p.text('הזמן נגמר!', 160, 34, 40, TEAM[this.cup.who][1]); p.text(num(this.score), 160, 82, 50, W, { dir: 'ltr' }); p.text(`${this.hits} פגיעות`, 160, 126, 25, G); }); this.after(3, () => this.turnOver());
  }
  finale(title) {
    const old = store.get(this.key()), rec = this.score > old; if (rec) store.set(this.key(), this.score); this.show(this.big); this.state = 'over'; this.sound[rec ? 'perfect' : 'over'](); this.shells = 2;
    if (this.two) { const [a, b] = this.beach.guns; this.say((p) => { p.text(title, 160, 19, 24, O); p.text(num(this.score), 160, 55, 46, W, { dir: 'ltr' }); p.text(`${this.joint ? 'משקפיים' : 'עכבר'} ${num(a.score)}`, 238, 96, 22, a.tag); p.text(`${this.joint ? 'מחשב' : 'מקלדת'} ${num(b.score)}`, 82, 96, 22, b.tag); p.text(rec ? 'שיא חדש!' : `השיא שלכם: ${num(old)}`, 160, 129, 22, rec ? Y : G); }); } else this.say((p) => { p.text(title, 160, 24, 28, O); p.text(num(this.score), 160, 74, 62, W, { dir: 'ltr' }); p.text(rec ? 'שיא חדש!' : `השיא שלך: ${num(old)}`, 160, 126, 26, rec ? Y : G); });
    if (rec) this.after(.4, () => this.fx.burst(new THREE.Vector3(0, 4.4, -6.2), [Y, O, G, '#6fb8ff'], 90, 5, { life: 1.8, size: .15 })); this.after(1.1, () => { if (this.state === 'over') this.show(this.big, this.bAgain, this.bMenu); });
  }
  newRound() {
    if (this.mode === 'mix') return this.minute(); if (this.mode === 'beach') return this.beach.wave();
    this.state = 'play'; this.results = []; this.gold = this.round > 1 ? 1 : 0; this.queue = waves(this.round); this.show(this.panel, this.big); this.drawPanel(); this.sound.begin(); this.world.hour(this.round);
    if (this.cup) { const c = this.cup; this.say((p) => { p.text(`סיבוב ${c.leg + 1} מתוך ${c.legs.length}`, 160, 56, 44, TEAM[c.who][1]); p.text(this.mode === 'ducks' ? `${PER} ברווזים` : `${PER} צלחות`, 160, 112, 30, W); }); } else this.say((p) => { p.text(`סיבוב ${this.round}`, 160, 56, 62, Y); p.text(`צריך לפגוע ב-${need(this.round, this.level)} מתוך ${PER}`, 160, 114, 26, W); });
    this.after(2.1, () => { this.big.visible = false; }); this.after(2.6, () => this.wave());
  }
  wave() {
    const n = this.queue.shift(); if (!n) return this.endRound(); this.waveHits = 0; this.waveLeft = n; const side = Math.random() < .5 ? 0 : 1;
    for (let i = 0; i < n; i++) this.after(i * (this.mode === 'ducks' ? .35 : rnd(.1, .7)), () => (this.mode === 'ducks' ? this.duck() : this.plate((side + i) % 2)));
  }
  duck() {
    const gold = this.lucky(), kind = gold ? 3 : Math.floor(Math.random() * 3), m = makeDuck(kind), sp = Math.min(3.8 + this.round * .55, 9) * (gold ? 1.3 : 1) * LEVELS[this.level].speed, dir = Math.random() < .5 ? -1 : 1;
    if (gold) m.scale.setScalar(.75); const t = { type: 'duck', kind: gold ? 'gold' : 'duck', m, a: rnd(-.55, .55), d: rnd(6, 7.6), vd: rnd(-1, 1), h: .4, va: dir, vh: 1, sp, age: 0, turn: rnd(.7, 1.1), life: Math.max(2.4, 6 - this.round * .42) * LEVELS[this.level].life, flap: rnd(9, 12) * (gold ? 1.3 : 1), r: gold ? .5 : .6, p: new THREE.Vector3(), last: null }; this.place(t); this.scene.add(m); this.targets.push(t); this.sound.quack(t.p); if (gold) this.sound.gold(t.p);
  }
  /** One golden target somewhere in every round after the first. */
  lucky() { if (this.mode === 'mix') { if (this.goldIn > 0) return false; this.goldIn = rnd(12, 17); return true; } const left = PER - this.results.length; if (this.gold && Math.random() < 1 / Math.max(1, left - 1)) { this.gold = 0; return true; } return false; }
  mult() { return this.streak >= 10 ? 3 : this.streak >= 5 ? 2 : 1; }
  place(t) { t.p.set(Math.sin(t.a) * t.d, t.h, -Math.cos(t.a) * t.d); t.m.position.copy(t.p); }
  plate(side, only, calm = 1) {
    const o = TRAPS[side], k = (1 + (this.round - 1) * .045) * LEVELS[this.level].speed * calm, q = Math.random(), kind = only || (this.lucky() ? 'gold' : this.round > 1 && q < .24 ? 'rabbit' : this.round > 2 && q < .44 ? 'tower' : 'plate'), m = makePlate(kind), p = new THREE.Vector3(...o), s = side ? -1 : 1, v = (kind === 'rabbit' ? new THREE.Vector3(s * rnd(3.4, 4.6), 4.6, -.5) : kind === 'tower' ? new THREE.Vector3(s * .8, 11.6, -5) : new THREE.Vector3(s * rnd(.6, 4.6), rnd(8, 9.2), -rnd(3.6, 6.8))).multiplyScalar(k); if (kind === 'rabbit') p.x -= s * 1.2; if (kind === 'gold') m.scale.setScalar(.8);
    this.targets.push({ type: 'plate', kind, m, p, v, g: (kind === 'rabbit' ? 9 : 5.6) * k * k, age: 0, r: kind === 'gold' ? .5 : .62, trail: 0, hops: 0 }); m.position.copy(p); this.scene.add(m); this.sound.fling(p); this.fx.burst(p, ['#ffffff', '#ffcf4a'], 8, 2, { size: .1, life: .5 });
  }
  finish(t, hit) {
    const i = this.targets.indexOf(t); if (i < 0) return; this.targets.splice(i, 1); if (hit && t.type === 'duck') { t.fv = new THREE.Vector3(Math.cos(t.m.rotation.y) * 1.2, 2.4, -Math.sin(t.m.rotation.y) * 1.2); t.ft = -.09; this.falling.push(t); } else this.scene.remove(t.m); if (this.state === 'lesson') { if (this.now === 'shoot' ? !this.targets.length : hit && this.now === 'plate') this.after(.5, () => this.step()); return; } if (this.mode === 'mix') { if (hit) this.hits++; return this.drawPanel(); } this.results.push(hit); if (hit) this.waveHits++; else this.streak = 0; this.waveLeft--; this.drawPanel();
    if (this.waveLeft > 0) return; const none = this.waveHits === 0; if (none) this.after(.25, () => { this.beaverT = 0; this.sound.laugh(this.beaver.position); }); this.after(none ? 2.5 : .95, () => this.wave());
  }
  endRound() {
    const n = this.results.filter(Boolean).length, ok = this.cup || n >= need(this.round, this.level), all = n === PER; this.show(this.panel, this.big);
    if (ok) {
      if (all) this.score += 1000; this.drawPanel(); this.sound[all ? 'perfect' : 'good'](); this.say((p) => { p.text(all ? 'מושלם!' : n < 3 ? 'בפעם הבאה!' : 'כל הכבוד!', 160, 52, n < 3 ? 48 : 56, all ? Y : G); p.text(all ? 'בונוס 1,000 נקודות' : `${n} פגיעות מתוך ${PER}`, 160, 112, 28, W); }); if (all) { this.fx.burst(new THREE.Vector3(0, 4.4, -6.2), [Y, O, G, '#6fb8ff'], 90, 5, { life: 1.8, size: .15 }); this.after(.4, () => { this.beaverT = 0; this.sound.cheer(this.beaver.position); }); }
      this.after(3, () => { if (this.cup) return this.turnOver(); this.round++; this.newRound(); }); return;
    }
    this.finale(`נגמר בסיבוב ${this.round}`);
  }
  drawPanel() {
    const mix = this.mode === 'mix', left = Math.ceil(this.clock), ic = this.mode === 'ducks' ? DUCK : PLATE, nd = need(this.round, this.level);
    this.panel.draw((p) => {
      p.text('ניקוד', 50, 18, 24, G); p.text(num(this.score), 50, 49, this.score > 99999 ? 22 : 29, W, { dir: 'ltr' }); p.text(this.cup ? TEAM[this.cup.who][0] : mix ? 'דקה' : `סיבוב ${this.round}`, 347, 18, 24, this.cup ? TEAM[this.cup.who][1] : Y); p.rect(100, 8, 2, 56, DIM).rect(295, 8, 2, 56, DIM); p.text(this.streak >= 5 ? `רצף ${this.streak}  ניקוד ×${this.mult()}` : mix ? 'זמן' : 'פגיעות', 198, 16, this.streak >= 5 ? 21 : 24, this.streak >= 5 ? O : G);
      if (this.shells > 0) for (let i = 0; i < 2; i++) p.icon(SHELL, 329 + i * 20, 38, i < 2 - this.shells ? DIM : '#ff5a43', 3); else p.text('טעינה!', 347, 49, 24, '#ff5a43');
      if (mix) { const c = left <= 10 ? '#ff5a43' : left <= 25 ? Y : G, w = Math.round(138 * Math.min(1, left / 60)); p.text(String(left), 272, 49, 29, c); p.rect(108, 43, 138, 13, DIM).rect(246 - w, 43, w, 13, c); return; }
      for (let i = 0; i < PER; i++) { const x = Math.round(105 + (PER - 1 - i) * 23.6), r = this.results[i]; if (r === false) p.icon(CROSS, x + 4, 38, '#f7f3e3', 2); else p.icon(ic, x, this.mode === 'ducks' ? 37 : 40, r ? O : DIM, 2); if (i < nd && !this.cup) p.rect(x, 59, 21, 4, G); }
    });
  }
  /** One shot. Returns what it met, so the controller can answer. */
  shoot(o, d) {
    if (this.state === 'lesson' && this.bSkip.hit(o, d, .1) > 0) { store.set('lesson', 1); this.sound.smash(this.bSkip.position); this.menu(); return true; }
    if (!this.live) {
      if (this.help.hit(o, d) > 0) { this.sound.streak(); this.show(); this.state = 'wait'; this.after(.3, () => this.lesson()); return true; }
      for (const [x, f] of [[this.oLevel, () => { this.level = (this.level + 1) % 3; store.set('level', this.level); this.scores(); }], [this.oSound, () => { this.volume = (this.volume + 1) % SOUND.length; store.set('volume', this.volume); this.sound.volume(...SOUND[this.volume].slice(1)); }], [this.oPlayers, () => { this.players = this.players % 4 + 1; store.set('players', this.players); }], [this.oPeople, () => { this.people = this.people ? 0 : 1; store.set('people', this.people); }], [this.oDuo, () => { this.duo = this.duo ? 0 : 1; store.set('duo', this.duo); this.scores(); }], [this.oNet, () => { if (this.net.on) this.net.leave(); else this.invite(); }]]) { const h = x.hit(o, d, .1); if (h > 0) { f(); this.options(); x.t = .4; this.fx.burst(o.clone().addScaledVector(d, h), ['#f7f3e3', Y], 12, 2, { life: .5, size: .08 }); this.sound.streak(); return true; } }
      let b = null, t = 1e9; for (const x of [this.bDucks, this.bPlates, this.bMix, this.bBeach, this.bAgain, this.bMenu, this.bNext]) { const h = x.hit(o, d, .25); if (h > 0 && h < t) { t = h; b = x; } } if (!b) return this.poke(o, d);
      const p = o.clone().addScaledVector(d, t); this.fx.burst(p, ['#f7f3e3', '#74432a', Y], 34, 3.4, { life: .8 }); this.sound.smash(p); this.show(); this.jobs = []; this.state = 'wait'; if (b === this.bNext) this.onTurn?.(); this.after(.45, () => (b === this.bNext ? this.newRound() : b === this.bDucks ? this.start('ducks') : b === this.bPlates ? this.start('plates') : b === this.bMix ? this.start('mix') : b === this.bBeach ? this.start('beach') : b === this.bAgain ? this.start(this.mode) : this.menu())); return true;
    }
    this.shells--; const got = [], v = new THREE.Vector3(); for (const t of this.targets) { v.copy(t.p).sub(o); const l = v.length(); if (v.angleTo(d) < Math.atan(t.r / l) + LEVELS[this.level].spread * (t.type === 'plate' ? 1.7 : 1)) got.push(t); }
    for (const t of got) { this.streak++; const x = this.mult(); let pts = ({ gold: 500, rabbit: 150, tower: 150 }[t.kind] || 100) + (this.round - 1) * 10; if (t.age < 1.6) pts += 50; pts *= x * (got.length > 1 ? 2 : 1); if (this.state !== 'lesson') this.score += pts; if (this.streak === 5 || this.streak === 10) { this.sound.streak(); this.fx.text(new THREE.Vector3(0, 3.1, -7), `רצף ${this.streak}! ניקוד ×${x}`, O, 1.15, 'rtl'); } if (t.kind === 'gold') { this.sound.gold(t.p); if (this.mode === 'mix' && this.state === 'play') { this.clock += 3; this.fx.text(t.p.clone().add(new THREE.Vector3(0, 2.1, 0)), '3 שניות!', G, clamp(t.p.distanceTo(o) / 11, .8, 2.2), 'rtl'); } } const p = t.p.clone(); this.fx.burst(p, t.m.colors, t.type === 'duck' ? 24 : 54, t.type === 'duck' ? 2.6 : 5, { g: t.type === 'duck' ? 1.6 : 6, life: t.type === 'duck' ? 1.8 : 1.2, size: t.type === 'duck' ? .12 : .16 }); if (this.state !== 'lesson') this.fx.text(p.add(new THREE.Vector3(0, 1.1, 0)), (got.length > 1 ? 'x2  ' : '') + '+' + pts, got.length > 1 ? O : Y, clamp(p.distanceTo(o) / 11, .8, 2.2)); this.sound[t.type === 'duck' ? 'puff' : 'smash'](t.p); }
    for (const t of got) this.finish(t, true); if (!got.length) { if (this.mode === 'mix' && this.state === 'play') this.streak = 0; this.drawPanel(); } if (this.beaverT >= 0 && v.copy(this.beaver.position).setY(1.4).sub(o).angleTo(d) < .09) { this.beaverT = Math.max(this.beaverT, 1.75); this.fx.burst(v.add(o), ['#9a6238', '#e0b080'], 16, 2.4); if (this.mode === 'mix' && this.state === 'play' && !this.shot) { this.shot = true; this.streak = 0; this.score = Math.max(0, this.score - 300); this.sound.laugh(this.beaver.position); this.fx.text(v.add(new THREE.Vector3(0, 1.9, .3)), '-300', '#ff5a43', 1.3); this.drawPanel(); } }
    return got.length > 0 || this.poke(o, d);
  }
  /** Shooting at the scenery behind: nothing is hurt, but it answers. */
  poke(o, d) { if (this.mode === 'beach') return false; const q = this.world.life.poke(o, d); if (!q) return false; if (q.what === 'duck') { this.sound.quack(q.p); this.fx.burst(q.p, ['#ffffff', '#9fd8ff', '#5fb0ea'], 22, 2.6, { life: .8, size: .09 }); } else this.sound.fling(q.p); return true; }
  reload() { this.shells = 2; if (this.state === 'play' && this.mode !== 'beach') this.drawPanel(); }
  update(dt) {
    if (this.net?.guest) return this.net.follow(dt);
    if (this.hold > 0) return this.waiting(dt); this.time += dt; for (const j of [...this.jobs]) { j.t -= dt; if (j.t <= 0) { const i = this.jobs.indexOf(j); if (i >= 0) { this.jobs.splice(i, 1); j.f(); } } }
    for (const b of this.boards) if (b.visible && b !== this.panel) { b.t = Math.min(1, b.t + dt * 4); const e = 1 - (1 - b.t) ** 3; b.scale.setScalar(.6 + .4 * e); }
    for (const t of [...this.targets]) { t.age += dt; (t.type === 'duck' ? this.fly : t.type === 'still' ? this.stand : this.arc).call(this, t, dt); } if (this.state === 'lesson') this.teach(dt); if (this.run && this.state === 'play' && this.mode === 'mix') this.tick(dt); if (this.mode === 'beach') this.beach.update(dt);
    for (const t of [...this.falling]) { t.ft += dt; if (t.ft < 0) continue; t.fv.y -= 9 * dt; t.p.addScaledVector(t.fv, dt); t.m.position.copy(t.p); t.m.rotation.y += dt * 9; t.m.tilt.rotation.z -= dt * 6; t.m.flap(1.1 + Math.sin(t.ft * 40) * .2); if (Math.random() < dt * 16) this.fx.add(t.p, new THREE.Vector3(rnd(-.5, .5), rnd(.2, 1), rnd(-.5, .5)), .07, '#ffffff', 1.6, .7); if (t.p.y < .35) { this.falling.splice(this.falling.indexOf(t), 1); this.scene.remove(t.m); this.fx.burst(t.p, ['#8fe14f', '#ffffff', '#57ba3c'], 16, 2.2, { life: .8 }); this.sound.thud(t.p); } }
    let k = 0; for (const t of [...this.targets, ...this.falling]) { const m = this.shades[k++]; if (!m) break; m.visible = true; m.position.x = t.p.x; m.position.z = t.p.z; m.scale.setScalar(clamp(1.35 - t.p.y * .07, .5, 1.3)); } while (k < this.shades.length) this.shades[k++].visible = false;
    for (const f of this.flies) { const q = this.time * .5 + f.s, a = f.a + Math.sin(q) * .5, d = f.r + Math.sin(q * .7) * .4, x = Math.sin(a) * d, z = -Math.cos(a) * d; f.m.rotation.y = Math.atan2(x - f.m.position.x, z - f.m.position.z); f.m.position.set(x, 1.15 + Math.sin(q * 1.9) * .25 + Math.sin(this.time * 9 + f.s) * .02, z); f.m.flap(Math.sin(this.time * 22 + f.s) * .9); }
    if (this.beaverT >= 0) { this.beaverT += dt; const q = this.beaverT, up = clamp(Math.min(q / .22, (2.05 - q) / .22), 0, 1); this.beaver.position.y = -1.6 + up * 2.75 + (q > .25 && q < 1.6 ? Math.abs(Math.sin(q * 20)) * .1 : 0); this.beaver.rotation.z = Math.sin(q * 10) * .05; if (q > 2.05) { this.beaverT = -1; this.beaver.position.y = -2; } }
    if ((this.birds -= dt) < 0) { this.birds = rnd(4, 9); if (this.mode === 'ducks') this.sound.bird(); }
  }
  stand(t, dt) { const gone = t.life ? Math.max(0, t.age - t.life) * 5 : 0; if (gone > 1) return this.finish(t, false); t.m.position.y = t.p.y = t.up - 2.4 * Math.max(gone, 1 - t.age * 5, 0) + Math.sin(this.time * 2 + t.p.x) * .02; }
  fly(t, dt) {
    const px = t.p.x, py = t.p.y, pz = t.p.z, out = t.age > t.life;
    if (out) { t.vh = 1.7; t.va *= 1 - dt; } else if (t.age < .7) t.vh = 1.25; else { if ((t.turn -= dt) < 0) { t.turn = rnd(.5, 1.3); t.va = (Math.random() < .55 ? -Math.sign(t.va || 1) : Math.sign(t.va || 1)) * rnd(.65, 1); t.vh = rnd(-.75, .75); t.vd = rnd(-1, 1); } if (t.a > .85) t.va = -Math.abs(t.va); if (t.a < -.85) t.va = Math.abs(t.va); if (t.h > Math.min(7, 1.5 + t.d * .56)) t.vh = -Math.abs(t.vh) - .1; if (t.h < 2.4) t.vh = Math.abs(t.vh) + .15; }
    t.ca = THREE.MathUtils.damp(t.ca ?? t.va, t.va, 7, dt); t.ch = THREE.MathUtils.damp(t.ch ?? t.vh, t.vh, 6, dt); t.cd = THREE.MathUtils.damp(t.cd ?? 0, t.vd, 3, dt); if (t.d < 5.2) t.vd = Math.abs(t.vd); if (t.d > 11.5) t.vd = -Math.abs(t.vd); t.a += t.ca * t.sp / Math.max(t.d, 8.6) * dt; t.h += t.ch * t.sp * .75 * dt; t.d = clamp(t.d + t.cd * t.sp * .6 * dt, 4.6, 12.5); this.place(t);
    const x = t.p.x - px, y = t.p.y - py, z = t.p.z - pz, f = Math.hypot(x, z); t.yaw = Math.atan2(-z, x); let e = t.yaw - t.m.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); t.m.rotation.y += e * Math.min(1, dt * 12); t.m.tilt.rotation.z = THREE.MathUtils.damp(t.m.tilt.rotation.z, clamp(Math.atan2(y, f), -.7, .9), 8, dt); t.m.flap(Math.sin(t.age * t.flap * 1.9) * .75 + .15);
    if (t.kind === 'gold' && Math.random() < dt * 22) this.fx.add(t.p, new THREE.Vector3(rnd(-.6, .6), rnd(-.4, .6), rnd(-.6, .6)), .08, '#fff3b0', .7, .5);
    if (out && t.h > 11.5) this.finish(t, false);
  }
  arc(t, dt) {
    t.v.y -= t.g * dt; t.p.addScaledVector(t.v, dt); t.m.position.copy(t.p); t.m.lookAt(this.eye); t.m.rotateX(t.kind === 'rabbit' ? 1.45 : .62); t.m.spin.rotation.y += dt * 14 * (t.v.x > 0 ? -1 : 1);
    if ((t.trail -= dt) < 0) { t.trail = .07; this.fx.add(t.p, new THREE.Vector3(0, 0, 0), .11, t.kind === 'gold' ? '#ffdc3a' : '#fff2dc', .5, 0); }
    if (t.kind === 'rabbit' && t.p.y < .5 && t.v.y < 0 && Math.abs(t.p.x) < 9.5) { t.p.y = .5; t.v.y = Math.abs(t.v.y) > 3 ? -t.v.y * .97 : 5; this.sound.boing(t.p); this.fx.burst(t.p, ['#93a955', '#e0b765'], 5, 1.6, { life: .5 }); } if (t.p.y < .3) { this.fx.burst(t.p, ['#8fa84a', '#6b5a3a'], 10, 1.6); this.finish(t, false); }
  }
}

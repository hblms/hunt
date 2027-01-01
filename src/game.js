import * as THREE from 'three';
import { Board, DUCK, PLATE, CLOCK, SHELL, CROSS } from './pixel.js'; import { art } from './signs.js';
import * as OLD from './models.js'; import * as NEW from './real/small.js'; import { Soft } from './real/soft.js'; import { stock } from './real/stock.js'; import { WATER } from './real/meadow.js';
import { TRAPS } from './world.js';
import { Beach } from './beach.js'; import { perk, offer } from './perks.js'; import { track } from './stats.js'; import { HE, L as say2 } from './lang.js'; import { saves, keep, forget, latest } from './save.js';

const PER = 8, rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp;
export const LEVELS = [{ name: 'קל', speed: .72, spread: .05, need: -1, life: 1.3 }, { name: 'רגיל', speed: 1, spread: .026, need: 0, life: 1 }, { name: 'קשה', speed: 1.2, spread: .014, need: 0, life: .85 }];
const SOUND = [['מלא', .8, 1], ['בלי מוזיקה', .8, 0], ['חלש', .3, 1], ['כבוי', 0, 0]];
export const need = (r, l = 1) => Math.min(8, (r < 3 ? 4 : r < 5 ? 5 : r < 8 ? 6 : 7) + LEVELS[l].need);
export const waves = (r) => (r === 1 ? [1, 1, 1, 1, 2, 2] : r === 2 ? [1, 1, 2, 2, 2] : r < 6 ? [2, 2, 2, 2] : r < 9 ? [2, 3, 3] : [4, 4]);
const W = '#ffffff', G = '#8fe14f', Y = '#ffe14a', DIM = '#50505e', O = '#ff7a3a';
/** Where a game begins: how hard the enemy is, and from which wave. */
export const SKILLS = [{ name: 'קל', level: 0, from: 1, note: 'לומדים את המשחק' }, { name: 'רגיל', level: 1, from: 1, note: 'מתחילים לאט' }, { name: 'קשה', level: 2, from: 3 }, { name: 'אלוף', level: 2, from: 6 }];
/** The battles two can fight together; the first is the whole beach. */
export const KINDS2 = ['', 'road', 'ship', 'air', 'snow', 'bell', 'rail'], KIND_NAMES = ['חוף', 'טנדר', 'אונייה', 'מטוס', 'שלג', 'מסוק', 'רכבת'];
const store = { get: (k) => { try { return +localStorage.getItem('hunt-' + k) || 0; } catch { return 0; } }, set: (k, v) => { try { localStorage.setItem('hunt-' + k, v); } catch { /* private browsing */ } } };
const has = (k) => { try { return localStorage.getItem('hunt-' + k) !== null; } catch { return false; } };
/** Pairs of signs change places in English, so that the first one is on the side where reading starts. */
const E = HE ? 1 : -1;
const { makeDuck, makePlate, makeBeaver, makeButterfly, makeBull } = new Proxy({}, { get: (_, k) => (...a) => (stock.ok ? NEW : OLD)[k](...a) });
/** What is new in a round, in a few words on its sign. */
const NEWS = { ducks: { 2: 'הברווז הזהוב שווה 500 נקודות', 3: 'חדש: ברווזים שממריאים מהמים' }, plates: { 2: 'חדש: צלחת כחולה שקופצת על הדשא', 3: 'חדש: צלחת ורודה שעולה גבוה', 4: 'חדש: צלחת שחורה מתפוצצת על שכנותיה' } };
const TEAM = [['האדום', '#ff5a43'], ['הכחול', '#6fb8ff']];
const num = (n) => n.toLocaleString('en-US');

export class Game {
  constructor({ scene, world, fx, sound }) {
    Object.assign(this, { scene, world, fx, sound }); Board.paint = world.place.M.paint; Board.wood = world.mead?.wood; this.state = 'menu'; this.mode = 'ducks'; this.targets = []; this.jobs = []; this.shells = 2; this.score = 0; this.round = 1; this.results = []; this.vr = false; this.eye = new THREE.Vector3(0, 1.66, 0); this.face = new THREE.Quaternion(); this.reach = [.8, .6]; this.time = 0; this.birds = 3; this.skill = has('level') ? Math.min(3, store.get('level')) : 1; this.volume = store.get('volume'); this.duo = this.turns = 0; this.lobby = true; this.cup = this.extra = null; this.calm = this.thumbs = false; sound.volume(...SOUND[this.volume].slice(1));
    const add = (b, p, ry = 0, rx = 0) => { b.position.set(...p); b.rotation.set(rx, ry, 0, 'YXZ'); scene.add(b); return b; };
    this.panel = add(new Board(400, 72, .0095), [-1.02, .98, -4.3], 0, -.2);
    // the first menu stands in the bunker. The beach is the game; the three small ones wait on the sill
    const sign = (w, h, k, at, posts = 0) => { const b = new Board(w, h, k, { posts }), e = Math.min(.035, h * k * .09) * 1.6; b.half = [w * k / 2 + e, h * k / 2 + e]; b.real(true); return add(b, ...at); }, card = (x, k, pic, name, note) => sign(200, 130, k, [[x, 2.2, -6.2]]).draw((p) => { art(p, pic, 100, 35, .84); p.text(name, 100, 84, 27, W); if (note) p.text(note, 100, 112, 15.5, G); });
    this.title = sign(300, 54, .0145, [[0, 3.82, -6.2]]); { const w = !!world.road; this.bBeach = card(E * (w ? 5.11 : 1.95), w ? .00715 : .0172, 'beach', 'החוף', 'עוצרים את הנחיתה'); this.bTwo = card(E * (w ? -5.11 : -1.95), w ? .00715 : .0172, 'two', 'שני שחקנים'); this.bRoad = card(E * 3.65, .00715, 'road', 'הטנדר', 'בריחה לנמל'); this.bShip = card(E * 2.19, .00715, 'ship', 'האונייה', 'הפלגה לאי'); this.bAir = card(E * .73, .00715, 'air', 'המטוס', 'טיסה הביתה'); this.bSnow = card(E * -.73, .00715, 'snow', 'המזחלת', 'בריחה בשלג'); this.bBell = card(E * -2.19, .00715, 'bell', 'המסוק', 'תותח וטילים'); this.bRail = card(E * -3.65, .00715, 'rail', 'הרכבת', 'קרב במדבר'); } this.wKeys = card(3.35, .0155, 'keys', 'במחשב הזה', 'אחד בעכבר, אחד במקלדת'); this.wNet = card(0, .0155, 'vr', '', ''); this.wOpen = card(E * 1.95, .0172, 'open', 'לפתוח קרב', 'מקבלים מספר'); this.wJoin = card(E * -1.95, .0172, 'join', 'להצטרף', 'יורים את המספר'); this.wTurns = card(-3.35, .0155, 'turns', 'לפי תור');
    // a number is shot in, digit by digit, so no keyboard is needed
    this.wCode = sign(200, 130, .0172, [[-1.95, 2.6, -6.2]]); this.keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '<', '0'].map((k, i) => { const b = sign(60, 42, .0145, [[.72 + (i % 3) * 1.04, 3.72 - (i / 3 | 0) * .77, -6.2]]).draw((p) => p.text(k === '<' ? 'מחיקה' : k, 30, 21, k === '<' ? 17 : 32, k === '<' ? Y : W)); b.key = k; return b; });
    const side = (e, dx, y) => [[e * .93 + Math.cos(.42) * dx, y, -1.23 + e * Math.sin(.42) * dx], -e * .42, -.3], toy = (dx, name, pic) => sign(62, 58, .00246, side(1, dx, 1.18)).draw((p) => { p.icon(pic, 14.5, 8, O, 3); p.text(name, 31, 46, 14, W); }); this.bDucks = toy(E * .189, 'ברווזים', DUCK); this.bPlates = toy(0, 'צלחות', PLATE); this.bMix = toy(E * -.189, 'דקה אחת', CLOCK); this.toys = sign(216, 30, .00246, side(1, 0, 1.322)).draw((p) => p.text('משחקי בונוס קטנים', 108, 15, 17, G)); this.wSkill = [-1.5, -.5, .5, 1.5].map((x) => sign(200, 130, .0118, [[x * E * -2.46, 2.3, -6.2]])); this.wPick = [-1, 0, 1].map((x) => sign(200, 130, .0135, [[x * E * -2.86, 2.25, -6.2]])); this.bBack = sign(120, 42, .0037, side(1, 0, 1.12)).draw((p) => p.text('חזרה', 60, 21, 25, Y));
    this.big = add(new Board(320, 150, .0155, { posts: 0 }), [0, 3.1, -6.4]);
    this.bAgain = add(new Board(150, 50, .0155), [E * 1.4, 1.42, -6.1]).draw((p) => p.text('עוד פעם', 75, 25, 28, G)); this.bMenu = add(new Board(150, 50, .0155), [E * -1.4, 1.42, -6.1]).draw((p) => p.text('תפריט', 75, 25, 28, Y));
    this.bMore = add(new Board(150, 50, .0155), [0, 1.42, -6.1]); this.bEnd = add(new Board(150, 50, .0155), [0, 1.42, -6.1]).draw((p) => p.text('לסיים משחק', 75, 25, 22, O)); this.bSave = sign(330, 58, .0118, [[0, 1.08, -6.2]]); this.bOn = add(new Board(150, 50, .0155), [E * 1.4, 1.42, -6.1]).draw((p) => p.text('להמשיך', 75, 25, 28, G)); this.bSkip = add(new Board(120, 44, .0125), [3.5, 1.15, -5.4], -.5).draw((p) => p.text('דילוג', 60, 22, 26, Y)); const opt = (i) => sign(146, 40, .003, side(-1, 0, 1.26 - i * .157)); this.oSound = opt(0); this.oPeople = opt(1); this.oHelp = sign(177, 36, .003, side(1, 0, 1.025)).draw((p) => p.text('איך משחקים', 88, 18, 20, Y)); this.people = store.get('people'); this.bNext = add(new Board(190, 50, .0155), [0, 1.42, -6.1]).draw((p) => p.text('מתחילים!', 95, 25, 30, G)); this.options(); const chip = (x, y) => sign(130, 44, .0106, [[x * E * -1.5, y, -6.2]]); this.pGame = [-3, -2, -1, 0, 1, 2, 3].map((x) => chip(x, 1.6)); this.pHard = [-1.5, -.5, .5, 1.5].map((x) => chip(x, 1.05)); this.pGo = sign(150, 60, .0125, [[E * -3.85, 3.1, -6.2]]).draw((p) => p.text('מתחילים!', 75, 30, 30, G)); this.boards = [...this.pGame, ...this.pHard, this.pGo, this.panel, this.title, this.bBeach, this.bTwo, this.bRoad, this.bShip, this.bAir, this.bSnow, this.bBell, this.bRail, this.wKeys, this.wNet, this.wTurns, this.wOpen, this.wJoin, this.wCode, ...this.keys, ...this.wSkill, ...this.wPick, this.bBack, this.toys, this.bDucks, this.bPlates, this.bMix, this.big, this.bAgain, this.bMore, this.bOn, this.bEnd, this.bSave, this.bMenu, this.oSound, this.oPeople, this.oHelp, this.bNext, this.bSkip];
    this.beaver = makeBeaver(); this.beaver.position.set(3.7, -2, -8.4); this.beaver.rotation.y = -.4; scene.add(this.beaver); this.beaverT = -1; this.no = new Board(118, 32, .019, { posts: .5 }).draw((p) => p.text('לא לירות!', 59, 16, 25, '#ff5a43')); this.no.position.set(0, 2.2, 0); this.beaver.add(this.no);
    this.flies = [0, 1, 2, 3].map((i) => { const m = makeButterfly(i); scene.add(m); return { m, s: rnd(0, 50), r: 1.5 + i * .45, a: [-1.05, -.75, .75, 1.05][i] }; });
    const sm = new THREE.MeshBasicMaterial({ color: '#0c2a12', transparent: true, opacity: .34, depthWrite: false, fog: false }), sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2); this.shades = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(sg, sm); m.visible = false; m.position.y = .03; scene.add(m); return m; }); this.falling = [];
    // in a headset there is no Esc key, so the name of the button stands there all the time
    this.esc = [[this.panel, .0095, -.56], [null, .0027, .15]].map(([on, k, y]) => { const b = new Board(150, 24, k, { posts: 0 }).draw((p) => p.text('B / Y = עצירה ותפריט', 75, 12, 14.5, Y)); b.real(true); b.position.set(0, y, 0); b.visible = false; if (on) on.add(b); return b; });
    this.beach = new Beach(this); this.beach.dash.add(this.esc[1]); if (world.mead) { this.soft = new Soft(scene, world.mead, world.blast = this.beach.blast); } this.menu();
  }
  /** Moves the player to another place. */
  go(n) { const sea = n === 'beach'; this.beach.ride = null; this.world.theme(n); for (const f of this.flies) f.m.visible = !sea; this.fx.floor = sea ? -2.55 : .06; this.fx.soft = sea ? null : this.soft; this.sound.meadow = !sea && !!this.soft; this.fx.real = sea ? this.beach.blast : null; this.sound.real = sea; this.beaver.visible = !sea; for (const b of [this.big, this.bAgain, this.bMore, this.bOn, this.bEnd, this.bMenu, this.bNext]) b.real(sea ? 'steel' : this.soft && 'wood'); for (const b of [this.panel, this.bSkip, this.no]) b?.real(this.soft && 'wood'); this.beach.visible(sea); if (this.soft) { this.soft.clear(); this.soft.g.visible = !sea; const B = this.beach.blast; B.g.visible = true; B.marks.visible = sea; } }
  get level() { return SKILLS[this.skill].level; }
  set level(v) { this.skill = v; }
  /** The round that a game begins with. */
  get first() { return SKILLS[this.skill].from; }
  team() { return TEAM[this.cup.who]; }
  options() {
    const o = (b, a, v) => b.draw((p) => { p.text(a, 138, 20, 21, W, { align: 'right' }); p.text(v, 9, 20, v.length > 7 ? 17 : 21, Y, { align: 'left' }); }); o(this.oSound, 'קול', SOUND[this.volume][0]); o(this.oPeople, 'אנשים', this.people ? 'עם' : 'בלי');
    const best = (b, pic, name, n) => b.draw((p) => { art(p, pic, 100, n ? 35 : 42, .84); p.text(name, 100, n ? 84 : 96, 27, W); if (n) { p.text('השיא:', 104, 112, 17, G, { align: 'left' }); p.text(num(n), 98, 112, 17, G, { align: 'right', dir: 'ltr' }); } }); for (const [b, k, name, note] of [[this.bBeach, 'beach', 'החוף', 'עוצרים את הנחיתה'], [this.bRoad, 'road', 'הטנדר', 'בריחה לנמל'], [this.bShip, 'ship', 'האונייה', 'הפלגה לאי'], [this.bAir, 'air', 'המטוס', 'טיסה הביתה'], [this.bSnow, 'snow', 'המזחלת', 'בריחה בשלג'], [this.bBell, 'bell', 'המסוק', 'תותח וטילים'], [this.bRail, 'rail', 'הרכבת', 'קרב במדבר']]) { const n = store.get(this.rec(k)); if (n) best(b, k, name, n); else b.draw((p) => { art(p, k, 100, 35, .84); p.text(name, 100, 84, 27, W); p.text(note, 100, 112, 17, G); }); } best(this.bTwo, 'two', 'שני שחקנים', Math.max(store.get(this.rec('beach-duo')), store.get(this.rec('beach-net'))));
  }
  /** Two guns on the beach: at one computer, or a headset and a computer. */
  get two() { return this.mode === 'beach' && (!!this.net?.on || (!!this.duo && !this.vr)); }
rec(m) { return this.skill === 1 ? m : `${m}-${this.skill}`; }
  key(m = this.mode) { return this.rec(m !== 'beach' ? m : this.only ? this.only + (this.joint ? '-net' : '') : this.joint ? 'beach-net' : this.duo && !this.vr ? 'beach-duo' : m); }
  /** Draws on the big board and remembers it, so a pause can put it back. */
  say(fn, theirs) { this.last = fn; this.big.draw(fn); if (theirs !== null) this.net?.sign(theirs || fn); }
  /** This device asks for a number, and waits for another one that brings it. */
  invite(again = false) {
    this.duo = this.turns = 0; this.state = 'menu'; this.page = 'code'; this.open = null; this.only = this.beach.wheels ? KINDS2[store.get('with')] || false : false; this.inv = { s: 'ask', n: again ? this.code : '' }; this.lobby = true; this.invited();
    if (this.net.on) { this.inv.s = 'here'; this.inv.t = Infinity; return this.invited(); }
    this.net.open((what, n) => {
      const v = this.inv; if (!v) return; this.open = null;
      if (what === 'room' || what === 'back') { if (n) this.code = n; this.open = v.n = this.code; v.s = 'wait'; } else if (what === 'away') v.s = 'ask'; else if (what === 'in') v.s = 'in';
      else if (what === 'met') { v.s = 'here'; v.t = 5; this.state = 'wait'; this.sound.streak(); } else if (what === 'fail') { track('battle_failed', { why: n || 'server' }); v.s = 'fail'; v.why = n; } this.invited();
    }, again);
  }
  /** The sign of the invitation. In a headset the choices stand under it; elsewhere they are on the page (main.js). */
  invited() {
    const v = this.inv, put = (a, b, c, col = Y) => this.say((p) => { p.text(a, 160, 24, 26, W); p.text(b, 160, 69, /^\d/.test(b) ? 66 : 34, col, /^\d/.test(b) ? { dir: 'ltr' } : {}); const L = c.split('|'); L.forEach((t, i) => p.text(t, 160, 122 + (i - (L.length - 1) / 2) * 24, 21, G)); });
    if (v.s === 'ask') put('לשחק עם חבר', 'רגע…', 'מבקשים מספר'); else if (v.s === 'wait') put('המספר שלכם', v.n, 'החבר נכנס לאתר של המשחק|ומקליד את המספר בדף הראשון'); else if (v.s === 'in') put('המספר נכון', 'מתחברים…', 'עוד רגע מתחילים', G);
    else if (v.s === 'here') put('המכשיר השני מחובר!', v.t < 99 ? `מתחילים בעוד ${Math.ceil(v.t)}` : 'במה משחקים?', 'כל אחד בתותח שלו', G); else put('לא התחברנו', v.why === 'version' ? 'לרענן את הדף' : 'לנסות שוב', v.why === 'version' ? 'בשני המכשירים' : 'יש חיבור לאינטרנט?', O);
    if (v.s === 'fail') return this.show(this.big, this.bAgain, this.bMenu); if (!this.vr) return this.show(this.big);
    const mark = (b, name, on) => b.draw((p) => { if (on) p.rect(5, 37, 120, 5, Y); p.text(name, 65, 20, 24, on ? Y : W); }); this.pGame.forEach((b, i) => mark(b, KIND_NAMES[i], (KINDS2[i] || false) === this.only)); this.pHard.forEach((b, i) => mark(b, SKILLS[i].name, i === this.skill));
    this.show(this.big, ...(this.beach.wheels ? this.pGame : []), ...this.pHard, this.bBack, ...(v.s === 'here' ? [this.pGo] : []));
  }
  /** What the battle will be. Whoever opened it decides, also while the other one is on the way. */
  choice(only, skill) { if (only !== undefined) { this.only = only; store.set('with', Math.max(0, KINDS2.indexOf(only))); } if (skill !== undefined) { this.skill = skill; store.set('level', skill); this.options(); } const v = this.inv; if (!v) return; if (v.s === 'here' && v.t < 99) v.t = 5; this.invited(); }
  /** Both are here. */
  off() { if (this.inv?.s !== 'here') return; this.inv = null; if (!this.net.on) return this.invite(true); this.start('beach'); }
  /** Came through the picture that the other device shows: the number is already known. */
  arrive(n) {
    const put = (a, b, c = W) => this.say((p) => { p.text(a, 160, 50, 34, c); b.split('|').forEach((t, i, L) => p.text(t, 160, 108 + (i - (L.length - 1) / 2) * 27, 23, G)); });
    this.duo = this.turns = 0; this.state = 'menu'; this.page = 'link'; this.link = n; this.bMenu.position.x = 0; if (!this.linked) put('מצטרפים לקרב', 'מתחברים…'); this.show(this.big, this.bMenu);
    this.net.join(n, (what, why) => {
      if (what === 'met') { this.linked = false; this.joined(); this.fresh = true; return; } if (what !== 'fail') return; if (!this.linked) track('battle_failed', { why: why || 'server' });
      // the friend may be out sending the link, or may not have opened yet: this side keeps trying by itself
      if (why === 'taken' || why === 'version') { this.linked = false; put('לא התחברנו', why === 'taken' ? 'מכשיר אחר כבר הצטרף|צריך מספר חדש' : 'לרענן את הדף|בשני המכשירים', O); return this.show(this.big, this.bMenu); }
      this.linked = true; const out = why === 'none' || why === 'away'; put(out ? 'מחכים לחבר' : 'אין קשר עדיין', why === 'away' ? 'הקרב יתחיל כשהוא חוזר למשחק' : out ? 'הקרב הזה עוד לא פתוח|כשהוא ייפתח נכנסים לבד' : 'ממשיכים לנסות|יש חיבור לאינטרנט?', out ? Y : O); this.after(5, () => this.page === 'link' && this.arrive(n));
    });
  }
  /** The other way in: shoot the four digits that the first device shows. */
  dial() {
    this.duo = this.turns = 0; this.state = 'menu'; this.page = 'dial'; this.typed = ''; this.busy = false; this.pad('המספר שבמכשיר השני', this.touch ? 'נוגעים בספרות' : 'יורים בספרות', G); this.show(this.wCode, ...this.keys, this.bBack);
  }
  pad(a, c, col) { this.wCode.draw((p) => { p.text(a, 100, 22, 17, W); p.text([0, 1, 2, 3].map((i) => this.typed[i] || '•').join(' '), 100, 66, 44, Y, { dir: 'ltr' }); const L = c.split('|'); L.forEach((t, i) => p.text(t, 100, 110 + (i - (L.length - 1) / 2) * 19, 16, col)); }); }
  press(k) {
    if (this.page !== 'dial' || this.busy) return; if (this.typed.length > 3) this.typed = ''; this.typed = k === '<' ? this.typed.slice(0, -1) : this.typed + k; this.sound.empty(); if (this.typed.length < 4) return this.pad('המספר שבמכשיר השני', this.touch ? 'נוגעים בספרות' : 'יורים בספרות', G);
    this.busy = true; this.pad('המספר שבמכשיר השני', 'מתחברים…', Y); this.net.join(this.typed, (what, why) => {
      if (what === 'met') return this.joined(); if (what !== 'fail') return; this.busy = false; track('battle_failed', { why: why || 'server' }); this.pad('לא התחברנו', { none: 'אין קרב עם המספר הזה|לבדוק ולירות שוב', taken: 'מכשיר אחר כבר הצטרף|צריך מספר חדש', version: 'לרענן את הדף|בשני המכשירים', path: 'המספר נכון, אבל הקשר נקטע|לנסות שוב' }[why] || 'אין קשר עם השרת|יש חיבור לאינטרנט?', O);
    });
  }
  joined() { this.fresh = false; track('battle_joined'); this.clear(); this.mode = 'beach'; this.lobby = false; this.page = ''; this.cup = null; this.go('beach'); this.beach.me = 1; this.beach.reset(); this.last = null; this.net.note = null; }
  /** Leaving a battle that another device runs. */
  out(why) { this.fresh = false; this.net.leave(); this.beach.me = 0; this.skill = has('level') ? Math.min(3, store.get('level')) : 1; this.last = null; this.menu(); if (why) { this.page = 'help'; this.say((p) => { p.text(why, 160, 55, 32, O); p.text('כדי לחזור צריך מספר חדש', 160, 105, 23, W); }); this.show(this.big, this.bMenu); } }
  /** The other device left. The battle goes on with one gun. */
  alone() { this.options(); if (this.inv) return this.invite(true); if (this.mode !== 'beach' || this.lobby) return; this.beach.pair(false); this.beach.guns[1].rest(); if (this.state !== 'play') return; const was = this.big.visible; this.say((p) => { p.text('המכשיר השני התנתק', 160, 52, 33, O); p.text('ממשיכים בתותח אחד', 160, 108, 27, W); }); this.show(this.big); if (!was) this.after(3, () => { if (this.state === 'play') this.big.visible = false; }); }
  /** Two devices that lose each other here wait for each other. */
  get mid() { return this.live || this.state === 'pick'; }
  get live() { return this.state === 'play' || this.state === 'lesson'; }
  /** Back from a pause: three seconds to lift the gun again. */
  /** Stops the game in the middle: go on, or leave. A guest cannot stop the other device's battle, so there it is only the question. */
  pause() {
    if (this.halt || this.state === 'menu' || this.state === 'over') return false; const guest = this.net?.guest; if (this.hold > 0) { this.hold = 0; this.big.visible = this.was; if (this.was && this.last) this.big.draw(this.last); }
    const kept = this.store(); this.halt = { boards: this.boards.filter((b) => b.visible) }; this.beach.trigger = false; for (const w of this.beach.guns) w.trigger = false; this.sound.engines([]); this.sound.empty(); track('pause', { mode: this.mode }); this.way(kept ? 'לשמור ולצאת' : 'יציאה'); if (guest) return true;
    const end = !this.cup && this.state !== 'lesson', x = end ? 2.42 : 1.4; this.bOn.position.x = E * x; this.bMenu.position.x = end ? 0 : E * -x; this.bEnd.position.x = E * -x; this.big.draw((p) => { const v = this.vr ? 1 : 0; p.text('עצירה', 160, 52 - v * 12, 58 - v * 6, Y); p.text(kept ? 'המשחק נשמר' : 'המשחק מחכה לך', 160, 112 - v * 20, 27, W); if (v) p.text('כפתור B או Y = להמשיך', 160, 127, 20, G); }); this.show(this.big, this.bOn, this.bMenu, ...(end ? [this.bEnd] : [])); return true;
  }
  /** Back to exactly where it stopped, after counting to three. */
  resume() { const h = this.halt; if (!h) return; this.halt = null; this.way('תפריט'); this.bMenu.position.x = E * -1.4; this.sound.streak(); if (this.net?.guest) return; if (this.last) this.big.draw(this.last); this.show(...h.boards); this.comeBack(); }
  /** Enough for today: the score counts, and nothing is kept. */
  end() { const b = this.beach; this.halt = null; this.hold = 0; this.jobs = []; this.way('תפריט'); this.bMenu.position.x = E * -1.4; this.run = false; this.extra = null; for (const t of [...this.targets, ...this.falling]) this.scene.remove(t.m); this.targets = []; this.falling = []; b.on = false; b.swap = null; b.stage = null; b.mark = null; for (const f of [...b.foes]) b.drop(f); b.warn.clear(); this.finale('סיום המשחק'); }
  // ---- a game that waits: kept by itself every few seconds, when it is stopped, and when the page or the headset closes
  get slot() { return this.only || this.mode; }
  /** What it takes to come back to this moment. null: this kind of game is not kept; undefined: not right now, the last one stays. */
  spot() { if (this.lobby || this.cup || this.two || this.joint || this.net?.on || this.extra || !['play', 'pick', 'wait'].includes(this.state) || this.mode === 'mix') return null; const o = { mode: this.mode, only: this.only || '', skill: this.skill, round: this.round, score: this.score }; if (this.mode !== 'beach') return { ...o, ...this.began }; const b = this.beach.snap(); return b && { ...o, ...b }; }
  store() { const s = this.halt ? null : this.spot(); if (s) return keep(this.slot, s); return s === undefined && !!saves()[this.slot]; }
  /** The sign that brings it back. */
  saved(k) {
    const s = k && saves()[k]; if (!s || (['road', 'ship', 'air', 'snow', 'bell', 'rail'].includes(k) && !this.beach.wheels)) return []; this.bSave.key = k; const [he, en] = { beach: ['החוף', 'The beach'], road: ['הטנדר', 'The pickup'], ship: ['האונייה', 'The ship'], air: ['המטוס', 'The plane'], snow: ['המזחלת', 'The sledge'], bell: ['המסוק', 'The helicopter'], rail: ['הרכבת', 'The train'], ducks: ['ברווזים', 'Ducks'], plates: ['צלחות', 'Plates'] }[k], r = s.ride, at = r && s.only ? say2(`${Math.round((1 - r.left / r.long) * 100)}% מהדרך`, `${Math.round((1 - r.left / r.long) * 100)}% of the way`) : s.only ? say2('בהתחלה', 'at the start') : s.mode === 'beach' ? say2(`גל ${s.round}`, `wave ${s.round}`) : say2(`סיבוב ${s.round}`, `round ${s.round}`);
    this.bSave.draw((p) => { p.text(say2(`להמשיך: ${he}`, `Continue: ${en}`), 165, 20, 26, Y); p.text(say2(`${at} · ${num(s.score)} נקודות`, `${at[0].toUpperCase() + at.slice(1)} · ${num(s.score)} points`), 165, 45, 17, W); }); return [this.bSave];
  }
  /** Back into a game that was left. */
  reopen(k) {
    const s = saves()[k]; if (!s) return this.menu(); this.clear(); if (this.net?.on) this.net.leave(); this.mode = s.mode; this.only = s.only || false; this.duo = this.turns = 0; this.joint = false; this.cup = null; this.lobby = false; this.page = ''; this.lent = true; this.skill = s.skill; this.go(this.place0); this.shells = 2; this.streak = 0; this.stat = { shots: 0, met: 0, best: 0 }; this.score = s.score; this.round = s.round; this.t0 = Date.now(); track('resume_game', this.facts()); this.beach.reset(); if (s.mode === 'beach') this.beach.restore(s); else this.newRound();
  }
  leave() { this.halt = null; this.way('תפריט'); track('game_quit', this.sum()); if (this.net?.guest) this.out(); else this.menu(); }
  /** While it is stopped, a shot can only answer the question. */
  answer(o, d) { for (const [b, f] of [[this.bOn, () => this.resume()], [this.bMenu, () => this.leave()], [this.bEnd, () => this.end()]]) if (b.hit(o, d, .05) > 0) { f(); return true; } return false; }
  comeBack() { if (!this.live || this.halt) return; if (!(this.hold > 0)) this.was = this.big.visible; this.hold = 3; this.count = 0; }
  waiting(dt) {
    this.hold -= dt; const n = Math.ceil(this.hold); if (n !== this.count && n > 0) { this.count = n; this.big.visible = true; this.big.t = 1; this.big.scale.setScalar(1); this.big.draw((p) => { p.text('ממשיכים בעוד', 160, 34, 32, W); p.text(String(n), 160, 100, 84, Y); }); this.sound.empty(); }
    if (this.hold <= 0) { this.big.visible = this.was; if (this.was) this.big.draw(this.last); if (this.state === 'pick') this.show(this.title, ...this.wPick); }
  }
  /** How far away is whatever the gun points at? The aiming mark sits there, so both eyes agree about it. */
  depth(o, d) {
    if (this.mode === 'beach' && this.state === 'play') return Math.max(3, this.beach.far); let t = 13; for (const b of this.boards) { const h = b.hit(o, d, .05); if (h > 0 && h < t) t = h; } const v = this._v ||= new THREE.Vector3(); for (const q of this.targets) { v.copy(q.p).sub(o); const l = v.length(); if (l < t && v.angleTo(d) < Math.atan(q.r / l) + .02) t = l; } return Math.max(1.5, t);
  }
  after(s, f) { this.jobs.push({ t: s, f }); }
  show(...b) { for (const x of this.boards) { const on = b.includes(x); if (on && !x.visible) x.t = 0; x.visible = on; } }
  way(t) { this.bMenu.draw((p) => p.text(t, 75, 25, 28, Y)); }
  clear() { this.inv = null; this.linked = false; if (this.halt !== undefined) this.way('תפריט'); this.bAgain.position.x = E * 1.4; this.bMenu.position.x = E * -1.4; this.hold = 0; this.halt = null; this.beach.clear(); for (const t of [...this.targets, ...this.falling]) this.scene.remove(t.m); this.targets = []; this.falling = []; this.jobs = []; this.extra = null; this.beaverT = -1; this.beaver.position.set(3.7, -2, -8.4); this.no.visible = false; }
  menu() {
    if (this.lent) { this.lent = false; this.skill = has('level') ? Math.min(3, store.get('level')) : 1; } if (this.net && !this.net.on) this.net.leave(); this.joint = false; this.duo = this.turns = 0; this.then = null; this.clear(); this.cup = null; this.state = 'menu'; this.lobby = true; this.page = ''; this.mode = 'beach'; this.only = false; this.go('beach'); this.beach.pair(false); this.beach.desk(false); this.shells = 2;
    this.title.draw((p) => p.text('הגנת החוף', 150, 27, 48, Y)); this.options(); this.show(this.title, this.bBeach, ...(this.beach.wheels ? [this.bRoad, this.bShip, this.bAir, this.bSnow, this.bBell, this.bRail] : []), this.bTwo, this.toys, this.bDucks, this.bPlates, this.bMix, this.oSound, this.oPeople, this.oHelp, ...this.saved(latest()));
  }
  /** The second question: how do the two play? Only what this device can do is offered. */
  pair() {
    this.state = 'menu'; this.page = 'pair'; this.title.draw((p) => p.text('איך משחקים שניים?', 150, 27, 37, Y)); const on = this.net?.on; { const few = this.vr || this.touch; this.wNet.position.x = few ? 1.75 : 0; this.wTurns.position.x = few ? -1.75 : -3.35; }
    this.wNet.draw((p) => { art(p, 'vr', 100, 35, .84); p.text('שני מכשירים', 100, 84, 27, W); p.text(on ? 'המכשיר השני כבר מחובר' : 'משקפיים, טלפון או מחשב', 100, 112, 15.5, G); }); this.wTurns.draw((p) => { art(p, 'turns', 100, 35, .84); p.text('לפי תור', 100, 84, 27, W); p.text(this.vr ? 'מעבירים את המשקפיים' : 'מתחלפים באותו מכשיר', 100, 112, 15.5, G); });
    this.show(this.title, this.wNet, this.wTurns, this.bBack, ...(this.vr || this.touch ? [] : [this.wKeys]));
  }
  /** The last question before a game: how hard. go: what starts it; back: where it was asked; mode: which game. */
  /** From the games page straight to one game: only the level is asked. */
  direct(k) { const to = KINDS2.includes(k) ? k : false; if (to && !this.beach.wheels) return; this.page0 = ''; this.ask(k, to || k === 'beach' ? () => { this.only = to; this.duo = this.turns = 0; if (this.net?.on) this.net.leave(); this.start('beach'); } : () => this.start(k), () => this.menu()); }
  ask(mode, go, back) {
    this.state = 'menu'; this.page = 'skill'; this.begin = go; this.back = back; this.title.draw((p) => p.text('באיזו רמה מתחילים?', 150, 27, 36, Y));
    this.wSkill.forEach((b, i) => { const s = SKILLS[i], on = i === this.skill; b.draw((p) => { for (let k = 0; k < 4; k++) p.rect(100 + (1.5 - k) * 24 - 9, 42 - k * 7, 18, 12 + k * 7, k <= i ? [G, Y, O, '#ff5a43'][i] : '#ffffff2b'); p.text(s.name, 100, 82, 33, on ? Y : W); p.text(s.note || (mode === 'mix' || ['road', 'ship', 'air', 'snow', 'bell', 'rail'].includes(mode) ? (i === 3 ? 'הכול הכי מהר' : 'הכול מהר יותר') : mode === 'beach' ? `ישר לגל ${s.from}` : `ישר לסיבוב ${s.from}`), 100, 113, 18, G); }); }); this.show(this.title, ...this.wSkill, this.bBack, ...(this.page0 === 'pair' ? [] : this.saved(mode)));
  }
  /** Any two devices: one opens a battle and gets a number, the other brings it. */
  devices() { this.duo = this.turns = 0; if (this.net.on) return this.invite(); this.state = 'menu'; this.page = 'devices'; this.title.draw((p) => p.text('קרב בשני מכשירים', 150, 27, 36, Y)); this.show(this.title, this.wOpen, this.wJoin, this.bBack); }
  /** Playing with a finger. */
  get touch() { return !this.vr && matchMedia('(pointer: coarse)').matches; }
  guide() {
    track('help');
    this.state = 'menu'; this.page = 'help'; const L = this.vr ? [['אש', 'להחזיק את ההדק'], ['פגז', 'ההדק ביד השנייה'], ['זווית התותח', 'הסטיק למעלה או למטה'], ['לפנות קדימה', 'לחיצה על הסטיק'], ['עצירה', 'כפתור B או Y']] : this.touch ? [['לכוון', 'לגרור אצבע על המסך'], ['אש', 'להחזיק את הכפתור הגדול'], ['פגז', 'הכפתור הקטן'], ['עצירה', 'הכפתור בפינה למעלה']] : [['אש', 'להחזיק את העכבר'], ['פגז', 'Enter או לחצן ימני'], ['מקלדת', 'חצים, רווח = אש'], ['הפגז שלו', 'מקש Enter'], ['עצירה', 'מקש Esc']];
    this.say((p) => L.forEach(([a, b], i) => { const y = 75 + (i - (L.length - 1) / 2) * 27; p.text(a, 312, y, 21, Y, { align: 'right' }); p.text(b, 196, y, 19, W, { align: 'right' }); })); this.show(this.big, this.bMenu);
  }
  // ---- the first lesson
  lesson() { this.clear(); this.cup = null; this.state = 'lesson'; this.lobby = false; this.mode = 'ducks'; this.go('ducks'); this.shells = 2; this.streak = 0; this.round = 1; this.show(this.big, this.bSkip); this.steps = this.vr ? ['shoot', 'load', 'hold', 'plate', 'done'] : ['shoot', 'load', 'plate', 'done']; this.after(.6, () => this.step()); }
  step() {
    if (this.state !== 'lesson') return; const s = this.now = this.steps.shift(), v = this.vr; this.since = 0; if (s !== 'shoot') this.sound.streak();
    const T = { shoot: [v ? 'לוחצים על ההדק' : 'מכוונים ולוחצים', 'להפיל את שתי המטרות'], load: [v ? 'מטים את הקנה למטה' : 'לוחצים כשהרובה ריק', 'וכך טוענים שתי יריות'], hold: ['גם ביד השנייה', 'לקרב לקנה ולהחזיק את כפתור הצד'], plate: ['עכשיו באוויר!', 'לפגוע בצלחת אחת'], done: ['מוכנים!', 'מתחילים לשחק'] }[s];
    this.say((p) => { p.text(T[0], 160, 54, T[0].length > 14 ? 33 : 46, s === 'done' ? G : Y); p.text(T[1], 160, 108, T[1].length > 26 ? 21 : 25, W); });
    if (s === 'shoot') for (const x of [-1.5, 1.5]) this.bull(x, 1.75, -6.2); if (s === 'load') this.shells = 0; if (s === 'done') { store.set('lesson', 1); this.fx.burst(new THREE.Vector3(0, 4.4, -6.2), [Y, O, G, '#6fb8ff'], 80, 5, { life: 1.8, size: .15 }); this.beaverT = 0; this.sound.cheer(this.beaver.position); this.after(2.6, () => this.taught()); }
  }
  taught() { store.set('lesson', 1); const m = this.then; this.then = null; if (m) this.start(m); else this.menu(); }
  teach(dt) { this.since += dt; const s = this.now; if (s === 'load' && this.shells > 0 && this.since > .4) this.step(); if (s === 'hold') { this.grip = this.held ? (this.grip || 0) + dt : 0; if (this.grip > .5 || this.since > 25) this.step(); } if (s === 'plate' && !this.targets.length && this.since > .8) { this.since = 0; this.plate(Math.random() < .5 ? 0 : 1, 'plate', .8); } }
  bull(x, y, z) { const m = makeBull(), t = { type: 'still', kind: 'still', m, p: new THREE.Vector3(x, y, z), r: .5, age: 0, up: y }; m.position.copy(t.p); m.lookAt(0, y, 0); this.scene.add(m); this.targets.push(t); return t; }
  start(mode) { if (mode !== 'beach' && this.vr && !store.get('lesson')) { this.then = mode; return this.lesson(); } this.clear(); this.mode = mode; this.joint = mode === 'beach' && !!this.net?.on; this.lobby = false; this.go(this.place0); this.score = 0; this.round = this.only ? Math.max(5, this.first) : this.first; this.shells = 2; this.streak = 0; this.stat = { shots: 0, met: 0, best: 0 }; this.beach.reset(); this.cup = this.turns && mode === 'beach' && !this.two ? { n: 2, legs: [1, 3].map((n) => n + this.first), leg: 0, who: 0, scores: [0, 0] } : null; this.t0 = Date.now(); track('game_start', this.facts()); if (this.cup) this.turn(); else if (this.only && mode === 'beach') { track('round_start', { ...this.facts(), round: 0 }); this.beach.board(this.only); } else this.newRound(); }
  /** What the reports are told about a game. */
  facts() { return { mode: this.only && this.mode === 'beach' ? this.only : this.mode, players: this.joint ? 'two devices' : this.cup ? 'turns' : this.two ? 'same computer' : 'one', level: ['easy', 'normal', 'hard', 'expert'][this.skill] }; }
  sum() { return { ...this.facts(), round: this.round, score: this.score, seconds: Math.round((Date.now() - (this.t0 || Date.now())) / 1000) }; }
  // ---- a contest: everyone plays the same rounds, one after the other
  turn() {
    const c = this.cup, [name, col] = TEAM[c.who], first = !c.leg && !c.who; this.clear(); this.state = 'pass'; this.round = c.legs[c.leg]; this.score = c.scores[c.who]; this.shells = 2; this.streak = 0; this.results = []; this.show(this.big, this.bNext); this.world.hour(this.mode === 'mix' ? 9 : this.round);
    this.say((p) => { p.text(`התור של ${name}`, 160, 32, 42, col); p.text(first ? 'משחקים לפי תור' : this.vr ? 'להעביר את המשקפיים' : this.touch ? 'להעביר את הטלפון' : 'להעביר את העכבר', 160, 76, 27, W); if (first) p.text('שני גלים לכל אחד', 160, 118, 24, G); else c.scores.forEach((s, i) => { const w = 300 / c.n, x = 160 + ((c.n - 1) / 2 - i) * w; p.text(num(s), x, 116, 25, TEAM[i][1], { dir: 'ltr' }); if (i === c.who) p.rect(Math.round(x - w * .36), 134, Math.round(w * .72), 3, TEAM[i][1]); }); });
  }
  turnOver() { const c = this.cup; c.scores[c.who] = this.score; if (++c.who === c.n) { c.who = 0; c.leg++; } if (c.leg < c.legs.length) this.turn(); else this.ranking(); }
  ranking() {
    track('game_end', this.sum());
    const c = this.cup, L = c.scores.map((s, i) => [s, ...TEAM[i]]).sort((a, b) => b[0] - a[0]), tie = L[0][0] === L[1][0]; this.clear(); this.state = 'over'; this.shells = 2; this.show(this.big); this.sound.perfect();
    this.say((p) => { p.text(tie ? 'תיקו!' : `${L[0][1]} ניצח!`, 160, 26, 40, tie ? Y : L[0][2]); const h = 96 / c.n; L.forEach(([s, n, col], k) => { const y = 52 + (k + .5) * h; p.text(String(k + 1), 290, y, 24, W); p.text(n, 262, y, 25, col, { align: 'right' }); p.text(num(s), 30, y, 25, W, { align: 'left', dir: 'ltr' }); }); });
    for (const [t, x] of [[.2, 0], [.8, -2.4], [1.3, 2.4]]) this.after(t, () => this.fx.burst(new THREE.Vector3(x, 4.5, -6.2), [L[0][2], '#ffffff', Y, L[0][2]], 80, 5, { life: 1.9, size: .15 })); this.after(.5, () => { this.beaverT = 0; this.sound.cheer(this.beaver.position); }); this.after(1.6, () => this.show(this.big, this.bAgain, this.bMenu));
  }
  /** The headset fell asleep between two players: keep the contest for a quarter of an hour. */
  park() { const k = this.cup && this.state !== 'over' ? { cup: this.cup, mode: this.mode, at: Date.now() } : null; this.menu(); this.kept = k; }
  unpark() { const k = this.kept; this.kept = null; if (!k || Date.now() - k.at > 9e5) return false; this.clear(); this.mode = k.mode; this.turns = 1; this.lobby = false; this.go(this.place0); this.cup = k.cup; this.turn(); return true; }
  get place0() { return this.mode === 'mix' ? 'plates' : this.mode; }
  // ---- one minute: everything at once, and the beaver in the way
  minute() {
    this.state = 'play'; this.results = []; this.hits = 0; this.clock = 60; this.ran = (this.first - 1) * 7; this.run = false; this.nextIn = 0; this.goldIn = rnd(8, 12); this.beaverIn = rnd(9, 13); this.show(this.panel, this.big); this.drawPanel(); this.sound.begin(); this.world.hour(9); this.no.visible = true;
    this.say((p) => { p.text('דקה אחת!', 160, 42, 54, this.cup ? TEAM[this.cup.who][1] : Y); p.text('זהב מוסיף 3 שניות', 160, 92, 25, W); p.text('בבונה לא יורים!', 160, 124, 25, O); }); const go = () => { if (this.calm) return this.after(.3, go); this.big.visible = false; this.run = true; }; this.after(3, go);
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
  /** Between two waves: one of three things for the bunker. Whoever does not choose gets one of them anyway. */
  prize() {
    this.three = offer(this.beach.up, this.beach.health, this.beach.ammo); this.state = 'pick'; this.taken = false; this.since = 0; this.pickT = 15; this.cards(); this.ask3(15); this.show(this.title, ...this.wPick.slice(0, this.three.length)); this.sound.tick();
  }
  ask3(n) { this.pickN = n; this.title.draw((p) => { p.text('בוחרים חיזוק', 168, 27, 32, Y); p.text(String(Math.max(0, n)), 32, 27, 30, n < 6 ? O : W); }); }
  cards(mark = -1) { this.fx.hush(); this.wPick.forEach((b, i) => { const k = this.three[i], q = perk(k, !!this.beach.ride); if (!q) return; const have = this.beach.up[k] || 0; b.draw((p) => { art(p, q.pic, 100, 32, .72); p.text(q.name, 100, 80, 29, mark === i ? G : W); p.text(q.note, 100, 110, 17, G); if (q.max < 9) for (let j = 0; j < q.max; j++) p.rect(182, 14 + j * 11, 8, 8, j < have ? Y : '#ffffff2b'); }); }); }
  choose(i) {
    const k = this.three[i]; if (this.state !== 'pick' || this.taken || !k) return; this.taken = true; this.beach.take(k); track('upgrade', { what: k, round: this.round }); this.cards(i); this.show(this.wPick[i]); this.sound.clang(this.wPick[i].position); this.sound.streak(); this.after(1, () => { const b = this.beach; if (b.ride?.lull) return b.onward(); if (b.leg) return b.board(b.leg); if (b.due) return b.board(); this.round++; this.newRound(); });
  }
  /** How it compares with the best game: a new record, almost one, or the number to beat. */
  best(old, rec, us) { return rec ? 'שיא חדש!' : !old ? 'כל פגיעה שווה נקודות' : this.score > old * .6 ? `חסרו ${num(old - this.score + 1)} נקודות לשיא` : `${us ? 'השיא שלכם' : 'השיא שלך'}: ${num(old)}`; }
  finale(title, won) {
    if (!this.joint && !this.cup && !this.two) forget(this.slot);
    const old = store.get(this.key()), rec = this.score > old; track('game_end', { ...this.sum(), record: rec ? 'yes' : 'no' }); if (rec) store.set(this.key(), this.score); this.show(this.big); this.state = 'over'; this.sound[rec || won ? 'perfect' : 'over'](); this.shells = 2;
    if (this.two) { const [a, b] = this.beach.guns, put = (n, m, z) => (p) => { p.text(title, 160, 19, 24, O); p.text(num(this.score), 160, 55, 46, W, { dir: 'ltr' }); p.text(`${n} ${num(a.score)}`, 239, 96, z, a.tag); p.text(`${m} ${num(b.score)}`, 81, 96, z, b.tag); p.text(this.best(old, rec, true), 160, 129, 22, rec ? Y : G); }; if (this.joint) this.say(put('התותח שלי', 'התותח השני', 17), put('התותח השני', 'התותח שלי', 17)); else this.say(put('עכבר', 'מקלדת', 22)); } else this.say((p) => { const s = this.mode !== 'beach' && this.stat?.shots ? this.stat : null, T = this.mode === 'beach' ? [['ship', 'אוניות'], ['big', 'מפציצים'], ['mis', 'טילים'], ['sub', 'צוללות'], ['pt', 'סירות'], ['torp', 'טורפדו'], ['heli', 'מסוקים'], ['tank', 'טנקים'], ['plane', 'מטוסים'], ['aero', 'מזחלות מדחף'], ['sled', 'אופנועים'], ['jeep', "ג'יפים"], ['boat', 'נחתות']].filter(([k]) => this.beach.tally[k]).slice(0, 4) : [], u = s || T.length ? 1 : 0; T.forEach(([k, n], i) => p.text(`${n} ${this.beach.tally[k]}`, 160 + ((T.length - 1) / 2 - i) * 76, 133, 16, W)); p.text(title, 160, 24 - u * 3, 28 - u * 3, O); p.text(num(this.score), 160, 74 - u * 11, 62 - u * 8, W, { dir: 'ltr' }); p.text(this.best(old, rec), 160, 126 - u * 21, 26 - u * 3, rec ? Y : G); if (s) { p.text(`דיוק ${Math.round(s.met / s.shots * 100)}%`, 240, 133, 19, W); p.text(`רצף הכי ארוך: ${s.best}`, 90, 133, 19, W); } });
    if (rec) this.after(.4, () => this.fx.burst(new THREE.Vector3(0, 4.4, -6.2), [Y, O, G, '#6fb8ff'], 90, 5, { life: 1.8, size: .15 })); this.after(1.1, () => { if (this.state === 'over') this.show(this.big, this.bAgain, this.bMenu, ...(this.more(won) ? [this.bMore] : [])); });
  }
  /** The third button at the end: once in a game, back to where it was lost; or on to the next place. */
  more(won) {
    const b = this.beach, next = won && { road: 'ship', ship: 'air', air: 'snow', snow: 'bell', bell: 'rail' }[this.only], back = !won && !this.only && !this.joint && !this.cup && this.mode === 'beach' && b.mark && !b.used && (b.mark.to || b.mark.round > this.first); this.onward = this.joint || this.mode !== 'beach' ? null : next ? () => { this.only = next; this.start('beach'); } : back ? () => { const m = b.mark; this.clear(); this.go(this.place0); b.mark = m; track('continue', { ...this.facts(), at: m.to || 'wave' }); this.t0 = Date.now(); b.again(); } : null; const wide = this.onward ? 2.42 : 1.4; this.bAgain.position.x = E * wide; this.bMenu.position.x = E * -wide; if (this.onward) this.bMore.draw((p) => p.text(next === 'ship' ? 'לאונייה' : next === 'rail' ? 'לרכבת' : next === 'bell' ? 'למסוק' : next === 'snow' ? 'למזחלת' : next ? 'למטוס' : 'להמשיך מכאן', 75, 25, next ? 28 : 22, G)); return !!this.onward;
  }
  newRound() {
    this.began = { round: this.round, score: this.score };
    track('round_start', { ...this.facts(), round: this.round });
    if (this.mode === 'mix') return this.minute(); if (this.mode === 'beach') return this.beach.wave();
    const news = this.soft && NEWS[this.mode]?.[this.round]; this.state = 'play'; this.results = []; this.gold = this.round > 1 ? 1 : 0; this.queue = waves(this.round); this.show(this.panel, this.big); this.drawPanel(); this.sound.begin(); this.world.hour(this.round);
    if (this.cup) { const c = this.cup; this.say((p) => { p.text(`סיבוב ${c.leg + 1} מתוך ${c.legs.length}`, 160, 56, 44, TEAM[c.who][1]); p.text(this.mode === 'ducks' ? `${PER} ברווזים` : `${PER} צלחות`, 160, 112, 30, W); }); } else this.say((p) => { const u = news ? 1 : 0; p.text(`סיבוב ${this.round}`, 160, 56 - u * 18, 62 - u * 10, Y); p.text(`צריך לפגוע ב-${need(this.round, this.level)} מתוך ${PER}`, 160, 114 - u * 25, 26 - u, W); if (news) p.text(news, 160, 127, 18, G); });
    const wait = news ? 1.1 : 0; this.after(2.1 + wait, () => { if (!this.calm) this.big.visible = false; }); this.after(2.6 + wait, () => this.wave());
  }
  wave() {
    if (this.calm) return this.after(.3, () => this.wave()); this.big.visible = false;
    const n = this.queue.shift(); if (!n) return this.endRound(); this.waveHits = 0; this.waveLeft = n; const side = Math.random() < .5 ? 0 : 1;
    for (let i = 0; i < n; i++) this.after(i * (this.mode === 'ducks' ? .35 : rnd(.1, .7)), () => (this.mode === 'ducks' ? this.duck() : this.plate((side + i) % 2)));
  }
  /** Any bird, for the flock and for looking at. */
  bird(k) { return makeDuck(k); }
  duck() {
    const gold = this.lucky(), wet = !gold && !!this.soft && this.mode === 'ducks' && this.round > 2 && Math.random() < .42, kind = gold ? 3 : Math.floor(Math.random() * 3), m = makeDuck(kind), sp = Math.min(3.8 + this.round * .55, 9) * (gold ? 1.3 : 1) * LEVELS[this.level].speed, dir = Math.random() < .5 ? -1 : 1;
    if (gold) m.scale.setScalar(.75); const t = { type: 'duck', kind: gold ? 'gold' : 'duck', m, a: rnd(-.55, .55), d: rnd(6, 7.6), vd: rnd(-1, 1), h: .4, va: dir, vh: 1, sp, age: 0, turn: rnd(.7, 1.1), life: Math.max(2.4, 6 - this.round * .42) * LEVELS[this.level].life, flap: rnd(9, 12) * (gold ? 1.3 : 1), r: gold ? .5 : .6, p: new THREE.Vector3(), last: null }; if (wet) Object.assign(t, { kind: 'wet', a: rnd(-.42, .42), d: rnd(11, 12.4), h: WATER + .15, vd: -1 }); this.place(t); if (wet) { this.soft.land(t.p); this.sound.splash(t.p); } this.scene.add(m); this.targets.push(t); this.sound.quack(t.p); if (gold) this.sound.gold(t.p);
  }
  /** One golden target somewhere in every round after the first. */
  lucky() { if (this.mode === 'mix') { if (this.goldIn > 0) return false; this.goldIn = rnd(12, 17); return true; } const left = PER - this.results.length; if (this.gold && Math.random() < 1 / Math.max(1, left - 1)) { this.gold = 0; return true; } return false; }
  mult() { return this.streak >= 10 ? 3 : this.streak >= 5 ? 2 : 1; }
  place(t) { t.p.set(Math.sin(t.a) * t.d, t.h, -Math.cos(t.a) * t.d); t.m.position.copy(t.p); }
  plate(side, only, calm = 1) {
    const o = TRAPS[side], k = (1 + (this.round - 1) * .045) * LEVELS[this.level].speed * calm, q = Math.random(), kind = only || (this.lucky() ? 'gold' : this.round > 1 && q < .24 ? 'rabbit' : this.round > 2 && q < .44 ? 'tower' : this.soft && this.round > 3 && q < (this.targets.length ? .7 : .52) ? 'blast' : 'plate'), m = makePlate(kind), p = new THREE.Vector3(...o), s = side ? -1 : 1, v = (kind === 'rabbit' ? new THREE.Vector3(s * rnd(3.4, 4.6), 4.6, -.5) : kind === 'tower' ? new THREE.Vector3(s * .8, 11.6, -5) : new THREE.Vector3(s * rnd(.6, 4.6), rnd(8, 9.2), -rnd(3.6, 6.8))).multiplyScalar(k); if (kind === 'rabbit') p.x -= s * 1.2; if (kind === 'gold') m.scale.setScalar(.8);
    this.targets.push({ type: 'plate', kind, m, p, v, g: (kind === 'rabbit' ? 9 : 5.6) * k * k, age: 0, r: kind === 'gold' ? .5 : .62, trail: 0, hops: 0 }); m.position.copy(p); this.scene.add(m); this.sound.fling(p); if (this.soft) this.world.mead.fling(side); else this.fx.burst(p, ['#ffffff', '#ffcf4a'], 8, 2, { size: .1, life: .5 });
  }
  finish(t, hit) {
    const i = this.targets.indexOf(t); if (i < 0) return; this.targets.splice(i, 1); if (hit && t.type === 'duck') { t.fv = new THREE.Vector3(Math.cos(t.m.rotation.y) * 1.2, 2.4, -Math.sin(t.m.rotation.y) * 1.2); t.ft = -.09; this.falling.push(t); } else this.scene.remove(t.m); if (this.state === 'lesson') { if (this.now === 'shoot' ? !this.targets.length : hit && this.now === 'plate') this.after(.5, () => this.step()); return; } if (this.mode === 'mix') { if (hit) this.hits++; return this.drawPanel(); } if (this.extra) { const x = this.extra; if (hit) { x.n++; for (const q of this.targets) if (q.line) q.line.y += rnd(.2, .7); } this.drawPanel(); if (!--x.left) this.after(1.1, () => this.bonusEnd()); return; } this.results.push(hit); if (hit) this.waveHits++; else this.streak = 0; this.waveLeft--; this.drawPanel();
    if (this.waveLeft > 0) return; const none = this.waveHits === 0; if (none) this.after(.25, () => { this.beaverT = 0; this.sound.laugh(this.beaver.position); }); this.after(none ? 2.5 : .95, () => this.wave());
  }
  endRound() {
    const n = this.results.filter(Boolean).length, ok = this.cup || n >= need(this.round, this.level), all = n === PER; this.show(this.panel, this.big);
    if (ok) {
      if (all) this.score += 1000; this.drawPanel(); this.sound[all ? 'perfect' : 'good'](); this.say((p) => { p.text(all ? 'מושלם!' : n < 3 ? 'בפעם הבאה!' : 'כל הכבוד!', 160, 52, n < 3 ? 48 : 56, all ? Y : G); p.text(all ? 'בונוס 1,000 נקודות' : `${n} פגיעות מתוך ${PER}`, 160, 112, 28, W); }); if (all) { this.fx.burst(new THREE.Vector3(0, 4.4, -6.2), [Y, O, G, '#6fb8ff'], 90, 5, { life: 1.8, size: .15 }); this.after(.4, () => { this.beaverT = 0; this.sound.cheer(this.beaver.position); }); }
      this.after(3, () => { if (this.cup) return this.turnOver(); if (this.soft && this.round % 3 === 2) return this.bonus(); this.round++; this.newRound(); }); return;
    }
    this.finale(`נגמר בסיבוב ${this.round}`);
  }
  /** After every third round: a sky full of targets, no loading, nothing to lose. */
  bonus() {
    const geese = this.mode === 'ducks', of = geese ? 21 : 20; this.results = []; this.shells = 2; this.extra = { n: 0, of, left: of }; this.show(this.panel, this.big); this.drawPanel(); this.sound.begin(); track('bonus_round', this.facts());
    this.say((p) => { p.text('סיבוב בונוס!', 160, 38, 50, Y); p.text(geese ? 'להקות אווזים עוברות מעל האגם' : 'מטר של צלחות', 160, 88, geese ? 21 : 26, W); p.text('יורים כמה שרוצים, בלי לטעון', 160, 124, 20, G); }); this.after(2.8, () => { this.big.visible = false; });
    if (geese) for (let k = 0; k < 3; k++) this.after(2.9 + k * 4.1, () => this.flock(k % 2 ? -1 : 1, 7, k)); else for (let k = 0; k < of; k++) this.after(3 + (k >> 1) * 1.15 + (k & 1) * .28, () => this.plate(((k >> 1) + k) % 2, k % 7 === 4 ? 'blast' : 'plate', .92));
  }
  /** Wild geese in the shape of an arrow, from one side of the lake to the other. */
  flock(way, n, k = 0) {
    const z = -12.5 - k * 1.2, y = 5.6 + k * .7, v = (7 + k * .7) * LEVELS[this.level].speed; for (let i = 0; i < n; i++) { const row = Math.ceil(i / 2), s = i % 2 ? 1 : -1, m = makeDuck(this.soft ? 4 : 2); m.scale.setScalar(1.05); const t = { type: 'duck', kind: 'goose', m, line: new THREE.Vector3(v * way, 0, 0), p: new THREE.Vector3(way * (-19 - row * 1.45), y + row * .16, z + s * row * 1.15), age: 0, flap: rnd(6, 7), off: i * .7, r: .72 }; m.position.copy(t.p); m.rotation.y = way > 0 ? 0 : Math.PI; this.scene.add(m); this.targets.push(t); }
    const at = { x: -way * 14, y: 6, z: -13 }; if (!this.sound.wild('flock', 1.1, { p: at })) this.sound.quack(at);
  }
  cross(t, dt) { t.line.y *= Math.exp(-dt * .8); t.p.addScaledVector(t.line, dt); t.m.position.copy(t.p); t.m.position.y += Math.sin(t.age * 2.2 + t.off) * .12; t.m.tilt.rotation.z = Math.atan2(t.line.y, Math.abs(t.line.x)); t.m.flap(Math.sin(t.age * t.flap + t.off) * .62 + .12); if (t.p.x * Math.sign(t.line.x) > 20) this.finish(t, false); }
  bonusEnd() {
    const x = this.extra; if (!x) return; const all = x.n === x.of; this.extra = null; this.shells = 2; if (all) this.score += 3000; this.show(this.panel, this.big); this.drawPanel(); this.sound[all || x.n > x.of * .7 ? 'perfect' : 'good'](); this.say((p) => { p.text(all ? 'מושלם!' : x.n > x.of * .4 ? 'כל הכבוד!' : 'היה יפה!', 160, 52, 54, all ? Y : G); p.text(all ? 'בונוס 3,000 נקודות' : `${x.n} פגיעות מתוך ${x.of}`, 160, 112, 28, W); });
    if (x.n > x.of * .7) this.fx.burst(new THREE.Vector3(0, 4.4, -6.2), [Y, O, G, '#6fb8ff'], 90, 5, { life: 1.8, size: .15 }); this.after(3, () => { this.round++; this.newRound(); });
  }
  drawPanel() {
    const mix = this.mode === 'mix', left = Math.ceil(this.clock), ic = this.mode === 'ducks' ? DUCK : PLATE, nd = need(this.round, this.level);
    this.panel.draw((p) => {
      p.text('ניקוד', 50, 18, 24, G); p.text(num(this.score), 50, 49, this.score > 99999 ? 22 : 29, W, { dir: 'ltr' }); p.text(this.cup ? TEAM[this.cup.who][0] : mix ? 'דקה' : `סיבוב ${this.round}`, 347, 18, 24, this.cup ? TEAM[this.cup.who][1] : Y); p.rect(100, 8, 2, 56, DIM).rect(295, 8, 2, 56, DIM); p.text(this.streak >= 5 ? `רצף ${this.streak}  ניקוד ×${this.mult()}` : mix ? 'זמן' : this.extra ? 'בונוס' : 'פגיעות', 198, 16, this.streak >= 5 ? 21 : 24, this.streak >= 5 ? O : G);
      if (this.shells > 0) for (let i = 0; i < 2; i++) p.icon(SHELL, 329 + i * 20, 38, i < 2 - this.shells ? DIM : '#ff5a43', 3); else p.text('טעינה!', 347, 49, 24, '#ff5a43');
      if (mix) { const c = left <= 10 ? '#ff5a43' : left <= 25 ? Y : G, w = Math.round(138 * Math.min(1, left / 60)); p.text(String(left), 272, 49, 29, c); p.rect(108, 43, 138, 13, DIM).rect(246 - w, 43, w, 13, c); return; }
      if (this.extra) { p.text(`${this.extra.n} / ${this.extra.of}`, 198, 49, 29, Y, { dir: 'ltr' }); return; }
      for (let i = 0; i < PER; i++) { const x = Math.round(105 + (PER - 1 - i) * 23.6), r = this.results[i]; if (r === false) p.icon(CROSS, x + 4, 38, '#f7f3e3', 2); else p.icon(ic, x, this.mode === 'ducks' ? 37 : 40, r ? O : DIM, 2); if (i < nd && !this.cup) p.rect(x, 59, 21, 4, G); }
    });
  }
  /** A finger on a sign: the same choice as a shot at it, without the noise and the sparks. */
  tap(o, d) { if (this.hold > 0 || (this.state === 'wait' && !this.halt)) return false; this.quiet = this.sound.hush = true; try { return this.shoot(o, d); } finally { this.quiet = this.sound.hush = false; } }
  /** One shot. Returns what it met, so the controller can answer. */
  shoot(o, d) {
    if (this.halt) return this.answer(o, d);
    if (this.state === 'pick') { const i = this.wPick.findIndex((b) => b.hit(o, d, .1) > 0); if (i < 0) return this.poke(o, d); if (this.since < .5) return false; if (this.net?.guest) { this.net.send('choose', i); this.wPick[i].t = .5; } else this.choose(i); return true; }
    if (this.state === 'lesson' && this.bSkip.hit(o, d, .1) > 0) { this.sound.smash(this.bSkip.position); this.taught(); return true; }
    if (this.net?.guest) { if (this.bAgain.hit(o, d, .1) > 0) { this.net.send('again'); this.bAgain.t = .4; this.sound.clang(this.bAgain.position); return true; } if (this.bMenu.hit(o, d, .1) > 0) { this.sound.clang(this.bMenu.position); this.out(); return true; } return this.poke(o, d); }
    if (!this.live) {
      const flip = [[this.oSound, () => { this.volume = (this.volume + 1) % SOUND.length; store.set('volume', this.volume); this.sound.volume(...SOUND[this.volume].slice(1)); }], [this.oPeople, () => { this.people = this.people ? 0 : 1; store.set('people', this.people); }], ...this.pGame.map((b, i) => [b, () => this.choice(KINDS2[i] || false)]), ...this.pHard.map((b, i) => [b, () => this.choice(undefined, i)])];
      const alone = (only = false) => { this.only = only; this.duo = this.turns = 0; if (this.net?.on) this.net.leave(); this.start('beach'); }, ask = (m, go, back = () => this.menu()) => () => this.ask(m, go, back), open = [[this.bSave, () => this.reopen(this.bSave.key)], ...this.wSkill.map((b, i) => [b, () => { this.skill = i; store.set('level', i); this.options(); this.begin(); }]), [this.bBeach, ask('beach', () => alone())], [this.bRoad, ask('road', () => alone('road'))], [this.bShip, ask('ship', () => alone('ship'))], [this.bAir, ask('air', () => alone('air'))], [this.bSnow, ask('snow', () => alone('snow'))], [this.bBell, ask('bell', () => alone('bell'))], [this.bRail, ask('rail', () => alone('rail'))], [this.bTwo, () => { this.only = false; this.pair(); }], [this.wKeys, ask('beach', () => { this.turns = 0; this.duo = 1; this.start('beach'); }, () => this.pair())], [this.wNet, () => this.devices()], [this.wOpen, () => this.invite()], [this.pGo, () => this.off()], [this.wJoin, () => this.dial()], [this.wTurns, ask('beach', () => { this.duo = 0; this.turns = 1; if (this.net?.on) this.net.leave(); this.start('beach'); }, () => this.pair())], [this.bBack, () => (this.page0 === 'skill' ? this.back() : this.page0 === 'dial' ? (this.net.on || this.net.leave(), this.devices()) : this.page0 === 'devices' ? this.pair() : this.menu())], [this.oHelp, () => this.guide()], ...[[this.bDucks, 'ducks'], [this.bPlates, 'plates'], [this.bMix, 'mix']].map(([b, m]) => [b, ask(m, () => this.start(m))]), [this.bAgain, () => (this.page0 === 'code' && this.state0 === 'menu' ? this.invite() : this.start(this.mode))], [this.bMore, () => this.onward?.()], [this.bMenu, () => this.menu()], [this.bNext, () => this.newRound()]];
      for (const b of this.keys) if (b.hit(o, d, .06) > 0) { this.press(b.key); b.t = .5; return true; }
      this.page0 = this.page; this.state0 = this.state; let best = null, t = 1e9; for (const x of [...flip, ...open]) { const h = x[0].hit(o, d, x[0].position.z > -2 ? .005 : .12); if (h > 0 && h < t) { t = h; best = x; } } if (!best) return this.poke(o, d);
      const [b, f] = best, p = o.clone().addScaledVector(d, t), sea = this.world.name === 'beach'; if (flip.includes(best)) { f(); this.options(); b.t = .4; this.sound.streak(); return true; }
      if (this.quiet) { b.t = .5; this.sound.tick(); } else if (sea) { this.beach.blast.spark(p, 4, b.position.z > -2 ? .12 : .6); this.sound.clang(p); } else { this.fx.burst(p, ['#f7f3e3', '#74432a', Y], 34, 3.4, { life: .8 }); this.sound.smash(p); } this.show(); this.jobs = []; this.state = 'wait'; if (b === this.bNext) this.onTurn?.(); this.after(this.quiet ? .12 : .45, f); return true;
    }
    this.shells--; const got = [], v = new THREE.Vector3(), help = this.thumbs ? .014 : 0; if (this.extra) this.shells++; else if (this.stat && this.state === 'play') this.stat.shots++; for (const t of this.targets) { v.copy(t.p).sub(o); const l = v.length(); if (v.angleTo(d) < Math.atan(t.r / l) + LEVELS[this.level].spread * (t.type === 'plate' ? 1.7 : 1) + help) got.push(t); } if (got.length && this.stat && this.state === 'play' && !this.extra) this.stat.met++;
    for (const t of got) if (t.kind === 'blast') { /* it takes along whatever flies near it */ for (const q of this.targets) if (!got.includes(q) && q.type !== 'duck' && q.p.distanceTo(t.p) < 5) got.push(q); this.soft?.blast.boom(t.p, .42, 'air'); this.sound.blow(t.p, 'shell'); }
    for (const t of got) { this.streak++; if (this.stat) this.stat.best = Math.max(this.stat.best, this.streak); const x = this.mult(); let pts = ({ gold: 500, rabbit: 150, tower: 150, wet: 150, blast: 200 }[t.kind] || 100) + (this.round - 1) * 10; if (t.age < 1.6) pts += 50; pts *= x * (got.length > 1 ? 2 : 1); if (this.state !== 'lesson') this.score += pts; if (this.streak === 5 || this.streak === 10) { this.sound.streak(); this.fx.text(new THREE.Vector3(0, 3.1, -7), `רצף ${this.streak}! ניקוד ×${x}`, O, 1.15, 'rtl'); } if (t.kind === 'gold') { this.sound.gold(t.p); if (this.mode === 'mix' && this.state === 'play') { this.clock += 3; this.fx.text(t.p.clone().add(new THREE.Vector3(0, 2.1, 0)), '3 שניות!', G, clamp(t.p.distanceTo(o) / 11, .8, 2.2), 'rtl'); } } const p = t.p.clone(); if (this.soft) { if (t.type === 'duck') this.soft.duck(p, t.m.colors); else this.soft.plate(p, t.m.colors, t.kind === 'gold'); } else this.fx.burst(p, t.m.colors, t.type === 'duck' ? 24 : 54, t.type === 'duck' ? 2.6 : 5, { g: t.type === 'duck' ? 1.6 : 6, life: t.type === 'duck' ? 1.8 : 1.2, size: t.type === 'duck' ? .12 : .16 }); if (this.state !== 'lesson') this.fx.text(p.add(new THREE.Vector3(0, 1.1, 0)), (got.length > 1 ? 'x2  ' : '') + '+' + pts, got.length > 1 ? O : Y, clamp(p.distanceTo(o) / 11, .8, 2.2)); this.sound[t.type === 'duck' ? 'puff' : 'smash'](t.p); }
    for (const t of got) this.finish(t, true); if (!got.length) { if (this.mode === 'mix' && this.state === 'play') this.streak = 0; this.drawPanel(); } if (this.beaverT >= 0 && v.copy(this.beaver.position).setY(1.4).sub(o).angleTo(d) < .09) { this.beaverT = Math.max(this.beaverT, 1.75); this.fx.burst(v.add(o), ['#9a6238', '#e0b080'], 16, 2.4); if (this.mode === 'mix' && this.state === 'play' && !this.shot) { this.shot = true; this.streak = 0; this.score = Math.max(0, this.score - 300); this.sound.laugh(this.beaver.position); this.fx.text(v.add(new THREE.Vector3(0, 1.9, .3)), '-300', '#ff5a43', 1.3); this.drawPanel(); } }
    return got.length > 0 || this.poke(o, d);
  }
  /** Shooting at the scenery behind: nothing is hurt, but it answers. */
  poke(o, d) { if (this.mode === 'beach') return false; const q = this.world.life.poke(o, d); if (!q) return false; if (q.what === 'duck') { this.sound.quack(q.p); if (this.soft) { this.soft.land(q.p); this.sound.splash(q.p); } else this.fx.burst(q.p, ['#ffffff', '#9fd8ff', '#5fb0ea'], 22, 2.6, { life: .8, size: .09 }); } else this.sound.fling(q.p); return true; }
  reload() { this.shells = 2; if (this.state === 'play' && this.mode !== 'beach') this.drawPanel(); }
  update(dt) {
    if (this.net?.guest) return this.net.follow(dt);
    if (this.halt) { for (const b of [this.big, this.bOn, this.bMenu, this.bEnd]) { b.t = Math.min(1, b.t + dt * 4); b.scale.setScalar(.6 + .4 * (1 - (1 - b.t) ** 3)); } return; }
    if (this.net?.broken && this.mid) { /* the other device is on its way back: everything waits */ if (!(this.hold > 0)) this.was = this.big.visible; this.hold = 3; if (this.count !== 'cut') { this.count = 'cut'; this.show(...(this.state === 'pick' ? [] : this.boards.filter((b) => b.visible)), this.big); this.big.t = 1; this.big.scale.setScalar(1); this.big.draw((p) => this.net.cut(p)); this.sound.engines([]); this.beach.dirty = true; } return; }
    { const v = this.inv; if (v?.s === 'here' && v.t < 99) { const n = Math.ceil(v.t); v.t -= dt; if (v.t <= 0) return this.off(); if (Math.ceil(v.t) !== n) { this.sound.empty(); this.invited(); } } }
    { const v = this.vr && !this.lobby && (this.live || this.state === 'pick'); for (const b of this.esc) b.visible = v; } if (this.hold > 0) return this.waiting(dt); this.time += dt; if ((this.saveT = (this.saveT ?? 3) - dt) < 0) { this.saveT = 3; if (this.state === 'play' || this.state === 'pick') this.store(); } for (const j of [...this.jobs]) { j.t -= dt; if (j.t <= 0) { const i = this.jobs.indexOf(j); if (i >= 0) { this.jobs.splice(i, 1); j.f(); } } }
    if (this.state === 'pick' && !this.taken) { this.since += dt; const n = Math.ceil(this.pickT -= dt); if (n !== this.pickN) this.ask3(n); if (this.pickT <= 0) this.choose(Math.floor(Math.random() * this.three.length)); }
    for (const b of this.boards) if (b.visible && b !== this.panel) { b.t = Math.min(1, b.t + dt * 4); const e = 1 - (1 - b.t) ** 3; b.scale.setScalar(.6 + .4 * e); }
    for (const t of [...this.targets]) { t.age += dt; (t.type === 'duck' ? this.fly : t.type === 'still' ? this.stand : this.arc).call(this, t, dt); } if (this.state === 'lesson') this.teach(dt); if (this.run && this.state === 'play' && this.mode === 'mix') this.tick(dt); if (this.mode === 'beach') this.beach.update(dt);
    for (const t of [...this.falling]) { t.ft += dt; if (t.ft < 0) continue; t.fv.y -= 9 * dt; t.p.addScaledVector(t.fv, dt); t.m.position.copy(t.p); t.m.rotation.y += dt * 9; t.m.tilt.rotation.z -= dt * 6; t.m.flap(1.1 + Math.sin(t.ft * 40) * .2); if (this.soft) { if (Math.random() < dt * 14) this.soft.feathers(t.p, t.m.colors, 1, .6); } else if (Math.random() < dt * 16) this.fx.add(t.p, new THREE.Vector3(rnd(-.5, .5), rnd(.2, 1), rnd(-.5, .5)), .07, '#ffffff', 1.6, .7); if (t.p.y < .35) { this.falling.splice(this.falling.indexOf(t), 1); this.scene.remove(t.m); if (this.soft?.land(t.p) === 'water') this.sound.splash(t.p); else { if (!this.soft) this.fx.burst(t.p, ['#8fe14f', '#ffffff', '#57ba3c'], 16, 2.2, { life: .8 }); this.sound.thud(t.p); } } }
    let k = 0; if (!this.soft || !this.world.place.key.castShadow || this.world.place.void) for (const t of [...this.targets, ...this.falling]) { const m = this.shades[k++]; if (!m) break; m.visible = true; m.position.x = t.p.x; m.position.z = t.p.z; m.scale.setScalar(clamp(1.35 - t.p.y * .07, .5, 1.3)); } while (k < this.shades.length) this.shades[k++].visible = false;
    for (const f of this.flies) { const q = this.time * .5 + f.s, a = f.a + Math.sin(q) * .5, d = f.r + Math.sin(q * .7) * .4, x = Math.sin(a) * d, z = -Math.cos(a) * d; f.m.rotation.y = Math.atan2(x - f.m.position.x, z - f.m.position.z); f.m.position.set(x, 1.15 + Math.sin(q * 1.9) * .25 + Math.sin(this.time * 9 + f.s) * .02, z); f.m.flap(Math.sin(this.time * 22 + f.s) * .9); }
    if (this.beaverT >= 0) { this.beaverT += dt; const q = this.beaverT, up = clamp(Math.min(q / .22, (2.05 - q) / .22), 0, 1); this.beaver.position.y = -1.6 + up * 2.75 + (q > .25 && q < 1.6 ? Math.abs(Math.sin(q * 20)) * .1 : 0); this.beaver.rotation.z = Math.sin(q * 10) * .05; if (q > 2.05) { this.beaverT = -1; this.beaver.position.y = -2; } }
    if ((this.birds -= dt) < 0) { this.birds = rnd(4, 9); if (this.mode === 'ducks') this.sound.bird(); }
  }
  stand(t, dt) { const gone = t.life ? Math.max(0, t.age - t.life) * 5 : 0; if (gone > 1) return this.finish(t, false); t.m.position.y = t.p.y = t.up - 2.4 * Math.max(gone, 1 - t.age * 5, 0) + Math.sin(this.time * 2 + t.p.x) * .02; }
  /** Is the gun almost on something? Used by whoever aims with a finger. */
  near(o, d) { const v = this._w ||= new THREE.Vector3(); return this.targets.some((t) => { v.copy(t.p).sub(o); const l = v.length(); return v.angleTo(d) < Math.atan(t.r / l) + .035; }); }
  fly(t, dt) {
    if (t.line) return this.cross(t, dt);
    const px = t.p.x, py = t.p.y, pz = t.p.z, out = t.age > t.life;
    if (out) { t.vh = 1.7; t.va *= 1 - dt; } else if (t.age < .7) t.vh = 1.25; else { if ((t.turn -= dt) < 0) { t.turn = rnd(.5, 1.3); t.va = (Math.random() < .55 ? -Math.sign(t.va || 1) : Math.sign(t.va || 1)) * rnd(.65, 1); t.vh = rnd(-.75, .75); t.vd = rnd(-1, 1); } if (t.a > .85) t.va = -Math.abs(t.va); if (t.a < -.85) t.va = Math.abs(t.va); if (t.h > Math.min(7, 1.5 + t.d * .56)) t.vh = -Math.abs(t.vh) - .1; if (t.h < 2.4) t.vh = Math.abs(t.vh) + .15; }
    t.ca = THREE.MathUtils.damp(t.ca ?? t.va, t.va, 7, dt); t.ch = THREE.MathUtils.damp(t.ch ?? t.vh, t.vh, 6, dt); t.cd = THREE.MathUtils.damp(t.cd ?? 0, t.vd, 3, dt); if (t.d < 5.2) t.vd = Math.abs(t.vd); if (t.d > 11.5) t.vd = -Math.abs(t.vd); t.a += t.ca * t.sp / Math.max(t.d, 8.6) * dt; t.h += t.ch * t.sp * .75 * dt; t.d = clamp(t.d + t.cd * t.sp * .6 * dt, 4.6, 12.5); this.place(t);
    const x = t.p.x - px, y = t.p.y - py, z = t.p.z - pz, f = Math.hypot(x, z); t.yaw = Math.atan2(-z, x); let e = t.yaw - t.m.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); t.m.rotation.y += e * Math.min(1, dt * 12); t.m.tilt.rotation.z = THREE.MathUtils.damp(t.m.tilt.rotation.z, clamp(Math.atan2(y, f), -.7, .9), 8, dt); t.m.flap(Math.sin(t.age * t.flap * 1.9) * .75 + .15);
    if (t.kind === 'gold' && Math.random() < dt * 22) this.fx.add(t.p, new THREE.Vector3(rnd(-.6, .6), rnd(-.4, .6), rnd(-.6, .6)), .08, '#fff3b0', .7, .5);
    if (out && t.h > 11.5) this.finish(t, false);
  }
  arc(t, dt) {
    t.v.y -= t.g * dt; t.p.addScaledVector(t.v, dt); t.m.position.copy(t.p); t.m.lookAt(this.eye); t.m.rotateX(t.kind === 'rabbit' ? 1.45 : .62); t.m.spin.rotation.y += dt * 14 * (t.v.x > 0 ? -1 : 1);
    if ((t.trail -= dt) < 0) { t.trail = .07; this.fx.add(t.p, new THREE.Vector3(0, 0, 0), .11, t.kind === 'gold' ? '#ffdc3a' : t.kind === 'blast' ? '#4a4546' : '#fff2dc', .5, 0); if (t.kind === 'blast') this.soft?.blast.spark(t.p, 2, .35); }
    if (t.kind === 'rabbit' && t.p.y < .5 && t.v.y < 0 && Math.abs(t.p.x) < 9.5) { t.p.y = .5; t.v.y = Math.abs(t.v.y) > 3 ? -t.v.y * .97 : 5; this.sound.boing(t.p); this.fx.burst(t.p, ['#93a955', '#e0b765'], 5, 1.6, { life: .5 }); } if (t.p.y < .3) { this.fx.burst(t.p, ['#8fa84a', '#6b5a3a'], 10, 1.6); this.finish(t, false); }
  }
}

import * as THREE from 'three';
import { machine, KINDS } from './real/machines.js'; import { track } from './stats.js'; import { way } from './real/road.js';

// Two devices in the same battle: headsets, phones or computers. A small server introduces them with a short number; after that they talk directly, or through the server when their network does not let them.
// The device that opened the battle (the host) runs it and sends where everything is. The other one (the guest) draws it, runs its own gun, and sends what it hit.
const SERVER = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'ws://localhost:8787' : 'wss://hunt.hb-studio-games.workers.dev';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), r2 = (n) => Math.round(n * 100) / 100, r3 = (n) => Math.round(n * 1000) / 1000, near = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, mix = (a, b, k) => a + (b - a) * k;
/** What one side shows and plays is repeated on the other side. Only these, by name. */
const ECHO = {
  blast: ['puff', 'spark', 'chunk', 'boom', 'hitSand', 'hitSea', 'muzzle', 'trail', 'flame', 'soot', 'dust', 'foam', 'ceiling', 'shellCase', 'mark', 'track', 'wall', 'flares'],
  sound: ['blow', 'boom', 'zip', 'whistle', 'tink', 'rat', 'cannon', 'rocket', 'clang', 'thud', 'wash', 'far', 'once', 'radio', 'hurt', 'alert', 'steam', 'close', 'begin', 'perfect', 'good', 'over', 'streak'],
  fx: ['text', 'burst'], place: ['shake'], beach: ['streak'],
};
const enc = (v) => (v === undefined ? { _: 0 } : typeof v === 'number' ? r3(v) : v?.isVector3 ? { $: [r3(v.x), r3(v.y), r3(v.z)] } : Array.isArray(v) ? v.map(enc) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, enc(q)])) : v);
const dec = (v) => (Array.isArray(v) ? v.map(dec) : v && typeof v === 'object' ? ('_' in v ? undefined : '$' in v ? V(...v.$.map((n) => +n || 0)) : Object.fromEntries(Object.entries(v).map(([k, q]) => [k, dec(q)]))) : v);
const W = '#ffffff', G = '#8fe14f', Y = '#ffe14a', O = '#ff7a3a';

export class Net {
  constructor(game, ver) {
    this.g = game; this.ver = ver; this.on = false; this.role = null; this.out = []; this.deep = 0; this.snaps = []; this.pets = new Map(); this.lights = []; this.burning = 0; game.net = this;
    const at = this.at = { blast: game.beach.blast, sound: game.sound, fx: game.fx, place: game.world.place, beach: game.beach };
    for (const [w, names] of Object.entries(ECHO)) for (const n of names) { const o = at[w], f = o[n]; o[n] = (...a) => { if (this.on && !this.deep && game.mode === 'beach' && !game.lobby && !this.full) this.out.push(['do', w, n, enc(a)]); this.deep++; try { return f.apply(o, a); } finally { this.deep--; } }; }
    // what these do inside happens on both sides anyway
    for (const [o, n] of [[at.blast, 'glow'], [at.blast, 'update'], [at.fx, 'update']]) { const f = o[n]; o[n] = (...a) => { this.deep++; try { return f.apply(o, a); } finally { this.deep--; } }; }
    addEventListener('pagehide', () => this.leave()); let gone = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { gone = Date.now(); return; } /* back from another app: a line that slept may be dead without saying so */ if (this.role === 'host' && !this.on && !this.pc && this.mine && (this.ws?.readyState !== 1 || Date.now() - gone > 15e3)) { const w = this.ws; this.ws = null; this.tries = 0; try { w?.close(); } catch { /* closed */ } this.redial(); } });
  }
  /** Together, and the line works. */
  get live() { return this.on && !this.broken; }
  get guest() { return this.on && this.role === 'guest'; }
  get host() { return this.on && this.role === 'host'; }
  /** When the line is slow, smoke and sparks are left out first. */
  get full() { return this.ev?.bufferedAmount > 150e3; }
  send(...m) { if (this.on) this.out.push(m); }

  // ---- the introduction
  /** The host asks for a number. tell(what, number) reports: room, in, met, fail. */
  open(tell, again) { const n = again && this.mine; this.leave(); this.role = 'host'; this.mine = n || null; this.tries = 0; if (!n) this.own = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); this.key = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); this.tell = tell; this.ask(); }
  /** The same number again if there was one: its link may already be on the way to a friend. */
  ask() { this.call(`/open/${this.mine ? this.mine + '/' : ''}${this.own}`); }
  /** The line dropped while waiting, as when a phone goes to another app to send the link. */
  redial() { if (this.role !== 'host' || this.on || !this.mine) return false; if (++this.tries > 8) return false; this.drop(); clearTimeout(this.timer); clearTimeout(this.plan); this.tell('away'); clearTimeout(this.redo); if (!document.hidden) this.redo = setTimeout(() => this.role === 'host' && !this.on && this.ask(), this.tries > 1 ? 2500 : 200); return true; }
  /** The guest enters with the number. */
  join(n, tell) { this.leave(); this.role = 'guest'; this.key = null; this.tell = tell; this.call('/join/' + n); }
  call(path) {
    let ws; try { ws = this.ws = new WebSocket(SERVER + path); } catch { return this.fail('server'); } this.wait(12, 'server');
    ws.onmessage = async (e) => {
      if (ws !== this.ws) return; if (e.data[0] === '~') return this.heed(e.data[1] === 's' ? 'st' : 'ev', e.data.slice(2)); const q = JSON.parse(e.data); try {
        if (q.t === 'room') { clearTimeout(this.timer); this.mine = q.n; this.tries = 0; this.tell('room', q.n); } else if (q.t === 'no') this.fail(q.why);
        else if (q.t === 'in') { this.tell('in'); this.peer(); this.wait(20, 'path'); clearTimeout(this.plan); this.plan = setTimeout(() => this.around(), 5000); if (this.role === 'host') { this.wire(this.pc.createDataChannel('ev')); this.wire(this.pc.createDataChannel('st', { ordered: false, maxRetransmits: 0 })); await this.pc.setLocalDescription(); this.say('sdp', this.pc.localDescription); } }
        else if (q.t === 'relay') this.through(ws); else if (q.t === 'out') { if (this.live) return this.lost(); clearTimeout(this.plan); this.drop(); clearTimeout(this.timer); this.tell('back'); }
        else if (q.t === 'sdp' && this.pc) { await this.pc.setRemoteDescription(q.d); for (const c of this.ice.splice(0)) await this.pc.addIceCandidate(c); if (this.role === 'guest') { await this.pc.setLocalDescription(); this.say('sdp', this.pc.localDescription); } }
        else if (q.t === 'ice' && this.pc) { if (this.pc.remoteDescription) await this.pc.addIceCandidate(q.d); else this.ice.push(q.d); }
      } catch (err) { console.warn('connect', err); this.around(); }
    };
    // a number lives ten minutes; when it ends before anybody came, the host simply gets a new one
    ws.onclose = (e) => { if (ws !== this.ws) return; if (this.live) { if (this.relay) this.lost(); return; } if (this.broken) return this.fail('gone'); if (this.redial()) return; if (!this.pc || this.pc.connectionState !== 'connected') this.fail(e.reason === 'gone' ? 'none' : 'server'); };
  }
  wait(s, why) { clearTimeout(this.timer); this.timer = setTimeout(() => !this.live && this.fail(why), s * 1000); }
  say(t, d) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ t, d })); }
  /** No direct way within a few seconds: asks the server to pass the battle on. */
  around() { clearTimeout(this.plan); if (!this.live && !this.relay && this.tell) this.say('relay'); }
  /** From here everything goes through the server. */
  through(ws) {
    clearTimeout(this.plan); if (this.relay) return; this.drop(); this.relay = true; const line = (mark) => ({ get readyState() { return ws.readyState === 1 ? 'open' : 'closed'; }, get bufferedAmount() { return ws.bufferedAmount; }, send: (s) => ws.readyState === 1 && ws.send('~' + mark + s) }); this.ev = line('e'); this.st = line('s'); this.ev.send(JSON.stringify([['hi', this.ver, this.key]]));
  }
  heed(label, data) { let q; try { q = JSON.parse(data); } catch { return; } try { if (label === 'st') this.state(q); else for (const m of q) this.event(m); } catch (err) { console.warn('message', err); } }
  peer() {
    this.drop(); this.ice = []; const pc = this.pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] });
    pc.onicecandidate = (e) => e.candidate && this.say('ice', e.candidate); pc.ondatachannel = (e) => this.wire(e.channel); pc.onconnectionstatechange = () => { if (pc === this.pc && ['failed', 'closed'].includes(pc.connectionState)) (this.live ? this.lost() : this.around()); };
  }
  wire(c) {
    this[c.label] = c; c.onopen = () => { if (this.ev?.readyState === 'open' && this.st?.readyState === 'open') this.ev.send(JSON.stringify([['hi', this.ver, this.key]])); };
    c.onclose = () => { if (this[c.label] === c && this.live) this.lost(); }; c.onmessage = (e) => this.heed(c.label, e.data);
  }
  met(ver, key) {
    if (this.live) return; if (ver !== this.ver) return this.fail('version'); if (this.role === 'guest' && /^[0-9a-f]{32}$/.test(key || '')) this.key = key;
    if (this.broken) { clearTimeout(this.timer); clearTimeout(this.plan); clearTimeout(this.limit); this.broken = 0; this.out = []; this.snaps = []; this.lag = null; this.last = undefined; this.heard = performance.now(); if (this.role === 'host') { this.say('met'); this.g.beach.dirty = true; } track('battle_mended'); return; }
    clearTimeout(this.timer); clearTimeout(this.plan); this.on = true; this.out = []; this.snaps = []; this.lag = null; this.heard = performance.now(); if (this.role === 'host') this.say('met'); this.tell('met'); }
  fail(why) { if (this.role === 'host' && !this.broken && why !== 'version' && this.redial()) { const w = this.ws; this.ws = null; try { w?.close(); } catch { /* closed */ } return; } if (this.broken) { clearTimeout(this.timer); clearTimeout(this.plan); clearTimeout(this.redo); const w = this.ws; this.ws = null; this.drop(); try { w?.close(); } catch { /* closed */ } this.redo = setTimeout(() => this.broken && this.call(`/back/${this.key}/${this.role}`), 2500); return; } const t = this.tell; this.leave(); t?.('fail', why); }
  drop() { this.relay = false; const p = this.pc; this.pc = this.ev = this.st = null; try { p?.close(); } catch { /* closed */ } }
  /** The line is cut in the middle of a battle. Both sides wait for each other for a while, under a name that only they know. */
  lost() {
    if (!this.live) return; if (!this.key || !this.g.mid) return this.over(); this.broken = performance.now(); this.out = []; for (const w of this.g.beach.guns) w.trigger = false; this.fail('cut'); clearTimeout(this.redo); this.redo = setTimeout(() => this.broken && this.call(`/back/${this.key}/${this.role}`), 300); clearTimeout(this.limit); this.limit = setTimeout(() => this.broken && this.over(), 45e3);
  }
  /** The other side is gone. */
  over() { const was = this.role; this.leave(); this.gone?.(was); }
  leave() {
    for (const t of [this.timer, this.plan, this.redo, this.limit]) clearTimeout(t); this.broken = 0; if (this.on && this.ev?.readyState === 'open') try { this.ev.send('[["bye"]]'); } catch { /* closing */ } const ws = this.ws; this.ws = null; this.on = false; this.role = null; this.tell = null; this.out = []; this.drop(); try { ws?.close(4001, 'left'); } catch { /* closed */ }
    for (const f of this.pets.values()) this.g.scene.remove(f.m); if (this.pets.size) this.g.beach.foes = []; this.pets.clear(); this.snaps = []; this.lights = []; this.burning = 0;
  }

  // ---- while playing
  event(m) {
    const g = this.g, b = g.beach; if (m[0] === 'hi') return this.met(m[1], m[2]); if (m[0] === 'bye') return this.on && this.over(); if (!this.on) return;
    if (m[0] === 'do') { if (document.hidden || !ECHO[m[1]]?.includes(m[2]) || g.mode !== 'beach') return; const o = this.at[m[1]]; if (m[2] === 'blow' && !['small', 'shell'].includes(m[3]?.[1])) g.onBlow?.(m[3][1] === 'ship' ? 1 : .6); this.deep++; try { o[m[2]](...dec(m[3])); } finally { this.deep--; } return; }
    const w = b.guns[1 - b.me], foe = (id) => b.foes.find((f) => f.id === id);
    if (m[0] === 'fire') { b.launch(w, dec(m[1]), dec(m[2]), foe(m[3]) || null, true); if (this.host) { b.ammo = Math.max(0, b.ammo - 1); b.dirty = true; } return; }
    if (m[0] === 'again') { if (this.host && g.state === 'over') g.start('beach'); return; }
    if (m[0] === 'choose') { if (this.host && !g.halt) g.choose(m[1] | 0); return; }
    if (this.host) { if (!b.on) return; if (m[0] === 'hit') { const f = foe(m[1]); if (f) b.damage(f, 1, w); } else if (m[0] === 'burst') b.boom(dec(m[1]), foe(m[2]) || null, w); return; }
    if (m[0] === 'wave') { b.blast.clear(); g.world.hour(+m[1] || 1); b.banner(+m[1] || 1); } else if (m[0] === 'say') { const ops = m[1].filter((q) => ['text', 'rect'].includes(q[0])); g.say((p) => { for (const [n, ...a] of ops) p[n](...a); }); } else if (m[0] === 'hurt') { b.red = Math.max(b.red, +m[1] || 0); g.onHurt?.(Math.min(1, +m[1] || 0)); const f = b.foes.find((f) => f.id === m[2]); if (f) b.warn.hit(f); } else if (m[0] === 'pling') g.onHit?.(); else if (m[0] === 'crash') { if (b.ride && ['air', 'ship', 'road', 'snow', 'bell', 'rail'].includes(m[1])) b.crash(m[1]); }
  }
  /** Remembers what is drawn on the big sign, so that it can be drawn on the other side too. */
  sign(fn) { if (!this.host || this.g.lobby || this.g.mode !== 'beach') return; const L = [], p = new Proxy({}, { get: (_, n) => (...a) => { L.push([n, ...a]); return p; } }); fn(p); this.send('say', L); }
  gun(w) { return [w.point.x, w.point.y, w.point.z, w.heat, w.kick].map(r2).concat(w.hot ? 1 : 0, w.run ? 1 : 0); }
  take(w, a) { w.point.set(a[0], a[1], a[2]); w.heat = a[3]; w.kick = a[4]; w.hot = !!a[5]; w.run = !!a[6]; }
  /** Called once a frame on both sides. */
  tick(now, paused) {
    if (!this.on) return; if (this.broken) { this.out = []; return; } if (this.out.length && this.ev?.readyState === 'open') { if (this.relay) while (this.out.length) this.ev.send(JSON.stringify(this.out.splice(0, 60))); else this.ev.send(JSON.stringify(this.out)); this.out = []; }
    const g = this.g, b = g.beach, sea = g.mode === 'beach' && !g.lobby; if (now - (this.sent || 0) < (sea ? (this.relay ? 48 : 30) : 200) || this.st?.readyState !== 'open' || this.st.bufferedAmount > 60e3) return; this.sent = now;
    if (this.role === 'guest') return this.st.send(JSON.stringify({ n: r2(now), g: this.gun(b.guns[1]) }));
    const one = (f, dead) => { const m = f.m, p = m.position, q = m.rotation, k = f.k, a = [f.id, KINDS.indexOf(k), dead, r2(p.x), r2(p.y), r2(p.z), r3(q.x), r3(q.y), r3(q.z), r2(f.now || 0)]; if (k === 'boat') a.push(r3(m.ramp.rotation.x), ['in', 'open', 'out'].indexOf(f.step), r2(f.back || 0)); if (k === 'tank' || k === 'wag') a.push(...m.top.position.toArray().map(r2), r3(m.top.rotation.x), r3(m.top.rotation.y), r3(m.top.rotation.z)); if (k === 'ship') a.push(r3(m.guns[0].rotation.y), r3(m.guns[1].rotation.y), f.way || 1, r3(f.yaw || 0)); return a; };
    this.st.send(JSON.stringify(sea ? { n: r2(now), z: paused ? 1 : 0, s: g.state, on: b.on ? 1 : 0, r: g.round, ...(b.ride ? { rd: [r2(way.run), r2(b.ride.left), r2(b.ride.v), b.ride.rail ? 5 : b.ride.bell ? 4 : b.ride.snow ? 3 : b.ride.air ? 2 : b.ride.ship ? 1 : 0, b.trips || 0, r2(b.ride.slide || 0)] } : {}), l: g.skill, sc: g.score, u: b.up, ...(g.state === 'pick' ? { p: [g.pickN, g.three, g.taken ? g.three.findIndex((_, i) => g.wPick[i].visible) : -1] } : {}), gs: b.guns.map((w) => w.score), h: r2(b.health), a: b.ammo, big: g.big.visible ? 1 : 0, m: g.bAgain.visible ? 1 : 0, w: g.hold > 0 ? Math.ceil(g.hold) : 0, g: this.gun(b.guns[0]), F: [...b.foes.map((f) => one(f, 0)), ...b.falls.map((f) => one(f, 1))], L: (b.lights || []).slice(0, 6).map((q) => [r2(q.p.x), r2(q.p.y), r2(q.p.z), r2(q.w)]), b: b.falls.filter((f) => f.wreck || f.sea).length } : { n: r2(now), s: 'menu' }));
  }
  state(q) {
    if (!this.on || !Number.isFinite(q.n)) return; const now = performance.now(), b = this.g.beach; this.heard = now;
    if (this.host) { if (!(q.n <= this.last)) { this.last = q.n; if (Array.isArray(q.g) && q.g.every(Number.isFinite)) this.take(b.guns[1], q.g); } return; }
    if (this.snaps.length && q.n <= this.snaps.at(-1).n) return; const lag = now - q.n; this.lag = this.lag === null ? lag : Math.min(this.lag + .05, lag); q.M = new Map((q.F || []).map((a) => [a[0], a])); this.snaps.push(q); if (this.snaps.length > 40) this.snaps.shift();
  }
  /** The guest follows: everything the game shows comes from the host. */
  follow(dt) {
    const g = this.g, b = g.beach, q = this.snaps.at(-1); g.time += dt; const away = !!this.broken || !q || !!q.z || performance.now() - this.heard > 1500, idle = !q || q.s === 'menu', note = g.halt ? 'halt' : this.broken ? 'cut' : away ? 'away' : idle ? 'menu' : q.w ? 'w' + q.w : '';
    if (note !== this.note) { this.note = note; if (note) g.big.draw((p) => { if (g.halt) p.text('לצאת מהקרב?', 160, 48, 40, Y).text('בינתיים הקרב ממשיך', 160, 108, 26, W); else if (q?.w && !away) p.text('ממשיכים בעוד', 160, 34, 32, W).text(String(q.w), 160, 100, 84, Y); else if (note === 'cut') this.cut(p); else p.text(away ? 'המכשיר השני בהפסקה' : 'מחוברים!', 160, 48, away ? 31 : 36, away ? O : G).text(away ? 'הקרב ימשיך כשיחזרו אליו' : 'מחכים שיתחיל הקרב', 160, 106, 26, W); }); else if (g.last) g.big.draw(g.last); }
    if (!idle) g.fresh = false; g.state = idle ? 'wait' : q.s; b.on = !idle && !away && !this.broken && !g.halt && !q.w && !!q.on; if (!b.on) b.guns[1].trigger = false; const big = !!note || !!q.big; if (big && !g.big.visible) g.big.t = 0; const over = big && !note && q.s === 'over' && !!q.m, pick = !note && q.s === 'pick' && q.p; if (pick) { const s = JSON.stringify(pick); if (s !== this.pick) { this.pick = s; g.three = pick[1]; b.up = q.u || {}; g.cards(pick[2]); g.ask3(pick[0]); } g.since = (g.since || 0) + dt; } else { this.pick = ''; g.since = 0; } const up = pick ? (pick[2] < 0 ? [g.title, ...g.wPick.slice(0, pick[1].length)] : [g.wPick[pick[2]]]) : []; g.show(...up, ...(big ? [g.big] : []), ...(g.halt ? [g.bOn, g.bMenu] : over ? [g.bAgain, g.bMenu] : [])); for (const x of [g.bAgain, g.bOn, g.bMenu, ...up]) if (over || g.halt || pick) { x.t = Math.min(1, x.t + dt * 4); x.scale.setScalar(.6 + .4 * (1 - (1 - x.t) ** 3)); }
    { const r = !idle && Array.isArray(q.rd) && q.rd.every(Number.isFinite) && b.wheels ? q.rd : null; const to = r ? ['road', 'ship', 'air', 'snow', 'bell', 'rail'][r[3]] || 'road' : '', here = way.rail ? 'rail' : way.bell ? 'bell' : way.snow ? 'snow' : way.air ? 'air' : way.ship ? 'ship' : way.on ? 'road' : ''; if (!b.swap && (to !== here || (g.world.wreck?.t > 1.5 && q.on))) b.blink(() => { b.blast.clear(); b.blast.drift = 0; b.seat(to); b.desk(true); g.world.hour(r ? b.sky(to, r[4]) : q.r || 1, true); b.dirty = true; }); if (r && b.ride && to === here) { const R = b.ride, jump = Math.abs(way.run - r[0]) > Math.max(12, r[2]); R.v = away ? 0 : r[2]; way.run = jump ? r[0] : way.run + R.v * dt + (r[0] - way.run) * Math.min(1, dt * 2); R.left = r[1]; if (R.bell || R.rail) R.slide = r[5]; if (R.snow) R.slide = (R.slide ?? -400) < -390 || Math.abs(r[5] - R.slide) > 30 ? r[5] : R.slide + (r[5] - R.slide) * Math.min(1, dt * 4); if ((b.mile = (b.mile || 0) - dt) < 0) { b.mile = .5; b.dirty = true; } } }
    if (!idle) { if (g.round !== q.r || g.score !== q.sc || Math.abs(b.health - q.h) > .4 || b.ammo !== q.a) b.dirty = true; g.round = q.r; g.skill = q.l; g.score = q.sc; b.health = q.h; b.ammo = q.a; b.up = q.u || {}; b.guns[0].score = q.gs[0]; b.guns[1].score = q.gs[1]; this.take(b.guns[0], q.g); this.lights = q.L.map((a) => ({ p: V(a[0], a[1], a[2]), w: a[3] })); this.burning = q.b; } else { this.lights = []; this.burning = 0; }
    g.big.t = Math.min(1, g.big.t + dt * 4); g.big.scale.setScalar(.6 + .4 * (1 - (1 - g.big.t) ** 3)); b.update(dt);
  }
  /** What both sides see while the line is cut. */
  cut(p) { p.text('הקשר נקטע', 160, 48, 40, O).text('מתחברים מחדש…', 160, 108, 28, W); }
  /** Puts every machine where it was a moment ago, between two reports, so that it moves smoothly. */
  put() {
    const S = this.snaps, g = this.g, b = g.beach, T = performance.now() - this.lag - 85; if (!S.length) return; while (S.length > 2 && S[1].n <= T) S.shift(); const A = S[0], B = S[1] || A, k = B === A ? 1 : Math.max(0, Math.min(1, (T - A.n) / (B.n - A.n)));
    for (const [id, f] of this.pets) if (!B.M.has(id)) { g.scene.remove(f.m); this.pets.delete(id); }
    b.foes = []; for (const [id, e] of B.M) {
      let f = this.pets.get(id); const o = A.M.get(id) || e; if (!f) { const kind = KINDS[e[1]]; if (!kind) continue; f = { id, m: machine(kind, b.M), p: V(), c: V(), hp: 1, max: 1, ...b.size(kind), k: kind }; f.m.rotation.order = 'YXZ'; if (f.m.crew) for (const c of f.m.crew) c.visible = false; if (kind === 'shell') f.m.scale.setScalar(.62); b.ride?.grow?.(f); g.scene.add(f.m); this.pets.set(id, f); }
      const m = f.m, B2 = b.blast; if (e[2] && !f.dead) { f.dead = true; if (m.wing) m.wing.visible = false; m.traverse((x) => { if (x.isMesh) x.material = x.burnt || b.M.burnt; }); }
      f.p.set(mix(o[3], e[3], k), mix(o[4], e[4], k), mix(o[5], e[5], k)); m.position.copy(f.p); m.rotation.set(near(o[6], e[6], k), near(o[7], e[7], k), near(o[8], e[8], k)); f.now = e[9]; f.c.copy(f.p); f.c.y += f.up; m.lod(f.p.lengthSq() > 2000);
      if (f.k === 'boat') { m.ramp.rotation.x = mix(o[10], e[10], k); f.step = ['in', 'open', 'out'][e[11]]; f.back = e[12]; } else if (f.k === 'tank' || f.k === 'wag') { m.top.position.set(mix(o[10], e[10], k), mix(o[11], e[11], k), mix(o[12], e[12], k)); m.top.rotation.set(near(o[13], e[13], k), near(o[14], e[14], k), near(o[15], e[15], k)); } else if (f.k === 'ship') { m.guns[0].rotation.y = near(o[10], e[10], k); m.guns[1].rotation.y = near(o[11], e[11], k); f.way = e[12]; f.yaw = e[13]; }
      if (f.k === 'jeep' || f.k === 'tank') { const j = f.k === 'jeep'; if (-f.p.z < 37 || way.bell) B2.shade(f.p.x + .25, f.p.z - .1, (j ? 3.2 : 5) * m.scale.x, (j ? 5 : 7.4) * m.scale.x, m.rotation.y, .62); } else if (f.k === 'crate') B2.shade(f.p.x, f.p.z, 2.6, 2.6, 0, .4 * Math.max(.2, Math.min(1, 1.2 - f.p.y / 14))); else if (f.k === 'shell') B2.glow(f.p, 1.5, [1.7, .62, .16]);
      if (!f.dead) b.foes.push(f);
    }
  }
}

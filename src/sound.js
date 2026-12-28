// Every sound here is made on the spot; there are no recordings.
export class Sound {
  constructor() { this.ctx = null; this.vol = .8; this.tuneOn = 1; this.next = 0; this.step = 0; this.note = 4; }
  volume(v, m = 1) { this.vol = v; this.tuneOn = m; if (this.main) this.main.gain.value = v; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.ctx = new A(); this.out = c.createDynamicsCompressor(); this.out.connect(c.destination); this.main = c.createGain(); this.main.gain.value = this.vol; this.main.connect(this.out);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  listen(p, f) { const l = this.ctx?.listener; if (!l) return; if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, 0, 1, 0); } }
  at(p) { if (!p) return this.main; if (this.lastP === p && this.lastT === this.ctx.currentTime && this.lastN.context === this.ctx) return this.lastN; const n = this.ctx.createPanner(); n.panningModel = 'HRTF'; n.refDistance = 6; n.rolloffFactor = .7; if (n.positionX) { n.positionX.value = p.x; n.positionY.value = p.y; n.positionZ.value = p.z; } else n.setPosition(p.x, p.y, p.z); n.connect(this.main); this.lastP = p; this.lastT = this.ctx.currentTime; this.lastN = n; return n; }
  env(t, v, a, d) { const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return g; }
  tone(type, f0, f1, dur, vol, { p, when = 0, a = .005, lp } = {}) { if (!this.ctx) return; const t = this.ctx.currentTime + when, o = this.ctx.createOscillator(), g = this.env(t, vol, a, dur); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); let n = o; if (lp) { const b = this.ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = lp; b.Q.value = 1.4; o.connect(b); n = b; } n.connect(g); g.connect(this.at(p)); o.start(t); o.stop(t + dur + a + .05); }
  hiss(f0, f1, dur, vol, { p, when = 0, type = 'lowpass', q = .7 } = {}) { if (!this.ctx) return; const t = this.ctx.currentTime + when, s = this.ctx.createBufferSource(), b = this.ctx.createBiquadFilter(), g = this.env(t, vol, .003, dur); s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur); s.connect(b); b.connect(g); g.connect(this.at(p)); s.start(t, Math.random() * .5); s.stop(t + dur + .1); }
  shot() { this.hiss(5200, 260, .42, .62); this.tone('sine', 170, 38, .26, .62); this.hiss(2400, 1400, .7, .09, { when: .1 }); }
  rat() { this.hiss(4200, 420, .085, .3); this.tone('square', 165, 62, .06, .17); }
  cannon() { this.hiss(3000, 160, .5, .6); this.tone('sine', 120, 34, .34, .7); }
  boom(p, k = 1) { this.hiss(1900, 90, .75 * k, 2.6 * k, { p }); this.tone('sine', 105, 30, .5 * k, 2 * k, { p }); }
  tink(p) { this.tone('triangle', 1900 + Math.random() * 900, 1300, .045, .5, { p }); }
  steam() { this.hiss(6500, 3800, .9, .2, { type: 'highpass' }); this.tone('square', 660, 330, .18, .1); }
  zip(p) { this.hiss(2600, 700, .16, .5, { p, type: 'bandpass' }); }
  whoosh(p) { this.hiss(420, 1500, 1.1, 1.3, { p, type: 'bandpass' }); }
  chop(p) { this.hiss(420, 160, .07, .9, { p }); }
  hurt() { this.hiss(700, 90, .3, .5); this.tone('sine', 88, 38, .24, .5); }
  empty() { this.tone('square', 900, 500, .03, .16); }
  open() { this.tone('square', 520, 300, .035, .18); this.hiss(3000, 1800, .05, .16); }
  close() { this.tone('square', 300, 620, .04, .2); this.hiss(4200, 2200, .06, .22, { when: .02 }); }
  quack(p) { for (let i = 0; i < 3; i++) this.tone('sawtooth', 460 + Math.random() * 60, 300, .11, 1.7, { p, when: i * .17, lp: 1100 }); }
  puff(p) { this.hiss(1800, 500, .25, .7, { p }); this.tone('triangle', 900, 180, .45, .7, { p, when: .04 }); }
  fling(p) { this.hiss(700, 2600, .16, .4, { p, type: 'bandpass' }); this.tone('triangle', 190, 560, .16, .4, { p }); }
  smash(p) { this.hiss(5000, 2600, .16, 1.7, { p, type: 'highpass' }); for (let i = 0; i < 6; i++) this.tone('triangle', 1700 + Math.random() * 2200, 1200, .05, .5, { p, when: .02 + i * .028 }); }
  thud(p) { this.tone('sine', 130, 55, .14, .9, { p }); this.hiss(900, 300, .14, .5, { p }); }
  streak() { this.tune([784, 988, 1175, 1568], .07, .16); }
  gold(p) { for (let i = 0; i < 6; i++) this.tone('sine', 1568 + i * 262, 1568 + i * 262, .12, .3, { p, when: i * .05 }); }
  boing(p) { this.tone('sine', 220, 520, .14, .5, { p }); }
  pling() { this.tone('square', 1320, 1320, .05, .1); this.tone('square', 1760, 1760, .09, .1, { when: .05 }); }
  laugh(p) { [0, .15, .3, .45, .62, .8, 1.0].forEach((w, i) => { const f = [430, 400, 430, 390, 420, 380, 340][i]; this.tone('sawtooth', f, f * .72, .1, 2.2, { p, when: w, lp: 950 }); this.hiss(1500, 900, .05, .16, { p, when: w }); }); }
  tune(n, gap = .13, vol = .2) { n.forEach((f, i) => f && this.tone('square', f, f, gap * .9, vol, { when: i * gap })); }
  good() { this.tune([523, 659, 784, 659, 880, 1047], .11); }
  perfect() { this.tune([659, 784, 988, 784, 988, 1175, 1319, 0, 1319], .1); }
  begin() { this.tune([392, 494, 587, 0, 784], .13); }
  over() { this.tune([494, 466, 392, 0, 330, 262], .2); }
  cheer(p) { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone('sawtooth', f, f * 1.12, .1, 1.1, { p, when: i * .13, lp: 1300 })); for (let i = 0; i < 9; i++) this.hiss(2600, 1300, .03, .8, { p, when: .05 + i * .1, type: 'bandpass' }); }
  /** A small tune that writes itself: four chords, a soft bass and a wandering melody. */
  play(fast) {
    if (!this.ctx || !this.tuneOn || !this.vol || this.ctx.state !== 'running') { this.next = 0; return; } const now = this.ctx.currentTime, gap = fast ? .2 : .27; if (this.next < now) this.next = now + .08;
    while (this.next < now + .25) { const s = this.step++, bar = Math.floor(s / 16) % 4, root = [130.8, 110, 87.3, 98][bar], scale = [0, 2, 4, 7, 9, 12, 14, 16, 19], when = this.next - now; if (s % 4 === 0) this.tone('triangle', root * (s % 8 ? 1.5 : 1), root * (s % 8 ? 1.5 : 1), gap * 1.6, .1, { when }); if (fast && s % 4 === 2) this.hiss(7000, 5000, .03, .03, { when, type: 'highpass' });
      if (s % 2 === 0 ? Math.random() < .72 : Math.random() < .22) { this.note = Math.max(0, Math.min(8, this.note + Math.round((Math.random() - .5) * 4))); const f = 261.6 * 2 ** (scale[this.note] / 12); this.tone('square', f, f, gap * .8, .026, { when, a: .01 }); } this.next += gap; }
  }
  bird() { const w = Math.random() * .2, p = { x: (Math.random() - .5) * 30, y: 6, z: (Math.random() - .5) * 30 }; for (let i = 0; i < 3; i++) this.tone('sine', 2300 + Math.random() * 700, 3100, .06, .07, { p, when: w + i * .12 }); }
}

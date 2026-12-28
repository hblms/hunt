// Every sound here is made on the spot; there are no recordings.
export class Sound {
  constructor() { this.ctx = null; this.vol = .8; }
  volume(v) { this.vol = v; if (this.main) this.main.gain.value = v; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.ctx = new A(); this.out = c.createDynamicsCompressor(); this.out.connect(c.destination); this.main = c.createGain(); this.main.gain.value = this.vol; this.main.connect(this.out);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  listen(p, f) { const l = this.ctx?.listener; if (!l) return; if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, 0, 1, 0); } }
  at(p) { if (!p) return this.main; const n = this.ctx.createPanner(); n.panningModel = 'HRTF'; n.refDistance = 6; n.rolloffFactor = .7; if (n.positionX) { n.positionX.value = p.x; n.positionY.value = p.y; n.positionZ.value = p.z; } else n.setPosition(p.x, p.y, p.z); n.connect(this.main); return n; }
  env(t, v, a, d) { const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return g; }
  tone(type, f0, f1, dur, vol, { p, when = 0, a = .005, lp } = {}) { if (!this.ctx) return; const t = this.ctx.currentTime + when, o = this.ctx.createOscillator(), g = this.env(t, vol, a, dur); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); let n = o; if (lp) { const b = this.ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = lp; b.Q.value = 1.4; o.connect(b); n = b; } n.connect(g); g.connect(this.at(p)); o.start(t); o.stop(t + dur + a + .05); }
  hiss(f0, f1, dur, vol, { p, when = 0, type = 'lowpass', q = .7 } = {}) { if (!this.ctx) return; const t = this.ctx.currentTime + when, s = this.ctx.createBufferSource(), b = this.ctx.createBiquadFilter(), g = this.env(t, vol, .003, dur); s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur); s.connect(b); b.connect(g); g.connect(this.at(p)); s.start(t, Math.random() * .5); s.stop(t + dur + .1); }
  shot() { this.hiss(5200, 260, .42, .9); this.tone('sine', 170, 38, .26, .9); this.hiss(2400, 1400, .7, .09, { when: .1 }); }
  empty() { this.tone('square', 900, 500, .03, .16); }
  open() { this.tone('square', 520, 300, .035, .18); this.hiss(3000, 1800, .05, .16); }
  close() { this.tone('square', 300, 620, .04, .2); this.hiss(4200, 2200, .06, .22, { when: .02 }); }
  quack(p) { for (let i = 0; i < 3; i++) this.tone('sawtooth', 460 + Math.random() * 60, 300, .11, .5, { p, when: i * .17, lp: 1100 }); }
  puff(p) { this.hiss(1800, 500, .25, .5, { p }); this.tone('triangle', 900, 180, .45, .35, { p, when: .04 }); }
  fling(p) { this.hiss(700, 2600, .16, .4, { p, type: 'bandpass' }); this.tone('triangle', 190, 560, .16, .4, { p }); }
  smash(p) { this.hiss(5000, 2600, .16, .8, { p, type: 'highpass' }); for (let i = 0; i < 6; i++) this.tone('triangle', 1700 + Math.random() * 2200, 1200, .05, .22, { p, when: .02 + i * .028 }); }
  thud(p) { this.tone('sine', 130, 55, .14, .9, { p }); this.hiss(900, 300, .14, .5, { p }); }
  streak() { this.tune([784, 988, 1175, 1568], .07, .16); }
  gold(p) { for (let i = 0; i < 6; i++) this.tone('sine', 1568 + i * 262, 1568 + i * 262, .12, .3, { p, when: i * .05 }); }
  boing(p) { this.tone('sine', 220, 520, .14, .5, { p }); }
  pling() { this.tone('square', 1320, 1320, .05, .1); this.tone('square', 1760, 1760, .09, .1, { when: .05 }); }
  laugh(p) { [0, .15, .3, .45, .62, .8, 1.0].forEach((w, i) => { const f = [430, 400, 430, 390, 420, 380, 340][i]; this.tone('sawtooth', f, f * .72, .1, .75, { p, when: w, lp: 950 }); this.hiss(1500, 900, .05, .16, { p, when: w }); }); }
  tune(n, gap = .13, vol = .14) { n.forEach((f, i) => f && this.tone('square', f, f, gap * .9, vol, { when: i * gap })); }
  good() { this.tune([523, 659, 784, 659, 880, 1047], .11); }
  perfect() { this.tune([659, 784, 988, 784, 988, 1175, 1319, 0, 1319], .1); }
  begin() { this.tune([392, 494, 587, 0, 784], .13); }
  over() { this.tune([494, 466, 392, 0, 330, 262], .2); }
  bird() { const w = Math.random() * .2, p = { x: (Math.random() - .5) * 30, y: 6, z: (Math.random() - .5) * 30 }; for (let i = 0; i < 3; i++) this.tone('sine', 2300 + Math.random() * 700, 3100, .06, .07, { p, when: w + i * .12 }); }
}

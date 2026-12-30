import * as THREE from 'three';
import { Pix } from './pixel.js';

const N = 420;
export class Fx {
  constructor(scene) {
    this.scene = scene; this.floor = .06; this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ fog: false }), N); this.m.frustumCulled = false; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(this.m);
    this.P = Array.from({ length: N }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), s: 0, g: 0 })); this.n = 0; this.o = new THREE.Object3D(); this.c = new THREE.Color(); this.zero = new THREE.Matrix4().makeScale(0, 0, 0); this.pop = []; this.pool = { ltr: [], rtl: [], ltrR: [], rtlR: [] }; for (const [k, w, n] of [['ltr', 150, 6], ['rtl', 330, 2]]) for (let i = 0; i < n * 2; i++) { const m = new Pix(w, 34, .034, { k: i < n ? 1 : 3 }); m.mesh.visible = false; m.mesh.renderOrder = 5; scene.add(m.mesh); this.pool[i < n ? k : k + 'R'].push(m); }
    for (let i = 0; i < N; i++) { this.m.setMatrixAt(i, this.zero); this.m.setColorAt(i, this.c.set('#fff')); }
  }
  add(p, v, s, col, life, g = 5) { if (this.soft) return this.soft.wisp(p, v, s, col, life); const i = this.n = (this.n + 1) % N, q = this.P[i]; q.p.copy(p); q.v.copy(v); q.s = s; q.life = q.max = life; q.g = g; q.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); this.m.setColorAt(i, this.c.set(col).multiplyScalar(.8 + Math.random() * .2)); this.m.instanceColor.needsUpdate = true; }
  burst(p, cols, n, speed, { g = 5, size = .13, life = 1 } = {}) { if (this.soft) return n >= 80 ? this.soft.confetti(p, cols) : this.soft.chips(p, cols, n); if (this.real) { if (n >= 80) { this.real.flares(); return; } this.real.chunk(p, 6, 3, .05); this.real.spark(p, 3, .4); return; } const v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.randomDirection().multiplyScalar(speed * (.3 + Math.random() * .8)); v.y += speed * .25; this.add(p, v, size * (.4 + Math.random() * .8), cols[i % cols.length], life * (.6 + Math.random() * .7), g); } }
  text(p, t, col = '#ffe14a', size = 1, dir = 'ltr') {
    const fine = this.real || this.soft, x = this.pool[fine ? dir + 'R' : dir], m = x.shift(); x.push(m); const old = this.pop.findIndex((q) => q.m === m.mesh); if (old >= 0) this.pop.splice(old, 1); m.mesh.renderOrder = fine ? 9 : 0; m.mesh.material.depthTest = !fine; m.draw((q) => q.text(t, q.w / 2, 17, 25, col, { dir, outline: '#16161c' }));
    m.mesh.visible = true; m.mesh.position.copy(p); m.mesh.scale.setScalar(size); this.pop.push({ m: m.mesh, t: 0 });
  }
  /** No words in the air: a sign has to be read. */
  hush() { for (const q of this.pop) q.m.visible = false; this.pop = []; }
  update(dt, eye) {
    this.soft?.update(dt, eye); for (let i = 0; i < N; i++) { const q = this.P[i]; if (q.life <= 0) continue; q.life -= dt; if (q.life <= 0) { this.m.setMatrixAt(i, this.zero); continue; } q.v.y -= q.g * dt; q.v.multiplyScalar(1 - dt * .9); q.p.addScaledVector(q.v, dt); if (q.p.y < this.floor) { q.p.y = this.floor; q.v.set(q.v.x * .4, 0, q.v.z * .4); } this.o.position.copy(q.p); this.o.rotation.set(q.r.x + q.life * 5, q.r.y + q.life * 3, q.r.z); this.o.scale.setScalar(q.s * Math.min(1, q.life / q.max * 2.5)); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); }
    this.m.instanceMatrix.needsUpdate = true;
    for (let i = this.pop.length - 1; i >= 0; i--) { const q = this.pop[i]; q.t += dt; q.m.position.y += dt * .9; q.m.lookAt(eye); if (q.t > 1.15) { q.m.visible = false; this.pop.splice(i, 1); } }
  }
}

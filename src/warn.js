// Who has just hit the bunker: a small red arrow over the machine that fired, or at the edge of the picture when it is out of sight.
// It belongs to that machine: it moves with it, and is gone in the moment it is destroyed.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), LIFE = 1.5;
export class Warn {
  constructor(scene) {
    const tri = (k, z) => { const s = new THREE.Shape(); s.moveTo(0, -.62 * k); s.lineTo(.56 * k, .42 * k); s.lineTo(0, .2 * k); s.lineTo(-.56 * k, .42 * k); const g = new THREE.ShapeGeometry(s); g.translate(0, 0, z); return g; }, mat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide }), back = tri(1.4, 0), front = tri(1, .01);
    this.all = [0, 1, 2].map(() => { const m = new THREE.Group(), a = new THREE.Mesh(back, mat('#1a0705')), b = new THREE.Mesh(front, mat('#ff3a24')); a.renderOrder = 31; b.renderOrder = 32; m.add(a, b); m.visible = false; scene.add(m); return { m, t: 0, p: V(), parts: [a, b] }; }); this.l = V(); this.q = new THREE.Quaternion(); this.z = new THREE.Vector3(0, 0, 1);
  }
  /** Another shot from the same machine keeps its arrow alive instead of lighting another. */
  hit(f) { const q = this.all.find((x) => x.t > 0 && x.f === f) || this.all.reduce((a, b) => (b.t < a.t ? b : a)); q.f = f; q.t = LIFE; }
  clear() { for (const q of this.all) { q.t = 0; q.f = null; q.m.visible = false; } }
  /** face: how the head is turned. h, v: how far the picture reaches to the side and up, as tangents. */
  update(dt, foes, eye, face, h, v) {
    for (const q of this.all) {
      if (q.t <= 0) continue; q.t -= dt; if (q.t <= 0 || !foes.includes(q.f)) { q.t = 0; q.f = null; q.m.visible = false; continue; } q.p.copy(q.f.c || q.f.p); const l = this.l.copy(q.p).sub(eye), far = Math.min(9, l.length()); l.applyQuaternion(this.q.copy(face).invert()); const d = Math.max(.05, Math.abs(l.z)), X = h * .84, Y = v * .72; let x = l.x / d, y = l.y / d, turn = 0; const out = l.z > 0 || Math.abs(x) > X || Math.abs(y) > Y;
      if (out) { if (l.z > 0) x = Math.sign(x || 1) * X * 2; turn = Math.atan2(x, -y); const k = Math.min(1, X / Math.max(1e-3, Math.abs(x)), Y / Math.max(1e-3, Math.abs(y))); x *= k; y *= k; } else y += v * (.1 + Math.abs(Math.sin(q.t * 7)) * .03);
      q.m.position.set(x, y, -1).multiplyScalar(far).applyQuaternion(face).add(eye); q.m.quaternion.copy(face).multiply(this.q.setFromAxisAngle(this.z, turn)); q.m.scale.setScalar(v * far * (out ? .1 : .065)); q.out = out; q.m.visible = true; for (const p of q.parts) p.material.opacity = Math.min(1, q.t * 2.5) * .92;
    }
  }
}

import * as THREE from 'three';
/** Many plants all around the player, cut like a cake, so what is behind the back is not drawn. sway: how far the wind may carry a leaf. */
export function sectors(I, parts = 8, sway = .6) {
  const m = new THREE.Matrix4(), L = Array.from({ length: parts }, () => []), out = []; for (let i = 0; i < I.count; i++) { I.getMatrixAt(i, m); const a = Math.atan2(m.elements[12], -m.elements[14]) / 6.28319 + .5; L[Math.min(parts - 1, a * parts | 0)].push(i); }
  L.forEach((ids, at) => { if (!ids.length) return; const n = new THREE.InstancedMesh(I.geometry, I.material, ids.length); if (I.instanceColor) n.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(ids.length * 3), 3); ids.forEach((k, i) => { n.instanceMatrix.array.set(I.instanceMatrix.array.subarray(k * 16, k * 16 + 16), i * 16); if (I.instanceColor) n.instanceColor.array.set(I.instanceColor.array.subarray(k * 3, k * 3 + 3), i * 3); }); n.castShadow = I.castShadow; n.receiveShadow = I.receiveShadow; n.customDepthMaterial = I.customDepthMaterial; n.full = ids.length; n.computeBoundingSphere(); n.boundingSphere.radius += sway; n.middle = ((at + .5) / parts - .5) * 6.28319; n.half = 3.14159 / parts; out.push(n); });
  I.dispose(); return out;
}
/** Low plants that throw no shadow are chosen by the direction of the view alone, which is much tighter than what three.js does. */
const low = []; export const plants = (I) => { const L = sectors(I); for (const m of L) { m.frustumCulled = false; low.push(m); } return L; };
const F = new THREE.Vector3();
export function look(cam) {
  const e = cam.matrixWorld.elements, P = cam.projectionMatrix.elements; F.set(-e[8], -e[9], -e[10]); const flat = Math.hypot(F.x, F.z), all = flat < .75 || Math.hypot(e[12], e[14]) > 1.2, a = Math.atan2(F.x, -F.z), half = Math.atan((1 + Math.abs(P[8])) / P[0] / Math.max(.3, flat - .3)) + .12;
  for (const m of low) { if (all) { m.visible = true; continue; } let d = Math.abs(m.middle - a) % 6.28319; if (d > 3.14159) d = 6.28319 - d; m.visible = d < half + m.half; }
}
/** Everything visible for one picture; what comes back puts it as it was. */
export const showAll = () => { const was = low.map((m) => m.visible); for (const m of low) m.visible = true; return () => low.forEach((m, i) => { m.visible = was[i]; }); };

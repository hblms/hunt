import * as THREE from 'three';

// Light, sky and "film" that everything on the beach shares.
const c = () => ({ value: new THREE.Color(0) }), v = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
export const SPAN = 190, TOP = 75, U = { uT: { value: 0 }, uSkyA: { value: null }, uSkyB: { value: null }, uMix: { value: 0 }, uSun: v(0, 1, 0), uSunC: c(), uSunL: c(), uAmb: c(), uDay: c(), uLamp: c(), uFl: c(), uLampP: v(-1.7, 2.1, .3), uDeep: c(), uShal: c(), uFoam: c(), uN: { value: null }, uW: { value: null }, uLace: { value: null }, uFire: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) } };
/** Turns real amounts of light into what a camera would show. The photographed skies were developed the same way. */
export const FILM = 'vec3 film(vec3 q){ q/=.6; q=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*q; q=(q*(q+.0245786)-.000090537)/(q*(.983729*q+.432951)+.238081); q=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*q; return clamp(q,0.,1.); }\n';
export const film = (r, g, b) => { r /= .6; g /= .6; b /= .6; const f = (x) => (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .432951) + .238081), a = f(.59719 * r + .35458 * g + .04823 * b), d = f(.076 * r + .90834 * g + .01566 * b), e = f(.0284 * r + .13383 * g + .83777 * b); return [1.60475 * a - .53108 * d - .07367 * e, -.10208 * a + 1.10813 * d - .00605 * e, -.00327 * a - .07276 * d + 1.07602 * e].map((x) => Math.min(1, Math.max(0, x))); };
export const TOS = 'vec3 toS(vec3 q){ return mix(pow(q,vec3(.41666))*1.055-.055,q*12.92,vec3(lessThanEqual(q,vec3(.0031308)))); }\n';
/** The photographed sky in any direction, already as it is shown; lod blurs it. */
export const SKY = `uniform sampler2D uSkyA,uSkyB; uniform float uMix; vec3 sky(vec3 d,float lod){ vec2 q=clamp(vec2(atan(d.x,-d.z)*${(180 / Math.PI / SPAN).toFixed(5)}+.5,1.-asin(clamp(d.y,0.,1.))*${(180 / Math.PI / TOP).toFixed(5)}),.004,.996); vec3 a=textureLod(uSkyA,q,lod).rgb; return uMix>0.?mix(a,textureLod(uSkyB,q,lod).rgb,uMix):a; }\n`;
const TURN = 'attribute vec4 spin; uniform float uT; vec3 turn(vec3 v, bool pt){ if(spin.x<.5) return v; float a; if(spin.x<1.5) a=(modelMatrix[3].z+modelMatrix[3].x*.3)*2.7; else a=uT*(spin.x<2.5?31.:spin.x<3.5?37.:23.); float c=cos(a),s=sin(a); vec3 o=pt?vec3(0.,spin.z,spin.w):vec3(0.); if(spin.x>3.5){ o=pt?vec3(0.,0.,spin.w):vec3(0.); v-=o; return vec3(v.x*c+v.z*s,v.y,-v.x*s+v.z*c)+o; } v-=o; if(spin.x>1.5&&spin.x<2.5) return vec3(v.x*c-v.y*s,v.x*s+v.y*c,v.z)+o; return vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c)+o; }\n';
const turned = (s) => TURN + s.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal=turn(objectNormal,false);').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed=turn(transformed,true);');
// in the bunker: light comes from the opening and from the lamp, and a shot lights everything up for a moment
const ROOM = `uniform vec3 uDay,uLamp,uFl,uLampP; vec3 room(vec3 p, vec3 n){ vec3 to=vec3(clamp(p.x,-2.4,2.4),2.05,-1.95)-p; float d=dot(to,to), k=max(0.,dot(n,to)/sqrt(d+.02)*.6+.4); vec3 q=uLampP-p; float e=dot(q,q), j=max(0.,dot(n,q)/sqrt(e+.02)*.7+.3); return uDay*(.09+1.25*k*sqrt(k)/(1.+d*.42))+uFl*k/(1.+d)+uLamp*(.05+j/(.35+e)); }\n`;
/** Gives a material the shared film, and what else it needs: turn (wheels, rotors), inside (bunker light by place), baked (bunker light by corner), extra (own code). */
export function real(m, o = {}) {
  m.customProgramCacheKey = () => ['real', !!o.turn, !!o.inside, !!o.baked, o.key || ''].join();
  m.onBeforeCompile = (h) => {
    Object.assign(h.uniforms, U, o.uniforms || {}); let a = h.vertexShader, b = h.fragmentShader; const std = b.includes('metalnessFactor') || b.includes('metalnessmap_fragment');
    a = 'varying vec3 vWp;\n' + (o.baked ? 'attribute vec2 lit; varying vec2 vLit;\n' : '') + a.replace('#include <project_vertex>', `#include <project_vertex>\n { vec4 wq=vec4(transformed,1.);\n #ifdef USE_INSTANCING\n wq=instanceMatrix*wq;\n #endif\n vWp=(modelMatrix*wq).xyz; }${o.baked ? ' vLit=lit;' : ''}`); if (o.turn) a = turned(a); else if (o.turn !== false) a = 'uniform float uT;\n' + a;
    b = 'varying vec3 vWp;\n' + FILM + b.replace('#include <tonemapping_fragment>', `gl_FragColor.rgb=film(gl_FragColor.rgb);`); if (std) b = b.replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', ''));
    if (o.inside) b = ROOM + b.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n { float inn=smoothstep(-2.25,-1.5,vWp.z); vec3 li=room(vWp,inverseTransformDirection(normal,viewMatrix)); reflectedLight.directDiffuse*=1.-inn; reflectedLight.directSpecular*=1.-inn; reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,li*diffuseColor.rgb*${std ? '(1.-metalnessFactor)*' : ''}.31831,inn); ${std ? 'float lv=dot(li,vec3(.333)); reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,reflectedLight.indirectSpecular*.16+li*.22*material.specularColor*(1.-roughnessFactor*.6),inn);' : ''} }`);
    if (o.baked) b = 'varying vec2 vLit; uniform vec3 uDay,uLamp,uFl;\n' + b.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse=diffuseColor.rgb*.31831*((uDay+uFl)*vLit.x+uLamp*vLit.y);');
    h.vertexShader = a; h.fragmentShader = b; o.extra?.(h);
  }; return m;
}
/** Shadows of things that turn. */
export const turning = () => { const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = (h) => { h.uniforms.uT = U.uT; h.vertexShader = turned('#define USE_TURN\n' + h.vertexShader).replace('#include <begin_vertex>', '#include <begin_vertex>'); }; m.customProgramCacheKey = () => 'turnshade'; return m; };

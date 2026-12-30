// Late sun in the room: one tall window, a plant in front of it, and whatever the arm gets in the way of.
import * as THREE from '../vendor/three.module.min.js'
import { material, nextPart } from './paint.js'
export const hex = c => ({ value: new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace) }), v = value => ({ value })
export const light = { bones: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, -9, 0, .01)) }, crate: { value: new THREE.Vector4(-2.5, -.95, .36, 1) } }

export const ROOM = `
  uniform vec4 bones[5], crate;
  float limbShade(vec3 w, vec4 a, vec4 b) { vec3 e = b.xyz - a.xyz, r = w - a.xyz; float B = dot(sun, e), C = dot(e, e), D = dot(sun, r), E = dot(e, r), k = max(C - B * B, 1e-4);
    float s = max((B * E - C * D) / k, 0.), t = clamp((B * s + E) / C, 0., 1.); vec3 q = a.xyz + e * t; s = dot(q - w, sun); float d = length(w + sun * s - q), rad = mix(a.w, b.w, t); return smoothstep(rad * 1.03 + .012 * s, rad * .95 - .012 * s, d) * smoothstep(.01, .05, s); }
  float slab(vec3 w, vec3 c, vec3 h, float turn) { float k = cos(turn), s = sin(turn); mat2 m = mat2(k, s, -s, k); vec3 o = w - c, d = sun; o.xz = m * o.xz; d.xz = m * d.xz; vec3 i = 1. / d, n = i * o, q = abs(i) * h, a = -n - q, b = -n + q; float t0 = max(max(a.x, a.y), a.z), t1 = min(min(b.x, b.y), b.z); return step(t0, t1) * step(.02, t1) * step(-.001, t0); }
  // How much of the sun reaches w: panes, leaves, the arm, the computer.
  float sunlit(vec3 w) {
    vec2 q = (w - sun * (w.z / sun.z)).xy; float W = PI * 2. / 30.; q.x += .10 * sin(time * W); q += (vnoise(q * 9.) - .5) * .02;
    vec2 a = vec2(-4.7, -1.35), b = vec2(1.55, 5.3), e = vec2(.022) + abs(w.z) * .006; vec2 i = smoothstep(a - e, a + e, q) * smoothstep(b + e, b - e, q); float s = i.x * i.y;
    s *= smoothstep(.055 - e.x, .055 + e.x, abs(q.x + 1.60)) * smoothstep(.055 - e.x, .055 + e.x, abs(q.y - 2.12)) * smoothstep(.03 - e.x, .03 + e.x, abs(q.x - .02)) * smoothstep(.03 - e.x, .03 + e.x, abs(q.x + 3.2));
    // Leaves: long, hanging, never still.
    float leaf = 0.; for (int k = 0; k < 9; k++) { float f = float(k), h = hash1(vec2(f, 3.)); vec2 o = vec2(-3.7 + f * .62 + h * .3, 5.1 - h * 1.1); float lean = (h - .5) * 1.5 + .10 * sin(time * W * (2. + floor(h * 3.)) + f) + wind * .35 * (.5 + h); vec2 p = q - o; float cs = cos(lean), sn = sin(lean); p = mat2(cs, sn, -sn, cs) * p; float L = 1.2 + h * 1.0, y = clamp(-p.y / L, 0., 1.); leaf = max(leaf, smoothstep(e.x, -e.x, abs(p.x) - .17 * sin(pow(y, .75) * PI) * (1. - .12 * step(.5, fract(y * 7.)))) * step(p.y, 0.) * step(-L, p.y)); }
    s *= 1. - leaf * .92; for (int k = 0; k < 4; k++) s *= 1. - limbShade(w, bones[k], bones[k + 1]);
    return s; }
  float crateShade(vec3 w) { return max(slab(w, vec3(crate.x, 1.35, crate.y), vec3(.80, .70, .62), crate.z), slab(w, vec3(crate.x, .30, crate.y), vec3(.92, .29, .74), crate.z)); }
  vec3 dusk(vec3 c, float s) { return mix(c * vec3(.52, .55, .63) + vec3(.004, .012, .020), c * vec3(1.10, 1.02, .88), s); }
`
// Solid colour that knows where the sun falls.
export function matte(color, { side, shade = .62, spec = 0, line = 1, scale = 1, self = 1, grain = 1.7, extra = '', head = '', uniforms = {} } = {}) {
  return material(ROOM + head + `
    uniform vec3 color; uniform float shade, spec, line, part, scale, self, tooth;
    void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec2 q = (abs(n.y) > .7 ? vO.xz : vec2(vO.x + vO.z, vO.y)) * scale; vec3 c = color * vTint; float glow = 0.;
      float l = dot(n, sun) + (vnoise(q * 5.) - .5) * .08, s = smoothstep(.05, .11, l); if (s > 0.) s *= sunlit(vW) * (self > .5 ? 1. - crateShade(vW) : 1.);
      ${extra}
      c = dusk(c * mix(shade, 1., smoothstep(-.42, -.36, l)), s); c += spec * smoothstep(.955, .97, dot(reflect(-normalize(vV), n), sun)) * s; c += vec3(.05, .07, .08) * smoothstep(.70, .80, 1. - max(dot(n, normalize(vV)), 0.)); c += glow * vec3(1., .33, .08);
      paper(pigment(c, q * tooth), vVN, part, line); }`, { ...light, color: hex(color), shade: v(shade), spec: v(spec), line: v(line), part: v(nextPart()), scale: v(scale), self: v(self), tooth: v(grain), ...uniforms }, { side })
}
// Normals that stay sharp across an edge and smooth around a curve, so the pen draws one line and not two.
export function crisp(g, degrees = 40) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = p.count, faces = [], map = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), key = i => `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); const f = b.clone().cross(c); f.area = f.length(); if (f.area > 0) f.multiplyScalar(1 / f.area); faces.push(f); for (let k = 0; k < 3; k++) { const h = key(i + k); map.has(h) ? map.get(h).push(f) : map.set(h, [f]) } }
  const out = new Float32Array(n * 3), limit = Math.cos(degrees * Math.PI / 180); for (let i = 0; i < n; i++) { const f = faces[Math.floor(i / 3)]; a.set(0, 0, 0); for (const o of map.get(key(i))) if (o.dot(f) > limit) a.addScaledVector(o, o.area); a.normalize(); out.set([a.x, a.y, a.z], i * 3) }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g
}
// A box with its edges broken, as moulded plastic has.
export function block(w, h, d, r = .06, b = .008) { b = Math.min(b, .010); const x = w / 2 - b, y = h / 2 - b, s = new THREE.Shape(); r = Math.max(.002, r - b); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5)
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, d - b * 2), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 8 }); g.translate(0, 0, -d / 2 + b); return crisp(g) }

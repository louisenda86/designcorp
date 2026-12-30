// Scene II, Terminal Approach. A lifting body, very low, very late. The water does the moving. Wake, run, settle.
import * as THREE from '../vendor/three.module.min.js'
import { material, nextPart, canvasTexture, glints, random, shared, COMMON } from './paint.js'
import { crisp, v } from './room.js'
import { type } from './kit.js'
import { word } from './sigil.js'
import { HULL } from './sheets/hull.glsl.js'

const flow = { d: v(0), run: v(0), craft: v(new THREE.Vector4(0, 1, 0, 0)), splash: v(new THREE.Vector4(0, 0, 9, 0)) }
// Everything that rushes past wraps after a whole number of cells, so the thirtieth second meets the first.
const SKY = `
  uniform float d, run; uniform vec4 craft, splash;
  float hashw(vec2 i, float per) { return hash1(vec2(mod(i.x, per), i.y) + 17.); }
  float wn(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hashw(i, per), hashw(i + vec2(1, 0), per), f.x), mix(hashw(i + vec2(0, 1), per), hashw(i + vec2(1, 1), per), f.x), f.y); }
  // The far shore as the shutter keeps it: one band of light, a red one above.
  vec3 shore(vec3 r) {
    float e = r.y / max(length(r.xz), .001), x = r.x / max(abs(r.z), .05); x = clamp(x, -3., 3.);
    float a = wn(vec2(x * 1.4 - d * .5, e * 46. + 3.), 15.), b = wn(vec2(x * 3.1 - d, e * 150.), 30.), c = wn(vec2(x * .9 - d * .5, 5.), 15.);
    float bow = x * x * .035, mid = .020 - bow + (a - .5) * .012, wide = .040 + .016 * c + .010 * run; float band = exp(-pow(abs(e - mid) / wide, 2.7)); band *= .50 + .75 * smoothstep(.12, .85, c) ; band *= .80 + .32 * a + .14 * b;
    vec3 teal = vec3(.30, .63, .61), pale = vec3(.78, .93, .90), ember = vec3(.72, .55, .50); vec3 col = vec3(.014, .020, .023) + vec3(.012, .040, .048) * exp(-abs(e) * 7.);
    float core = exp(-pow((e - mid) / (wide * .52), 2.)); col = mix(col, mix(teal, pale, core * (.22 + .30 * run) * smoothstep(.2, .9, c + .2 * b)), clamp(band, 0., 1.));
    col = mix(col, ember, exp(-pow((x + .24) / .13, 2.) - pow((e - mid) / .022, 2.)) * .42);
    float up = .118 - bow * 1.4 + (a - .5) * .016; col += vec3(.80, .20, .10) * exp(-pow((e - up) / .0085, 2.)) * smoothstep(-.5, .25, x + (c - .5)) * (.36 + .34 * run) * (.6 + .7 * b); col += vec3(.20, .05, .04) * exp(-pow((e - up) / .035, 2.)) * (.4 + .6 * run);
    return col; }
`
const LENGTH = 4.3
export function hullGeometry() { // stations: x, half width, top, bottom, how square
  const S = [[0, .02, .02, -.02, 2], [.05, .10, .07, -.05, 2], [.16, .19, .15, -.085, 2.1], [.34, .28, .25, -.11, 2.2], [.56, .36, .37, -.125, 2.3], [.76, .43, .50, -.135, 2.4], [.98, .50, .58, -.14, 2.5], [1.3, .58, .61, -.145, 2.6], [1.8, .70, .62, -.15, 2.7], [2.4, .84, .62, -.15, 2.8], [3.0, .97, .60, -.14, 2.9], [3.5, 1.05, .55, -.11, 3], [3.86, 1.07, .48, -.05, 3], [4.05, 1.03, .42, .02, 3]], N = 36, ring = ([x, w, t, b, k]) => Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), up = s > 0; return [x, up ? t * Math.abs(s) ** (2 / k * .92) : b * Math.abs(s) ** .5, w * Math.sign(c) * Math.abs(c) ** (up ? 1.12 : .7)] })
  const R = S.map(ring), p = [], q = (a, b, c, d) => p.push(...a, ...c, ...b, ...a, ...d, ...c); for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < N; j++) { const k = (j + 1) % N; q(R[i][j], R[i][k], R[i + 1][k], R[i + 1][j]) } const end = R.at(-1), mid = [4.05, .2, 0]; for (let j = 0; j < N; j++) p.push(...end[j], ...mid, ...end[(j + 1) % N])
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return crisp(g, 38) }
export function finGeometry(pts, thick) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: .012, bevelThickness: .02, bevelSegments: 1 }); g.translate(0, 0, -thick / 2); return crisp(g, 30) }

export function build() {
  const scene = new THREE.Scene(), sparks = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 16 / 9, .5, 90), rnd = random(5)
  const add = (g, m, p = scene, x = 0, y = 0, z = 0) => { const s = new THREE.Mesh(g, m); s.position.set(x, y, z); s.frustumCulled = false; p.add(s); return s }
  const dome = add(new THREE.SphereGeometry(70, 48, 32), material(SKY + 'uniform vec3 eye; void main() { vec3 r = normalize(vW - cameraPosition); paper(shore(r) + (vnoise(vec2(vW.x * .3, vW.y * 9.)) - .5) * .008, vec3(0., 0., 1.), .5, 0.); }', { ...flow }, { side: THREE.BackSide }), scene, 0, 0, 0)
  // Water: long cells, a mirror that shivers, and the craft hanging in it upside down.
  add(new THREE.CircleGeometry(80, 64).rotateX(-Math.PI / 2), material(SKY + HULL.split('float streak')[0] + `
    void main() { vec2 w = vW.xz; float far = length(vW - cameraPosition), calm = exp(-max(far - 6., 0.) * .05);
      float a = wn(vec2(w.x * .55 - d * 2., w.y * 2.6), 60.), b = wn(vec2(w.x * 1.6 - d * 5., w.y * 6.5 + 4.), 150.), c = wn(vec2(w.x * 3.6 - d * 9., w.y * 15.), 270.);
      // The wake: two lips behind the belly and foam between them.
      vec2 k = w - craft.xz; float low = smoothstep(1.5, .45, craft.y), back = smoothstep(.6, 4.2, k.x), lip = abs(abs(k.y) - (.18 + .17 * max(k.x - .6, 0.))), wake = exp(-lip * mix(9., 2.6, back)) * smoothstep(.3, 1.5, k.x) * low;
      float rs = length(w - splash.xy), ringw = exp(-pow((rs - splash.z * 2.6) / .20, 2.)) * exp(-splash.z * 1.5) * splash.w;
      vec3 n = normalize(vec3((a - .5) * .05 + (b - .5) * .035, 1., (a - .5) * .30 * calm + (b - .5) * .34 * calm + (c - .5) * .20 * calm + wake * (b - .3) * .55 + ringw * .5));
      vec3 e = normalize(vW - cameraPosition), r = reflect(e, n); r.y = abs(r.y); float f = pow(1. - max(dot(-e, n), 0.), 2.2); vec3 col = mix(vec3(.010, .030, .038), shore(r), clamp(.16 + f * .95, 0., 1.));
      // Mirror image, broken sideways.
      float s = (craft.z - vW.z) / min(r.z, -.02); vec2 q = vec2(vW.x + r.x * s - craft.x, vW.y + r.y * s - craft.y) / ${(LENGTH / 107).toFixed(5)}; q.y = -q.y; q = mat2(cos(craft.w), sin(craft.w), -sin(craft.w), cos(craft.w)) * q; float ghost = hull(q, 1.6) * step(vW.z, craft.z + 3.5); if (vW.z > craft.z) col = mix(col, vec3(.010, .016, .018), ghost * .84);
      // Highlights cut out like cels: filaments, then lozenges of light.
      float fil = smoothstep(.030, .006, abs(a * .6 + b * .4 - .5)) * smoothstep(.40, .75, c) * calm; col += vec3(.36, .74, .70) * fil * (.16 + .34 * smoothstep(.0, -9., vW.z));
      float loz = smoothstep(.79, .84, b * .55 + c * .45) * smoothstep(.45, .7, a); col += mix(vec3(.62, .92, .86), vec3(1., .82, .62), step(.62, hash1(floor(w * vec2(.4, 3.))))) * loz * (.45 + .5 * run) * calm;
      col += vec3(.70, .92, .90) * wake * smoothstep(.45, .72, b * .5 + c * .5) * (.30 + .70 * run); col += vec3(.75, 1., .95) * ringw * .6;
      paper(col, vec3(0., 1., 0.), .52, 0.); }`, { ...flow }), scene, 0, 0, 0)

  // ---- the craft
  const craft = new THREE.Group(), body = new THREE.Group(); scene.add(craft); craft.add(body); body.position.x = -1.95
  const name = word('MEJALISM CORP', {}), badge = canvasTexture(1536, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 1536, 256); const k = 1440 / name.width; g.fillStyle = g.strokeStyle = '#fff'; g.translate(48, 128 - 46 * k); g.scale(k, k); const p = new Path2D(name.d); g.fill(p); g.lineWidth = 4; g.stroke(p) }), hot = v(0), skin = (extra = '') => material(SKY + `uniform float part, hot; uniform sampler2D badge;
    void main() { vec3 n = normalize(vN), e = normalize(vW - cameraPosition), r = reflect(e, n); if (!gl_FrontFacing) n = -n; vec3 base = vec3(.060, .072, .078); float up = smoothstep(.15, .30, n.y), belly = step(n.y, -.25);
      vec3 mir = shore(vec3(r.x, abs(r.y) * .55, -abs(r.z) - .05)); float l = max(mir.r, max(mir.g, mir.b)); mir *= smoothstep(.10, .26, l); // only the bright part of the shore reads, as flat shapes
      vec3 c = base + vec3(.028, .044, .050) * up; float f = pow(1. - max(dot(-e, n), 0.), 2.); c += mir * (.16 + .84 * f) * (1. - .6 * belly); c += vec3(.10, .21, .21) * smoothstep(.86, .93, n.y) * .8;
      vec2 seam = abs(fract(vec2(vO.x * 1.55 + .2, vO.y * 3.1 + .4)) - .5); c *= 1. - .55 * smoothstep(.488, .496, max(seam.x, seam.y * step(.1, abs(n.z)))) * step(-.02, vO.y); if (vO.y < .0) { vec2 t = fract(vec2(vO.x * 9., vO.z * 9. + vO.y * 20.)); c *= .72 + .2 * hash1(floor(vec2(vO.x * 9., vO.y * 20.))); c *= 1. - .4 * step(.88, max(t.x, t.y)); }
      ${extra} c += hot * vec3(.10, .22, .20); paper(pigment(c, vO.xy * 3.), vVN, part, 1.); }`, { ...flow, part: v(nextPart()), hot, badge: v(badge) })
  add(hullGeometry(), skin(`vec2 q = vec2((vO.x - 1.74) / .84, (vO.y - .255) / .125); if (abs(q.x) < 1. && abs(q.y) < 1. && vO.z > 0.) c = mix(c, vec3(.93, .90, .80), texture(badge, q * .5 + .5).r * .92);
      vec2 g = vec2(vO.x - .60 - vO.y * .5, vO.y - .335); float glass = step(abs(g.x), .115) * step(abs(g.y), .055) * step(.08, abs(vO.z)); c = mix(c, vec3(.02, .05, .06) + mir * .9 + vec3(.22, .62, .58) * step(.02, g.x - g.y) * .5, glass);
      c = mix(c, vec3(.92, .22, .08), step(abs(vO.x - 3.30), .035) * step(.0, vO.y)); c = mix(c, vec3(.92, .22, .08), step(abs(vO.x - 3.42), .012) * step(.0, vO.y)); if (vO.x > 4.04) { float h = smoothstep(.30, .0, length(vec2(vO.y - .2, vO.z * .55))); c = mix(vec3(.05), vec3(1.3, .52, .16), h); }`), body)
  const fin = [[2.92, 0], [3.34, .52], [3.66, 1.0], [4.02, 1.06], [4.06, .5], [4.12, 0]], finMat = skin('c = mix(c, vec3(.92, .22, .08), step(.80, vO.y) * step(vO.y, .86));'); for (const s of [-1, 1]) { const f = add(finGeometry(fin, .05), finMat, body, 0, .34, s * .84); f.rotation.x = s * .42 } add(finGeometry([[3.10, 0], [3.52, .56], [3.88, .60], [4.0, 0]], .05), finMat, body, 0, .54, 0)
  for (const s of [-1, 1]) add(finGeometry([[2.5, 0], [3.5, .62], [3.95, .66], [4.02, 0]], .04).rotateX(Math.PI / 2 * s), finMat, body, 0, .02, s * .92)

  // ---- light that is only light: spray, tracers, lamps, the instrument
  const beam = (geometry, vertex, frag, u = {}) => { const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { ...shared, ...flow, near: v(.1), far: v(100), ...u }, vertexShader: COMMON + 'uniform float d, run, aspect; uniform vec4 craft, splash;' + vertex, fragmentShader: COMMON + 'uniform sampler2D sceneDepth; uniform float near, far, d, run, aspect; uniform vec4 craft;' + frag })); m.frustumCulled = false; sparks.add(m); return m }
  const quads = (n, f) => { const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1), h = new Float32Array(n * 4); for (let i = 0; i < n; i++) h.set(f(i), i * 4); g.index = b.index; g.attributes.position = b.attributes.position; g.setAttribute('h', new THREE.InstancedBufferAttribute(h, 4)); g.instanceCount = n; return g }, r4 = () => [rnd(), rnd(), rnd(), rnd()]
  const OPEN = 'in vec2 q; in float k, vZ; in vec2 vS; in vec3 tone; out vec4 o; float open(float s) { float z = texture(sceneDepth, vS).r; return smoothstep(0., s, near * far / (far - z * (far - near)) - vZ); }', END = 'vec4 c = projectionMatrix * viewMatrix * vec4(p, 1.); vS = c.xy / c.w * .5 + .5; vZ = c.w; gl_Position = c; }', OUT = 'in vec4 h; out vec2 q, vS; out float k, vZ; out vec3 tone;'
  beam(quads(150, r4), OUT + `void main() { q = position.xy; float life = fract(h.x + time / 30. * (18. + floor(h.y * 14.))), low = smoothstep(1.35, .35, craft.y); float s = h.z > .5 ? 1. : -1.; vec3 p = vec3(craft.x + .55 + life * (3.6 + h.w * 2.5), .02 + (life * (1.2 + h.w * 1.6) - life * life * (1.5 + h.w * 1.6)) * (.34 + .5 * run), craft.z + s * (.16 + life * (.5 + h.y * .9))); float len = .05 + life * .55; p += vec3(position.x * len, position.y * (.008 + .016 * h.w), 0.); k = low * smoothstep(0., .08, life) * (1. - life) * (.25 + .75 * run); tone = mix(vec3(.55, .90, .86), vec3(1., .95, .86), h.w); ` + END, OPEN + 'void main() { float a = smoothstep(.5, .1, abs(q.x)) * smoothstep(.5, .05, abs(q.y)); o = vec4(tone * a * k * .8 * open(.1), 0.); }')
  beam(quads(30, r4), OUT + `void main() { q = position.xy; float near0 = step(.72, h.w), z = near0 > .5 ? 2.2 + h.z * 1.6 : -3. - h.z * 18., x = fract(h.x + time / 30. * (3. + floor(h.y * 5.)) + 0.) * 40. - 20.; vec3 p = vec3(x, .12 + h.w * h.w * 3.4 * (1. - near0) + near0 * (h.z - .2) * 2.2, z); p += vec3(position.x * (2.5 + 5. * run + h.y * 3.), position.y * .035 * (1. + near0 * .6), 0.); k = (.10 + .55 * run) * (near0 > .5 ? .30 : .8); tone = h.y > .74 ? vec3(1., .28, .12) : mix(vec3(.35, .80, .76), vec3(.9, 1., .96), h.z); ` + END, OPEN + 'void main() { float a = pow(max(1. - abs(q.x) * 2., 0.), 1.6) * exp(-abs(q.y) * 9.); o = vec4(tone * a * k * open(.3), 0.); }')
  const lamps = glints([{ at: [-1.86, .02, .10], size: .10, color: [.8, 1, .95], phase: .11, kind: 0 }, { at: [2.06, 1.40, 1.30], size: .13, color: [1, .30, .12], phase: .52, kind: 0 }, { at: [2.14, .26, .30], size: .34, color: [1, .55, .22], phase: .84, kind: 0 }, { at: [2.14, .26, -.30], size: .30, color: [1, .55, .22], phase: .33, kind: 0 }]); craft.add(lamps); lamps.visible = false; const lampS = lamps.clone(); lampS.visible = true; lampS.matrixAutoUpdate = false; sparks.add(lampS);
  const text = canvasTexture(1024, 512, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#fff'; const o = { face: 'cut', size: 40, weight: 500, track: -1 }; type(g, 'TARGET DETECTED', 0, 40, o); type(g, 'OBJECT TRACKED', 0, 104, o); type(g, 'CRAFT IDENTIFIED', 0, 168, o);[['CRAFT ID', '/ ORB-LX-027 /'], ['CLASS', '/ LIFTING BODY /'], ['OPTICAL LOCK', '( ACTIVE )'], ['SIGNAL QUALITY', '( 98.7% )'], ['BUILT BY', 'MEJALISM CORP']].forEach(([a, b], i) => { const m = { face: 'mono', size: 34, weight: 500 }; type(g, a, 0, 250 + i * 46, m); type(g, b, 360, 250 + i * 46, m) }) })
  const hud = { aim: v(new THREE.Vector2()), span: v(new THREE.Vector4()), text: v(text), lock: v(1), ping: v(9) }
  beam(new THREE.PlaneGeometry(2, 2), 'out vec2 s; void main() { s = position.xy * vec2(aspect, 1.); gl_Position = vec4(position.xy, 0., 1.); }', `in vec2 s; out vec4 o; uniform vec2 aim; uniform vec4 span; uniform sampler2D text; uniform float lock, ping;
    const float P = 1. / 540.; float ln(float a, float w) { return clamp((w * .5 - abs(a)) / P + .5, 0., 1.); } float box(vec2 p, vec2 h) { return step(max(abs(p.x) - h.x, abs(p.y) - h.y), 0.); }
    float say(vec2 at, vec4 r, float k) { vec2 u = (s - at) / k; u.y = -u.y; u += r.xy; return u.x < r.x || u.y < r.y || u.x > r.z || u.y > r.w ? 0. : textureLod(text, vec2(u.x / 1024., 1. - u.y / 512.), 0.6).r; }
    void main() { vec3 c = vec3(0.); vec2 q = s - aim; float r = length(q), W = PI * 2. / 30., ph = time; vec3 bone = vec3(.86, .90, .86), green = vec3(.22, 1., .10);
      c += bone * (ln(q.x, 2.2 * P) + ln(q.y, 2.2 * P)) * .15 * smoothstep(.02, .06, r); c += bone * ln(r - .058 * (1. + .5 * (1. - lock)), 2.6 * P) * .85; c += green * (ln(r - .017, 3. * P) + smoothstep(.016, .010, r) * .30); float pr = .058 + ping * .55; c += green * ln(r - pr, 2.4 * P) * exp(-ping * 2.6);
      float tick = 0.; for (int i = 0; i < 4; i++) { float a = float(i) * PI / 2. + time * W * 2. + PI / 4.; vec2 d2 = vec2(cos(a), sin(a)); tick = max(tick, ln(dot(q, vec2(-d2.y, d2.x)), 2.4 * P) * step(.070, dot(q, d2)) * step(dot(q, d2), .088)); } c += bone * tick * .7;
      // Bracket under the craft.
      float y = span.z, L = span.x, R = span.y; float br = ln(s.x - L, 2.2 * P) * step(y, s.y) * step(s.y, y + .055) + ln(s.x - R, 2.2 * P) * step(y, s.y) * step(s.y, y + .055) + ln(s.y - y, 2.2 * P) * step(L, s.x) * step(s.x, R) * max(step(s.x, L + .06) + step(R - .06, s.x), step(.42, fract((s.x - L) / .026))); c += bone * clamp(br, 0., 1.) * .72;
      c += bone * say(vec2(mix(L, R, .5) - .118, y - .020), vec4(0., 0., 400., 52.), .00078) * .85;
      vec2 t0 = vec2(-min(aspect - .16, 1.62), span.w), t1 = vec2(min(aspect - .60, 1.13), aspect < 1.25 ? span.w - .16 : span.w); if (aspect < .8) { t1.x = -aspect + .10; t0.x = -aspect + .10; } c += bone * say(t0 + vec2(.030, 0.), vec4(0., 66., 420., 180.), .00072) * .85; for (int i = 0; i < 2; i++) { vec2 g = abs(s - t0 - vec2(.010, -.0195 - float(i) * .0465)); c += green * step(g.x + g.y, .0095) * (i == 0 ? .35 + .65 * step(.3, fract(time)) : 1.); }
      c += bone * say(t1, vec4(0., 214., 700., 450.), .00066) * .74;
      o = vec4(c * .92, 0.); }`, hud)

  const W = Math.PI * 2 / 30, sway = new THREE.Vector2(), pos = new THREE.Vector3(0, 1, 0), look = new THREE.Vector3(), a = new THREE.Vector3(), ray = new THREE.Raycaster(), water = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }, SUN = new THREE.Vector3(-.4, .5, -.75).normalize()
  let steer = 0, climb = 0, roll = 0, spin = 0, spinTo = 0, clock = 0, splashAt = -9, pingAt = -9, lock = 1, heat = 0
  const where = ndc => { ray.setFromCamera(ndc, camera); if (ray.intersectObject(craft, true)[0]) return 'craft'; if (ray.ray.intersectPlane(water, hit) && hit.z > -16) return 'water'; return null }
  const out = { scene, sparks, camera, focus: 10, range: 3, power: .35, bed: 'room', streak: { nose: .2, tail: .8, reach: .06 }, cues: [[9.6, 'breeze', .34, .8], [19.8, 'breeze', .22, .6], [1.6, 'chime', .10, 1.2]],
    pick: ndc => where(ndc), steer(k) { steer = Math.max(-1, Math.min(1, steer + k * .34)) },
    press(ndc) { const w = where(ndc); pingAt = clock; lock = 0; if (w === 'craft') { spinTo += Math.PI * 2; heat = 1; return { sound: 'chime', gain: .4, rate: .9, also: 'breeze', alsoGain: .4 } } if (w === 'water') { splashAt = clock; flow.splash.value.set(hit.x, hit.z, 0, 1); return { sound: 'drop', gain: .7, rate: .8 + Math.random() * .3 } } return { sound: 'bell', gain: .26, rate: 1.5 } },
    update(t, k, pointer, wind, dt) {
      clock += dt; shared.sun.value.copy(SUN); const s = Math.sin, run = ease((t - 8.5) / 4) - ease((t - 18.5) / 6.5); flow.run.value = run
      // Speed swells through the loop, but the distance covered is always thirty, so it closes.
      flow.d.value = t - .55 / W * s(t * W); sway.lerp(pointer, 1 - Math.exp(-dt * 2.2)); climb += (steer - climb) * (1 - Math.exp(-dt * 2)); steer *= Math.exp(-dt * .12)
      const y = 1.06 - .40 * run + .07 * s(t * W * 4) + .03 * s(t * W * 11), Y = Math.max(.34, y + sway.y * .55 + climb * .75), vy = (Y - pos.y) / Math.max(dt, .001); pos.y += (Y - pos.y) * (1 - Math.exp(-dt * 3)); pos.x += ((-.10 - .30 * run + sway.x * .50 + .10 * s(t * W * 2)) - pos.x) * (1 - Math.exp(-dt * 2.4))
      const pitch = .030 - .030 * run - Math.max(-.12, Math.min(.12, vy * .05)) + .012 * s(t * W * 5); roll += ((-sway.x * .16 + .035 * s(t * W * 3)) - roll) * (1 - Math.exp(-dt * 3)); spin += (spinTo - spin) * (1 - Math.exp(-dt * 2.6)); if (spin > Math.PI * 2 && spinTo - spin < .01) { spin -= Math.PI * 2; spinTo -= Math.PI * 2 }
      craft.position.set(pos.x, pos.y, 0); craft.rotation.set(roll + spin, 0, pitch, 'ZXY'); craft.updateMatrixWorld(true); lampS.matrix.copy(craft.matrixWorld); lampS.matrixWorldNeedsUpdate = true; heat *= Math.exp(-dt * 1.6); hot.value = heat * .8; flow.splash.value.z = clock - splashAt
      const c = .5 - .5 * Math.cos(t * W); camera.position.set(-.55 - 1.5 * c + .5 * s(t * W * 2) + sway.x * .8, 1.55 + .42 * s(t * W + 2.2) - .55 * run + sway.y * .35, 11.6 - 1.7 * run); look.set(.06 + pos.x * .35, .94 - .16 * run + pos.y * .06, 0); camera.lookAt(look); camera.rotateZ(-.012 * run + .006 * s(t * W * 3) + .004 * run * s(clock * 31)); camera.updateMatrixWorld(); out.frame?.(camera, look); dome.position.copy(camera.position)
      const uv = (x, y2, z) => a.set(x, y2, z).applyMatrix4(craft.matrixWorld).project(camera), n = uv(-1.95, 0, 0), nx = n.x, ny = n.y; const e = uv(2.2, .1, 0), ex = e.x; flow.craft.value.set(craft.position.x - 1.95 * Math.cos(pitch), craft.position.y - 1.95 * Math.sin(pitch), 0, pitch)
      out.streak.nose = (nx * .5 + .5) + (ex - nx) * .5 * .46; out.streak.tail = ex * .5 + .5 + .02; out.streak.reach = .030 + .058 * run; lock += (1 - lock) * (1 - Math.exp(-dt * 3)); hud.lock.value = lock; hud.ping.value = clock - pingAt
      const A = camera.aspect, on = Math.min(1, pointer.length() * 6); hud.aim.value.x += ((nx + (ex - nx) * .22) * A * (1 - on) + pointer.x * A * on - hud.aim.value.x) * (1 - Math.exp(-dt * 7)); hud.aim.value.y += ((ny + .06) * (1 - on) + pointer.y * on - hud.aim.value.y) * (1 - Math.exp(-dt * 7)); hud.span.value.set(nx * A - .03, ex * A + .05, ny - .20, .66)
      this.focus = camera.position.length() - .2
    } }
  return out
}

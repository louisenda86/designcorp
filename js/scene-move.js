// Scene I, Proxy Move. An arm in for a player who could not come. Sense, move, settle: thirty seconds, one piece, one square.
import * as THREE from '../vendor/three.module.min.js'
import { material, nextPart, canvasTexture, instances, glints, random, shared, COMMON } from './paint.js'
import { matte, block, crisp, light, v, hex, ROOM } from './room.js'
import { type, dash } from './kit.js'
import { arm, REACH } from './arm.js'
import { computer } from './computer.js'

const CX = .236, CZ = .262, BX = .12, BZ = .22, TOP = .47, ROOT = [1.98, 0, -.42]
const at = (c, r) => [BX + (c - 4) * CX, TOP, BZ + (r - 4) * CZ], ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10) }, step = (t, a, b) => ease((t - a) / (b - a))
const GLYPH = '王玉飛角金銀桂香歩龍馬将', SIZE = { 王: 1.06, 玉: 1.06, 飛: 1.02, 角: 1.02, 金: .97, 銀: .97, 桂: .90, 香: .88, 歩: .82, 龍: 1.02, 馬: 1.02 }
// The middle of a game. Capitals face the reader.
const NEAR = [['香', 0, 8], ['桂', 1, 8], ['銀', 2, 7], ['金', 3, 8], ['玉', 4, 8], ['金', 5, 7], ['香', 8, 8], ['角', 1, 7], ['歩', 0, 6], ['歩', 1, 5], ['歩', 2, 6], ['歩', 4, 6], ['歩', 6, 6], ['歩', 8, 6], ['桂', 7, 6]]
const FAR = [['香', 0, 0], ['桂', 1, 0], ['銀', 2, 1], ['金', 3, 0], ['王', 4, 1], ['金', 5, 0], ['銀', 6, 1], ['香', 8, 0], ['角', 7, 1], ['歩', 0, 2], ['歩', 1, 2], ['歩', 2, 3], ['歩', 4, 2], ['歩', 5, 2], ['歩', 7, 2], ['歩', 8, 3]]
const TOUR = [[3, 4], [6, 4], [6, 3], [3, 3]] // where the rook goes, one square per loop

function pieceGeometry() { const s = new THREE.Shape([[-.094, -.112], [.094, -.112], [.076, .062], [0, .118], [-.076, .062]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: .062, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1 })
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1 - (p.getY(i) + .112) * 1.55) + .006); g.rotateX(-Math.PI / 2); return crisp(g) }

export function build({ atlas }) {
  const scene = new THREE.Scene(), sparks = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 16 / 9, .5, 60), group = scene
  const add = (g, m, x = 0, y = 0, z = 0, p = scene) => { const s = new THREE.Mesh(g, m); s.position.set(x, y, z); s.frustumCulled = false; p.add(s); return s }

  // ---- the wall is the 876 sheet, unfolded to the width of a room
  const WW = 18, WH = 9, mask = canvasTexture(2304, 1152, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 2304, 1152); g.globalCompositeOperation = 'lighter'; g.scale(128, 128); g.translate(9, 6.6); g.scale(1, 1) // metres, y down, floor of the desk at 0
    const u = f => { g.save(); g.scale(.01, .01); f(); g.restore() }
    g.fillStyle = '#f00'; u(() => { type(g, '876', -170, -20, { cap: 178, weight: 560, fit: 420, track: -10 }); type(g, '株式会社デンソー', -170, -214, { face: 'kaku', size: 37, fit: 298 }) })
    g.fillStyle = '#0f0'; u(() => { type(g, '06/04/2016', 392, -285, { cap: 33, weight: 600, fit: 246, align: 'right', track: -2 }); ['MOVES EXECUTED .......... 61', 'GAMES COMPLETED ......... 20', 'PIECES RESET ............ 19', 'CARRIED FORWARD ......... 1'].forEach((s, i) => type(g, s, -170, -311 + i * 9.4, { face: 'mono', size: 8.4, weight: 560 })); dash(g, -900, -258, 900, -258, 7, 5, 1.5); dash(g, 146, -700, 146, 100, 7, 5, 1.5); dash(g, -196, -700, -196, 100, 7, 5, 1.5) })
    g.fillStyle = '#00f'; u(() => { const o = { cap: 15, weight: 560 }; type(g, 'SENSE', -452, -223, o); type(g, 'MOVE', -368, -223, o); type(g, 'SETTLE', -210, -223, { ...o, align: 'right' }) }) })
  const wallU = { mask: v(mask), part: v(nextPart()), ring: v(new THREE.Vector4(0, 0, 9, 0)) }
  const wide = g => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setX(i, p.getX(i) / WW + .5); return g }
  const wall = add(wide(new THREE.PlaneGeometry(44, WH)), material(ROOM + `uniform sampler2D mask; uniform float part; uniform vec4 ring;
    void main() { vec2 w = vW.xy; vec2 d = w - ring.xy; float l = length(d) + .001, k = exp(-pow((l - ring.z * 3.4) / .22, 2.)) * ring.w * exp(-ring.z * 2.); vec2 u = vUv + d / l * k * vec2(.010, .020);
      vec3 m = texture(mask, u).rgb; vec3 teal = vec3(.310, .590, .625), cream = vec3(.905, .835, .690); float top = 2.72 + .02 * sin(time * PI * 2. / 15.); vec3 c = mix(teal, cream, step(top, w.y)) + (wash(w * .8) - .5) * .05;
      vec3 red = vec3(.780, .175, .235) + (wash(w * 1.4) - .5) * .08; float slip = texture(mask, u + vec2(.0011, .0004)).r; c = mix(c, red, slip * .94); c = mix(c, vec3(.070, .075, .070), m.g * .86);
      float phase = floor(time / 10.), which = w.x < -3.78 ? 0. : w.x < -2.9 ? 1. : 2.; c = mix(c, mix(teal * .50, cream * 1.04, 1. - step(.5, abs(phase - which))), m.b * .95);
      vec2 r1 = mat2(.966, .259, -.259, .966) * w * 78.; float dots = sin(r1.x) * sin(r1.y); c += dots * .020 * (1. + 9. * k); float s = sunlit(vW) * (1. - crateShade(vW));
      c = dusk(c, s); c *= .80 + .20 * smoothstep(-.2, 1.6, w.y); paper(pigment(c, w * 1.6), vVN, part, .0); }`, { ...light, ...wallU }), 0, WH / 2 - 2.4, -3.4); wall.position.y = 6.6 - WH / 2

  // ---- desk, board
  add(new THREE.BoxGeometry(44, .2, 14.96).translate(0, 0, 3.48), matte('#6e4726', { shade: .55, line: .9, extra: `float grain = vnoise(vec2(vO.x * .9, vO.z * 26.)) * .6 + vnoise(vec2(vO.x * 3., vO.z * 70.)) * .4; c *= .74 + .46 * grain; c *= mix(1., .45, smoothstep(.014, .004, abs(fract(vO.z / 1.16 + .13) - .5) * 1.16));
      vec2 q0 = abs(vW.xz - vec2(${BX}, ${BZ})) - vec2(1.13, 1.27); c *= 1. - .45 * smoothstep(.30, -.05, max(q0.x, q0.y)); c *= 1. - .5 * smoothstep(.62, .40, length(vW.xz - vec2(${ROOT[0]}, ${ROOT[2]})));
      vec3 h = vec3(${BX}, .30, ${BZ}); s *= 1. - slab(vW, h, vec3(1.10, .17, 1.24), 0.);` }), 0, -.1, .6)
  const occ = new Uint8Array(81 * 4), occT = new THREE.DataTexture(occ, 9, 9), board = { occ: v(occT), scan: v(new THREE.Vector2(-9, 0)), marks: v(Array.from({ length: 3 }, () => new THREE.Vector3(-9, -9, 0))), hold: v(new THREE.Vector4(0, 9, 0, 0)) }
  add(block(2.26, .34, 2.52, .012, .010), matte('#cd9850', { shade: .60, spec: .05, self: 1, head: `uniform sampler2D occ; uniform vec2 scan; uniform vec3 marks[3]; uniform vec4 hold; `, uniforms: board, extra: `
      float g0 = n.y > .7 ? vnoise(vec2(vO.x * 34. + vnoise(vO.xz * 2.) * 3., vO.z * 1.4)) : vnoise(vec2(vO.x * 46. + vO.z * 46., vO.y * 1.6 + 3.)) * .7 + .15; c *= .86 + .22 * g0;
      if (n.y > .7) { vec2 p = vec2(vO.x / ${CX}, vO.z / ${CZ}); vec2 cell = floor(p + .5), f = abs(fract(p + .5) - .5), big = abs(p);
        float grid = smoothstep(.022, .010, .5 - max(f.x, f.y)) * step(max(big.x, big.y), 4.52); vec2 star = abs(abs(p) - 1.5); grid = max(grid, smoothstep(.075, .055, length(star))); 
        for (int i = 0; i < 3; i++) { vec2 k = abs(p - marks[i].xy); float in0 = step(max(k.x, k.y), .47); c = mix(c, vec3(1., .40, .12), in0 * marks[i].z * .55); glow += .20 * marks[i].z * in0 * smoothstep(.36, .46, max(k.x, k.y)); }
        c = mix(c, vec3(.13, .075, .04), grid * .9);
        // Pieces shade the board: walk a little way toward the sun and ask who is standing there.
        vec2 sd = sun.xz / sun.y / vec2(${CX}, ${CZ}); float sh = 0.; for (int i = 0; i < 12; i++) { vec2 q = p + sd * (.006 + float(i) * .0050); vec2 id = floor(q + .5), o = abs(q - id); float on = texture(occ, (id + 4.5) / 9.).r * step(max(abs(id.x), abs(id.y)), 4.2); sh = max(sh, on * step(o.x, .36) * step(o.y, .41)); } s *= 1. - sh;
        vec2 hq = (vW.xz + sun.xz / sun.y * (hold.y - vW.y) - hold.xz) / vec2(.09, .115); s *= 1. - hold.w * smoothstep(1.15, .85, max(abs(hq.x), abs(hq.y)));
        vec2 id = floor(p + .5), o = (p - id) / vec2(.40, .46); c *= 1. - .42 * texture(occ, (id + 4.5) / 9.).r * step(max(abs(id.x), abs(id.y)), 4.2) * smoothstep(1.25, .85, max(abs(o.x), abs(o.y)));
        float sweep = abs(vW.x - scan.x); glow += scan.y * (smoothstep(.013, .004, sweep) * 1.25 + exp(-sweep * 13.) * .34 * step(vW.x, scan.x)); }` }), BX, TOP - .17, BZ)
  for (const x of [-.9, .9]) for (const z of [-1, 1]) add(new THREE.CylinderGeometry(.09, .13, .14, 12), matte('#7c4f22'), BX + x, .06, BZ + z)

  // ---- pieces
  const glyphs = canvasTexture(1536, 128, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 1536, 128); g.fillStyle = '#fff';[...GLYPH].forEach((c, i) => type(g, c, i * 128 + 64, 108, { face: 'kaku', size: 112, align: 'center', bold: 5 })) })
  const men = [...FAR.map(p => [...p, 1]), ...NEAR.map(p => [...p, 0]), ['飛', ...TOUR[0], 0]], rnd = random(11), o = new THREE.Object3D(), items = men.map(([g]) => ({ matrix: new THREE.Matrix4(), tint: [.93 + rnd() * .12, .93 + rnd() * .1, .9 + rnd() * .12], seed: GLYPH.indexOf(g) })), jit = men.map(() => [(rnd() - .5) * .014, (rnd() - .5) * .014, (rnd() - .5) * .10]), hop = men.map(() => ({ at: -9, f: 0 }))
  const pieces = instances(pieceGeometry(), material(ROOM + `uniform sampler2D glyphs; uniform float part, heldLift;
    void main() { vec3 n = normalize(vN); vec3 c = vec3(.915, .735, .455) * vTint * (.92 + .14 * vnoise(vec2(vO.x * 60., vO.z * 7.) + vSeed)); float top = step(.6, normalize(vVN).y + n.y * .5); if (vO.y > .030 && n.y > .5) { vec2 q = vec2(vO.x / .150 + .5, .5 - (vO.z + .004) / .165); if (max(abs(q.x - .5), abs(q.y - .5)) < .5) c = mix(c, vSeed > 8.5 ? vec3(.75, .12, .08) : vec3(.085, .055, .045), texture(glyphs, vec2((vSeed + q.x) / 12., q.y)).r * .94); }
      float l = dot(n, sun), s = smoothstep(.03, .09, l); if (s > 0.) s *= sunlit(vW); c = dusk(c * mix(.58, 1., smoothstep(-.4, -.3, l)), s); paper(pigment(c, vO.xz * 9. + vSeed), vVN, part + mod(float(int(vW.x * 4.1 + 40.) + int(vW.z * 3.9 + 40.) * 3), 7.) * .012, 1.); }`, { ...light, glyphs: v(glyphs), part: v(.30) }), items); scene.add(pieces)
  function occupy() { occ.fill(0); men.forEach(([, c, r], i) => { if (i < men.length - 1 || !carried) { const k = (r * 9 + c) * 4; occ[k] = 255 } }); occT.needsUpdate = true } let carried = false, spot = [0, 0]
  // Captured pieces wait on a stand.
  const stand = new THREE.Group(); stand.position.set(1.98, 0, 1.18); stand.rotation.y = -.16; scene.add(stand); add(block(.74, .05, .62, .01, .006), matte('#b98343'), 0, .30, 0, stand); add(new THREE.CylinderGeometry(.09, .15, .28, 20), matte('#8c5a28'), 0, .14, 0, stand)
  const lost = instances(pieceGeometry(), pieces.material, ['歩', '歩', '銀', '歩'].map((g, i) => { o.position.set(-.21 + i * .145, .325, .02 + (i % 2) * .10); o.rotation.set(0, (i - 1.5) * -.14, 0); o.scale.setScalar(SIZE[g]); o.updateMatrix(); return { matrix: o.matrix.clone(), seed: GLYPH.indexOf(g) } })); stand.add(lost)

  // ---- the arm, the computer, a cup
  const a = arm({ floor: '#5a3a1c', wall: '#3f7f8b', sky: '#e8d6b2', dark: '#0a0f12', flash: '#fff8e8', soft: .10 }); a.root.position.set(...ROOT); scene.add(a.root)
  const pc = computer(atlas); pc.group.position.set(-2.52, 0, -.98); pc.group.rotation.y = .40; light.crate.value.set(-2.52, -.98, .40, 1); scene.add(pc.group)
  const cup = new THREE.Group(); cup.position.set(-1.34, 0, 1.42); scene.add(cup); add(new THREE.LatheGeometry([[0, .02], [.13, .02], [.135, 0], [.15, .02], [.185, .12], [.20, .34], [.205, .36], [.19, .36], [.178, .30], [0, .30]].map(p => new THREE.Vector2(...p)), 40), matte('#d9cfb8', { spec: .3, extra: 'c = mix(c, vec3(.70, .17, .20), step(abs(vO.y - .24), .030)); if (vO.y < .305 && vO.y > .295 && n.y > .8) c = vec3(.40, .20, .08);' }), 0, 0, 0, cup); add(new THREE.CylinderGeometry(.30, .26, .025, 40), matte('#3b5f66'), 0, .012, 0, cup)
  const beam = extra => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { ...shared, ...light, near: v(.1), far: v(100), k: v(0) }, vertexShader: 'out vec2 vUv, vS; out float vZ; out vec3 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 c = projectionMatrix * viewMatrix * w; vS = c.xy / c.w * .5 + .5; vZ = c.w; gl_Position = c; }',
    fragmentShader: COMMON + `uniform sampler2D sceneDepth; uniform float near, far, k; ${ROOM.replace(/uniform vec4 bones\[5\], crate;/, 'uniform vec4 bones[5], crate;')} in vec2 vUv, vS; in float vZ; in vec3 vW; out vec4 o; float open(float soft) { float z = texture(sceneDepth, vS).r; return smoothstep(0., soft, near * far / (far - z * (far - near)) - vZ); } void main() { ${extra} }` })
  const steam = new THREE.Mesh(new THREE.PlaneGeometry(.62, 1.15), beam(`float W = PI * 2. / 30.; vec2 p = vUv; p.x += (vnoise(vec2(p.y * 2.6 - time * .6, 1.)) - .5) * .5 * p.y + wind * .22 * p.y * p.y; float r = vnoise(vec2(p.x * 7., p.y * 3.2 - time * .9)) * vnoise(vec2(p.x * 13. + 3., p.y * 5. - time * 1.3)); float e = exp(-pow((p.x - .5) * 5.2, 2.)) * smoothstep(0., .12, p.y) * smoothstep(1., .25, p.y); o = vec4(vec3(1., .94, .82) * r * e * (.42 + k) * open(.2), 0.);`)); steam.position.set(-1.34, .90, 1.42); sparks.add(steam)
  // Sun in the dusty air, drawn as one leaning sheet.
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), beam(`float s = 0.; for (int i = 0; i < 5; i++) s += sunlit(vW + vec3(0., 0., float(i) * .62 - 1.6)); s /= 5.; float d = .55 + .45 * vnoise(vW.xy * 1.6 + vec2(sin(time * PI * 2. / 30.), -cos(time * PI * 2. / 30.)) * .7); vec2 e = smoothstep(0., .2, vUv) * smoothstep(1., .8, vUv); o = vec4(vec3(1., .80, .52) * s * d * .085 * e.x * e.y * open(.8) * (1. + .25 * kick), 0.);`)); shaft.position.set(.2, 2.1, -.4); sparks.add(shaft)
  const motes = []; for (let i = 0; i < 44; i++) motes.push({ at: [-3.6 + rnd() * 7, .5 + rnd() * 3.2, -1.6 + rnd() * 3.4], size: .010 + rnd() * .022, color: [1, .86, .62], phase: rnd(), kind: 1 }); sparks.add(glints(motes))
  const shine = glints([{ at: [0, 0, .30], size: .15, color: [1, .95, .85], phase: .31, kind: 1 }, { at: [.05, .2, .22], size: .07, color: [1, .9, .75], phase: .73, kind: 1 }]); sparks.add(shine)

  // ---- thirty seconds
  const W = Math.PI * 2 / 30, tip = new THREE.Vector3(), pull = new THREE.Vector2(), sway = new THREE.Vector2(), ray = new THREE.Raycaster(), hit = new THREE.Vector3(), look = new THREE.Vector3(), bone = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP)
  let lift = 0, want = 0, wave = 0, puff = 0, warm = 0, ringAt = -9, ringF = 0, clock = 0, lastLap = -1
  const SUN = new THREE.Vector3(-.75, .34, .56).normalize(), HOME = [BX + 1.18, 1.42, BZ + .10]
  function where(ndc) { ray.setFromCamera(ndc, camera); const s = ray.intersectObject(pc.screen)[0]; if (s) return 'screen'
    if (ray.ray.intersectPlane(plane, hit) && Math.abs(hit.x - BX) < 1.13 && Math.abs(hit.z - BZ) < 1.26) { const d = Math.abs(ndc.x - tipN.x) < .12 && Math.abs(ndc.y - tipN.y) < .2; return d ? 'arm' : 'board' }
    if (ray.intersectObject(a.root, true)[0]) return 'arm'; if (ray.intersectObject(cup, true)[0]) return 'cup'; if (ray.intersectObject(pc.group, true)[0]) return 'computer'; const w = ray.intersectObject(wall)[0]; if (w) { hit.copy(w.point); return 'wall' } return null }
  const tipN = new THREE.Vector3()
  return { scene, sparks, camera, pc, men, focus: 9, range: 1.1, power: .62, bed: 'rain', cues: [[11.9, 'key', .30, .7], [18.55, 'drop', .62, 1.5], [18.56, 'key', .55, .55], [2.2, 'chime', .10, 1.5]],
    pick(ndc) { const w = where(ndc); pc.hot(w === 'screen' ? 1 : 0); return w === 'wall' ? null : w },
    steer(d) { want = Math.max(-1, Math.min(1, want + d * .34)) },
    press(ndc) { const w = where(ndc); if (w === 'screen') return { sound: 'key', gain: .7, go: pc.at() }
      if (w === 'board') { let near = 9; men.forEach(([, c, r], i) => { const [x, , z] = i === men.length - 1 ? spot : at(c, r), d = Math.hypot(x - hit.x, z - hit.z); near = Math.min(near, d); hop[i] = { at: clock + d * .32, f: Math.max(0, 1 - d * .55) } }); return { sound: 'key', gain: .6, rate: .7 + Math.random() * .2, also: 'drop', alsoGain: .25 } }
      if (w === 'arm') { wave = 1; return { sound: 'chime', gain: .32, rate: .8 } } if (w === 'cup') { puff = 1; return { sound: 'bell', gain: .3, rate: 1.2 } } if (w === 'computer') { pc.press(); return { sound: 'key', gain: .6, rate: 1.1 } }
      if (w === 'wall') { ringAt = clock; ringF = 1; wallU.ring.value.set(hit.x, hit.y, 0, 1); return { sound: 'bell', gain: .22, rate: .75, gust: true } } return null },
    update(t, k, pointer, wind, dt, lap = 0) {
      clock += dt; shared.sun.value.copy(SUN); const n = TOUR.length, from = TOUR[lap % n], to = TOUR[(lap + 1) % n], A = at(...from), B = at(...to), s = Math.sin
      // Sense: over the board, looking. Move: down, take, lift, over, down. Settle: home.
      const go = step(t, 1.2, 4.2), aim = step(t, 7.4, 9.6), dn = step(t, 9.7, 11.5), up = step(t, 12.1, 13.5), over = step(t, 13.2, 16.9), low = step(t, 16.7, 18.55), off = step(t, 19.3, 20.8), home = step(t, 20.6, 25.2), grip = step(t, 11.5, 12.0) - step(t, 18.7, 19.2)
      const look0 = [BX - .35 + .62 * s((t - 4) * 1.05), 1.16 + .05 * s(t * 1.7), BZ - .12 + .36 * s((t - 4) * .8 + 1)], high = 1.12, touch = TOP + .03, mix = (p, q, x) => p + (q - p) * x
      let x = mix(HOME[0], look0[0], go), y = mix(HOME[1], look0[1], go), z = mix(HOME[2], look0[2], go); x = mix(x, A[0], aim); z = mix(z, A[2], aim); y = mix(y, high, aim); y = mix(y, touch, dn); y = mix(y, high, up); x = mix(x, B[0], over); z = mix(z, B[2], over); y = mix(y, touch, low); y = mix(y, high, off); x = mix(x, HOME[0], home); y = mix(y, HOME[1], home); z = mix(z, HOME[2], home)
      const free = 1 - Math.min(1, step(t, 9.4, 10.6) - step(t, 19.6, 21.4)), breath = s(t * W * 7) * .018
      pull.lerp(pointer, 1 - Math.exp(-dt * 3.2)); lift += (want - lift) * (1 - Math.exp(-dt * 4)); wave *= Math.exp(-dt * 1.1); puff *= Math.exp(-dt * .9); warm += ((lap !== lastLap ? 1 : 0) - warm) * .02
      x += pull.x * .46 * free; z -= pull.y * .34 * free; y += (Math.max(-.5, lift) * .62 + breath) * (free * .92 + .0) + wave * .16 * s(clock * 9) * free
      const held = t > 11.95 && t < 18.62, gap = .30 - .115 * Math.max(0, grip) + .05 * wave * s(clock * 14); a.pose(x - ROOT[0], y - ROOT[1], z - ROOT[2], gap, wave * 1.6 * s(clock * 6)); a.root.updateMatrixWorld(true); const hand = a.spin.parent, fore = hand.parent, upper = fore.parent
      upper.getWorldPosition(bone[0]); fore.getWorldPosition(bone[1]); hand.getWorldPosition(bone[2]); tip.set(x, y, z); const L = light.bones.value; L[0].set(ROOT[0], 0, ROOT[2], .40); L[1].set(...bone[0], .32); L[2].set(...bone[1], .28); L[3].set(...bone[2], .19); L[4].set(x, y + .05, z, .07); shine.position.copy(bone[1])
      // Pieces.
      if (held !== carried || lap !== lastLap) { carried = held; lastLap = lap } const rook = men.length - 1, done = t >= 18.6, here = done ? B : A; men[rook][1] = done ? to[0] : from[0]; men[rook][2] = done ? to[1] : from[1]; spot = here; const key = `${lap}${done}${held}`; if (key !== this.key) { this.key = key; occupy() }
      men.forEach(([g, c, r, far], i) => { const h = hop[i], q = clock - h.at, j = q > 0 && q < .55 ? Math.sin(q / .55 * Math.PI) * h.f : 0; let [X, Y, Z] = i === rook ? here : at(c, r); X += jit[i][0]; Z += jit[i][1]; Y += j * .30; if (i === rook && held) { X = x; Z = z; Y = y - .03 } o.position.set(X, Y, Z); o.rotation.set(j * .5 * (i % 2 ? 1 : -1), (far ? Math.PI : 0) + (i === rook && held ? 0 : jit[i][2]) + j * .8, j * .3); o.scale.setScalar(SIZE[g] || 1); o.updateMatrix(); pieces.setMatrixAt(i, o.matrix) }); pieces.instanceMatrix.needsUpdate = true
      board.hold.value.set(x, y, z, held ? 1 : 0)
      const sc = step(t, 3.6, 4.6) * (1 - step(t, 8.2, 9.2)); board.scan.value.set(BX + s((t - 3.6) * 1.35 - 1.57) * 1.08, sc); const M = board.marks.value, think = [[4, 4], [5, 3], [3, 2]]; for (let i = 0; i < 3; i++) { const on = Math.max(0, Math.sin((t - 4.6 - i * .55) * 2.6)) * step(t, 4.6 + i * .4, 5 + i * .4) * (1 - step(t, 7.6, 8.4)); M[i].set(think[i][0] - 4, think[i][1] - 4, on * .9) }
      const tgt = step(t, 8.4, 9.2) * (1 - step(t, 18.7, 20.2)); if (tgt > 0) { M[0].set(from[0] - 4, from[1] - 4, tgt * .55 * (1 - over)); M[1].set(to[0] - 4, to[1] - 4, tgt * (.75 + .25 * s(t * 6))) }
      pc.update(t, dt, t > 20.5 || t < 3.5 || (t > 5 && t < 8)); steam.material.uniforms.k.value = puff * 1.6 + k.kick * .10; steam.rotation.y = Math.atan2(camera.position.x + 1.34, camera.position.z - 1.42)
      wallU.ring.value.z = clock - ringAt; wallU.ring.value.w = ringF
      // The camera leans in for the move and back out for the wait.
      const near = step(t, 8.6, 15) - step(t, 19.5, 28.5); sway.lerp(pointer, 1 - Math.exp(-dt * 2.4)); camera.position.set(-.20 + .34 * s(t * W) + near * .12 + sway.x * .62, 3.12 + .10 * s(t * W * 2 + 1) - near * .06 + sway.y * .36, 8.75 - near * 1.2); look.set(-.10 + near * .06 + .06 * s(t * W * 2), 1.06 - near * .16, -.35); camera.lookAt(look); camera.rotateZ(.004 * s(t * W * 3)); this.frame?.(camera, look); this.focus = camera.position.distanceTo(tip) - .1; this.range = 1.25 - near * .4
      tipN.copy(tip).project(camera)
    } }
}

// OMEGA K2-90. Five lenses stand in shallow water under a star that was only ever a number.
import { world, toon, glass, sky, shader, tone, THREE, V, v, span, lerp, instances, random, letter, TAU, W30, type } from '../world.js'
import { cast } from '../figure.js'

export function build() {
  const w = world({ at: [0, 2.15, 0], frame: [12.4, 6.6], tallAt: [0, 2.7, 0], fov: 30, from: [-.12, .06], limit: { down: .02, up: .9, near: .3 }, rig: {}, bed: 'room', shadow: { at: [0, 1.6, 0], r: 8 }, mirror: 0, reach: [60, 130], range: 7, power: .4, vig: .30,
    tone: { sun: [.34, .62, -.55], sunC: '#f4f6fb', shadeC: '#7f8bb0', deepC: '#57648c', rimC: '#e8f0ff', fogC: '#b9c3d6', fog: [13, .020, 0, .55] }, cues: [[7.5, 'chime', .12, .7], [22.5, 'chime', .10, .9]] })
  const { scene, glass: G, rnd } = w
  // A planet with a ring, far too close.
  scene.add(sky(`float h = d.y; c = mix(vec3(.64, .70, .80), vec3(.36, .44, .60), smoothstep(.0, .42, h)); c = mix(c, vec3(.20, .26, .41), smoothstep(.35, 1., h)); vec2 w0 = vec2(atan(d.x, -d.z), d.y);
    float mist = fbm(w0 * vec2(2.2, 5.) + vec2(sin(time * .2094) * .15, 0.)); c = mix(c, vec3(.80, .85, .92), smoothstep(.46, .74, mist) * smoothstep(.62, .05, abs(h - .16)) * .75); c = mix(c, vec3(.30, .36, .50), smoothstep(.56, .80, fbm(w0 * vec2(1.7, 3.6) + 7.)) * smoothstep(.9, .1, abs(h - .30)) * .55);
    vec3 st = hash3(floor(w0 * 90.)); c += step(.985, st.x) * smoothstep(.22, .06, length(fract(w0 * 90.) - .5)) * smoothstep(.22, .5, h) * (.5 + .5 * sin(time * .2094 * floor(4. + st.y * 9.) + st.z * 20.)) * .6;
    vec3 P = normalize(vec3(.30, .20, -1.)); float R = .19; vec3 r0 = normalize(cross(P, vec3(0., 1., 0.))), u0 = cross(r0, P); vec2 q = vec2(dot(d, r0), dot(d, u0)) * step(0., dot(d, P)); float l = length(q - vec2(0.)) / R; vec2 t = mat2(.94, .34, -.34, .94) * q / R; float ring = length(t * vec2(1., 4.6));
    if (dot(d, P) > .5) { if (l < 1.) { vec3 n = vec3(q / R, sqrt(1. - l * l)); float li = dot(n, normalize(vec3(-.62, .50, .35))) + (vnoise(q * 40.) - .5) * .05; float belt = sin(t.y * 15. + vnoise(vec2(t.x * 2.2 + time * .2094, t.y * 7.)) * 2.4); vec3 pc = mix(vec3(.66, .72, .86), vec3(.80, .84, .93), smoothstep(-.1, .1, belt)); pc = mix(pc, vec3(.52, .59, .78), smoothstep(.55, .7, belt)); c = mix(pc * vec3(.46, .52, .70), pc * 1.12, smoothstep(-.02, .02, li)); c = mix(c, vec3(.80, .85, .93), .34 + .3 * smoothstep(.6, -1., q.y / R)); }
      float band = step(1.28, ring) * step(ring, 2.05) * (1. - step(1.60, ring) * step(ring, 1.68)) * (1. - step(l, 1.) * step(0., t.y)); c = mix(c, vec3(.90, .93, .98), band * .62 * (.7 + .3 * step(.5, fract(ring * 9.)))); }`))
  // Shallow water: a mirror, cut by ripples.
  w.add(new THREE.CircleGeometry(230, 64).rotateX(-Math.PI / 2), shader(`void main() { if (depthPass > .5) discard; if (mirrorPass > .5) discard; vec2 p = vW.xz; float dist = length(vW - cameraPosition), calm = exp(-dist * .035); vec2 s = vec2(sin(time * .2094), cos(time * .2094)); float a = vnoise(p * vec2(.9, 2.6) + s * 1.2), b = vnoise(p * vec2(2.4, 7.) - s.yx * 1.7); float rg = ringsAt(p); vec2 n = vec2((a - .5) * .05 + (b - .5) * .03, (a - .5) * .10 + (b - .5) * .08) * calm + rg * .06;
      n += .10 * poke.w * exp(-dot(p - poke.xz, p - poke.xz) * 3.) * sin(length(p - poke.xz) * 16. - time * 9.);
      vec4 m = mirrorM * vec4(vW, 1.); vec2 uv = m.xy / m.w + n * .55; vec3 r = textureLod(mirrorT, clamp(uv, .002, .998), 1.2 + 1.5 * a).rgb; vec3 e = normalize(vV); float f = pow(1. - max(e.y, 0.), 2.4); vec3 deep = vec3(.30, .37, .50); vec3 c = mix(deep, r * vec3(.90, .94, 1.), clamp(.34 + f * .62, 0., 1.));
      float shade0 = castOn(vW, vec3(0., 1., 0.)); c *= mix(vec3(.70, .74, .86), vec3(1.), shade0); float fil = smoothstep(.028, .004, abs(a * .55 + b * .45 - .5)) * step(.52, vnoise(p * .7 + 3.)) * calm; c += vec3(.55, .62, .70) * fil * .55; c += vec3(.8) * smoothstep(.35, .6, rg);
      paper(air(c, vW), vec3(0., 1., 0.), vPid, 0.); }`), 0, 0, 0)
  // The title: monoliths on the horizon.
  const title = w.letters('OMEGA', { face: 'slice', cap: 2.5, depth: .7, bevel: .05, at: [.4, 3.3, -6.6], color: '#3c4f80', free: false, spring: 9, sound: 'bell', rate: .55, kick: 3, hits: false }); title.forEach((b, i) => { b.rate = .5 * 2 ** ([0, 3, 5, 7, 10][i] / 12); b.base = b.home.clone() })
  w.letters('K2-90', { cap: .42, depth: .16, at: [4.0, 0, 2.1], yaw: -.32, color: '#2b3a5c', sound: 'key', bounce: .4 })
  // Five lenses. Each one darkens what it covers, so the overlaps are darkest.
  const lens = new THREE.LatheGeometry([[0, -.13], [.6, -.122], [1.15, -.085], [1.42, -.035], [1.5, 0], [1.42, .035], [1.15, .085], [.6, .122], [0, .13]].map(p => new THREE.Vector2(...p)), 72).rotateX(Math.PI / 2), rim = new THREE.TorusGeometry(1.5, .045, 10, 72), notes = [0, 3, 5, 7, 10], lenses = []
  for (let i = 0; i < 5; i++) { const m = w.add(lens, glass(['#aab6d8', '#8d9cc6', '#a4b1d4', '#8d9cc6', '#b0bbd9'][i], { index: 1.32, thick: .7, split: .02, blur: .4 }), (i - 2) * 1.98, 1.62, (i % 2 ? -.34 : .34), G[i % 2 ? 0 : 1]); const b = w.body(m, { name: 'lens', mass: 3, spring: 7, drag: .55, turn: 11, turnDrag: .55, hits: false, r: 1.3, kick: 3.4, sound: 'bell', gain: .5, rate: .5 * 2 ** (notes[i] / 12), limit: 2.2 }); const ringM = w.add(rim, toon('#e4e9f2', { shine: .8 }), 0, 0, 0, G[i % 2 ? 0 : 1]); ringM.matrixAutoUpdate = false; b.rim = ringM; b.base = b.home.clone(); lenses.push(b) }
  // Digits fall out of one point high above and break on the water.
  const N = 300, glyphs = '0123456789', R = random(4), rain = []; for (const c of glyphs) { const L = letter('cut', c, .15, .03, 0), items = []; for (let i = 0; i < N / 10; i++) items.push({ matrix: new THREE.Matrix4(), tint: [1, 1, 1], seed: R() }); const mesh = instances(L.g, toon('#eef2fb', { line: 0, extra: 'glow = .75;' }), items); scene.add(mesh); rain.push({ mesh, drops: items.map(() => { const a = R() * TAU, r = .5 + Math.sqrt(R()) * 7.5; return { x: Math.cos(a) * r, z: Math.sin(a) * r - 1.5, f: R(), n: 1 + Math.floor(R() * 2), s: .7 + R() * .8, v: 0, o: 0, oz: 0 } }) }) }
  const she = cast(w, { pose: 'pocket' }, [-3.9, 0, 2.5], 2.62)
  w.hit = b => { if (b.name === 'lens') { w.ring(b.p.x, b.p.z + .4, 1.2) } }
  const o = new THREE.Object3D(), eye = V()
  w.tick = (t, k, dt, pointer, wind) => {
    lenses.forEach((b, i) => { b.home.set(b.base.x, b.base.y + .07 * Math.sin(t * W30 * 3 + i * 1.1) + k.kick * .015, b.base.z); b.homeQ.setFromEuler(new THREE.Euler(.03 * Math.sin(t * W30 * 2 + i), .16 * Math.sin(t * W30 + i * .9), 0)) }); title.forEach((b, i) => { b.home.y = b.base.y + .10 * Math.sin(t * W30 * 2 + i * .7) + w.dial * 1.2 })
    w.look.fog[1] = .020 * 2 ** (-w.dial * 2.2); w.tone.fog.value.y = w.look.fog[1]
    for (const { mesh, drops } of rain) drops.forEach((d, i) => { const f = (d.f + t / 30 * d.n * 2) % 1, y = 9.5 * (1 - f), s = 1 - f * .0, spread = .25 + .75 * f; if (w.poke) { const dx = d.x * spread - w.poke.x, dz = d.z - w.poke.z, q = dx * dx + dz * dz; if (q < 3) { d.v += (dx > 0 ? 1 : -1) * dt * 5 * (1 - q / 3) } } d.o += d.v * dt; d.v *= Math.exp(-dt * 2); d.o *= Math.exp(-dt * .8); o.position.set(d.x * spread + d.o, y, d.z); o.rotation.set(0, d.o * 1.5, 0); o.scale.setScalar(d.s * Math.min(1, f * 8) * Math.min(1, (1 - f) * 14)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix) }), mesh.instanceMatrix.needsUpdate = true
    she.act(t, dt, eye.set(1.5, 3.2 + Math.sin(t * W30), -3), wind)
  }
  w.late = () => lenses.forEach(b => b.rim.matrix.copy(b.mesh.matrix)); return w
}

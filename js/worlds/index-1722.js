// INDEX 1.722 / RE. Two letters big enough to be weather. Turn the index and the world behind them bends.
import { world, toon, glass, sky, shader, tone, THREE, V, v, span, lerp, letter, TAU, W30, type, canvasTexture, instances } from '../world.js'
import { cast } from '../figure.js'

export function build() {
  const w = world({ at: [.35, 1.95, 0], frame: [10.6, 5.9], tallAt: [0, 2.2, 0], fov: 30, from: [.10, .05], limit: { down: .02, up: .9, near: .3 }, bed: 'rain', shadow: { at: [0, 1.6, 0], r: 7 }, mirror: 0, reach: [60, 130], range: 8, power: .3, vig: .34, warm: .3, bloom: .5, enter: [-.6, .15, 1.5],
    tone: { sun: [-.55, .60, .42], sunC: '#f2f5fb', shadeC: '#8390b6', deepC: '#5a678f', rimC: '#ffffff', fogC: '#aab4c8', fog: [12, .022, 0, .6] }, cues: [[5, 'chime', .10, .8], [17.5, 'bell', .10, .5]] })
  const { scene, glass: G, rnd } = w
  scene.add(sky(`float a = atan(d.x, -d.z); c = mix(vec3(.70, .75, .83), vec3(.46, .53, .67), smoothstep(0., .5, d.y)); vec2 p = vec2(a * 1.6 + d.y * .7, d.y * 1.3); float n = fbm(p * 1.4 + vec2(sin(time * .2094) * .3, cos(time * .2094) * .2)); c = mix(c, vec3(.17, .21, .31), smoothstep(.44, .70, n) * .92); c = mix(c, vec3(.86, .89, .94), smoothstep(.40, .22, n) * .8); vec2 q = vec2(a - .32, d.y - .17); c = mix(c, vec3(.93, .95, .98), smoothstep(.155, .150, length(q)) * .9);`))
  w.add(new THREE.CircleGeometry(230, 64).rotateX(-Math.PI / 2), shader(`void main() { if (depthPass > .5 || mirrorPass > .5) discard; vec2 p = vW.xz; float rg = ringsAt(p); vec4 m = mirrorM * vec4(vW, 1.); float a = vnoise(p * 1.7); vec2 n = vec2(rg * .02 + (a - .5) * .004); vec3 r = textureLod(mirrorT, clamp(m.xy / m.w + n, .002, .998), 1.6 + a).rgb; vec3 e = normalize(vV); float f = pow(1. - max(e.y, 0.), 2.); vec3 c = mix(vec3(.60, .65, .75), r, .22 + .55 * f); vec2 g = abs(fract(p / 1.4) - .5); float ln2 = smoothstep(.492, .497, max(g.x, g.y)); c *= 1. - .16 * ln2 * exp(-length(vW - cameraPosition) * .05); c *= mix(vec3(.66, .71, .85), vec3(1.), castOn(vW, vec3(0., 1., 0.))); c += .4 * smoothstep(.35, .7, rg); paper(air(pigment(c, p), vW), vec3(0., 1., 0.), vPid, 0.); }`), 0, 0, 0)
  // Something for the glass to bend: a colonnade.
  const rods = [], R = 26; for (let i = 0; i < R; i++) rods.push({ matrix: new THREE.Matrix4().makeTranslation((i - R / 2 + .5) * .62, 2.02, -4.6 - (i % 2) * .9), tint: i % 7 === 3 ? [1.9, .75, .42] : [1, 1, 1] }); scene.add(instances(new THREE.CylinderGeometry(.075, .075, 4.04, 14), toon('#4a587c', { shine: .3 }), rods))
  // R over E in the poster; side by side here. They turn on their own axes.
  const mk = (c, x, z, L, t) => { const g = letter('slice', c, 3.7, 1.05, .07), m = w.add(g.g, glass(t, { index: 1.722, thick: 1.5, split: .03, blur: .4, extra: 'ior = index;' }), x, 1.92, z, L); return w.body(m, { name: c, mass: 4, spring: 16, turn: 1.4, turnDrag: .42, hinge: V(0, 1, 0), hits: false, r: 1.8, kick: 2, sound: 'bell', gain: .45, rate: c === 'R' ? .42 : .5, limit: 1.4 }) }
  const Rb = mk('R', -2.55, 0, G[0], '#a9b7d6'), Eb = mk('E', 1.85, .15, G[1], '#b6c2dc')
  // The discs of the right edge, climbing one step a loop.
  const coin = new THREE.CylinderGeometry(.86, .86, .20, 56).rotateX(Math.PI / 2), coins = []; for (let i = 0; i < 6; i++) { const m = w.add(coin, toon(['#dfe4ee', '#8d9ab8', '#c3cbdc'][i % 3], { shine: .5 }), 5.0, 0, -.7); coins.push(w.body(m, { name: 'disc', mass: 1.4, spring: 20, turn: 6, turnDrag: .8, r: .6, hits: false, sound: 'key', gain: .5, rate: .6 + i * .08, kick: 4 })) }
  w.letters('11.12.26', { face: 'slice', cap: .30, depth: .18, bevel: .016, at: [-1.75, 0, 2.4], yaw: .10, color: '#33406a' })
  // The number is live.
  const cv = canvasTexture(1024, 160, () => {}), cg = cv.image.getContext('2d'); let shown = ''; const say = n => { const s = n.toFixed(3); if (s === shown) return; shown = s; cg.fillStyle = '#000'; cg.fillRect(0, 0, 1024, 160); cg.fillStyle = '#fff'; type(cg, 'INDEX ' + s, 8, 128, { size: 150, weight: 560, track: -3 }); cv.needsUpdate = true }
  const plate = w.label(330, 52, .1, () => {}, { at: [-2.75, 4.42, .1], color: '#26304c', glow: .8 }); plate.material.uniforms.ink.value = cv
  w.label(300, 74, 4, g => ['Light does not bend because it wants to.', 'It bends because it cannot cross a boundary', 'without losing speed, and losing speed on one', 'side before the other turns a straight line.'].forEach((s, i) => type(g, s, 2, 15 + i * 17, { size: 14.5, weight: 560, track: -.2 })), { at: [2.0, .02, 2.55], pitch: -Math.PI / 2, color: '#2c3858', glow: .5 })
  const she = cast(w, { pose: 'reach' }, [-.30, 0, 1.45], -1.75), rest = V(0, 1.6, 6), E = new THREE.Euler()
  w.tick = (t, k, dt, pointer, wind, lap = 0) => { const n = 1.722 + (w.dial > 0 ? w.dial * .9 : w.dial * .70); say(n); for (const b of [Rb, Eb]) b.mesh.material.uniforms.index.value = n; Rb.homeQ.setFromEuler(E.set(0, .30 * Math.sin(t * W30), 0)); Eb.homeQ.setFromEuler(E.set(0, -.34 * Math.sin(t * W30 + .8), 0))
    coins.forEach((b, i) => { const y = ((i + lap + t / 30) / 6 * 7.2) % 7.2 - .9; if (Math.abs(b.home.y - y) > 3) { b.p.y += y - b.home.y; b.last.y = y } b.home.set(5.0, y, -.7 + (i % 2) * .26); b.mesh.scale.setScalar(Math.max(.001, Math.min(1, (6.25 - y) / .8))); b.homeQ.setFromEuler(E.set(0, .5 * Math.sin(t * W30 * 2 + i), 0)) }); she.act(t, dt, rest, wind) }
  return w
}

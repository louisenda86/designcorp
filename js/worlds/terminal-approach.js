// Terminal Approach. The same craft, very low, very late. Its name is out there on the water and it does not slow down for it.
import { graft, toon, puffs, THREE, V, W30, clamp } from '../world.js'
import * as sea from '../scene-approach.js'

export function build({ atlas }) {
  const old = sea.build({ atlas }), w = graft(old, { ground: 0, limit: { yaw: .85, up: .62, down: -.12, near: .42, far: 1.35 }, wide: .60, lowest: .28, shadow: { at: [0, 1, -1.4], r: 8 }, reach: [30, 60], vig: .5, warm: 1, bloom: 1, enter: [-.55, .12, 1.35], tone: { sunC: '#d6f5ee', shadeC: '#3f5a60', deepC: '#22343a', rimC: '#9ff0e2', fogC: '#0b1a1e', fog: [16, .02, 0, .6], dots: .8 } }); w.flare = 1.5
  const silver = () => toon('#a2a8a8', { shine: .7, line: .14, extra: 'glow = .30 + .30 * smoothstep(-.2, .9, n.z);' }), mk = (s, x) => w.letters(s, { cap: .33, depth: .12, bevel: .010, at: [x * .82 - .32, -.06, 3.2], align: 'left', mat: silver, sound: 'bell', gain: .4, mass: 1.5, bounce: .2, kick: 3.4 }), A = [...mk('Terminal', -2.55), ...mk('Approach', -.02)]; A.forEach((b, i) => { b.group = 'title'; b.base = b.home.clone(); b.rate = .45 + (i % 8) * .06; b.low = .2 })
  const spray = puffs(w, 60, toon('#cfeee6', { line: .2, grain: 1 }), { gravity: 6, drag: 1, grow: .6 }), o = V(), E = new THREE.Euler()
  w.floor = (x, z) => -.1; w.thud = (b, s) => { spray.burst(o.set(b.p.x, .05, b.p.z), Math.min(14, 4 + s * 2), 1.4 + s * .3, .09, .8, 1.6); w.sound('drop', Math.min(.45, s * .08), .7) }; w.hit = (b, p) => { spray.burst(p, 6, 1.6, .06, .7, 1) }
  w.extra = (t, k, dt) => A.forEach((b, i) => { b.home.y = b.base.y + .03 * Math.sin(t * W30 * 4 + i * .8); b.homeQ.setFromEuler(E.set(.05 * Math.sin(t * W30 * 3 + i), .06 * Math.sin(t * W30 * 2 + i * .6), 0)) }); return w
}

// The proxy arm: a chrome six-axis reach that ends in two fingers. The room scene and the 876 sheet both use it.
import * as THREE from '../vendor/three.module.min.js'
import { material, cel, nextPart } from './paint.js'

const hex = c => ({ value: new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace) }), v = value => ({ value })
// Polished metal as bands of the room it stands in. soft: 0 reads as ink, 1 as a photograph.
export function metal({ floor = '#6d4a1b', wall = '#4d919e', sky = '#e5d4b3', dark = '#0b1114', flash = '#fffaf0', soft = 0, line = 1, seam = [9, 9, 9], cut = [9, 9], gain = 1 } = {}) {
  return material(`
    uniform vec3 floorC, wallC, skyC, darkC, flashC, seam; uniform float soft, part, line, gain; uniform vec2 cut;
    float st(float a, float x) { float w = mix(.012, .085, soft); return smoothstep(a - w, a + w, x); }
    void main() {
      vec3 n = normalize(vN), v = normalize(vV), r = reflect(-v, n); if (!gl_FrontFacing) n = -n;
      float wob = (vnoise(vec2(vO.x * 2.2 + vO.z, vO.y * 2.)) - .5) * .10, y = r.y + r.x * .12 + wob, f = 1. - max(dot(n, v), 0.);
      vec3 c = darkC; c = mix(c, floorC * .75, st(-.86, y)); c = mix(c, floorC, st(-.55, y)); c = mix(c, darkC, st(-.26, y)); c = mix(c, wallC * .55, st(-.10, y)); c = mix(c, wallC, st(.06, y));
      c = mix(c, darkC * 1.4, st(.27, y) ); c = mix(c, skyC * .92, st(.40, y)); c = mix(c, flashC, st(.56, y)); c = mix(c, skyC * .84, st(.74, y)); c = mix(c, mix(wallC, skyC, .55), st(.90, y));
      // A tall window behind the camera leaves one upright flash and its bar.
      float a = atan(r.x, r.z), pane = st(.34, a) * (1. - st(.86, a)) * (1. - st(.585, a) * (1. - st(.625, a))) * st(-.12, y) * (1. - st(.56, y)); c = mix(c, flashC, pane * .92);
      float left = st(-1.35, a) * (1. - st(-1.12, a)) * st(-.4, y) * (1. - st(.4, y)); c = mix(c, skyC * .8, left * .7);
      c = mix(c, darkC, smoothstep(.80, .97, f) * .55); c *= gain;
      float s = min(min(abs(vO.x - seam.x), abs(vO.x - seam.y)), abs(vO.x - seam.z)); c = mix(c, darkC, smoothstep(.0125, .007, s) * .9);
      vec3 pn = vVN; pn.x += step(cut.x, vO.x) * .0; paper(pigment(c, vO.xy * 2.), pn, part, line);
    }`, { floorC: hex(floor), wallC: hex(wall), skyC: hex(sky), darkC: hex(dark), flashC: hex(flash), soft: v(soft), part: v(nextPart()), line: v(line), gain: v(gain), seam: v(new THREE.Vector3(...seam)), cut: v(new THREE.Vector2(...cut)) })
}
// A limb: two balls and the skin stretched over them, along +x.
function limb(r0, r1, length, waist = 0) {
  const pts = [], N = 40; for (let i = 0; i <= 10; i++) { const a = Math.PI - i / 10 * Math.PI / 2; pts.push([Math.cos(a) * r0, Math.sin(a) * r0]) }
  for (let i = 1; i < N; i++) { const t = i / N; pts.push([t * length, r0 + (r1 - r0) * (t * t * (3 - 2 * t)) - waist * Math.sin(t * Math.PI)]) }
  for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 - i / 10 * Math.PI / 2; pts.push([length + Math.cos(a) * r1, Math.sin(a) * r1]) }
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(y, 0), x)), 48); g.rotateZ(-Math.PI / 2); return g
}
const barrel = (r, h, turn) => { const b = Math.min(.03, h * .2), g = new THREE.LatheGeometry([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r, h / 2 - b], [r - b, h / 2], [0, h / 2]].map(p => new THREE.Vector2(...p)), 40); if (turn === 'z') g.rotateX(Math.PI / 2); return g }
export const REACH = { L1: 1.35, L2: 1.42, HAND: .92, SHOULDER: .82 }

export function arm(look = {}) {
  const { L1, L2, SHOULDER } = REACH, root = new THREE.Group(), yaw = new THREE.Group(), up = new THREE.Group(), fore = new THREE.Group(), hand = new THREE.Group(), spin = new THREE.Group()
  const M = (o = {}) => metal({ ...look, ...o }), black = cel(look.black || '#2a3338', '#11171a', { deep: '#080b0d', spec: .5 }), grey = cel(look.grey || '#c9c3b4', '#767871', { deep: '#3c4342', spec: .25 })
  const mesh = (g, m, parent, x = 0, y = 0, z = 0) => { const s = new THREE.Mesh(g, m); s.position.set(x, y, z); parent.add(s); return s }
  mesh(new THREE.LatheGeometry([[0, 0], [.47, 0], [.47, .05], [.41, .07], [.37, .16], [.325, .30], [.315, .42], [.34, .55], [.375, .68], [0, .7]].map(p => new THREE.Vector2(...p)), 56), M(), root)
  mesh(barrel(.5, .05), black, root, 0, .025); root.add(yaw)
  mesh(new THREE.SphereGeometry(.39, 48, 36), M(), yaw, 0, SHOULDER - .06); up.position.set(0, SHOULDER, 0); yaw.add(up)
  mesh(limb(.33, .275, L1, .035), M({ seam: [.30, L1 - .28, 9] }), up); mesh(barrel(.235, .70, 'z'), M(), up, 0, 0); mesh(barrel(.15, .73, 'z'), black, up, 0, 0)
  fore.position.set(L1, 0, 0); up.add(fore); mesh(limb(.295, .205, L2, .012), M({ seam: [.42, .455, L2 - .16] }), fore); mesh(barrel(.20, .60, 'z'), M(), fore, 0, 0); mesh(barrel(.13, .63, 'z'), black, fore, 0, 0)
  hand.position.set(L2, 0, 0); fore.add(hand); mesh(barrel(.175, .14), M(), hand, 0, -.20); mesh(barrel(.20, .05), black, hand, 0, -.285); hand.add(spin); spin.position.y = -.31
  // The hand: plate, camera, body, two fingers.
  mesh(new THREE.BoxGeometry(.52, .045, .22), grey, spin, .0, -.02); mesh(new THREE.BoxGeometry(.085, .44, .17), grey, spin, -.27, -.20); mesh(new THREE.BoxGeometry(.14, .16, .15), black, spin, -.27, -.46); mesh(barrel(.045, .03), M({ sky: '#ff5a2a' }), spin, -.27, -.55)
  mesh(new THREE.BoxGeometry(.055, .30, .16), grey, spin, .26, -.17); mesh(new THREE.BoxGeometry(.24, .23, .17), grey, spin, 0, -.17); mesh(new THREE.BoxGeometry(.17, .06, .14), black, spin, 0, -.31)
  const finger = s => { const g = new THREE.Group(); mesh(new THREE.BoxGeometry(.045, .13, .10), grey, g, 0, -.40); mesh(new THREE.BoxGeometry(.026, .17, .07), M(), g, s * .004, -.53); spin.add(g); return g }, a = finger(-1), b = finger(1)
  const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.18, -.05, .1], [.34, -.02, .14], [.42, -.14, .12], [.30, -.27, .1]].map(p => new THREE.Vector3(...p))), 24, .014, 8), black); spin.add(cord)
  root.traverse(m => { if (m.isMesh) m.frustumCulled = false })
  // Put the fingertips at x, y, z (relative to the root). grip: gap between them.
  function pose(x, y, z, grip, turn = 0) {
    const h = y + REACH.HAND - SHOULDER, r = Math.max(.35, Math.hypot(x, z)), d = Math.min(Math.hypot(r, h), L1 + L2 - .02), aim = Math.atan2(h, r)
    const a1 = aim + Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))), bend = Math.PI - Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2))))
    yaw.rotation.y = Math.atan2(-z, x); up.rotation.z = a1; fore.rotation.z = -bend; hand.rotation.z = bend - a1; spin.rotation.y = -yaw.rotation.y + turn; a.position.x = -grip / 2 - .013; b.position.x = grip / 2 + .013
  }
  return { root, pose, spin }
}

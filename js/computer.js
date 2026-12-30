// MEJALISM CORP. A beige machine from before anybody hurried. It remembers twelve sheets and shows one every two and a half seconds.
import * as THREE from '../vendor/three.module.min.js'
import { material, nextPart, canvasTexture } from './paint.js'
import { matte, block, crisp, light, v, ROOM } from './room.js'
import { word, draw, EMBLEM } from './sigil.js'

const plate = (w, h, paint) => canvasTexture(w, h, g => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; paint(g) })
export function computer(atlas) {
  const group = new THREE.Group(), add = (g, m, x = 0, y = 0, z = 0, p = group) => { const s = new THREE.Mesh(g, m); s.position.set(x, y, z); p.add(s); return s }
  const shell = o => matte('#dccfb1', { self: 0, spec: .12, ...o }), dark = matte('#23282a', { self: 0, spec: .3 })
  // Case below, tube above.
  const slots = `vec2 f = vO.xy; if (vO.z > .70) { float drive = step(abs(f.x - .42), .34) * step(abs(f.y - .06), .115); c = mix(c, c * .80, drive); c = mix(c, vec3(.05, .055, .06), step(abs(f.x - .42), .28) * step(abs(f.y - .075), .017)); c = mix(c, vec3(.62, .57, .47), step(abs(f.x - .63), .045) * step(abs(f.y - .005), .017));
      float vent = step(abs(f.x + .02), .0) ; c = mix(c, c * .55, step(-.80, f.x) * step(f.x, .0) * step(-.20, f.y) * step(f.y, -.12) * step(.5, fract(f.x * 24.))); vec2 b = (f - vec2(-.46, .055)) / vec2(.36, .085); if (max(abs(b.x), abs(b.y)) < 1.) { c = vec3(.10, .125, .13); float m = texture(badge, b * .5 + .5).r; c = mix(c, vec3(.93, .88, .74), m); }
      glow = 1.1 * smoothstep(.022, .012, length(f - vec2(.80, .075))) * lamp; }`
  const w = word('MEJALISM CORP', { scale: 1, x: 0, y: 0 }), badge = plate(1024, 240, g => { const k = 930 / w.width; g.translate(47, 120 - 46 * k); g.scale(k, k); g.fill(new Path2D(w.d)); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(new Path2D(w.d)) }), lamp = v(1)
  add(block(1.84, .56, 1.46, .05, .03), shell({ extra: slots, head: 'uniform sampler2D badge; uniform float lamp;', uniforms: { badge: v(badge), lamp } }), 0, .30, 0); add(new THREE.BoxGeometry(1.6, .04, 1.2), dark, 0, .02, 0)
  add(new THREE.CylinderGeometry(.42, .52, .10, 40), shell(), 0, .62, 0)
  const front = add(block(1.62, 1.40, .30, .09, .045), shell({ extra: `vec2 f = vO.xy; if (vO.z > .10) { c = mix(c, c * .52, step(abs(f.x - .52), .16) * step(abs(f.y + .60), .02) * step(.5, fract(f.x * 30.))); c = mix(c, c * .35, smoothstep(.008, .0, abs(length((f - vec2(-.66, -.595)) * vec2(1., 1.)) - .034))); glow = smoothstep(.016, .008, length(f - vec2(.725, -.595))) * 1.2; }` }), 0, 1.37, .44)
  const back = block(1.40, 1.22, .95, .10, .04); { const p = back.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.max(0, -p.getZ(i) - .05) * .42; p.setX(i, p.getX(i) * (1 - k)); p.setY(i, p.getY(i) * (1 - k * .8)) } }  add(crisp(back), shell({ shade: .55 }), 0, 1.38, -.12)
  for (const [x, y, a, b] of [[0, 1.985, 1.26, .05], [0, .85, 1.26, .05], [-.655, 1.42, .05, 1.10], [.655, 1.42, .05, 1.10]]) add(block(a, b, .10, .02, .015), matte('#a99e86', { self: 0 }), x, y, .60)
  // The glass: a shallow dome with a picture behind it.
  const dome = new THREE.PlaneGeometry(1.30, 1.10, 24, 20); { const p = dome.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / .65, y = p.getY(i) / .55; p.setZ(i, .055 * (1 - (x * x + y * y) * .5)) } dome.computeVertexNormals() }
  const say = plate(1024, 256, g => { g.font = '600 74px "Kode Mono", monospace'; g.fillText('MEJALISM CORP', 24, 84); g.font = '500 60px "Kode Mono", monospace'; g.fillText('12 SHEETS / 30 SEC', 24, 178) }), u = { atlas: v(atlas), say: v(say), part: v(nextPart()), hot: v(0), at: v(0) }
  const screen = add(dome, material(ROOM + `uniform sampler2D atlas, say; uniform float part, hot, at;
    vec3 card(float n, vec2 q) { n = mod(n, 12.); vec2 cell = vec2(mod(n, 4.), 2. - floor(n / 4.)); return texture(atlas, (cell + clamp(q, .004, .996)) / vec2(4., 3.)).rgb; }
    void main() { vec2 q = vUv, c0 = q - .5; q += c0 * dot(c0, c0) * .10; float n = floor(at / 2.5), f = fract(at / 2.5), W = PI * 2. / 30.;
      // Cells of an ordered dither, and the page rolls past behind them.
      vec2 px = vec2(208., 176.), cell = floor(q * px), s = (cell + .5) / px; float roll = smoothstep(.0, .12, f), slip = (1. - roll) * .9; vec2 r = vec2(s.x, .995 - (1. - s.y) * .655 - .34 * smoothstep(.34, 1., f)); r.x += (hash1(vec2(cell.y, floor(at * 24.))) - .5) * slip * .5;
      vec3 c = card(n, r); int bx = int(mod(cell.x, 4.)), by = int(mod(cell.y, 4.)); int B[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); float th = (float(B[by * 4 + bx]) + .5) / 16. - .5; c = floor(c * 6. + .5 + th * .95) / 6.;
      float bar = step(q.y, .145); vec2 t = vec2(q.x, (q.y) / .145); vec3 strip = vec3(.045, .10, .10); strip = mix(strip, vec3(.70, 1., .88), texture(say, vec2(t.x * 1.0, t.y * .92 + .03)).r); strip = mix(strip, vec3(1., .36, .12), step(q.y, .016) * step(q.x, f)); c = mix(c, strip, bar);
      c = pow(c, vec3(1.12)) * (.84 + .16 * sin(q.y * 176. * PI * 2.)) * vec3(.92, 1.03, 1.0); c *= 1. + .05 * sin(at * W * 90.) ; c *= smoothstep(.72, .52, max(abs(c0.x), abs(c0.y))); c += hot * vec3(.10, .16, .14);
      vec3 nn = normalize(vN), rr = reflect(-normalize(vV), nn); float pane = smoothstep(.02, .06, rr.x * .9 + rr.y * .5 - .30) * smoothstep(.62, .58, rr.x * .9 + rr.y * .5); c = c * 1.06 + vec3(.10, .12, .115) * pane * smoothstep(.0, .5, rr.y + .25);
      vec2 edge = smoothstep(vec2(.5), vec2(.488), abs(c0)); c = mix(vec3(.02, .025, .025), c, edge.x * edge.y); paper(c, vVN, part, .5); }`, { ...light, ...u }), 0, 1.42, .605)
  // Keys, one slab each, cut in the shader.
  const board = add(block(1.62, .10, .56, .04, .02), shell({ extra: `if (n.y > .5) { vec2 f = vec2(vO.x + .74, vO.y); }` }), .02, .07, 1.26); board.rotation.x = 0
  const caps = new THREE.Group(); group.add(caps); const kg = block(.082, .05, .082, .016, .010), mk = [matte('#efe6cf', { self: 0 }), matte('#a89d86', { self: 0 }), matte('#e8552c', { self: 0 })], keys = []
  for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) { if (r === 3 && c > 3 && c < 10) continue; const k = add(kg, mk[r === 0 && c === 0 ? 2 : c === 0 || c === 13 || r === 3 ? 1 : 0], -.68 + c * .1045 + (r % 2) * .012, .135, 1.075 + r * .115, caps); k.userData.y = k.position.y; keys.push(k) }
  keys.push(add(block(.62, .05, .082, .016, .01), mk[0], .0, .135, 1.42, caps)); keys.at(-1).userData.y = .135
  group.traverse(m => { if (m.isMesh) m.frustumCulled = false }); const down = keys.map(() => 0)
  return { group, screen, keys,
    // at: seconds into the slide show. type: how busy the keys are.
    update(t, dt, busy) { u.at.value = t; lamp.value = .55 + .45 * (Math.sin(t * Math.PI * 2 / 30 * 45) > 0); const n = Math.floor(t * 7); if (busy && n !== this.n) { this.n = n; down[(n * 37 + n * n * 11) % keys.length] = 1 } keys.forEach((k, i) => { down[i] *= Math.exp(-dt * 9); k.position.y = k.userData.y - down[i] * .022 }) },
    press() { for (let i = 0; i < 8; i++) down[Math.floor(Math.random() * keys.length)] = 1 }, hot(x) { u.hot.value = x }, at: () => Math.floor(u.at.value / 2.5) % 12 }
}

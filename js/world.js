// What every world has: a camera you can swing, things you can pick up, letters made of mesh, and thirty seconds.
import * as THREE from '../vendor/three.module.min.js'
import { shared, instances, canvasTexture, random, COMMON } from './paint.js'
import { crisp, block, v } from './room.js'
import { type, CUT } from './kit.js'
import { GLYPHS } from './glyphs.js'
import { tone, toon, glass, sky, shader, pid } from './toon.js'

export { THREE, shared, instances, canvasTexture, random, crisp, block, v, type, tone, toon, glass, sky, shader, pid }
export const TAU = Math.PI * 2, W30 = TAU / 30
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, ease = x => { x = clamp(x); return x * x * (3 - 2 * x) }, span = (t, a, b) => ease((t - a) / (b - a)), settle = (dt, r) => 1 - Math.exp(-dt * r)
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const a3 = V(), b3 = V(), c3 = V(), q4 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), UP = V(0, 1, 0)

// ---- letters
const CAP = { sans: .727, cut: .70 }, cache = new Map()
function outline(d) { const p = new THREE.ShapePath(); d.replace(/([MLQCZ])([^MLQCZ]*)/g, (_, c, n) => { n = n.trim().split(/[ ,]+/).map(Number); if (c === 'M') p.moveTo(...n); if (c === 'L') p.lineTo(...n); if (c === 'Q') p.quadraticCurveTo(...n); if (c === 'C') p.bezierCurveTo(...n); return '' }); return p.toShapes() }
// One letter as a solid, centred on itself. Returns the geometry and where it stands on the line.
export function letter(face, c, cap, depth, bevel = .02) {
  const key = [face, c, cap, depth, bevel].join(); if (cache.has(key)) return cache.get(key)
  let shapes, k, wide; if (face === 'slice') { const rings = CUT[c].map(r => r.map(([x, y]) => new THREE.Vector2(x, 149 - y))), s = new THREE.Shape(rings[0]); s.holes = rings.slice(1).map(r => new THREE.Path(r)); shapes = [s]; k = cap / 149; wide = 168 * k } else { const [w, d] = GLYPHS[face][c]; shapes = outline(d); k = cap / CAP[face] / 1000; wide = w * k }
  const g = new THREE.ExtrudeGeometry(shapes, { depth: depth / k, bevelEnabled: bevel > 0, bevelSize: bevel / k * .6, bevelThickness: bevel / k, bevelOffset: -bevel / k * .6, bevelSegments: 1, curveSegments: 7 }); g.scale(k, k, k); g.translate(0, 0, -depth / 2); g.computeBoundingBox(); const b = g.boundingBox, mx = (b.min.x + b.max.x) / 2, my = (b.min.y + b.max.y) / 2; g.translate(-mx, -my, 0)
  const out = { g: crisp(g, 34), wide, mx, my, w: b.max.x - b.min.x, h: b.max.y - b.min.y }; cache.set(key, out); return out
}

// ---- things
// A body lives at its home and is pulled back to it. free: it falls first, and comes home later.
export class Body {
  constructor(o) { Object.assign(this, { name: 'thing', mass: 1, spring: 26, drag: 3.2, turn: 20, turnDrag: 2.6, r: .5, free: false, hits: true, sound: 'bell', gain: .3, rate: 1, kick: 5, reach: 1e3, pinned: false }, o); this.home ??= V(); this.homeQ ??= new THREE.Quaternion(); this.p = this.home.clone(); this.last = this.home.clone(); this.q = this.homeQ.clone(); this.lastQ = this.homeQ.clone(); this.v = V(); this.w = V(); this.scale ??= V(1, 1, 1); this.loose = 0 }
  push(f, at) { this.v.addScaledVector(f, 1 / this.mass); if (at) { a3.copy(at).sub(this.p).cross(f).multiplyScalar(1.6 / this.mass / Math.max(.2, this.r * this.r)); this.w.add(a3) } if (this.free) this.loose = 3.2 }
  put() { if (this.mesh) { this.mesh.matrix.compose(this.p, this.q, this.scale); this.mesh.matrixWorldNeedsUpdate = true } else this.set?.(m4.compose(this.p, this.q, this.scale), this) }
}
function solve(world, dt) {
  const list = world.bodies, held = world.held; for (const b of list) { b.p.add(a3.copy(b.home).sub(b.last)); b.last.copy(b.home); q4.copy(b.homeQ).multiply(b.lastQ.invert()); b.q.premultiply(q4); b.lastQ.copy(b.homeQ) }
  const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n
  for (let s = 0; s < n; s++) {
    for (const b of list) {
      const grabbed = held?.body === b; if (b.loose > 0 && !grabbed) { b.loose -= h; b.v.y -= (world.gravity ?? 9) * h; b.v.multiplyScalar(Math.exp(-h * .25)); b.w.multiplyScalar(Math.exp(-h * .5)) }
      else { const k = grabbed ? .15 : b.free ? .45 : 1; b.v.addScaledVector(a3.copy(b.home).sub(b.p), b.spring * k * h).multiplyScalar(Math.exp(-h * b.drag * (grabbed ? 2.2 : 1)))
        // Turn back to the home angle along the shortest way.
        q4.copy(b.q).invert().premultiply(b.homeQ); if (q4.w < 0) q4.set(-q4.x, -q4.y, -q4.z, -q4.w); const s2 = Math.hypot(q4.x, q4.y, q4.z), ang = 2 * Math.atan2(s2, q4.w); if (s2 > 1e-5) b.w.addScaledVector(a3.set(q4.x, q4.y, q4.z).divideScalar(s2), ang * b.turn * (b.free && !grabbed ? .6 : 1) * h); b.w.multiplyScalar(Math.exp(-h * b.turnDrag)) }
      if (grabbed) { b3.copy(held.local).applyQuaternion(b.q); a3.copy(held.to).sub(b.p).sub(b3); const stiff = held.stiff ?? 90; b.v.addScaledVector(a3, stiff * h / Math.sqrt(b.mass)); b.w.addScaledVector(c3.copy(b3).cross(a3), 34 * h / Math.max(.3, b.r)); b.v.multiplyScalar(Math.exp(-h * 9)); b.w.multiplyScalar(Math.exp(-h * 3)) }
      if (b.pinned) b.v.set(0, 0, 0); if (b.axis) { const along = b.v.dot(b.axis); b.v.copy(b.axis).multiplyScalar(along) } if (b.hinge) { const a = b.w.dot(b.hinge); b.w.copy(b.hinge).multiplyScalar(a) }
      const sp = b.v.length(); if (sp > 26) b.v.multiplyScalar(26 / sp); b.p.addScaledVector(b.v, h); const wl = b.w.length(); if (wl > 1e-4) { if (wl > 16) b.w.multiplyScalar(16 / wl); q4.setFromAxisAngle(a3.copy(b.w).normalize(), Math.min(wl, 16) * h); b.q.premultiply(q4).normalize() }
      if (b.limit) { a3.copy(b.p).sub(b.home); const l = a3.length(); if (l > b.limit) { b.p.copy(b.home).addScaledVector(a3, b.limit / l); b.v.multiplyScalar(.6) } }
      if (b.hits) { const y = world.floor ? world.floor(b.p.x, b.p.z) : 0, low = y + b.r * (b.low ?? 1); if (b.p.y < low && b.home.y >= low - .01) { b.p.y = low; if (b.v.y < 0) { if (b.v.y < -1.6 && b.loose > 0) world.thud?.(b, -b.v.y); b.v.y *= -(b.bounce ?? .38) } const f = Math.exp(-h * 3); b.v.x *= f; b.v.z *= f; if (b.loose > 0) { b.w.lerp(a3.set(b.v.z / b.r, b.w.y * .5, -b.v.x / b.r), 1 - f) } } }
    }
    for (let i = 0; i < list.length; i++) { const a = list[i]; if (!a.hits) continue; for (let j = i + 1; j < list.length; j++) { const b = list[j]; if (!b.hits || a.group && a.group === b.group && a.loose <= 0 && b.loose <= 0 && held?.body !== a && held?.body !== b) continue; const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z, r = (a.r + b.r) * .92, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= r * r || d2 < 1e-9) continue
      // Things that stand closer than this at home are allowed to.
      if (a.home.distanceToSquared(b.home) < r * r * 1.02 && a.loose <= 0 && b.loose <= 0) continue; const d = Math.sqrt(d2), o = (r - d) / d * .5, ma = b.mass / (a.mass + b.mass) * 2, mb = 2 - ma; a.p.x -= dx * o * ma; a.p.y -= dy * o * ma; a.p.z -= dz * o * ma; b.p.x += dx * o * mb; b.p.y += dy * o * mb; b.p.z += dz * o * mb
      const rel = ((b.v.x - a.v.x) * dx + (b.v.y - a.v.y) * dy + (b.v.z - a.v.z) * dz) / d; if (rel < 0) { const j2 = -rel * .8; a3.set(dx, dy, dz).multiplyScalar(j2 / d); a.v.addScaledVector(a3, -ma * .5); b.v.addScaledVector(a3, mb * .5); if (rel < -1.2) { if (a.free) a.loose = Math.max(a.loose, 2.6); if (b.free) b.loose = Math.max(b.loose, 2.6); world.knock?.(a, b, -rel) } } } }
  }
  for (const b of list) b.put()
}

export function world(o) {
  const scene = new THREE.Scene(), sparks = new THREE.Scene(), layers = [new THREE.Scene(), new THREE.Scene()], camera = o.camera ?? new THREE.PerspectiveCamera(o.fov ?? 32, 16 / 9, .2, 520), ray = new THREE.Raycaster(), rnd = random(o.seed ?? 7)
  const rig = { yaw: 0, pitch: 0, zoom: 1, vy: 0, vp: 0, zoomTo: 1, ...o.rig }, look = { ...{ fog: [14, .02, 0, .5], sun: [-.4, .7, .5], sunC: '#fff6e2', shadeC: '#8f97b8', deepC: '#6d7396', rimC: '#ffffff', fogC: '#aab4c4', dots: 1 }, ...o.tone }, sway = new THREE.Vector2(), target = V(...o.at), lim = { yaw: 3.2, up: 1.1, down: .12, near: .45, far: 1.7, ...o.limit }
  const w = { scene, sparks, glass: layers, camera, bodies: [], picks: [], sounds: [], rnd, rig, clock: 0, tone, bed: o.bed ?? 'rain', cues: o.cues ?? [], focus: 10, range: o.range ?? 6, power: o.power ?? .5, reach: o.reach ?? [40, 80], pen: o.pen ?? null, vig: o.vig ?? .32, warm: o.warm ?? .6, bloom: o.bloom ?? .5, flare: (o.bloom ?? .5) > .8 ? 1.5 : .1, also: [], rush: 0, hot: -1, held: null, burst: new THREE.Vector4(.5, .5, 9, 0), shadow: o.shadow ? { at: V(...o.shadow.at), r: o.shadow.r } : null, mirror: o.mirror ?? null, dial: 0, dialTo: 0, shift: 0, shiftY: 0, look, ground: o.ground ?? 0,
    add(g, m, x = 0, y = 0, z = 0, p = scene) { const s = new THREE.Mesh(g, m); s.position.set(x, y, z); s.frustumCulled = false; p.add(s); return s },
    // Make a mesh a thing. Its place now is its home.
    body(mesh, more = {}) { mesh.updateMatrix(); mesh.geometry.computeBoundingSphere(); const b = new Body({ mesh, home: mesh.position.clone(), homeQ: mesh.quaternion.clone(), scale: mesh.scale.clone(), r: mesh.geometry.boundingSphere.radius * .7, part: mesh.material.part, ...more }); mesh.matrixAutoUpdate = false; mesh.userData.body = b; w.bodies.push(b); w.picks.push(mesh); return b },
    // Many copies of one mesh, each its own thing.
    swarm(g, m, items, more = {}) { const mesh = instances(g, m, items.map(i => ({ matrix: new THREE.Matrix4().makeTranslation(...i.at), tint: i.tint, seed: i.seed }))); (more.parent ?? scene).add(mesh); g.computeBoundingSphere(); mesh.userData.bodies = items.map((i, n) => { const b = new Body({ r: g.boundingSphere.radius * .8, ...more, home: V(...i.at), homeQ: i.q ?? new THREE.Quaternion(), scale: V(1, 1, 1).multiplyScalar(i.scale ?? 1), part: pid(n), n, ...i.more, set: M => mesh.setMatrixAt(n, M) }); w.bodies.push(b); return b }); w.picks.push(mesh); w.swarms = [...(w.swarms || []), mesh]; return mesh },
    // A line of type standing in the world, one body per letter.
    letters(text, { face = 'sans', cap = 1, depth = .2, bevel = .02, at = [0, 0, 0], yaw = 0, pitch = 0, align = 'center', track = 0, down = false, color = '#222', mat, layer = scene, ...more } = {}) {
      const list = [...text].map(c => c === ' ' ? null : letter(face, c, cap, depth, bevel)), gap = cap * (face === 'slice' ? .21 : 0) + track, adv = list.map(l => l ? l.wide + gap : cap * .36), total = adv.reduce((a, b) => a + b, 0) - gap, out = []; let x = align === 'left' ? 0 : align === 'right' ? -total : -total / 2; const Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'))
      list.forEach((l, i) => { if (l) { const p = (down ? V(0, -i * (cap + gap + cap * .22), 0) : V(x + l.mx, l.my, 0)).applyQuaternion(Q).add(a3.set(...at)), m = mat ? mat(text[i], i) : toon(color, { shine: .3 }), s = w.add(l.g, m, p.x, p.y, p.z, layer); s.quaternion.copy(Q); out.push(w.body(s, { name: text[i], r: Math.max(l.w, l.h) * .46, mass: 1.4, free: true, group: text, sound: 'key', gain: .5, rate: .8 + i * .05, low: l.h / 2 / (Math.max(l.w, l.h) * .46), ...more })) } x += adv[i] }); out.total = total; return out },
    // Several meshes that move as one thing.
    group(g, more = {}) { g.updateMatrix(); const b = new Body({ mesh: g, home: g.position.clone(), homeQ: g.quaternion.clone(), scale: g.scale.clone(), r: 1, ...more }); g.matrixAutoUpdate = false; g.traverse(m => { if (m.isMesh && !m.userData.body) { m.userData.body = b; m.frustumCulled = false; if (!m.userData.air) { w.picks.push(m); b.part ??= m.material.part } } }); w.bodies.push(b); return b },
    // Small print on a sheet of air.
    label(wide, high, scale, draw, { color = '#ffffff', at = [0, 0, 0], yaw = 0, pitch = 0, roll = 0, glow = .6, two = true, parent = scene } = {}) { const t = canvasTexture(Math.round(wide * scale), Math.round(high * scale), g => { g.fillStyle = '#000'; g.fillRect(0, 0, wide * scale, high * scale); g.fillStyle = g.strokeStyle = '#fff'; g.scale(scale, scale); draw(g) }), m = shader('uniform sampler2D ink; uniform vec3 color; uniform float glow; void main() { float a = texture(ink, vUv).r; if (depthPass > .5) discard; if (a < .42) discard; paper(air(mix(color * mix(shadeC, sunC, .6), color, glow), vW), vVN, vPid, 0.); }', { ink: v(t), color: { value: new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace) }, glow: v(glow) }, { side: two ? THREE.DoubleSide : THREE.FrontSide }); const s = w.add(new THREE.PlaneGeometry(wide / 100, high / 100), m, ...at, parent); s.rotation.set(pitch, yaw, roll, 'YXZ'); s.userData.air = true; return s },
    sound(name, gain = .4, rate = 1, delay = 0) { w.sounds.push([name, gain, rate, delay]) },
    ring(x, z, f = 1) { const R = tone.rings.value; R.unshift(R.pop()); R[0].set(x, z, 0, f) },
    pow(point, f = 1) { a3.copy(point).project(camera); w.burst.set(a3.x * .5 + .5, a3.y * .5 + .5, 0, f) },
    // ---- hands
    aim(ndc) { ray.setFromCamera(ndc, camera); return ray.ray },
    find(ndc) { ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(w.picks, false).find(h => h.object.visible); if (!h) return null; const body = h.object.userData.bodies ? h.object.userData.bodies[h.instanceId] : h.object.userData.body; return { body, point: h.point } },
    earth(ndc, far = 60) { ray.setFromCamera(ndc, camera); const d = ray.ray.direction, p = ray.ray.origin; if (d.y > -.01) return null; const k = (w.ground - p.y) / d.y; return k < far ? V().copy(p).addScaledVector(d, k) : null },
    hover(ndc) { if (w.held) return true; const h = w.find(ndc); w.hot = h ? h.body.part ?? -1 : -1; w.over = h; return !!h },
    down(ndc) { const h = w.find(ndc); w.press0 = { at: w.clock, ndc: ndc.clone(), hit: h }; if (h && !h.body.fixed) { const b = h.body; w.hot = b.part ?? -1; w.held = { body: b, local: h.point.clone().sub(b.p).applyQuaternion(b.q.clone().invert()), to: h.point.clone(), plane: new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()), h.point) }; b.loose = 0; w.grab?.(b, h.point); return 'grab' } return h ? 'press' : 'orbit' },
    drag(ndc, dx, dy) { if (w.held) { ray.setFromCamera(ndc, camera); const p = ray.ray.intersectPlane(w.held.plane, a3); if (p) { w.held.to.copy(p); const y = (w.floor ? w.floor(p.x, p.z) : w.ground) + .05; if (w.held.to.y < y) w.held.to.y = y } return } rig.vy = -dx * 2.6; rig.vp = dy * 1.7; rig.yaw += rig.vy; rig.pitch += rig.vp; rig.live = w.clock },
    cancel() { const b = w.held?.body; if (b?.free) b.loose = 2.8; w.held = w.press0 = null },
    // A short press is a hit; a long one was a throw.
    up(ndc) { const s = w.press0, b = w.held?.body; w.held = null; if (!s) return; w.press0 = null; const short = w.clock - s.at < .32 && s.ndc.distanceTo(ndc) < .03; if (b && !short) { if (b.free) b.loose = 2.8; w.toss?.(b); return } if (!short) return
      if (s.hit) { const h = s.hit, c = h.body; if (c.she) { c.she.wave(); c.she.jump() } ray.setFromCamera(ndc, camera); if (w.hit?.(c, h.point, ray.ray.direction) !== true) { a3.copy(ray.ray.direction); const f = V(a3.x, Math.max(a3.y, 0) + (c.free ? .55 : .08), a3.z).multiplyScalar(c.kick * Math.sqrt(c.mass)); c.push(f, h.point) } w.pow(h.point, 1); w.sound(c.sound, c.gain, c.rate * (.97 + rnd() * .06)); return }
      const g = w.earth(ndc); if (g) { w.ring(g.x, g.z, 1); for (const c of w.bodies) { const d = Math.hypot(c.p.x - g.x, c.p.z - g.z); if (d < 3.4 && c.p.y - w.ground < 3.2 && !c.calm) c.push(V((c.p.x - g.x) / (d + .3), c.free ? 1.3 : .25, (c.p.z - g.z) / (d + .3)).multiplyScalar(3.2 * (1 - d / 3.4) * Math.sqrt(c.mass))) } w.pow(g, .7) } w.tap?.(g, ndc) },
    wheel(d) { rig.zoomTo = clamp(rig.zoomTo * Math.exp(d), lim.near, lim.far) },
    home() { rig.back = true; rig.zoomTo = 1 }, steer(d) { w.dialTo = clamp(w.dialTo + d * .25, -1, 1); w.sound('key', .22, 1 + w.dialTo * .3) },
    offset() { const A = camera.aspect; if (w.shift || w.shiftY || w.shifted) { camera.setViewOffset(1000 * A, 1000, w.shift * 500 * A, w.shiftY * 500, 1000 * A, 1000); w.shifted = true } },
    enter() { rig.yaw = o.enter?.[0] ?? .5; rig.pitch = o.enter?.[1] ?? .12; rig.zoom = o.enter?.[2] ?? 1.5; rig.zoomTo = 1; rig.vy = rig.vp = 0; rig.back = true; w.hot = -1; w.held = null; w.apply() },
    apply() { const T = tone; T.sunC.value.setStyle(look.sunC, THREE.LinearSRGBColorSpace); T.shadeC.value.setStyle(look.shadeC, THREE.LinearSRGBColorSpace); T.deepC.value.setStyle(look.deepC, THREE.LinearSRGBColorSpace); T.rimC.value.setStyle(look.rimC, THREE.LinearSRGBColorSpace); T.fogC.value.setStyle(look.fogC, THREE.LinearSRGBColorSpace); T.fog.value.set(...look.fog); T.dots.value = look.dots; T.poke.value.set(0, -99, 0, 0); for (const r of T.rings.value) r.set(0, 0, 99, 0) },
    update(t, k, pointer, wind, dt, lap = 0) {
      w.clock += dt; shared.sun.value.set(...look.sun).normalize(); w.dial += (w.dialTo - w.dial) * settle(dt, 3); tone.dial.value = w.dial; for (const r of tone.rings.value) r.z += dt; w.burst.z += dt; if (w.burst.z > .5) w.burst.w = 0
      const g = pointer.live ? w.earth(pointer) : null; w.poke = g; w.aimAt = pointer.live && !w.press0 ? w.aim(pointer) : null; const P = tone.poke.value; if (g) { P.x += (g.x - P.x) * settle(dt, 12); P.z += (g.z - P.z) * settle(dt, 12); P.y = w.ground } P.w += ((g ? 1 : 0) - P.w) * settle(dt, 5)
      w.tick?.(t, k, dt, pointer, wind, lap); solve(w, dt); for (const s of w.swarms || []) { s.instanceMatrix.needsUpdate = true; s.boundingSphere = null } w.late?.(t, k, dt, pointer); for (const f of w.also) f(dt, t)
      // The camera: where you left it, breathing a little.
      if (!w.press0) { rig.vy *= Math.exp(-dt * 4.5); rig.vp *= Math.exp(-dt * 4.5); rig.yaw += rig.vy * dt * 14; rig.pitch += rig.vp * dt * 14 } else if (w.press0 && !w.held) { rig.back = false; rig.vy *= Math.exp(-dt * 12); rig.vp *= Math.exp(-dt * 12) }
      if (rig.back) { const e = settle(dt, 2.1); rig.yaw += (Math.round(rig.yaw / TAU) * TAU - rig.yaw) * e; rig.pitch += -rig.pitch * e } rig.zoom += (rig.zoomTo - rig.zoom) * settle(dt, 2.6)
      if (lim.yaw < 3) rig.yaw = clamp(rig.yaw, -lim.yaw, lim.yaw); const P0 = (o.from?.[1] ?? .15); rig.pitch = clamp(rig.pitch, lim.down - P0, lim.up - P0); sway.lerp(pointer, settle(dt, 2.4)); if (o.camera) return
      const A = camera.aspect, tall = A < 1, [fw, fh] = tall ? [o.frame[0] * (o.tight ?? .90), o.frame[1]] : o.frame, tan = Math.tan(camera.fov * Math.PI / 360), dist = Math.max(fh / 2 / tan, fw / 2 / tan / (A * (1 - Math.abs(w.shift) * (tall ? 0 : .8)))) * rig.zoom, thick = Math.max(0, dist - Math.max(o.frame[1] / 2 / tan, o.frame[0] / 2 / tan / 1.78)), yaw = (o.from?.[0] ?? 0) + rig.yaw + sway.x * -.055 + .035 * Math.sin(t * W30) * (w.drift ?? 1), pit = P0 + rig.pitch - sway.y * .035 + .012 * Math.sin(t * W30 * 2 + 1)
      const T = a3.copy(tall && o.tallAt ? b3.set(...o.tallAt) : target); if (w.follow) T.add(w.follow); camera.position.set(T.x + Math.sin(yaw) * Math.cos(pit) * dist, Math.max(T.y + Math.sin(pit) * dist, w.ground + (o.lowest ?? .25)), T.z + Math.cos(yaw) * Math.cos(pit) * dist); camera.up.copy(UP); camera.lookAt(T); if (w.shake > .002) { camera.position.x += Math.sin(w.clock * 71) * w.shake * .05; camera.position.y += Math.sin(w.clock * 93) * w.shake * .05; w.shake *= Math.exp(-dt * 6) }
      w.offset(); camera.updateMatrixWorld(true); w.focus = camera.position.distanceTo(w.focusAt ?? T); w.dist = dist; tone.fog.value.x = look.fog[0] + thick
    } }
  return w
}

// A field of billows: spheres cut flat underneath, lit like one mass.
export function billows(w, list, { light = '#ffffff', parent = w.scene, soft = .55 } = {}) {
  const items = []; for (const [x, y, z, s, n = 26] of list) for (let i = 0; i < n; i++) { const a = w.rnd() * TAU, r = Math.sqrt(w.rnd()), h = (1 - r) * (.4 + w.rnd() * .9), k = s * (.20 + .22 * w.rnd()) * (1.15 - r * .55); items.push({ matrix: new THREE.Matrix4().compose(V(x + Math.cos(a) * r * s * 1.05, y + h * s * .55 + k * .3, z + Math.sin(a) * r * s * .5), new THREE.Quaternion(), V(k, k * .92, k)), tint: [x, y + s * .22, z] }) }
  const m = instances(new THREE.IcosahedronGeometry(1, 3), shader('uniform vec3 color; uniform float soft; void main() { if (depthPass > .5) discard; vec3 n = normalize(mix(normalize(vN), normalize(vW - vTint), soft)); n = normalize(n + (vnoise3(vW.xy * .35 + vW.z * .2) - .5) * .5); float l = dot(n, sun), a = smoothstep(.12, .16, l), b = smoothstep(-.22, -.18, l); vec3 c = mix(color * deepC, color * shadeC, b); c = mix(c, color * sunC, a); c += sunC * .10 * smoothstep(.62, .68, l); paper(air(c, vW), vec3(0., 0., 1.), vPid, 0.); }', { color: { value: new THREE.Color().setStyle(light, THREE.LinearSRGBColorSpace) }, soft: v(soft) }), items); m.userData.air = true; parent.add(m); return m
}

// Dust, foam, thrown snow: small lit balls that grow, slow down and go out.
export function puffs(w, n, material, { shape = new THREE.IcosahedronGeometry(1, 1), gravity = 0, drag = 1.6, grow = 1.4, floor = null } = {}) {
  const P = Array.from({ length: n }, () => ({ p: V(0, -99, 0), v: V(), life: 0, max: 1, s: 0, r: Math.random() * 6 })), m = instances(shape, material, P.map((_, i) => ({ matrix: new THREE.Matrix4(), seed: i / n }))), o = new THREE.Object3D(); w.scene.add(m); let at = 0
  w.also.push(dt => { P.forEach((q, i) => { if (q.life > 0) { q.life -= dt; q.v.multiplyScalar(Math.exp(-dt * drag)); q.v.y -= gravity * dt; q.p.addScaledVector(q.v, dt); if (floor) { const y = floor(q.p.x, q.p.z); if (q.p.y < y) q.p.y = y } } const k = Math.max(0, q.life / q.max), s = k > 0 ? q.s * Math.min(1, (1 - k) * 9) * (1 + (1 - k) * grow) * Math.min(1, k * 2.6) : 0; o.position.copy(q.p); o.rotation.set(q.r, q.r * 2 + k, 0); o.scale.setScalar(Math.max(s, 1e-5)); o.updateMatrix(); m.setMatrixAt(i, o.matrix) }); m.instanceMatrix.needsUpdate = true })
  return { emit(p, v, size, life = 1) { const q = P[at = (at + 1) % n]; q.p.copy(p); q.v.copy(v); q.s = size; q.life = q.max = life }, burst(p, count, speed, size, life = 1, up = 1) { for (let i = 0; i < count; i++) { const a = Math.random() * TAU, r = Math.random(); this.emit(a3.copy(p), b3.set(Math.cos(a) * r * speed, (.3 + Math.random()) * speed * up * .6, Math.sin(a) * r * speed), size * (.5 + Math.random()), life * (.6 + Math.random() * .7)) } } }
}

// Light with no body: drawn over the ink, added to what is there, hidden behind solid things. frag sets c from q (uv), vW and vK.
export function lightMesh(w, geometry, frag, { head = '', bend = '', uniforms = {}, soft = .2 } = {}) {
  const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { ...shared, near: v(.1), far: v(100), dial: tone.dial, ...uniforms },
    vertexShader: COMMON + `uniform float dial; ${head} in float k; out vec2 q; out vec3 vW; out float vK; out vec4 vC; void main() { vec4 w = modelMatrix * vec4(position, 1.); q = uv; vK = k; ${bend} vW = w.xyz; vC = projectionMatrix * viewMatrix * w; gl_Position = vC; }`,
    fragmentShader: COMMON + `uniform float dial, near, far; uniform sampler2D sceneDepth; uniform vec4 mesh; ${head} in vec2 q; in vec3 vW; in float vK; in vec4 vC; out vec4 o; void main() { vec2 at0 = vC.xy / vC.w * .5 + .5; float z0 = near * far / (far - texture(sceneDepth, at0).r * (far - near)), open = smoothstep(0., ${soft.toFixed(3)}, z0 - vC.w); vec3 c = vec3(0.); ${frag} o = vec4(c * open * (1. - .7 * step(distance(vW, mesh.xyz), mesh.w)), 0.); }` })); if (!geometry.attributes.k) geometry.setAttribute('k', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(1), 1)); m.frustumCulled = false; w.sparks.add(m); return m
}
// A skin over cross-sections: each one a list of points, all the same length.
export function loft(rings, { close = true, caps = true, crease = 32 } = {}) { const p = [], n = rings[0].length, tri = (a, b, c) => p.push(...a, ...b, ...c); for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n - (close ? 0 : 1); j++) { const k = (j + 1) % n, a = rings[i][j], b = rings[i][k], c = rings[i + 1][k], d = rings[i + 1][j]; tri(a, b, c); tri(a, c, d) } if (caps) for (const [r, f] of [[rings[0], 1], [rings.at(-1), 0]]) { const m = [0, 1, 2].map(i => r.reduce((s, q) => s + q[i], 0) / n); for (let j = 0; j < n; j++) { const k = (j + 1) % n; f ? tri(m, r[k], r[j]) : tri(m, r[j], r[k]) } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return crisp(g, crease) }

// The two rooms that already had a camera of their own: it keeps moving as it did, and yours is added to it.
export function graft(old, o) {
  const w = world({ at: [0, 0, 0], camera: old.camera, from: [0, 0], bed: old.bed, cues: old.cues, enter: [.3, .06, 1.35], ...o }), d = V(), S = new THREE.Spherical(), out = []; w.scene.add(old.scene); w.sparks.add(old.sparks); w.streak = old.streak; w.wide = o.wide ?? .7
  old.frame = (camera, look) => { const A = camera.aspect, fit = Math.max(1, 16 / 9 / A * w.wide); S.setFromVector3(d.copy(camera.position).sub(look)); S.theta += w.rig.yaw; S.phi = clamp(S.phi - w.rig.pitch, .25, 1.545); S.radius *= w.rig.zoom * fit * (1 + Math.abs(w.shift) * .4); const z = camera.rotation.z; camera.position.copy(look).add(d.setFromSpherical(S)); if (o.lowest) camera.position.y = Math.max(o.lowest, camera.position.y); camera.lookAt(look); w.offset(); camera.updateMatrixWorld(true) }
  const find = w.hover; w.hover = ndc => { const mine = find(ndc), his = mine ? null : old.pick(ndc); w.over = mine ? w.over : null; return mine || !!his }
  const first = w.tap; w.tap = (g, ndc) => { first?.(g, ndc); const r = old.press(ndc); if (!r) return; if (r.go !== undefined) w.go = r.go; if (r.also) w.sound(r.also, r.alsoGain, 1); w.sound(r.sound, r.gain, r.rate || 1) }
  w.steer = k => { w.dialTo = clamp(w.dialTo + k * .34, -1, 1); old.steer(k) }
  const tick = w.tick; w.tick = (t, k, dt, pointer, wind, lap) => { old.update(t, k, pointer, wind, dt, lap); w.look.sun = shared.sun.value.toArray(); w.focus = old.focus; w.range = old.range; tick?.(t, k, dt, pointer, wind, lap); w.extra?.(t, k, dt, pointer, wind) }
  return w
}

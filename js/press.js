// The press: runs one sheet's shader into a picture the stage can hang.
import * as THREE from '../vendor/three.module.min.js'
import { GLSL, W, H, plates, digits, fieldTexture } from './kit.js'
import { FIELDS } from './sheets/fields.js'

const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3))
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true
let strip = null

export class Press {
  constructor(renderer) { this.r = renderer; this.scale = 0; this.made = new Map(); this.taps = Array.from({ length: 4 }, () => ({ x: 0, y: 0, at: -99, force: 0 })); this.slot = 0; this.ptr = new THREE.Vector2(463, 600); this.hot = 0; this.stir = 0 }
  size(scale) { scale = Math.round(Math.max(.4, Math.min(1.7, scale)) * 20) / 20; if (scale === this.scale) return; this.scale = scale; this.out?.dispose()
    const t = this.out = new THREE.WebGLRenderTarget(Math.round(W * scale), Math.round(H * scale), { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); t.texture.anisotropy = 8 }
  make(sheet) {
    if (this.made.has(sheet.slug)) return this.made.get(sheet.slug)
    strip ||= digits(); const v = value => ({ value })
    const u = { T: v(0), hot: v(0), stir: v(0), px: v(1), M: v(this.ptr), tilt: v(new THREE.Vector2()), K: v(this.taps.map(() => new THREE.Vector4())), A: v(sheet.a ? plates(sheet.a) : none), B: v(sheet.b ? plates(sheet.b) : none), F: v(sheet.field ? fieldTexture(FIELDS[sheet.field]) : none), D: v(strip), S: v(none), ...(sheet.uniforms?.() || {}) }
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'out vec2 uvs; void main() { uvs = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: GLSL + sheet.glsl + '\nvoid main() { vec2 p = vec2(uvs.x * 927., 1200. - uvs.y * 1200.); oC = vec4(clamp(sheet(p), 0., 1.), 1.); }' })
    const mesh = new THREE.Mesh(tri, m); mesh.frustumCulled = false; const scene = new THREE.Scene(); scene.add(mesh); const kit = { u, scene, model: sheet.model?.(this.r) }; this.made.set(sheet.slug, kit); return kit
  }
  // Build and compile a sheet before it is needed.
  warm(sheet) { const kit = this.make(sheet); return this.r.compileAsync(kit.scene, flat) }
  tap(x, y, force = 1) { const t = this.taps[this.slot++ % 4]; t.x = x; t.y = y; t.at = this.clock; t.force = force }
  // t: seconds into the 30 second loop. tilt: how far the plate leans, -1 to 1.
  render(sheet, t, clock, tilt, stir = 0) {
    this.clock = clock; const kit = this.make(sheet), u = kit.u
    u.T.value = t; u.hot.value = this.hot; u.stir.value = stir; u.px.value = 1 / this.scale; u.tilt.value.copy(tilt); this.taps.forEach((k, i) => u.K.value[i].set(k.x, k.y, clock - k.at, k.force))
    if (kit.model) u.S.value = kit.model.render(t, this.ptr, this.hot, this.scale, stir)
    sheet.update?.(u, t, this); this.r.setRenderTarget(this.out); this.r.render(kit.scene, flat); return this.out.texture
  }
}

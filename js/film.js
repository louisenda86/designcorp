// From cels to film: ink the edges, focus the lens, then expose, bloom and grain.
import * as THREE from '../vendor/three.module.min.js'
import { NOISE, shared } from './paint.js'

const tri = new THREE.BufferGeometry()
tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3))
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
function pass(fragment, uniforms) {
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms,
    vertexShader: 'out vec2 uvs; void main() { uvs = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'precision highp float; in vec2 uvs; out vec4 o;\n' + fragment })
  const mesh = new THREE.Mesh(tri, m); mesh.frustumCulled = false; const scene = new THREE.Scene(); scene.add(mesh)
  return { u: uniforms, render(r, target) { r.setRenderTarget(target); r.render(scene, flat) } }
}
const v = x => ({ value: x })
const target = (w, h, extra) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, ...extra })

export class Film {
  constructor(renderer) {
    this.r = renderer; renderer.autoClear = false
    this.lens = { near: v(.1), far: v(100), focus: v(10), range: v(1), power: v(1) }
    this.ink = pass(`uniform sampler2D image, lines; uniform highp sampler2D depth; uniform vec2 px; uniform float near, far, focus, range, power, width, hot; uniform vec4 pen; uniform vec2 reach; uniform vec3 live; ${NOISE}
      float lin(float z) { return near * far / (far - z * (far - near)); }
      void main() {
        vec3 c = texture(image, uvs).rgb; vec4 m = texture(lines, uvs); float z = lin(texture(depth, uvs).r);
        // The nib presses and lifts: line weight drifts along the contour.
        float nib = width * (.72 + .62 * vnoise(uvs * vec2(178., 100.)));
        float e = 0., nearest = z, amount = m.a, held = step(abs(m.b - hot), .0019);
        for (int i = 0; i < 4; i++) { vec2 d = i == 0 ? vec2(1, .35) : i == 1 ? vec2(-.35, 1) : i == 2 ? vec2(.8, -.8) : vec2(.8, .8); d *= px * nib;
          vec4 a = texture(lines, uvs + d), b = texture(lines, uvs - d); float za = lin(texture(depth, uvs + d).r), zb = lin(texture(depth, uvs - d).r);
          amount = max(amount, max(a.a, b.a)); nearest = min(nearest, min(za, zb));
          held = max(held, max(step(abs(a.b - hot), .0019), step(abs(b.b - hot), .0019)));
          float part = step(.0019, abs(a.b - b.b)); vec2 n = a.rg - b.rg;
          float crease = smoothstep(.20, .34, length(n)) * .75, gap = smoothstep(.035, .07, abs(za - zb) / min(za, zb));
          e += max(max(part, gap) * max(a.a, b.a), crease * min(a.a, b.a)); }
        e = min(e * .44, 1.) * smoothstep(reach.y, reach.x, nearest);
        vec3 inkColor = mix(c * .16 + vec3(.040, .026, .024), pen.rgb, pen.a); inkColor = mix(inkColor, live, held); // what the pointer holds is drawn in orange
        c = mix(c, inkColor, clamp(e, 0., 1.) * .93);
        float s = z - focus, blur = sign(s) * max(abs(s) - range, 0.) / z * power;
        o = vec4(c, clamp(blur, -1., 1.) * .5 + .5);
      }`, { image: v(null), lines: v(null), depth: v(null), px: v(new THREE.Vector2()), width: v(1), hot: v(-1), pen: v(new THREE.Vector4(0, 0, 0, 0)), reach: v(new THREE.Vector2(20, 34)), live: v(new THREE.Vector3(1., .42, .16)), ...this.lens })
    this.bokeh = pass(`uniform sampler2D image; uniform vec2 px; uniform float flare; const float REACH = 13.;
      void main() {
        vec4 mid = texture(image, uvs); float cm = (mid.a * 2. - 1.) * REACH, size = abs(cm); vec3 sum = mid.rgb; float n = 1., halo = size;
        float ang = 0., r = .8;
        for (int i = 0; i < 58; i++) {
          ang += 2.39996323; r += 1.6 / r; if (r > REACH) break;
          vec4 t = texture(image, uvs + vec2(cos(ang), sin(ang)) * px * r); float ct = (t.a * 2. - 1.) * REACH, st = abs(ct);
          if (ct > cm) st = min(st, size * 2.);
          float w = smoothstep(r - .7, r + .7, st); vec3 hot = t.rgb * (1. + flare * smoothstep(.55, 1.1, max(t.r, max(t.g, t.b))));
          sum += mix(sum / n, hot, w); n += 1.; if (ct < 0.) halo = max(halo, w * st);
        }
        o = vec4(sum / n, clamp(halo / REACH, 0., 1.));
      }`, { image: v(null), px: v(new THREE.Vector2()), flare: v(1.5) })
    this.join = pass(`uniform sampler2D image, soft; void main() { vec4 a = texture(image, uvs), b = texture(soft, uvs); float k = smoothstep(.04, .16, max(abs(a.a * 2. - 1.), b.a)); o = vec4(mix(a.rgb, b.rgb, k), 1.); }`, { image: v(null), soft: v(null) })
    // A long shutter: the nose holds still and the tail smears. Only drawn things (ink alpha) carry a smear.
    this.shutter = pass(`uniform sampler2D image, lines; uniform vec2 ends; uniform float reach, seed; ${NOISE}
      float smear(vec2 p) { return texture(lines, p).a * mix(.0012, 1., pow(smoothstep(ends.x, ends.y, p.x), 1.7)) * reach; }
      float still(float a) { return step(.10, a) * step(a, .18); } // a thing marked .14 stands outside the exposure
      void main() { if (still(texture(lines, uvs).a) > .5) { o = vec4(texture(image, uvs).rgb, 1.); return; } float own = smear(uvs), j = hash1(gl_FragCoord.xy + seed) - .5; vec3 sum = texture(image, uvs).rgb; float n = 1.; bool drawn = texture(lines, uvs).a > .3;
        for (int i = -14; i <= 14; i++) { if (i == 0) continue; float d = (float(i) + j) / 14. * reach; vec2 p = uvs + vec2(d, 0.); float s = smear(p), a = abs(d); float w = drawn ? (texture(lines, p).a > .3 ? smoothstep(max(own, s), max(own, s) * .8, a) : smoothstep(own, own * .8, a)) : texture(lines, p).a > .3 ? smoothstep(s, s * .8, a) : 1. - still(texture(lines, p).a); sum += texture(image, p).rgb * w; n += w; }
        o = vec4(sum / n, 1.); }`, { image: v(null), lines: v(null), ends: v(new THREE.Vector2()), reach: v(.08), seed: v(0) })
    this.down = pass(`uniform sampler2D image; uniform vec2 px; uniform float cut; void main() { vec3 s = texture(image, uvs).rgb * 4.;
      for (int i = 0; i < 4; i++) { vec2 d = vec2(i < 2 ? -1. : 1., i % 2 == 0 ? -1. : 1.); s += texture(image, uvs + d * px).rgb; } s /= 8.;
      if (cut > 0.) { float l = max(s.r, max(s.g, s.b)); s *= smoothstep(cut, cut + .55, l); s = min(s, vec3(3.)); } o = vec4(s, 1.); }`, { image: v(null), px: v(new THREE.Vector2()), cut: v(0) })
    this.up = pass(`uniform sampler2D image, add; uniform vec2 px; uniform float mixin; void main() { vec3 s = vec3(0.);
      for (int i = 0; i < 4; i++) { vec2 d = vec2(i < 2 ? -1. : 1., i % 2 == 0 ? -1. : 1.); s += texture(image, uvs + d * px).rgb * 2.; vec2 e = i < 2 ? vec2(i == 0 ? 2. : -2., 0.) : vec2(0., i == 2 ? 2. : -2.); s += texture(image, uvs + e * px).rgb; }
      o = vec4(texture(add, uvs).rgb + s / 12. * mixin, 1.); }`, { image: v(null), add: v(null), px: v(new THREE.Vector2()), mixin: v(1) })
    this.print = pass(`uniform sampler2D image, tight, wide; uniform float time, frame, fade, vig, warm, rush, bloom; uniform vec2 size, rushAt; uniform vec4 burst; ${NOISE}
      // Lines of force, cut like a comic artist cuts them: wedges that never quite reach the middle.
      float force(vec2 p, float n, float seed, float inner, float keep) { float a = (atan(p.y, p.x) / 6.2831853 + .5) * n, i = floor(a), h = hash1(vec2(i, seed)), g = hash1(vec2(i + 9., seed * 1.7)), r = length(p) - inner - g * .34; float w = smoothstep(.0, .5, r) * (.18 + .32 * h); return step(1. - keep, hash1(vec2(i, seed + 5.))) * smoothstep(w, w * .55, abs(fract(a) - .5)) * step(0., r); }
      vec3 curveUp(vec3 c) { return c / (1. + max(c - .78, 0.) * .72); }
      void main() {
        // The gate never holds the film quite still.
        float f12 = floor(frame / 2.); vec2 weave = (hash3(vec2(f12, 3.)).xy - .5) * vec2(.00042, .00066); vec2 uv = uvs + weave, c = uv - .5;
        vec2 fringe = c * dot(c, c) * .0026;
        vec3 col = vec3(texture(image, uv + fringe).r, texture(image, uv).g, texture(image, uv - fringe).b);
        vec3 a = texture(tight, uv).rgb, b = texture(wide, uv).rgb;
        // Light that passes through the emulsion comes back red.
        col += (a * vec3(.42, .33, .31) + b * mix(vec3(.34, .32, .30), vec3(.50, .27, .20), warm)) * bloom;
        col = curveUp(col);
        float l = dot(col, vec3(.3, .59, .11));
        col = mix(vec3(l), col, .93); col = mix(col, col * vec3(1.045, 1., .93), smoothstep(.3, .9, l) * warm); // warm lights
        col = col * vec3(.962, .960, .955) + vec3(.022, .029, .036) * (1. - smoothstep(0., .42, l));      // teal floor
        col *= 1. - vig * pow(smoothstep(.30, .98, length(c * vec2(1.02, 1.12))), 1.7);
        float A = size.x / size.y; if (burst.w > .01) { vec2 p = (uvs - burst.xy) * vec2(A, 1.); float age = burst.z, k = burst.w * smoothstep(.42, .10, age), f = force(p, 74., floor(frame / 2.) , .05 + age * .55, .55); float ring = smoothstep(.012, .004, abs(length(p) - .03 - age * .9)) * smoothstep(.3, .0, age); vec3 tint = l > .55 ? vec3(.05, .05, .07) : vec3(1., .97, .90); col = mix(col, tint, clamp(f * smoothstep(.62, .15, length(p)) + ring, 0., 1.) * k * .85); }
        if (rush > .01) { vec2 p = (uvs - rushAt) * vec2(A, 1.); float f = force(p, 120., floor(frame / 2.) + 40., .52 - .10 * rush, .34 * rush); col = mix(col, vec3(1., .98, .94), f * .42 * rush * smoothstep(.45, .95, length(p))); }
        vec2 g = uvs * size * (1080. / size.y); vec2 seed = hash3(vec2(frame, 11.)).xy * 517.;
        vec3 grain = (vnoise3(g * .62 + seed) - .5) * .9 + (vnoise3(g * .27 + seed.yx) - .5) * .5; float gl = dot(grain, vec3(.4));
        col += mix(vec3(gl), grain, .38) * (.030 + .105 * sqrt(max(l, 0.)) * (1. - .55 * l));
        // A speck of dust now and then.
        vec3 h = hash3(vec2(f12, 29.)); vec2 sp = (uvs - h.xy) * vec2(size.x / size.y, 1.); col = mix(col, vec3(.86, .84, .78), step(.90, h.z) * smoothstep(.0024, .0012, length(sp * vec2(1., 1. + h.x))) * .55);
        o = vec4(col * fade, 1.);
      }`, { image: v(null), tight: v(null), wide: v(null), time: shared.time, frame: v(0), fade: v(1), size: v(new THREE.Vector2()), vig: v(.5), warm: v(1), bloom: v(1), rush: v(0), rushAt: v(new THREE.Vector2(.5, .5)), burst: v(new THREE.Vector4()) })
    this.copy = pass('uniform sampler2D image; void main() { o = vec4(min(texture(image, uvs).rgb, vec3(4.)), 1.); }', { image: v(null) })
    this.sun = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100); this.glassy = new THREE.PerspectiveCamera()
  }
  resize(w, h, samples) {
    if (this.w === w && this.h === h && this.samples === samples) return
    this.dispose(); this.w = w; this.h = h; this.samples = samples
    const s = this.scene = new THREE.WebGLRenderTarget(w, h, { count: 2, samples, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })
    s.textures[1].type = THREE.UnsignedByteType; s.textures[1].minFilter = s.textures[1].magFilter = THREE.NearestFilter
    s.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); s.depthTexture.minFilter = s.depthTexture.magFilter = THREE.NearestFilter
    this.inked = target(w, h); this.half = target(w >> 1, h >> 1); this.full = target(w, h)
    this.mips = [2, 3, 4, 5, 6].map(k => target(Math.max(2, w >> k), Math.max(2, h >> k))); this.ups = this.mips.slice(0, 4).map(m => target(m.width, m.height))
    this.behind = target(w >> 1, h >> 1, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
    this.mirror = target(w >> 1, h >> 1, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
    const n = this.shadowSize = h > 800 ? 2048 : 1536; this.shade = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true }); this.shade.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); this.shade.depthTexture.minFilter = this.shade.depthTexture.magFilter = THREE.NearestFilter
    this.nothing ??= new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.nothing.needsUpdate = true
    shared.sceneDepth.value = s.depthTexture
  }
  dispose() { this.shade?.depthTexture.dispose(); for (const t of [this.scene, this.inked, this.half, this.full, this.behind, this.mirror, this.shade, ...(this.mips || []), ...(this.ups || [])]) t?.dispose() }
  // The sun looks first: whatever it cannot see is in shadow.
  shadows(scenes, { at, r, tone }) {
    const c = this.sun, sun = shared.sun.value; c.left = c.bottom = -r; c.right = c.top = r; c.near = .1; c.far = r * 5; c.position.copy(sun).multiplyScalar(r * 2.5).add(at); c.up.set(0, 1, 0); if (Math.abs(sun.y) > .98) c.up.set(0, 0, 1); c.lookAt(at); c.updateProjectionMatrix(); c.updateMatrixWorld(true)
    tone.shadowT.value = this.nothing; tone.depthPass.value = 1; this.r.setRenderTarget(this.shade); this.r.clear(); for (const s of scenes) this.r.render(s, c); tone.depthPass.value = 0
    tone.shadowM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); tone.shadowT.value = this.shade.depthTexture; tone.shadowS.value.set(this.shadowSize, r / this.shadowSize)
  }
  // The same scene from under the floor.
  reflect(scenes, camera, y, tone) {
    const m = this.glassy, p = new THREE.Vector3(), t = new THREE.Vector3(), u = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion); camera.getWorldPosition(p); camera.getWorldDirection(t).add(p); p.y = 2 * y - p.y; t.y = 2 * y - t.y; u.y = -u.y
    m.position.copy(p); m.up.copy(u); m.lookAt(t); m.near = camera.near; m.far = camera.far; m.projectionMatrix.copy(camera.projectionMatrix); m.projectionMatrixInverse.copy(camera.projectionMatrixInverse); m.updateMatrixWorld(true)
    tone.mirrorM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse)
    tone.mirrorT.value = this.nothing; tone.mirrorPass.value = 1; shared.clipY.value = y + .004; this.r.setRenderTarget(this.mirror); this.r.clear(); for (const s of scenes) this.r.render(s, m); tone.mirrorPass.value = 0; shared.clipY.value = -1e6; tone.mirrorT.value = this.mirror.texture
  }
  // scene: cels. glass: layers that bend what is behind them. sparks: additive lights drawn after focus, as a filter on the lens would.
  render(scene, sparks, camera, { focus, range, power, frame, fade = 1, output = null, streak = null, glass = null, tone = null, shadow = null, mirror = null, pen = null, reach = null, hot = -1, vig = .5, warm = 1, bloom = 1, flare = 1.5, rush = 0, rushAt = null, burst = null }) {
    const { r, w, h } = this, L = this.lens, px = (t, k = 1) => t.set(k / w, k / h), layers = (glass || []).filter(g => g.children.length)
    L.near.value = camera.near; L.far.value = camera.far; L.focus.value = focus; L.range.value = range; L.power.value = power
    if (tone) { tone.res.value.set(w, h); if (shadow) this.shadows([scene, ...layers], { ...shadow, tone }); if (mirror !== null) this.reflect([scene, ...layers], camera, mirror, tone) }
    if (tone) tone.viewProj.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert())
    r.setRenderTarget(this.scene); r.clear(); r.render(scene, camera)
    for (const g of layers) { tone.behind.value = this.nothing; this.copy.u.image.value = this.scene.textures[0]; this.copy.render(r, this.behind); tone.behind.value = this.behind.texture; r.setRenderTarget(this.scene); r.render(g, camera) }
    if (shared.mesh.value.w > .001) this.wires([scene, ...layers], camera)
    const I = this.ink.u; I.image.value = this.scene.textures[0]; I.lines.value = this.scene.textures[1]; I.depth.value = this.scene.depthTexture; px(I.px.value); I.width.value = 1.02 * h / 1080; I.hot.value = hot; pen ? I.pen.value.set(...pen) : I.pen.value.set(0, 0, 0, 0); reach ? I.reach.value.set(...reach) : I.reach.value.set(20, 34); this.ink.render(r, this.inked)
    const B = this.bokeh.u; B.image.value = this.inked.texture; B.flare.value = flare; B.px.value.set(h / w / 1080, 1 / 1080); this.bokeh.render(r, this.half)
    this.join.u.image.value = this.inked.texture; this.join.u.soft.value = this.half.texture; this.join.render(r, this.full); let main = this.full
    if (streak) { const S = this.shutter.u; S.image.value = this.full.texture; S.lines.value = this.scene.textures[1]; S.ends.value.set(streak.nose, streak.tail); S.reach.value = streak.reach; S.seed.value = frame % 97; this.shutter.render(r, this.inked); main = this.inked }
    if (sparks) { sparks.traverse(m => { if (m.material?.uniforms?.near) { m.material.uniforms.near.value = camera.near; m.material.uniforms.far.value = camera.far } }); r.setRenderTarget(main); r.render(sparks, camera) }
    let src = main.texture, sw = w, sh = h
    this.mips.forEach((m, i) => { const D = this.down.u; D.image.value = src; D.px.value.set((i ? 1 : 1.6) / sw, (i ? 1 : 1.6) / sh); D.cut.value = i ? 0 : .84; this.down.render(r, m); src = m.texture; sw = m.width; sh = m.height })
    for (let i = 3; i >= 0; i--) { const U = this.up.u, below = i === 3 ? this.mips[4] : this.ups[i + 1]; U.image.value = below.texture; U.add.value = this.mips[i].texture; U.px.value.set(.75 / below.width, .75 / below.height); U.mixin.value = .92; this.up.render(r, this.ups[i]) }
    const P = this.print.u; P.image.value = main.texture; P.tight.value = this.ups[0].texture; P.wide.value = this.ups[2].texture; P.frame.value = frame; P.fade.value = fade; P.size.value.set(w, h); P.vig.value = vig; P.warm.value = warm; P.bloom.value = bloom; P.rush.value = rush; rushAt ? P.rushAt.value.copy(rushAt) : P.rushAt.value.set(.5, .5); burst ? P.burst.value.copy(burst) : P.burst.value.set(0, 0, 9, 0); this.print.render(r, output)
  }
  // Every triangle, drawn as its three edges on top of the dark model.
  wires(scenes, camera) {
    const seen = new Set(), hidden = []; for (const s of scenes) s.traverse(m => { if (!m.material) return; if (m.userData.air) { if (m.visible) { hidden.push(m); m.visible = false } } else seen.add(m.material) })
    for (const m of seen) m.wireframe = true; shared.meshPass.value = 1; this.r.setRenderTarget(this.scene); for (const s of scenes) this.r.render(s, camera); shared.meshPass.value = 0; for (const m of seen) m.wireframe = false; for (const m of hidden) m.visible = true
  }
}

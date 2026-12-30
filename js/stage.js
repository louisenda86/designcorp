// The room the sheets hang in. One pass lays out the picture, the next puts glass in front of it.
import * as THREE from '../vendor/three.module.min.js'
import { NOISE } from './paint.js'

const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3))
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), v = value => ({ value }), V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), PANES = 6
function pass(fragment, uniforms) { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'precision highp float; precision highp int; out vec4 o;\n' + NOISE + SOFT + fragment }), mesh = new THREE.Mesh(tri, m); mesh.frustumCulled = false; const scene = new THREE.Scene(); scene.add(mesh); return { u: uniforms, scene } }
// A wide blur for the price of four samples: a cubic spline over a small mip.
const SOFT = `
  vec4 cub(float x) { vec4 n = vec4(1., 2., 3., 4.) - x, s = n * n * n; float a = s.x, b = s.y - 4. * s.x, c = s.z - 4. * s.y + 6. * s.x; return vec4(a, b, c, 6. - a - b - c) / 6.; }
  vec4 soft(sampler2D t, vec2 uv, float lod) { float l = floor(lod); vec2 n = vec2(textureSize(t, int(l))), q = uv * n - .5, i = floor(q), f = q - i; vec4 x = cub(f.x), y = cub(f.y), s = vec4(x.x + x.y, x.z + x.w, y.x + y.y, y.z + y.w), p = (i.xxyy + vec4(-.5, 1.5, -.5, 1.5) + vec4(x.y, x.w, y.y, y.w) / s) / n.xxyy; float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);
    return mix(mix(textureLod(t, p.yw, l), textureLod(t, p.xw, l), sx), mix(textureLod(t, p.yz, l), textureLod(t, p.xz, l), sx), sy); }
  float bayer(vec2 c) { int x = int(mod(c.x, 8.)), y = int(mod(c.y, 8.)), k = x ^ y, r = 0; r = ((k & 1) << 5) | ((y & 1) << 4) | ((k & 2) << 2) | ((y & 2) << 1) | ((k & 4) >> 1) | ((y & 4) >> 2); return (float(r) + .5) / 64.; }
  float round4(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
`
const LAY = `uniform sampler2D pic; uniform vec2 size; uniform vec4 rect; uniform float mode, time, lod, dark, thick, ratio, lift; uniform vec3 U, V; uniform vec2 gloss;
  vec3 far(vec2 p) { // the picture itself, far out of focus, is the wallpaper
    float W = 6.2831853 / 30.; vec2 c = rect.xy + rect.zw * .5, q = (p - c) / max(size.x, size.y); vec2 w = vec2(vnoise(q * 3.2 + vec2(cos(time * W), sin(time * W)) * .6 + 4.), vnoise(q * 3.2 + vec2(-sin(time * W), cos(time * W)) * .6 + 9.)) - .5;
    if (mode < .5) { vec2 u = (p - rect.xy) / rect.zw; u = abs(mod(u + 1., 2.) - 1.); return soft(pic, clamp(vec2(u.x, 1. - u.y) + w * .12, .01, .99), lod).rgb * .62; }
    vec2 u = .5 + q * vec2(1.02, .86) + w * .42; u = 1. - abs(1. - abs(mod(u, 2.))); return soft(pic, clamp(vec2(u.x, 1. - u.y), .02, .98), lod).rgb; }
  void face(vec2 p, float z, out vec2 uv, out float sd) { float D = 2.4 * max(rect.z, rect.w); vec3 E = vec3(0., 0., -D), S = vec3(p - rect.xy - rect.zw * .5, 0.), N = cross(U, V), d = S - E; float k = (z - dot(E, N)) / dot(d, N); vec3 Q = E + d * k; vec2 h = vec2(dot(Q, U), dot(Q, V)); sd = round4(h, rect.zw * .5, 5.); uv = h / rect.zw + .5; }
  void main() {
    vec2 p = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio; vec3 c = far(p); float mask = 1.;
    if (mode < .5) { vec2 u = (p - rect.xy) / rect.zw; vec2 e = min(u, 1. - u) * rect.zw * ratio; float in0 = clamp(min(e.x, e.y) + .5, 0., 1.); if (in0 > 0.) { c = mix(c, textureLod(pic, vec2(u.x, 1. - u.y), 0.).rgb, in0); mask = 1. - in0; } }
    else { c = mix(c, c * mix(.94, .72, dark), .8); vec2 mid = rect.xy + rect.zw * .5, sh = p - mid - vec2(U.z, V.z) * 90. - vec2(0., 26. + lift * 14.); float s = round4(sh, rect.zw * .5 - 10., 20.); c *= 1. - .46 * smoothstep(70., -40., s); c *= 1. - .22 * smoothstep(16., -8., round4(p - mid - vec2(0., 8.), rect.zw * .5, 8.));
      // The slab: its edge first, smooth over the depth, then the face on top.
      vec2 uv, eu; float sd, es = 1e3, at = 0.; for (int i = 1; i <= 6; i++) { float z = thick * float(i) / 6.; face(p, z, uv, sd); if (sd < es) { es = sd; eu = uv; at = z / thick; } } face(p, 0., uv, sd);
      if (es < .5) { vec2 q = clamp(eu, .01, .99); vec3 a = textureLod(pic, vec2(q.x, 1. - q.y), 3.5).rgb; c = mix(c, mix(a * .74, vec3(.97), .20 + .16 * at), clamp(.5 - es, 0., 1.)); mask *= 1. - clamp(.5 - es, 0., 1.); }
      if (sd < .5) { vec2 q = clamp(uv, .001, .999); vec3 a = texture(pic, vec2(q.x, 1. - q.y)).rgb; float g = dot(uv - .5, normalize(vec2(1., .55))) + gloss.x * .9 + gloss.y * .5, k = clamp(.5 - sd, 0., 1.); a += smoothstep(.02, .10, g) * smoothstep(.34, .22, g) * .045 + smoothstep(.40, .42, g) * smoothstep(.47, .45, g) * .035;
        a += (.10 + .20 * smoothstep(.7, .1, (uv.x + uv.y) * .5)) * smoothstep(1.7, .5, -sd); c = mix(c, a, k); mask *= 1. - k; } }
    o = vec4(c, mask); }`
const GLASS = `uniform sampler2D room, old; uniform vec2 size, ptr; uniform float ratio, dark, time, frame, turn, cell, still; uniform vec4 pane[${PANES}], look[${PANES}]; // look: radius, presence, tint, blur
  vec2 uvOf(vec2 p) { return vec2(p.x / size.x, 1. - p.y / size.y); }
  vec4 near0(vec2 p) { vec4 a = textureLod(room, uvOf(p), 0.); if (turn >= 1.) return a; float g = 7.; vec2 c = floor(p / g); float th = bayer(c) * .55 + vnoise(c * .045 + 3.) * .45; float k = turn * 1.35 - .10; return th < k ? a : textureLod(old, uvOf(p), 0.); }
  vec3 blur(vec2 p, float l) { vec3 a = soft(room, clamp(uvOf(p), .001, .999), l).rgb; return turn >= 1. ? a : mix(soft(old, clamp(uvOf(p), .001, .999), l).rgb, a, smoothstep(.1, .9, turn)); }
  void main() {
    vec2 p = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio; vec4 r = near0(p); vec3 c = r.rgb; vec2 s = hash3(vec2(frame, 7.)).xy * 311.;
    if (r.a > .01) { vec2 g = floor(p / cell); vec3 w = near0((g + .5) * cell).rgb; float b = bayer(g) - .5; w = floor(w * 7. + .5 + b * 1.02) / 7.; c = mix(c, w, .62 * r.a); c += (vnoise(p * ratio * .8 + s) - .5) * .05 * r.a; }
    for (int i = 0; i < ${PANES}; i++) { vec4 q = pane[i], k = look[i]; if (k.y < .004) continue; vec2 h = q.zw * .5, m = p - q.xy - h; float sd = round4(m, h, k.x);
      if (sd > 0.) { c *= 1. - .16 * k.y * exp(-sd / 15.) * smoothstep(0., 1.5, sd); if (sd > .8) continue; }
      vec2 e = vec2(.7, 0.), n = normalize(vec2(round4(m + e.xy, h, k.x) - round4(m - e.xy, h, k.x), round4(m + e.yx, h, k.x) - round4(m - e.yx, h, k.x)) + 1e-5); float edge = 1. - clamp(-sd / min(24., h.y), 0., 1.), bend = edge * edge * edge;
      // Thick glass: the rim squeezes what is behind it and splits it a little.
      vec2 at = p - n * bend * 46.; float l = k.w; vec3 g = vec3(blur(at + n * bend * 5., l).r, 0., 0.); vec3 g1 = blur(at, l); g = vec3(g.r, g1.g, blur(at - n * bend * 5., l).b); g = mix(g, vec3(near0(at).rgb), bend * .35);
      float lum = dot(g, vec3(.3, .59, .11)); g = mix(vec3(lum), g, 1.25); vec3 tint = mix(vec3(.975, .98, .985), vec3(.030, .036, .042), dark); g = mix(g, tint, k.z);
      g += mix(vec3(-.02), vec3(.045), dark) * smoothstep(1., -1., m.y / h.y) ; vec2 to = ptr - p; float close = exp(-dot(to, to) / 26000.); g += (.05 + .03 * dark) * close;
      float lit = pow(max(dot(n, normalize(vec2(-.6, -.8))), 0.), 2.) + .45 * pow(max(dot(n, normalize(vec2(.6, .8))), 0.), 2.) + close * .7; g += (.10 + .55 * lit) * smoothstep(1.5, .3, abs(sd + .9)); g += .07 * bend * (.4 + lit);
      g += (vnoise(p * ratio * .9 + s) - .5) * .035; c = mix(c, g, clamp(.5 - sd, 0., 1.) * k.y); }
    o = vec4(c, 1.); }`

export class Stage {
  constructor(renderer) {
    this.r = renderer; this.w = 0; this.turn = 1; this.U = new THREE.Vector3(1, 0, 0); this.V = new THREE.Vector3(0, 1, 0)
    this.lay = pass(LAY, { pic: v(null), size: v(V2()), rect: v(new THREE.Vector4()), mode: v(0), time: v(0), lod: v(5), dark: v(0), thick: v(14), ratio: v(1), lift: v(0), U: v(this.U), V: v(this.V), gloss: v(V2()) })
    this.glass = pass(GLASS, { room: v(null), old: v(null), size: v(V2()), ptr: v(V2()), ratio: v(1), dark: v(1), time: v(0), frame: v(0), turn: v(1), cell: v(2), still: v(0), pane: v(Array.from({ length: PANES }, () => new THREE.Vector4())), look: v(Array.from({ length: PANES }, () => new THREE.Vector4(8, 0, .5, 4))) })
  }
  size(w, h, ratio) { if (w === this.w && h === this.h && ratio === this.ratio) return; this.w = w; this.h = h; this.ratio = ratio; const make = () => new THREE.WebGLRenderTarget(Math.round(w * ratio), Math.round(h * ratio), { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); this.a?.dispose(); this.b?.dispose(); this.a = make(); this.b = make(); this.turn = 1; this.r.setSize(Math.round(w * ratio), Math.round(h * ratio), false) }
  // Keep the last picture and dissolve from it.
  change() { if (!this.drawn) return; [this.a, this.b] = [this.b, this.a]; this.turn = 0 }
  // tilt: -1..1. The same plane the shader draws, so the pointer lands where it looks.
  lean(x, y) { const a = x * .17, b = -y * .13, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); this.U.set(ca, sa * sb, -sa * cb); this.V.set(0, cb, sb) }
  uv(px, py, rect) { const D = 2.4 * Math.max(rect.w, rect.h), S = new THREE.Vector3(px - rect.x - rect.w / 2, py - rect.y - rect.h / 2, 0), E = new THREE.Vector3(0, 0, -D), N = new THREE.Vector3().crossVectors(this.U, this.V), d = S.sub(E), k = -E.dot(N) / d.dot(N), Q = E.addScaledVector(d, k); return [Q.dot(this.U) / rect.w + .5, Q.dot(this.V) / rect.h + .5] }
  render({ pic, mode, rect, tilt, dark, time, frame, ptr, panes, dt }) {
    const { r, w, h, ratio } = this, L = this.lay.u, G = this.glass.u; this.turn = Math.min(1, this.turn + dt / .85)
    L.pic.value = pic; L.size.value.set(w, h); L.rect.value.set(rect.x, rect.y, rect.w, rect.h); L.mode.value = mode; L.time.value = time; L.ratio.value = ratio; L.dark.value = dark; L.lod.value = Math.max(2, Math.floor(Math.log2(pic.image.width / (mode ? 9 : 16)))); L.gloss.value.set(tilt.x * .5, tilt.y * .5); L.lift.value = Math.hypot(tilt.x, tilt.y)
    r.setRenderTarget(this.a); r.render(this.lay.scene, flat)
    G.room.value = this.a.texture; G.old.value = this.b.texture; G.size.value.set(w, h); G.ratio.value = ratio; G.dark.value += (dark - G.dark.value) * Math.min(1, dt * 7); G.time.value = time; G.frame.value = frame; G.turn.value = this.turn; G.ptr.value.set(ptr.x, ptr.y); G.cell.value = Math.max(2, Math.round(2 * ratio)) / ratio
    for (let i = 0; i < PANES; i++) { const p = panes[i]; if (!p || p.k < .004) { G.look.value[i].y = 0; continue } G.pane.value[i].set(p.x, p.y, p.w, p.h); G.look.value[i].set(Math.min(p.r, p.h / 2), p.k, p.tint, p.blur + Math.log2(Math.max(1, ratio))) }
    r.setRenderTarget(null); r.render(this.glass.scene, flat); this.drawn = true
  }
}

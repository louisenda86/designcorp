// Shared paint shaders. Colours stay in display values the whole way through,
// so a hex picked for a cel is the hex that reaches the film pass.
import * as THREE from '../vendor/three.module.min.js'

export const shared = {
  time: { value: 0 },          // loop time, 0..30
  beat: { value: 0 },          // beats since the loop began
  kick: { value: 0 },          // low end of the music, 0..1
  snare: { value: 0 },         // brushes and hats
  energy: { value: 1 },
  bands: { value: new Float32Array(8) },
  hue: { value: 0 },           // light colour chosen with the up and down keys
  wind: { value: 0 },          // the pointer pushes the air: -1..1
  gust: { value: new THREE.Vector4(9, 9, 0, 0) }, // where it pushes (screen), and how hard
  sun: { value: new THREE.Vector3(-.30, .62, -.72).normalize() },
  aspect: { value: 16 / 9 },
  touches: { value: Array.from({ length: 8 }, () => new THREE.Vector4(9, 9, 99, 0)) }, // x, y, age, force
  sceneDepth: { value: null },
  mesh: { value: new THREE.Vector4(0, 0, 0, 0) },  // inside this sphere the paint is off and the triangles show
  meshPass: { value: 0 },
  clipY: { value: -1e6 },      // nothing below this is drawn: used for reflections
}

export const NOISE = `
  float hash1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec3 hash3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
  float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash1(i), hash1(i + vec2(1, 0)), f.x), mix(hash1(i + vec2(0, 1)), hash1(i + vec2(1, 1)), f.x), f.y); }
  vec3 vnoise3(vec2 p) { vec2 i = floor(p), f = fract(p);
    return mix(mix(hash3(i), hash3(i + vec2(1, 0)), f.x), mix(hash3(i + vec2(0, 1)), hash3(i + vec2(1, 1)), f.x), f.y); }
  float wash(vec2 p) { return vnoise(p) * .55 + vnoise(p * 2.7 + 7.) * .3 + vnoise(p * 6.1 + 3.) * .15; }
  // Gouache is never even: broad washes, then specks of pigment caught by the paper.
  vec3 pigment(vec3 color, vec2 p) {
    vec3 blot = vnoise3(p * 1.3) - .5, fleck = vnoise3(p * 14.) - .5, dust = vnoise3(p * 46.) - .5;
    vec3 d = blot * .55 + fleck * .5 + dust * .55;
    return max(color + mix(d.ggg, d, .35) * vec3(.075, .080, .092) * sqrt(max(color, 0.) + .015), 0.);
  }
`
export const COMMON = `
  precision highp float;
  uniform float time, beat, kick, snare, energy, hue, wind; uniform float bands[8]; uniform vec4 gust;
  uniform vec3 sun;
  #define PI 3.14159265
  ${NOISE}
  vec3 hsv(float h, float s, float v) { return v * mix(vec3(1.), clamp(abs(fract(h + vec3(0., 2./3., 1./3.)) * 6. - 3.) - 1., 0., 1.), s); }
  // One colour family for every lamp once the up or down key has been pressed.
  vec3 recolor(vec3 c, float seed) { return hue < .001 ? c : hsv(hue + (seed - .5) * .11, .74, 1.) * max(c.r, max(c.g, c.b)); }
`
export const OUTS = `
  layout(location = 0) out vec4 oColor;
  layout(location = 1) out vec4 oInk;
  uniform vec4 mesh; uniform float meshPass, clipY;
  // Normals and a part number go to the ink pass, which finds the lines.
  void paper(vec3 color, vec3 viewNormal, float part, float line) {
    if (vW.y < clipY) discard;
    if (mesh.w > .001 || meshPass > .5) { float d = distance(vW, mesh.xyz), inside = step(d, mesh.w);
      if (meshPass > .5) { if (inside < .5) discard; color = mix(vec3(.60, .95, .87), color * 1.25 + .20, .50); line = 0.; }
      else { color = mix(color, color * .13 + vec3(.014, .022, .028), inside); line *= 1. - inside; color += vec3(1., .40, .14) * smoothstep(.10 + mesh.w * .02, 0., abs(d - mesh.w)) * 1.2; } }
    oColor = vec4(color, 1.);
    oInk = vec4(viewNormal.xy * .5 + .5, part, line);
  }
`
const VERT = `
  out vec3 vN, vW, vV, vO, vVN; out vec2 vUv; out vec3 vTint; out float vSeed; uniform float meshPass;
  #ifdef USE_INSTANCING
    in vec3 tint; in float seed;
  #endif
  void main() {
    vec4 p = vec4(position, 1.); vec3 n = normal; vTint = vec3(1.); vSeed = 0.; vO = position; vUv = uv;
    #ifdef USE_INSTANCING
      mat3 im = mat3(instanceMatrix);
      n = im * (n / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2])));
      p = instanceMatrix * p; vTint = tint; vSeed = seed;
    #endif
    vec4 w = modelMatrix * p, v = viewMatrix * w;
    vVN = normalize(normalMatrix * n);
    vN = normalize((vec4(vVN, 0.) * viewMatrix).xyz);
    vW = w.xyz; vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * v; gl_Position.z -= meshPass * .0006 * gl_Position.w;
  }
`
export const FRAG_IN = `in vec3 vN, vW, vV, vO, vVN; in vec2 vUv; in vec3 vTint; in float vSeed;`

export function material(body, uniforms = {}, options = {}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: (options.vertex ? COMMON : '') + (options.vertex || VERT), fragmentShader: COMMON + (options.varyings ?? FRAG_IN) + OUTS + body,
    uniforms: { ...shared, ...uniforms }, side: options.side ?? THREE.FrontSide, alphaToCoverage: !!options.coverage,
    transparent: false, defines: options.defines || {},
  })
}

const hex = c => ({ value: new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace) })
let parts = 1
export const nextPart = () => (parts = parts % 250 + 1) / 255

// Two flat tones with a wavering edge, a rim and an optional glint.
export function cel(light, shade, { deep = shade, spec = 0, line = 1, part = nextPart(), scale = 1, side, rim = '#000000', body = '' } = {}) {
  return material(`
    uniform vec3 light, shade, deep, rim; uniform float spec, line, part, scale;
    void main() {
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
      vec2 q = (abs(n.y) > .7 ? vO.xz : vec2(vO.x + vO.z, vO.y)) * scale;
      float edge = (vnoise(q * 5.) - .5) * .10, l = dot(n, sun) + edge;
      vec3 c = mix(deep, shade, smoothstep(-.36, -.30, l)); c = mix(c, light * vTint, smoothstep(.06, .12, l));
      ${body}
      c += rim * smoothstep(.62, .72, 1. - max(dot(n, vV), 0.)) * smoothstep(-.1, .3, n.x);
      c += spec * smoothstep(.955, .97, dot(reflect(-vV, n), sun));
      paper(pigment(c, q * 1.7), vVN, part, line);
    }`, { light: hex(light), shade: hex(shade), deep: hex(deep), rim: hex(rim), spec: { value: spec }, line: { value: line }, part: { value: part }, scale: { value: scale } }, { side })
}

// Chrome as a cel painter sees it: hard bands of night, steel and flash,
// with the amber windows and the tree lights squeezed into slivers.
export const CHROME = `
  vec3 chrome(vec3 n, vec3 v, vec2 q, float warm) { // warm: how much of the lit square it mirrors
    vec3 r = reflect(-v, n); float wob = (vnoise(q * 3.) - .5) * .07, y = r.y + wob + r.x * .10;
    vec3 night = vec3(.035, .045, .070), steel = vec3(.20, .245, .31), pale = vec3(.56, .63, .70), flash = vec3(.95, .97, 1.);
    vec3 c = mix(vec3(.085, .070, .066), night, smoothstep(-.62, -.58, y));
    c = mix(c, steel, smoothstep(-.30, -.27, y)); c = mix(c, night * 1.15, smoothstep(-.13, -.10, y));
    c = mix(c, steel * .82, smoothstep(.10, .13, y)); c = mix(c, pale, smoothstep(.36, .39, y)); c = mix(c, flash, smoothstep(.50, .53, y) * (1. - smoothstep(.70, .73, y)));
    c = mix(c, steel * .80, smoothstep(.72, .75, y)); c = mix(c, pale * .80, smoothstep(.79, .815, y)); c = mix(c, pale * .92, smoothstep(.93, .95, y));
    // Rows of lit windows behind the camera.
    vec2 w = vec2(atan(r.x, r.z) * 3.6, y * 8.5 + r.x * 1.6); vec2 cell = floor(w), f = fract(w);
    float pane = step(.18, f.x) * step(f.x, .80) * step(.30, f.y) * step(f.y, .78) * step(.58, hash1(cell + 4.));
    c = mix(c, vec3(1., .66, .30), pane * warm * smoothstep(-.55, -.4, y) * (1. - smoothstep(-.02, .12, y)) * .85);
    // Coloured bulbs at either side.
    float side = smoothstep(.45, .9, abs(r.x)); vec2 b = r.zy * 9.; vec3 h = hash3(floor(b) + 9.); vec2 o = fract(b) - .3 - h.xy * .4;
    c += recolor(hsv(h.z * .42 + .95, .85, 1.), h.z) * smoothstep(.24, .12, length(o)) * step(.62, h.x) * side * step(.5, warm) * (.55 + .45 * kick);
    return c;
  }
`
export function chrome({ part = nextPart(), warm = 1, line = 1, tint = '#ffffff', scale = 1, side } = {}) {
  return material(CHROME + `
    uniform float part, warm, line, scale; uniform vec3 tint;
    void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec2 q = vec2(vO.x + vO.z, vO.y) * scale;
      paper(pigment(chrome(n, normalize(vV), q, warm) * tint, q * 2.), vVN, part, line); }`,
    { part: { value: part }, warm: { value: warm }, line: { value: line }, scale: { value: scale }, tint: hex(tint) }, { side })
}

// Bright plated steel for thin tubes and lugs, where full reflections would only turn to noise.
export function plated({ part = nextPart(), line = .62 } = {}) {
  return material(`
    uniform float part, line;
    void main() { vec3 n = normalize(vN), v = normalize(vV); if (!gl_FrontFacing) n = -n; vec3 r = reflect(-v, n); float w = (vnoise(vW.xy * 6. + vW.z * 3.) - .5) * .16, y = r.y * .8 - r.x * .5 + w;
      vec3 c = mix(vec3(.105, .120, .165), vec3(.335, .385, .455), smoothstep(-.52, -.46, y)); c = mix(c, vec3(.60, .66, .72), smoothstep(-.12, -.06, y)); c = mix(c, vec3(.17, .195, .25), smoothstep(.16, .20, y) * (1. - smoothstep(.34, .38, y)));
      c = mix(c, vec3(.80, .84, .87), smoothstep(.38, .42, y)); c = mix(c, vec3(1., .99, .95), smoothstep(.72, .75, y)); c = mix(c, vec3(.92, .60, .28), smoothstep(-.70, -.76, y) * .55);
      paper(pigment(c, vW.xy * 2.), vVN, part, line); }`, { part: { value: part }, line: { value: line } }, { side: THREE.DoubleSide })
}

// Depth in the film pass, and star glints, both need where a light sits on screen.
export const GLINT_LIMIT = 900
export function glints(list) {
  const base = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry()
  g.index = base.index; g.attributes.position = base.attributes.position
  const n = list.length, at = new Float32Array(n * 3), color = new Float32Array(n * 3), info = new Float32Array(n * 4)
  list.forEach((s, i) => { at.set(s.at, i * 3); color.set(s.color, i * 3); info.set([s.size, s.phase, s.kind || 0, s.drift || 0], i * 4) })
  g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 3)); g.setAttribute('color', new THREE.InstancedBufferAttribute(color, 3)); g.setAttribute('info', new THREE.InstancedBufferAttribute(info, 4))
  g.instanceCount = n
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { ...shared, gain: { value: 1 }, near: { value: .1 }, far: { value: 100 } },
    vertexShader: `${COMMON}
      in vec3 at, color; in vec4 info; uniform float aspect; uniform vec4 touches[8]; uniform sampler2D sceneDepth; uniform float gain, near, far;
      out vec2 vP; out vec3 vC; out float vK;
      float lin(float z) { return near * far / (far - z * (far - near)); }
      void main() {
        vec3 p = at;
        if (info.w > 0.) { // Drifting flakes fall a whole number of times a loop.
          float fall = fract(info.y * 7.3 + time / 30. * info.w); p.y -= fall * 11. - 5.5; p.x += sin(time * PI * 2. / 15. + info.y * 40.) * .35; }
        vec4 c = projectionMatrix * modelViewMatrix * vec4(p, 1.); vec2 uv = c.xy / c.w * .5 + .5;
        float seen = 0.; for (int i = 0; i < 5; i++) { vec2 o = vec2(i == 1 ? 1. : i == 2 ? -1. : 0., i == 3 ? 1. : i == 4 ? -1. : 0.) * .0022;
          seen += step(c.w - .32, lin(textureLod(sceneDepth, uv + o, 0.).r)) * .2; }
        float turns = floor(info.y * 5.) + 3., tw = pow(.5 + .5 * sin(time * PI * 2. / 30. * turns * 4. + info.y * 91.), info.z > .5 ? 9. : 2.4);
                float on = info.z > .5 ? tw * 1.1 : .30 + .45 * tw + .30 * kick;
        vec2 ndc = c.xy / c.w; float hit = 0.;
        for (int i = 0; i < 8; i++) { vec4 t = touches[i]; float d = length((ndc - t.xy) * vec2(aspect, 1.)); float ring = t.z * .85;
          hit += t.w * exp(-t.z * 1.9) * (smoothstep(.34, .0, d) + smoothstep(.14, 0., abs(d - ring)) * .8); }
        on += hit * 1.7; on *= seen * gain;
        vC = info.z > .5 ? color : recolor(color, info.y); vK = on; vP = position.xy;
        float s = info.x * (.55 + .75 * min(on, 2.2));
        gl_Position = vec4(uv * 2. - 1. + position.xy * vec2(1. / aspect, 1.) * s, 0., 1.);
        if (on < .02 || c.w < .1) gl_Position = vec4(3., 3., 3., 1.);
      }`,
    fragmentShader: `precision highp float; in vec2 vP; in vec3 vC; in float vK; out vec4 o;
      void main() { // The cross filter of the photograph: four long rays, a hot core, colour at the tips.
        vec2 a = abs(vP); float r = length(vP), taper = (1. - smoothstep(.0, 1., a.x)) * (1. - smoothstep(0., 1., a.y));
        float ray = exp(-a.y * 62.) * pow(max(1. - a.x, 0.), 2.6) + exp(-a.x * 62.) * pow(max(1. - a.y, 0.), 2.6);
        vec2 d = abs(vec2(vP.x + vP.y, vP.x - vP.y)) * .7071; float diag = exp(-d.y * 95.) * pow(max(1. - d.x * 2.4, 0.), 2.) + exp(-d.x * 95.) * pow(max(1. - d.y * 2.4, 0.), 2.);
        float core = exp(-r * r * 620.) * 1.6 + exp(-r * 21.) * .42;
        vec3 fringe = mix(vC, mix(vC, vec3(.55, .75, 1.), .35), smoothstep(.2, .7, r));
        vec3 c = fringe * (ray * .95 + diag * .25 + exp(-r * 9.) * .10) + mix(vC, vec3(1.), .72) * core;
        o = vec4(c * taper * min(vK, 1.8), 0.);
      }`,
  })
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh
}

export function instances(geometry, mat, items) {
  const mesh = new THREE.InstancedMesh(geometry, mat, items.length), tint = new Float32Array(items.length * 3), seed = new Float32Array(items.length)
  items.forEach((it, i) => { mesh.setMatrixAt(i, it.matrix); tint.set(it.tint || [1, 1, 1], i * 3); seed[i] = it.seed ?? i / items.length })
  mesh.geometry = geometry.clone(); mesh.geometry.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3)); mesh.geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 1))
  mesh.frustumCulled = false; return mesh
}
export function random(seed) { let s = seed >>> 0; return () => { s = s + 0x6d2b79f5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export function canvasTexture(w, h, draw, aniso = 8) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), c)
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; t.colorSpace = THREE.NoColorSpace; return t
}

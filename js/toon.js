// Anime paint: two flat tones and a hard edge, a sun that casts real shadows, screentone where they meet, air that thickens with distance.
import * as THREE from '../vendor/three.module.min.js'
import { material, nextPart, COMMON, OUTS, FRAG_IN, shared, canvasTexture } from './paint.js'
import { hex, v } from './room.js'
export { hex, v }
// One set of lights for whichever world is open.
export const tone = { sunC: hex('#fff6e2'), shadeC: hex('#8f97b8'), deepC: hex('#6d7396'), rimC: hex('#ffffff'), fogC: hex('#aab4c4'), fog: v(new THREE.Vector4(12, .02, 0, .5)), dots: v(1), shadowM: v(new THREE.Matrix4()), shadowT: v(null), shadowS: v(new THREE.Vector2(2048, .01)), depthPass: v(0), mirrorPass: v(0), mirrorM: v(new THREE.Matrix4()), mirrorT: v(null), behind: v(null), res: v(new THREE.Vector2(1920, 1080)), dial: v(0), viewProj: v(new THREE.Matrix4()), poke: v(new THREE.Vector4(0, -99, 0, 0)), rings: v(Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 99, 0))) }

export const TONE = `
  uniform vec3 sunC, shadeC, deepC, rimC, fogC; uniform vec4 fog, poke, rings[4]; uniform float dots, depthPass, mirrorPass, dial; uniform mat4 shadowM, mirrorM; uniform highp sampler2D shadowT; uniform sampler2D mirrorT, behind; uniform vec2 res, shadowS; uniform mat4 viewProj;
  float castOn(vec3 w, vec3 n) { vec3 s = (shadowM * vec4(w + n * shadowS.y * 3.2, 1.)).xyz; if (any(lessThan(s, vec3(.002))) || any(greaterThan(s, vec3(.998)))) return 1.; vec2 q = s.xy * shadowS.x - .5, i = floor(q), f = q - i; float z = s.z - .0004;
    #define TAP(X, Y) step(z, texelFetch(shadowT, ivec2(i) + ivec2(X, Y), 0).r)
    float k = mix(mix(TAP(0, 0), TAP(1, 0), f.x), mix(TAP(0, 1), TAP(1, 1), f.x), f.y); return smoothstep(.30, .70, k); }
  float screen(float amount, float size) { vec2 q = mat2(.7071, .7071, -.7071, .7071) * gl_FragCoord.xy * (1080. / res.y) / size; return smoothstep(.07, -.07, length(fract(q) - .5) - amount * .74); }
  vec3 air(vec3 c, vec3 w) { float d = length(w - cameraPosition), f = 1. - exp(-max(d - fog.x, 0.) * fog.y * (1. + 3. * exp(-max(w.y - fog.z, 0.) * fog.w))); return mix(c, fogC, clamp(f, 0., 1.)); }
  vec3 lightOn(vec3 c, vec3 n, vec3 e, vec3 w, float gloss) {
    float wob = (vnoise(w.xy * 3.1 + w.z * 2.3) - .5) * .07, l = dot(n, sun) + wob, lit = smoothstep(.02, .06, l); if (lit > 0.) lit *= castOn(w, n);
    vec3 mid = c * shadeC, low = c * deepC, hi = c * sunC; low = mix(low, mid, smoothstep(-.46, -.42, l)); vec3 o = mix(low, hi, lit);
    // Screentone, where light turns into shade.
    float edge = lit * smoothstep(.34, .04, l) * .62 + (1. - lit) * smoothstep(-.16, -.44, l) * .0; o = mix(o, mix(o, mid, .55), screen(edge, 5.4) * dots * lit);
    o = mix(o, o * .86, (1. - lit) * screen(.34, 5.4) * dots * .5);
    float f = 1. - max(dot(n, e), 0.); o += rimC * smoothstep(.66, .72, f) * smoothstep(-.35, .25, l) * .22; o += sunC * gloss * smoothstep(.955, .965, dot(reflect(-e, n), sun)) * lit;
    return o; }
  float ringsAt(vec2 p) { float s = 0.; for (int i = 0; i < 4; i++) { float d = length(p - rings[i].xy), r = rings[i].z * 3.4; s += sin((d - r) * 5.5) * exp(-pow((d - r) / .75, 2.)) * exp(-rings[i].z * 1.15) * rings[i].w; } return s; }
`
const VERT = (bend, head) => COMMON + `
  out vec3 vN, vW, vV, vO, vVN; out vec2 vUv; out vec3 vTint; out float vSeed; flat out float vPid; uniform float meshPass, part; uniform vec4 poke, rings[4]; uniform float dial;
  #ifdef USE_INSTANCING
    in vec3 tint; in float seed;
  #endif
  #include <skinning_pars_vertex>
  ${head}
  void main() {
    vec4 p = vec4(position, 1.); vec3 n = normal; vTint = vec3(1.); vSeed = 0.; vO = position; vUv = uv; vPid = part;
    #ifdef USE_SKINNING
      mat4 bone = skinWeight.x * getBoneMatrix(skinIndex.x) + skinWeight.y * getBoneMatrix(skinIndex.y) + skinWeight.z * getBoneMatrix(skinIndex.z) + skinWeight.w * getBoneMatrix(skinIndex.w); p = bindMatrixInverse * bone * bindMatrix * p; n = mat3(bindMatrixInverse * bone * bindMatrix) * n;
    #endif
    #ifdef USE_INSTANCING
      mat3 im = mat3(instanceMatrix); n = im * (n / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]))); p = instanceMatrix * p; vTint = tint; vSeed = seed; vPid = (30. + mod(float(gl_InstanceID) * 7., 211.)) / 255.;
    #endif
    vec4 w = modelMatrix * p; vec3 wn = normalize(mat3(modelMatrix) * n); { ${bend} }
    vN = wn; vVN = normalize(mat3(viewMatrix) * wn); vW = w.xyz; vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= meshPass * .0006 * gl_Position.w;
  }`
export const pid = i => (30 + (i * 7) % 211) / 255

const GLSL_IN = FRAG_IN + ' flat in float vPid;'
export function shader(body, uniforms = {}, { side, bend = '', vhead = '', part = nextPart() } = {}) {
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT(bend, vhead), fragmentShader: COMMON + GLSL_IN + OUTS + TONE + body, uniforms: { ...shared, ...tone, part: v(part), ...uniforms }, side: side ?? THREE.FrontSide }); m.part = part; return m
}
// Solid colour. extra may change c, n, gloss, glow and ln before the light falls on it.
export function toon(color, { shine = 0, line = 1, grain = 1.4, extra = '', head = '', after = '', uniforms = {}, ...rest } = {}) {
  return shader(head + `uniform vec3 color; uniform float line, tooth, shine;
    void main() { if (depthPass > .5) { oColor = vec4(1.); oInk = vec4(0.); return; }
      vec3 n = normalize(vN), e = normalize(vV); if (!gl_FrontFacing) n = -n; vec3 c = color * vTint; float gloss = shine, glow = 0., ln = line; vec2 q = abs(n.y) > .7 ? vO.xz : vec2(vO.x + vO.z, vO.y);
      ${extra}
      vec3 o = lightOn(c, n, e, vW, gloss); o = mix(o, c, glow); ${after} paper(air(pigment(o, q * tooth), vW), vVN, vPid, ln); }`, { color: hex(color), line: v(line), tooth: v(grain), shine: v(shine), ...uniforms }, rest)
}
// Glass bends what was painted before it, splits it a little, and keeps two hard reflections for itself.
export function glass(tint, { index = 1.5, thick = .5, line = 1, split = .05, blur = 0, body = .0, extra = '', head = '', uniforms = {}, ...rest } = {}) {
  return shader(head + `uniform vec3 tintC; uniform float index, thick, line, split, blur, body;
    vec3 seen(vec3 e, vec3 n, float k) { vec3 r = refract(-e, n, 1. / k); vec4 p = viewProj * vec4(vW + r * thick, 1.); return textureLod(behind, clamp(p.xy / p.w * .5 + .5, .002, .998), blur).rgb; }
    void main() { if (depthPass > .5) { vec2 g = mod(floor(gl_FragCoord.xy / 2.), 4.); if (g.x + g.y * 4. > 4.5) discard; oColor = vec4(1.); oInk = vec4(0.); return; }
      vec3 n = normalize(vN), e = normalize(vV); if (!gl_FrontFacing) n = -n; vec3 T = tintC * vTint; float f = 1. - max(dot(n, e), 0.), ln = line, glow = 0.; float ior = index;
      ${extra}
      vec3 c; if (mirrorPass > .5) c = fogC * T; else { c = vec3(seen(e, n, ior * (1. - split)).r, seen(e, n, ior).g, seen(e, n, ior * (1. + split)).b); c *= T; }
      c = mix(c, T * mix(shadeC, sunC, smoothstep(.0, .05, dot(n, sun))), body); vec3 r = reflect(-e, n);
      c += vec3(.95, 1., 1.) * (smoothstep(.72, .735, f) * .30 + smoothstep(.90, .915, f) * .35); float a = r.x * .8 + r.y * .55; c += sunC * (smoothstep(.62, .63, a) * smoothstep(.80, .79, a) * .20 + smoothstep(.84, .85, a) * smoothstep(.89, .88, a) * .16) * step(0., r.y); c += sunC * smoothstep(.985, .99, dot(r, sun)) * 1.2;
      c = mix(c, T, glow); paper(air(c, vW), vVN, vPid, ln); }`, { tintC: hex(tint), index: v(index), thick: v(thick), line: v(line), split: v(split), blur: v(blur), body: v(body), ...uniforms }, rest)
}

// The whole sky, in every direction. body fills c from the direction d.
export function sky(body, uniforms = {}, head = '') {
  const m = new THREE.Mesh(new THREE.SphereGeometry(240, 48, 32), shader(`${head}
    float fbm(vec2 p) { return vnoise(p) * .52 + vnoise(p * 2.1 + 9.) * .27 + vnoise(p * 4.3 + 3.) * .14 + vnoise(p * 9.1 + 5.) * .07; }
    // Painted cumulus: hard lit tops, flat shaded bellies. x: cover, y: light.
    vec2 cumulus(vec3 d, float low, float high, float scale, float seed) { float a = atan(d.x, d.z), y = (d.y - low) / (high - low); if (y < -.05 || y > 1.2) return vec2(0.); vec2 p = vec2(a * scale + seed, d.y * scale * 1.25); p.x += time * PI * 2. / 30. * 0.; float n = fbm(p * 1.9), m = fbm(p * 1.9 + vec2(-.16, .20) * 1.3), k = .30 + .52 * y + .20 * (1. - smoothstep(0., .1, y)); float big = vnoise(vec2(a * scale * .42 + seed * 3., 2.)); k += (1. - big) * .42 - .12; return vec2(smoothstep(k, k + .018, n), smoothstep(-.012, .012, n - m + .02 + (y - .35) * .10)); }
    void main() { if (depthPass > .5) discard; vec3 d = normalize(vW - cameraPosition), c = vec3(0.); ${body} oColor = vec4(1.); paper(c + (hash1(gl_FragCoord.xy) - .5) * .006, vec3(0., 0., 1.), .002, 0.); }`, { ...uniforms }, { side: THREE.BackSide, part: .002 }))
  m.frustumCulled = false; m.userData.air = true; m.renderOrder = -1; m.onBeforeRender = (r, s, cam) => { m.position.setFromMatrixPosition(cam.matrixWorld); m.updateMatrixWorld(true); m.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, m.matrixWorld) }; return m
}

// [MECHANICAL]. A claw drawn only by its edges: normals and depth in, a white line wherever they break.
import * as THREE from '../../vendor/three.module.min.js'
import { type, lines, justify } from '../kit.js'
const k = { face: 'cut', size: 17.2, weight: 440, track: -1.05 }
function claw(r) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 542 / 567, 2, 40); let id = 0
  const skin = (flat = 0) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { id: { value: (++id % 60) / 60 }, flat: { value: flat } }, vertexShader: 'out vec3 n; out float z; void main() { n = normalize(normalMatrix * normal); vec4 v = modelViewMatrix * vec4(position, 1.); z = -v.z; gl_Position = projectionMatrix * v; }', fragmentShader: 'precision highp float; uniform float id, flat; in vec3 n; in float z; out vec4 o; void main() { vec3 m = normalize(n); if (!gl_FrontFacing) m = -m; o = vec4(m.xy * .5 + .5, z / 20., flat > .5 ? 1. : .05 + id * .8); }'.replace(/\bflat\b/g, 'level') })
  const mat = f => { const m = skin(f); m.uniforms.level = { value: f || 0 }; return m }
  const add = (g, p, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, mat(0)); m.position.set(x, y, z); p.add(m); return m }, cyl = (r0, r1, h, n = 48) => new THREE.CylinderGeometry(r0, r1, h, n), box = (x, y, z) => new THREE.BoxGeometry(x, y, z)
  const slab = (w, h, d) => { const s = new THREE.Shape(), c = d / 2; s.moveTo(-w / 2 + c, -c); s.lineTo(w / 2 - c, -c); s.absarc(w / 2 - c, 0, c, -Math.PI / 2, Math.PI / 2); s.lineTo(-w / 2 + c, c); s.absarc(-w / 2 + c, 0, c, Math.PI / 2, Math.PI * 1.5); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1, curveSegments: 14 }); g.rotateX(-Math.PI / 2); g.translate(0, -h / 2, 0); return g }
  const all = new THREE.Group(); scene.add(all); add(cyl(1.62, 1.62, 1.6, 64), all, 0, 5.5); add(cyl(1.62, 1.40, .30, 64), all, 0, 4.55); add(cyl(.27, .27, .5), all, -.72, 4.25, .5); add(cyl(.34, .34, .22), all, -.72, 4.0, .5)
  const p1 = new THREE.Group(); all.add(p1); for (const y of [3.80, 3.50]) { const a = add(slab(2.1, .20, .82), p1, -.28, y, .26); a.rotation.y = .42; const b = add(slab(1.5, .18, .62), p1, .66, y + .12, -.42); b.rotation.y = .42 } add(cyl(.42, .42, .75), all, 0, 3.75)
  add(cyl(.50, .50, .18), all, 0, 3.18); add(cyl(.42, .42, .16), all, 0, 3.0); add(cyl(.30, .36, .26), all, 0, 2.80)
  const jaw = new THREE.Group(); all.add(jaw); jaw.position.y = 2.42; const beam = add(slab(2.0, .50, .62), jaw); for (const s of [-1, 1]) for (const z of [-.33, .33]) { const h = add(cyl(.17, .17, .12, 28), jaw, s * .72, 0, z); h.rotation.x = Math.PI / 2; const i = add(cyl(.09, .09, .20, 20), jaw, s * .72, 0, z); i.rotation.x = Math.PI / 2 }
  const legs = []; for (const s of [-1, 1]) for (const z of [-.2, .2]) { const hip = new THREE.Group(); hip.position.set(s * .74, -.05, z); jaw.add(hip); add(box(.17, .92, .11), hip, 0, -.44); const k0 = add(cyl(.10, .10, .2, 20), hip, 0, -.88); k0.rotation.x = Math.PI / 2; const inner = new THREE.Group(); inner.position.set(s * .36, -.22, z); jaw.add(inner); add(box(.10, 1.18, .09), inner, 0, -.58)
    const shin = new THREE.Group(); shin.position.y = -.88; hip.add(shin); add(box(.16, .62, .13), shin, 0, -.32); const tip = add(new THREE.CylinderGeometry(.15, .07, .86, 4), shin, 0, -1.02); tip.rotation.y = Math.PI / 4; legs.push({ s, hip, inner, shin }) }
  const plate = new THREE.Group(); scene.add(plate); add(box(2.25, .10, 2.25), plate, 0, .06); add(box(1.35, .02, 1.35), plate, 0, .12)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), mat(1)); ground.rotation.x = -Math.PI / 2; scene.add(ground); scene.traverse(m => { if (m.isMesh) m.frustumCulled = false })
  let out, had = 0, open = 0
  return { render(t, ptr, hot, scale) {
    if (scale !== had) { had = scale; out?.dispose(); out = new THREE.WebGLRenderTarget(Math.round(542 * scale * 1.3), Math.round(567 * scale * 1.3), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }) }
    const w = Math.PI * 2 / 30, want = hot > .5 && ptr.y > 340 && ptr.y < 980 ? Math.min(1, Math.abs(ptr.x - 463) / 260) : .5 + .5 * Math.sin(t * w * 3 - 1.2); open += (want - open) * .09
    const spread = -.30 + open * .52; for (const { s, hip, inner, shin } of legs) { hip.rotation.z = s * (.55 + spread * .7); inner.rotation.z = s * (.52 + spread * .7); shin.rotation.z = -s * (.60 + spread * .72) }
    all.rotation.y = -.42 + .20 * Math.sin(t * w * 2); all.position.y = .12 + .16 * Math.sin(t * w * 3 - 1.2); plate.rotation.y = Math.PI / 4 - .1 + t * w / 4 * 1.; cam.position.set(0, 5.35, 10.6); cam.lookAt(0, 2.12, 0); cam.updateProjectionMatrix()
    r.setRenderTarget(out); r.setClearColor(0x808000, 0); r.clear(); r.render(scene, cam); return out.texture } }
}
export default {
  slug: 'mechanical', model: claw,
  a: [g => type(g, '[MECHANICAL]', 7, 155, { cap: 104, weight: 480, fit: 916, track: -5 }), g => { lines(g, ['CONTINUOUS', 'MECHANICAL', 'INTELLIGENCE'], 12, 280, 19.6, k); lines(g, ['REPEATABLE', 'TO WITHIN', '0.02 MM'], 193, 280, 19.6, k); lines(g, ['SIX AXES', 'UNDER', 'CONSTANT LOAD'], 917, 278, 19.6, { ...k, align: 'right' }); justify(g, ['MOTION DOES NOT HAPPEN IN CYCLES. THE STOP IS A FORMALITY.', 'LOAD SHIFTS THROUGH EVERY JOINT IN REAL TIME, BUT YOUR'], 194, 999, 20.2, 536, k); type(g, "TOLERANCES STILL RUN ON YESTERDAY'S CALIBRATION.", 194, 1039.4, k); type(g, 'TONY.M', 14, 1171, k); type(g, '#M6947 36523 NGR 963T5 67624', 194, 1171, k); type(g, 'BRS-HDS', 917, 1171, { ...k, align: 'right' }) }],
  glsl: `
  vec4 G(vec2 u) { return texture(S, u); }
  vec3 sheet(vec2 p) {
    vec3 c = mix(vec3(.170), vec3(.066), smoothstep(0., 1150., p.y)); float beat = T * W30;
    float g = vl(p, 12.5, 1.) + vl(p, 183., 1.) + vl(p, 193., 1.) + vl(p, 366., 1.) + vl(p, 376.5, 1.) + vl(p, 550.5, 1.) + vl(p, 561., 1.) + vl(p, 735., 1.) + vl(p, 745., 1.) + vl(p, 917., 1.); float drop = exp(-fract(p.y / 1200. - T / 10. + floor(p.x / 180.) * .37) * 7.); c += g * (.10 + .30 * drop + .35 * near(p, 160.));
    vec4 W0 = vec4(193., 373., 735., 940.); vec2 q = p + tilt * 14.;
    if (box(p, W0) > 0.) { vec2 u = vec2((q.x - 193.) / 542., 1. - (q.y - 373.) / 567.), e = vec2(1. / 542., 1. / 567.) * 1.05; vec4 m = G(u); float ed = 0., wide = 0.;
      // Sobel, on normals and depth rather than on brightness.
      for (int j = 0; j < 2; j++) { float s = j == 0 ? 1. : 3.4; vec4 a = G(u + e * s * vec2(-1., -1.)), b = G(u + e * s * vec2(0., -1.)), d = G(u + e * s * vec2(1., -1.)), f = G(u + e * s * vec2(-1., 0.)), h = G(u + e * s * vec2(1., 0.)), i = G(u + e * s * vec2(-1., 1.)), k = G(u + e * s * vec2(0., 1.)), l = G(u + e * s * vec2(1., 1.));
        vec4 gx = a + 2. * f + i - d - 2. * h - l, gy = a + 2. * b + d - i - 2. * k - l; float n = length(gx.xy) + length(gy.xy), z = (abs(gx.z) + abs(gy.z)) * 9., o = step(.02, abs(gx.w) + abs(gy.w)); float x = clamp(max(n * .55 - .18, max(z - .18, o * .9)), 0., 1.); if (j == 0) ed = x; else wide = x; }
      vec3 w = vec3(.055); float world = m.w;
      if (world > .98 || world < .01) { // floor and back wall, rebuilt from the camera
        vec2 s = u * 2. - 1.; vec3 fw = normalize(vec3(0., -3.23, -10.6)), rt = vec3(1., 0., 0.), up = cross(rt, fw); float tn = tan(.23562); vec3 rd = normalize(fw + rt * s.x * tn * .956 + up * s.y * tn), ro = vec3(0., 5.35, 10.6);
        float tf = ro.y / max(-rd.y, .0001); vec3 hp = ro + rd * tf; vec2 f2 = rot(.785) * hp.xz; float table = step(max(-f2.x, f2.y * -1.), 4.2) * step(rd.y, 0.);
        if (table > .5) { w = vec3(.36) + .10 * smoothstep(9., -2., hp.z) - .05; vec2 gd = abs(fract(f2 * .9) - .5); w += .10 * smoothstep(.485, .5, max(gd.x, gd.y)); vec2 cellv = floor(f2 * vec2(5., 11.)); float txt = step(.62, hash1(floor(f2 / 1.9) + 3.)) * step(.45, hash1(cellv + 7.)) * step(.35, vnoise(f2 * vec2(26., 8.))); w += txt * .24; float rr = length(hp.xz); w += .5 * smoothstep(.03, .0, abs(max(abs(f2.x), abs(f2.y)) - 1.72 - .08 * sin(beat * 3.)) - .008); w += vec3(.55) * smoothstep(.025, 0., abs(rr - mod(T * .9, 9.)) - .01) * (1. - mod(T * .9, 9.) / 9.); w += .30 * exp(-rr * rr * .32); }
        float lip = min(abs(-f2.x - 4.2), abs(-f2.y - 4.2)); if (rd.y < 0. && max(-f2.x, -f2.y) < 5.6) { float wall = max(-f2.x, -f2.y); w = mix(w, vec3(.97), smoothstep(4.12, 4.2, wall) * smoothstep(4.52, 4.44, wall)); w = mix(w, vec3(.8), smoothstep(4.86, 4.9, wall) * smoothstep(5.02, 4.98, wall)); }
        w += vec3(.05) * smoothstep(.1, 0., abs(u.y - .72 - (u.x - .5) * .24)); }
      else { vec2 n = m.xy * 2. - 1.; float nz = sqrt(max(0., 1. - dot(n, n))), fr = pow(1. - nz, 1.8); w = vec3(.075) + fr * .72 + .14 * smoothstep(.55, .95, n.y); w += .10 * smoothstep(.5, 0., abs(n.x - .2)) * nz;
        if (m.z > .0 && n.y > .80 && u.y < .36) { vec2 s = (u - vec2(.505, .19)) * vec2(1., 2.1); float rr = length(s); w = vec3(.60 + .24 * sin(rr * 420.) * .35 + .5 * exp(-rr * rr * 60.)) * (.8 + .35 * vnoise(vec2(atan(s.y, s.x) * 14., 3.))) ; } }
      w += wide * .24 + ed * vec3(.92, .95, 1.); w += near(p, 100.) * .10; w += grain(p, 1.3) * .05; w = mix(w, w + g * .10, 1.); c = clamp(w, 0., 1.); }
    float b0 = (vl(p, 41., 1.5) + vl(p, 891.5, 1.5)) * box(p, vec4(0., 981., 927., 1034.)) + hl(p, 1007.5, 1.5) * (box(p, vec4(15., 1000., 67., 1015.)) + box(p, vec4(865., 1000., 917., 1015.))); c = mix(c, vec3(.88), clamp(b0, 0., 1.));
    // Brackets breathe with the jaw.
    float grip = 9. * sin(beat * 3. - 1.2); vec2 t = p + tilt * 14. + wave(p); if (p.y < 200.) t.x += p.x < 48. ? grip * .0 : 0.; vec3 a = ink(A, t); c = mix(c, vec3(.985), a.r); c = mix(c, vec3(.88, .90, .885), ink(A, p + tilt * 5.).g * .97);
    return c + grain(p, 1.4) * .035; }`,
}

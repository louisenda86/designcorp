// 876. A photograph, two inks and a date. The red goes over the blue and becomes a third colour nobody bought.
import * as THREE from '../../vendor/three.module.min.js'
import { type, lines } from '../kit.js'
import { arm } from '../arm.js'
import { shared } from '../paint.js'
const DATA = ['MOVES EXECUTED .......... 61', 'GAMES COMPLETED ......... 20', 'PIECES RESET ............ 19', 'CARRIED FORWARD ......... 1', 'DERIVED FROM ............ VS-S2 MEDICAL SERIES', 'GRIP TOLERANCE .......... 1 IN 19 MM OF SLACK', 'END EFFECTOR ............ TWO FINGER PINCH', 'TASK ASSIGNED ........... PROXY MOVE', 'CYCLE TIME .............. 20 SEC, NO MORE', 'SETUP TIME .............. 4 MINS', 'FORCE APPLIED ........... MINIMAL', 'HELD AT ................. THE SAME BOARD', 'OPPONENT ................ HUMAN', 'SYSTEM STATUS ........... WAITING']
function model(r) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(16, 424 / 560, 1, 40), a = arm({ floor: '#7d6a4a', wall: '#8d8676', sky: '#d9d2c2', dark: '#1b1916', soft: .75, grey: '#a8a294' }); a.root.position.set(0, 0, 0); a.root.scale.setScalar(1); scene.add(a.root)
  let out, had = 0; const sun = new THREE.Vector3(-.5, .7, .6).normalize(), ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }, at = new THREE.Vector2(-1.3, .55)
  return { render(t, ptr, hot, scale) {
    if (scale !== had) { had = scale; out?.dispose(); out = new THREE.WebGLRenderTarget(Math.round(424 * scale), Math.round(560 * scale), { samples: 4 }) }
    // Down, take, lift, over, down, let go, home: twenty seconds, no more.
    const k = t => ease(t), x = -1.32 + .50 * (k((t - 9) / 4) - k((t - 22) / 5)), y = .56 - .34 * (k((t - 3) / 3) - k((t - 7) / 2) + k((t - 13) / 3) - k((t - 17) / 2)), grip = .17 - .09 * (k((t - 6) / 1) - k((t - 16) / 1))
    const hx = Math.max(-1.75, Math.min(-.75, (ptr.x - 832) / 146)), hy = Math.max(.12, Math.min(1.15, (1052 - ptr.y) / 146)), near = hot * (ptr.x > 440 && ptr.y > 560 ? 1 : 0); at.x += (hx - at.x) * .1; at.y += (hy - at.y) * .1; this.n = (this.n || 0) + (near - (this.n || 0)) * .08
    a.pose(x + (at.x - x) * this.n, y + (at.y - y) * this.n, .02, grip)
    cam.position.set(-1.02, 1.42, 13.6); cam.lookAt(-1.02, 1.42, 0); cam.updateProjectionMatrix(); const keep = shared.sun.value.clone(); shared.sun.value.copy(sun); r.setRenderTarget(out); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, cam); shared.sun.value.copy(keep); return out.texture } }
}
export default {
  slug: 'arm-876', model,
  a: [g => { type(g, '876', 27, 1172, { cap: 263, weight: 560, fit: 588, track: -14 }); type(g, '株式会社デンソー', 27, 893, { face: 'kaku', size: 55, weight: 500, fit: 446 }) }, g => { type(g, '06/04/2016', 898, 91, { cap: 58, weight: 600, fit: 427, align: 'right', track: -2 }); lines(g, DATA, 29, 38.6, 16.76, { face: 'mono', size: 14.2, weight: 460, track: -.12 }) }, g => { const o = { cap: 25, weight: 540 }; type(g, 'SENSE', 27, 507, { ...o, fit: 110 }); type(g, 'MOVE', 177, 507, { ...o, fit: 94 }); type(g, 'SETTLE', 897, 507, { ...o, fit: 129, align: 'right' }) }],
  glsl: `
  vec3 sheet(vec2 p) {
    float wv = weave(p), blot = fbm(p * .011 + 5.); vec3 teal = vec3(.300, .572, .622), cream = vec3(.900, .832, .702);
    float top = 238. + 5. * sin(T * W30 * 2.); vec3 c = mix(teal, cream, step(p.y, top)) + (blot - .5) * .06;
    vec4 W0 = vec4(472., 612., 896.5, 1172.); vec2 q = p + tilt * 10.;
    if (box(p, W0) > 0.) { vec3 w = vec3(.775, .738, .682) + (blot - .5) * .05 - .06 * smoothstep(900., 1172., p.y); vec4 s = texture(S, vec2((q.x - 472.) / 424.5, 1. - (q.y - 612.) / 560.));
      w = mix(w, vec3(.115, .105, .10), max(box(q, vec4(527., 1060., 665., 1072.)), max(box(q, vec4(578., 1072., 606., 1180.)), box(q, vec4(596., 1072., 640., 1078.)))) * .96);
      w = mix(w, s.rgb / max(s.a, .01), s.a);
      vec3 wood = mix(vec3(.50, .345, .12), vec3(.60, .43, .17), vnoise(vec2(q.x * .012, q.y * .30))) * (1. - .18 * smoothstep(1080., 1172., q.y)); vec4 bd = vec4(650., 1072., 900., 1180.); w = mix(w, wood, box(q, bd));
      if (q.x > 676. && q.y < 1074.) { float u = mod(q.x - 680., 27.) - 13.5, up = 1073. - q.y; w = mix(w, mix(vec3(.80, .68, .47), vec3(.55, .42, .22), step(9.5, abs(u) + up * .2)), aa(max(abs(u) - 11.8 + up * .22, abs(up - 5.) - 5.5)) * .95); } c = w; }
    // Every ink prints through the same coarse screen.
    vec2 t = p + tilt * 14. + wave(p); vec3 a = ink(A, t); float in0 = box(p, W0);
    float slip = 1.2 * sin(T * W30 * 3.); vec3 red = mix(vec3(.700, .165, .275), vec3(1., .235, .14), in0); vec3 under = in0 > .5 ? mix(red, red * c * 1.35, .55) : red + (blot - .5) * .1; a.r = ink(A, t + vec2(slip, 0.)).r; c = mix(c, under, a.r * (.95 - .10 * vnoise(p * .8)));
    float phase = floor(T / 10.), which = p.x < 160. ? 0. : p.x < 420. ? 1. : 2.; c = mix(c, mix(vec3(.145, .32, .37), vec3(.93, .86, .73), 1. - step(.5, abs(phase - which))), ink(A, t).b * .92);
    c = mix(c, vec3(.055, .055, .05), ink(A, p + tilt * 6.).g * .95);
    float ruleX = vl(p, 28., 1.) + vl(p, 897., 1.) + hl(p, 28., 1.) + hl(p, 1172.5, 1.); c = mix(c, vec3(.10, .12, .12), clamp(ruleX, 0., 1.) * .85);
    float fold = vl(p, 472., 1.7) * step(.42, fract((p.y + T * 11.8) / 11.8)) + hl(p, 611., 1.7) * step(.42, fract((p.x + T * 11.8) / 11.8)); c = mix(c, vec3(.05), clamp(fold, 0., 1.));
    // Rosette: three screens, three angles, a fibre here and there.
    vec2 r1 = rot(.26) * p * 2.1, r2 = rot(1.31) * p * 2.1; float dots = sin(r1.x) * sin(r1.y) * .5 + sin(r2.x) * sin(r2.y) * .5; c += dots * vec3(.050, .034, .044) + wv * .02 + (vnoise3(p * .85) - .5) * .055; c += vec3(.10) * smoothstep(.90, .97, vnoise(p * .075 + 4.)) * vnoise(p * .4); c += near(p, 120.) * .035;
    return c + grain(p, 1.4) * .055; }`,
}

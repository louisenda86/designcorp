// Terminal Approach. A long exposure: the background moves so the nose can be still.
import { type, lines, justify } from '../kit.js'
import { HULL } from './hull.glsl.js'
export default {
  slug: 'terminal-approach',
  a: [g => { type(g, 'Terminal', 24, 113, { cap: 84, weight: 540, fit: 448, track: -.5 }); type(g, 'Approach', 24, 206, { cap: 84, weight: 540, fit: 514, track: -1 }) }, g => { type(g, 'UNIT:213', 726, 66, { size: 28.5, weight: 500, fit: 121 }); type(g, 'WAKE', 29, 905, { size: 37, weight: 500, fit: 93 }); type(g, 'RUN', 180, 905, { size: 37, weight: 500, fit: 68 }); type(g, 'SETTLE', 898, 905, { size: 37, weight: 500, fit: 127, align: 'right' }) }, g => type(g, '15/10/2026', 548, 925, { size: 27, weight: 500, fit: 130 })],
  b: [g => justify(g, ['WE PUT A HARD EDGE INTO SOFT WATER AND LET IT CARRY', 'THE WEIGHT TRIM BECOMES PLANE AND PLANE BECOMES SPEED', 'ONCE THE HULL AND THE SWELL AGREE EVERY PASS ENDS', 'EXACTLY WHERE IT WAS AIMED EXACTLY WHEN IT WAS CALLED'], 29, 1115, 16.7, 647, { size: 15.4, weight: 500 }), g => type(g, '©WRMP', 797, 1142, { size: 30, weight: 500, align: 'center', fit: 109 }), null],
  glsl: HULL + `
  vec3 sheet(vec2 p) {
    vec3 c = vec3(.070, .071, .066); float beat = T * W30;
    // Height above the water: the pointer flies it, the swell lifts it.
    float lift = 7. * sin(beat * 3.) + clamp(M.y - 575., -120., 120.) * .30 * hot, pitch = -.012 * sin(beat * 3. + .8) + clamp(M.y - 575., -150., 150.) * .00040 * hot; vec2 nose = vec2(258. + 10. * sin(beat * 2.), 583. + lift) - tilt * 26.;
    vec2 q = p + wave(p) * .8; float f = streak(q, .11, .1), g = streak(q + 40., .035, .1667);
    float bow = pow((q.x - 420.) / 520., 2.), mid = 566. - bow * 40. * step(420., q.x) + 6. * bow + (g - .5) * 22., wide = 62. + 26. * smoothstep(560., 900., q.x); float band = exp(-pow(abs(q.y - mid) / wide, 2.8)); band *= .84 + .28 * f; float gap = 1. - .97 * exp(-pow((q.x - 622.) / 118., 2.)) * smoothstep(600., 480., q.y); band *= gap;
    vec3 teal = vec3(.32, .60, .585), warm = vec3(.60, .55, .54); float hearth = exp(-pow((q.x - 165.) / 170., 2.) - pow((q.y - 580.) / 42., 2.));
    c = mix(c, mix(teal, warm, hearth * .85), clamp(band * (.68 + .25 * smoothstep(200., 0., q.x) + .3 * smoothstep(720., 900., q.x)), 0., 1.));
    c += vec3(.16, .055, .035) * exp(-pow((q.y - 418. + f * 8.) / 13., 2.)) * smoothstep(120., 560., q.x) * smoothstep(927., 640., q.x) * (.6 + .5 * g);
    c += vec3(.012, .046, .054) * exp(-pow((q.y - 690. - bow * -46.) / 62., 2.)) * (.75 + .4 * f);
    c += teal * near(p, 120.) * .28 * step(330., p.y) * step(p.y, 860.);
    vec2 h = rot(pitch) * (p - nose) / 4.05; float solid = hull(h, 1. + stir * .5); c = mix(c, vec3(.066, .070, .066) + vec3(.02, .045, .045) * smoothstep(-3., -15., h.y) * smoothstep(60., 10., h.x), solid);
    float keel = exp(-pow((h.y - 5.6 - h.x * .012) / .55, 2.)) * smoothstep(2., 14., h.x) * smoothstep(80., 34., h.x); c += vec3(.42, .72, .72) * keel * .5;
    float ds = step(.45, fract(p.x / 5.7)); c = mix(c, vec3(.45), (hl(p, 205.5, 1.1) + hl(p, 905.5, 1.1)) * ds);
    vec2 t = p + tilt * 12. + wave(p); vec3 a = ink(A, t), b = ink(B, p + tilt * 5.); c = mix(c, vec3(.665), a.r); float phase = floor(T / 10.), which = p.x < 150. ? 0. : p.x < 400. ? 1. : 2.;
    c = mix(c, p.y < 200. ? vec3(.50) : mix(vec3(.42), vec3(.88), 1. - step(.5, abs(phase - which))), a.g); c = mix(c, vec3(1., .33, .05), a.b);
    vec2 lock = abs(p + tilt * 8. - vec2(790.5, 56.)) - vec2(101.5, 21.5); lock -= 3. * sin(beat * 10.) * .5 + .5; c = mix(c, vec3(1., .33, .05), aa(max(abs(lock.x), abs(lock.y)) - 5.8));
    c = mix(c, vec3(.325, .69, .605), box(p, vec4(695., 1099., 898., 1167.))); c = mix(c, vec3(.05), b.g); c = mix(c, vec3(.90), b.r);
    return c + grain(p, 1.5) * .034; }`,
}

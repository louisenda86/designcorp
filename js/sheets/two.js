// (02). Three blocks, two gutters and a number too large for either of them.
import { type, lines } from '../kit.js'
export default {
  slug: 'zero-two',
  a: [g => type(g, '(02)', 362, 249, { cap: 243, weight: 560, fit: 560, track: -14 }), g => { lines(g, ['ONE PASS, TWENTY MINUTES,', 'NO SECOND ATTEMPT / TYPE', 'PICKED IN SECONDS AND KEPT', 'OUT OF STUBBORNNESS / THE', 'LAST BLOCK WAS LEFT UNEVEN', 'ON PURPOSE / FILED NOT FIXED'], 23, 512, 25.6, { size: 23, weight: 300, track: .5 }) }, g => type(g, '株式会社カナデヤ', 701, 717, { face: 'kaku', size: 39, weight: 500, turn: -Math.PI / 2, fit: 300 })],
  b: [g => { type(g, 'DESIGN WRMP', 674, 986, { size: 30, weight: 500, fit: 201 }); type(g, '[ WRM / PASS / 118 ]', 12, 1043, { size: 30, weight: 500, fit: 260 }); type(g, '(MTL)', 305, 1043, { size: 30, weight: 500, fit: 78 }) }, g => type(g, 'TONY.M', 23, 986, { size: 30, weight: 500, fit: 105 }), g => type(g, '©BRS-HDS', 664, 1171, { size: 48, weight: 500, fit: 251 })],
  glsl: `
  vec3 sheet(vec2 p) {
    float beat = T * W30; vec3 paper = vec3(.878, .890, .816), c = paper, olive = vec3(.128, .102, .024), gold = vec3(.687, .623, .333);
    // The gutter leans toward the pointer; both blocks give way.
    float x = 656.5 + 9. * sin(beat * 2.) + clamp(M.x - 656.5, -160., 160.) * .34 * hot * exp(-pow((M.y - 500.) / 620., 2.)); vec2 t = p + tilt * 12. + wave(p) * .7;
    float d = box(p, vec4(12., 12., x - 5.5, 998.)), g = box(p, vec4(x + 5.5, 12., 915., 998.)); c = mix(c, olive, d); c = mix(c, gold, g);
    float b1 = x - 5.5 - 394. * (.86 + .14 * cos(beat * 2.)), b2 = 405. + 70. * sin(beat * 2.); c = mix(c, paper, box(p, vec4(b1, 321., x, 332.))); c = mix(c, paper, box(p, vec4(0., 658.5, b2, 670.)));
    vec3 a = ink(A, t), b = ink(B, p + tilt * 6.); vec3 num = c; num = mix(num, vec3(.20, .268, .185), d); num = mix(num, vec3(.733, .714, .447), g); num = mix(num, paper * .94, (1. - d) * (1. - g)); c = mix(c, num, a.r);
    float row = floor((p.y - 492.) / 25.6), now = mod(T * .6, 6.); c = mix(c, mix(vec3(.315, .275, .125), vec3(.62, .56, .29), smoothstep(1., 0., abs(row - floor(now))) + near(p, 90.)), a.g * d);
    float dx = x - 656.5; vec2 k = p - vec2(dx, 0.); c = mix(c, vec3(.425, .360, .083), box(k, vec4(662., 407., 709., 727.))); c = mix(c, vec3(.72, .655, .37), ink(A, k).b);
    c = mix(c, vec3(.04), ink(B, p.x > 600. && p.y < 1000. ? k + tilt * 6. : p + tilt * 6.).r); c = mix(c, vec3(.56, .505, .29), b.g); vec3 green = vec3(.325, .69, .605); c = mix(c, green, b.b);
    // Four chevrons on a belt.
    if (p.y > 1130. && p.y < 1175. && p.x > 10. && p.x < 124.) { float u = mod(p.x - 12. - T * 29., 29.), y = abs(p.y - 1152.5); float z = u - (20.5 - y) * .88 * .62; float m = aa(abs(z - 4.6) - 5.1) * step(y, 20.8); c = mix(c, green, m * step(12., p.x) * step(p.x, 120.)); }
    for (int i = 0; i < 3; i++) { vec2 e = i == 0 ? vec2(15., 15.) : i == 1 ? vec2(69., 15.) : vec2(15., 62.); e += vec2(3. * sin(beat * 3. + float(i)), 0.) + wave(e); float m = disc(p, e, 15.); c = mix(c, mix(vec3(.65, .665, .70), vec3(.33, .33, .36), 1. - d), m); }
    return c + grain(p, 1.4) * .022; }`,
}

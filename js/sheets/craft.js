// CRAFT LOGGED. A white page with one dark window, and an instrument that will not look away.
import { type, lines } from '../kit.js'
import { HULL } from './hull.glsl.js'
const m = { face: 'mono', size: 8.9, weight: 500, track: -.02 }
export default {
  slug: 'craft-logged',
  a: [g => { type(g, 'CRAFT', 33, 137, { cap: 101, weight: 540, fit: 456, track: -2.5 }); type(g, 'LOGGED', 36, 248, { cap: 101, weight: 540, fit: 573, track: -2 }); type(g, 'USA', 36, 1171, { cap: 103, weight: 540, fit: 281, track: -2 }); lines(g, ['BLUNT NOSE, SWEPT WING, NO WINDOWS AND NO', 'MARKINGS / HEAT SHIELD BLACKENED ON THE', 'UNDERSIDE / BUILT TO SURVIVE A DESCENT, NOT', 'TO FLY A ROUTE / UNCATALOGUED FOR 30 YEARS'], 411, 1096, 24.8, { size: 20.6, weight: 540, track: -.1 }) },
    g => { type(g, 'DATE', 30, 479, { size: 27.5, weight: 500, fit: 67 }); type(g, 'LOCATION', 30, 1048, { size: 29, weight: 500, fit: 135 }) },
    g => ['04', '09', '26'].forEach((s, i) => type(g, s, 30, 553 + i * 62.6, { cap: 54, weight: 500, fit: 87 }))],
  b: [g => { type(g, 'OBJECT TRACKED', 266, 498, { face: 'cut', size: 11.4, weight: 500, track: -.65 }); type(g, 'CRAFT IDENTIFIED', 266, 517, { face: 'cut', size: 11.4, weight: 500, track: -.65 }); type(g, 'TARGET DETECTED', 576, 816, { face: 'cut', size: 12, weight: 500, align: 'center', track: -.7 })
      ;[['CRAFT ID', '/ ORB-LX-027 /'], ['CLASS', '/ LIFTING BODY /'], ['PHASE', '/ REENTRY /']].forEach(([a, b], i) => { type(g, a, 741, 499 + i * 10.6, m); type(g, b, 802, 499 + i * 10.6, m) }); type(g, 'MICROTEXT, LOWER', 741, 541, m)
      ;[['OPTICAL LOCK', 'ACTIVE'], ['MULTI-SENSOR FUSION', 'ENABLED'], ['SIGNAL QUALITY', '98.7%'], ['TRACK CONFIDENCE', 'HIGH']].forEach(([a, b], i) => { type(g, a, 741, 552 + i * 10.6, m); type(g, '( ' + b, 842, 552 + i * 10.6, m); type(g, ')', 893, 552 + i * 10.6, m) }) }, g => type(g, 'OBJECT IDENTIFIED', 334, 915, { face: 'cut', size: 15.6, weight: 500, align: 'center', track: -.9 }), null],
  glsl: HULL + `
  vec3 sheet(vec2 p) {
    vec3 c = vec3(.992); vec4 W0 = vec4(225., 459., 927., 919.); float win = box(p, W0), beat = T * W30;
    vec2 aim = vec2(576., 640.); vec2 want = clamp(M, W0.xy + 40., W0.zw - 40.); float seen = hot * smoothstep(60., 0., max(max(W0.x - M.x, W0.y - M.y), M.y - W0.w));
    vec2 nose = vec2(400. + 9. * sin(beat * 2.), 712. + 6. * sin(beat * 3.)) + (want - aim) * vec2(.05, .16) * seen - tilt * 20.;
    if (win > 0.) { vec2 q = p + tilt * 26. + wave(p) * .8; float f = streak(q, .12, .1333), g = streak(q + 9., .04, .2); vec3 w = vec3(.004, .005, .012);
      float top = 588. - (q.x - 225.) * .030 + (g - .5) * 18., low = 748. - (q.x - 225.) * .03 + (f - .5) * 16.; float band = smoothstep(top - 16., top + 26., q.y) * smoothstep(low + 24., low - 26., q.y);
      w = mix(w, vec3(.095, .235, .355) * (.86 + .3 * f), smoothstep(low - 30., low + 14., q.y) * smoothstep(905., 790., q.y + pow((q.x - 660.) / 300., 2.) * 34.)); w = mix(w, vec3(.76, .775, .80) * (.90 + .18 * f) + vec3(.05, .02, .02) * g, band * .95);
      float red = exp(-pow((q.y - 566. + (g - .5) * 14. + (q.x - 700.) * .02) / 15., 2.)) * smoothstep(300., 640., q.x); w = mix(w, vec3(.62, .25, .21), red * (.62 + .4 * f) * .9);
      float shade = exp(-pow((q.x - 712.) / 48., 2.)) * smoothstep(660., 560., q.y); w *= 1. - .92 * shade;
      vec2 h = rot(.018 * sin(beat * 3. + .7) + (want.y - aim.y) * .00025 * seen) * (p - nose) / 3.33; float solid = hull(h, .8); w = mix(w, vec3(.006, .012, .020) + vec3(.03, .055, .07) * smoothstep(-2., -14., h.y) * smoothstep(48., 8., h.x), solid);
      w = mix(w, vec3(.36, .10, .14), seg(h, vec2(28., -3.), vec2(66., -11.), .25) * .6); w += vec3(.5, .56, .62) * exp(-pow((h.y - 5.5) / .4, 2.)) * smoothstep(3., 14., h.x) * smoothstep(70., 30., h.x) * .45;
      // Reticle: it rests on the shoulder of the craft until you take it.
      vec2 r = mix(nose + vec2(94., -24.), want, seen); float pulse = .5 + .5 * sin(beat * 15.); w = mix(w, vec3(.86), (vl(p, r.x, .9) + hl(p, r.y, .9)) * .5);
      w = mix(w, vec3(.96), ringAt(p, r, 23.2, 1.4)); w = mix(w, vec3(.04, .42, .22), disc(p, r, 6.6) * .7); w = mix(w, vec3(.22, 1., .06), ringAt(p, r, 6.8, 1.3)); w += vec3(.22, 1., .06) * ringAt(p, r, 23.2 + fract(T * .5) * 40., 1.) * (1. - fract(T * .5)) * .5;
      vec2 b0 = vec2(nose.x - 8., 795.), b1 = vec2(nose.x + 357., 795.); float br = seg(p, b0, b0 - vec2(0., 29.), 1.3) + seg(p, b1, b1 - vec2(0., 29.), 1.3) + seg(p, b0, b0 + vec2(32., 0.), 1.3) + seg(p, b1, b1 - vec2(32., 0.), 1.3) + hl(p, 795., 1.3) * step(b0.x + 32., p.x) * step(p.x, b1.x - 32.) * step(.42, fract((p.x - b0.x) / 13.)); w = mix(w, vec3(.95), clamp(br, 0., 1.));
      vec2 d1 = abs(p - vec2(258.5, 494.5)), d2 = abs(p - vec2(258.5, 513.5)); w = mix(w, vec3(.22, 1., .06), max(aa((d1.x + d1.y - 4.8) * .7) * (.35 + .65 * step(.3, fract(T))), aa((d2.x + d2.y - 4.8) * .7)));
      w = mix(w, vec3(.96), ink(B, p + tilt * 5.).r); w += grain(p, 1.4) * .07; c = mix(c, w, win); }
    c = mix(c, vec3(.80), box(p, vec4(225., 898., 443., 920.5))); c = mix(c, vec3(.04), ink(B, p).g);
    vec3 a = ink(A, p + tilt * 12. + wave(p)); c = mix(c, vec3(.012), a.r); c = mix(c, vec3(.50), a.g); c = mix(c, vec3(.22, 1., .06), a.b);
    return c; }`,
}

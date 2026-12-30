// American Coastline. Cloth, two registration lines, and a boat going faster than the film.
import { type, lines } from '../kit.js'
import { HULL } from './hull.glsl.js'
const WORDS = [['CALM AT DAWN', 'CLEAR HORIZON', 'CROSS CURRENT', 'DEAD FLAT', 'EBB TIDE', 'FAIR WEATHER', 'FLOOD TIDE', 'GLASS CONDITIONS', 'GREY AT NOON', 'HAZE ON WATER'], ['HEAVY CHOP', 'HIGH WATER', 'LOW CLOUD', 'LOW VISIBILITY', 'MIST AT SIX', 'NEAP TIDE', 'NIGHT PASSAGE', 'NO SHIPPING', 'NORTH APPROACH', 'OFFSHORE BREEZE'], ['LIGHT SWELL', 'LONG FETCH', 'MODERATE SEA', 'NO WAKE ZONE', 'OPEN CHANNEL', 'RISING TIDE', 'ROUGH ENTRY', 'SLACK WATER', 'SPRING TIDE', 'STEADY HEADING'], ['WIND OFF SHORE', 'WIND ON BEAM', 'WIND ROSE EAST', 'WIND ROSE NORTH', 'WIND ROSE SOUTH', 'WIND ROSE WEST', 'WINTER SWELL', 'ZERO TRAFFIC', 'ZERO WIND', 'ZERO WITNESS']]
export default {
  slug: 'coastline',
  a: [g => { type(g, 'American', 232, 765, { cap: 111, weight: 540, fit: 668, track: -6 }); type(g, 'Coastline', 232, 886, { cap: 111, weight: 540, fit: 655, track: -6 }) }, g => WORDS.forEach((w, i) => lines(g, w, [28, 270, 512, 764][i], 596 + 0, 19.4, { face: 'mono', size: 17.2, weight: 400, track: .15 })), g => { lines(g, ['HULLS RUN-2', 'OPEN WATER LOG', 'STATION: BK-3PL-042'], 243, 1093, 36.4, { face: 'cut', size: 28.5, weight: 400, track: -1.9 }) }],
  b: [g => type(g, 'DAILY WARMUP', 60, 1155, { size: 35, weight: 500, fit: 250, turn: -Math.PI / 2 }), null, null],
  glsl: HULL + `
  float boat(vec2 q, float soft) { vec2 v[14]; v[0] = vec2(0., 0.); v[1] = vec2(16., -1.); v[2] = vec2(47., -1.4); v[3] = vec2(50.6, -5.2); v[4] = vec2(56., -5.4); v[5] = vec2(66., -4.4); v[6] = vec2(76., -1.); v[7] = vec2(94., .6); v[8] = vec2(101., 4.4); v[9] = vec2(103., 6.); v[10] = vec2(98., 8.2); v[11] = vec2(60., 8.4); v[12] = vec2(18., 8.2); v[13] = vec2(9., 4.8);
    float d = sdPoly(q, v), w = mix(.22, 2.6, smoothstep(62., 104., q.x)) * soft; return smoothstep(w, -w, d); }
  vec3 sheet(vec2 p) {
    float beat = T * W30, wv = weave(p), blot = fbm(p * .012); vec3 cloth = vec3(.722, .672, .576) + (blot - .5) * .05 + wv * .030; vec3 c = cloth;
    vec4 W0 = vec4(26., 38., 927., 519.);
    if (box(p, W0) > 0.) { vec2 q = p + tilt * 22. + wave(p) * .8; float f = streak(q, .10, .1), g = streak(q + 20., .03, .1667); vec3 w = vec3(.455, .365, .155) * (.92 + .2 * f);
      w = mix(w, vec3(.80, .60, .49), exp(-pow((q.y - 151. + 3. * sin(beat * 2.)) / 17., 2.) - pow((q.x - 475.) / 235., 4.)) * .85); w = mix(w, vec3(.885, .89, .87) * (.97 + .05 * f), smoothstep(176., 196., q.y + pow((q.x - 480.) / 460., 2.) * -8.) * smoothstep(326., 306., q.y));
      w = mix(w, mix(vec3(.56, .60, .575), vec3(.525, .53, .445), smoothstep(320., 420., q.y)) * (.95 + .1 * f), smoothstep(306., 326., q.y));
      float up = 5. * sin(beat * 4.) + clamp(M.y - 330., -80., 80.) * .07 * hot; vec2 n = vec2(268. + 70. * sin(beat), 326. + up), h = rot(-.022 + .012 * sin(beat * 4. + 1.)) * (p - n) / 3.88;
      float wake = smoothstep(94., 112., h.x) * exp(-pow((h.y - 4. + (g - .5) * 8.) / (2. + max(h.x - 96., 0.) * .085), 2.)); w = mix(w, vec3(.80, .845, .835), wake * .85); w = mix(w, vec3(.47, .40, .24), exp(-pow((h.y - 11.) / 1.3, 2.)) * smoothstep(6., 40., h.x) * .6);
      w = mix(w, vec3(.40, .30, .12), boat(h, 1.)); w = mix(w, vec3(.45, .38, .22), seg(h, vec2(80., -1.5), vec2(84., -9.), .16));
      w += near(p, 110.) * .10; c = w + wv * .045 + (vnoise(p * .9) - .5) * .04; }
    vec2 t = p + tilt * 12.; vec3 a = ink(A, t + wave(p));
    // The words are a tide table: the tide goes through them.
    float tide = .5 + .5 * sin(p.y * .02 + p.x * .004 - beat * 4.); c = mix(c, vec3(.560, .488, .345), ink(A, p + tilt * 4.).g * (.62 + .38 * tide));
    // Guides you can drag. Where one crosses the title the ink slips and shows yellow.
    float g1 = mix(766., clamp(M.y, 640., 880.), hot * step(560., M.y) * step(M.y, 1000.) * .5), g2 = 886. + (g1 - 766.) * .25; float slip = max(exp(-pow((p.y - g1) / 1.6, 2.)), exp(-pow((p.y - g2) / 1.6, 2.)));
    vec3 navy = vec3(.262, .312, .425) + wv * .03 + (blot - .5) * .04; c = mix(c, navy, a.r * .97); float over = ink(A, t + wave(p) - vec2(0., 2.4)).r; c = mix(c, vec3(.93, .82, .20), slip * over * step(.35, slip));
    vec3 blue = vec3(.17, .26, .70); c = mix(c, blue, (hl(p, g1, 1.) + hl(p, g2, 1.)) * .95); c = mix(c, blue, vl(p, 26., 1.2)); c = mix(c, vec3(.2), hl(p, 38., 1.) * .8);
    c = mix(c, navy, box(p, vec4(26., 886., 70., 1173.))); c = mix(c, cloth, ink(B, p).r);
    vec2 d = mod(p, 2.7) - 1.35; c = mix(c, vec3(.36, .30, .46), a.b * step(length(d), 1.5));
    for (int i = 0; i < 4; i++) { vec2 e = vec2(i % 2 == 0 ? 841. : 890., i < 2 ? 1109. : 1153.); float on = .82 + .18 * step(3.5 - .5, mod(floor(T * 80. / 60.) + float(i), 4.)); c = mix(c, navy, disc(p, e, 13.6 * on) * .97); }
    return c + grain(p, 1.5) * .06; }`,
}

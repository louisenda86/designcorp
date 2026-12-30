// Matter. An atomic ledger: eleven samples loose in a bracket, one grid waiting to be weighed.
import { type, lines, justify, dash, rail } from '../kit.js'
const DATA = [['MASS SURVEY .....', 'ACTIVE'], ['GRAIN / VOID ....', 'RESOLVED'], ['DENSITY STUDY ...', 'COMPLETE'], ['SAMPLES ON FILE .', '11'], ['CORE RETAINED ...', '1 HELD'], ['STOCK CONSUMED ..', '0.34 OF LOT'], ['MATERIAL TRUST ..', 'HIGH'], ['NEXT ASSAY ......', '06:00']]
const PTS = [[376, 394], [396, 409], [418, 409], [423, 432], [443, 443], [471, 446], [460, 392], [497, 416], [418, 388], [448, 416], [376, 446]]
export default {
  slug: 'matter',
  a: [g => type(g, 'Matter', 22, 241, { cap: 213, weight: 540, fit: 878, track: -9 }), g => { type(g, 'ATOMIC', 29, 325, { size: 27, weight: 500, fit: 95 }); type(g, 'LEDGER MT-0417', 29, 349, { size: 27, weight: 500, fit: 205 }) }, g => type(g, 'BRS-HDS', 897, 348, { size: 34.5, weight: 500, align: 'right', fit: 154 })],
  b: [g => { DATA.forEach(([k, v], i) => type(g, k + ' ' + v, 548, 744 + i * 23, { face: 'mono', size: 15, weight: 430, track: -.15 })) },
    g => justify(g, ['WE TAKE SOMETHING SOLID AND ASK IT TO HOLD A SHAPE', 'WEIGHT BECOMES FORM AND FORM BECOMES STRUCTURE ONCE', 'THE STOCK AND THE TOOL AGREE EVERY PIECE ENDS EXACTLY', 'WHERE IT WAS CUT EXACTLY WHEN IT WAS MEASURED'], 1, 1096, 17.4, 547, { size: 16.6, weight: 500 }),
    g => type(g, 'UNIT:214', 21, 862, { size: 19.5, weight: 600, fit: 86, turn: -Math.PI / 2 })],
  glsl: `
  vec3 sheet(vec2 p) {
    vec3 c = vec3(.075, .075, .067); c = mix(c, vec3(.108, .108, .100), step(1149., p.y));
    float dashes = step(.42, fract(p.x / 6.1)), l = hl(p, 348., 1.1) + hl(p, 732., 1.1) + hl(p, 906., 1.1) + hl(p, 1149., 1.1); c = mix(c, vec3(.42), l * dashes); c = mix(c, vec3(.27), vl(p, 548., 1.) * step(p.y, 1149.) * .8);
    // Letters have weight: the pointer sinks them a little, and they settle.
    vec2 t = p + wave(p) + tilt * 12.; t.y -= 16. * exp(-pow((p.x - M.x) / 150., 2.)) * hot * step(p.y, 330.); vec3 a = ink(A, t), b = ink(B, p + tilt * 5.);
    float scan = .5 + .5 * sin(p.x * .006 - T * W30 * 4.); c = mix(c, vec3(.62) + .07 * scan, a.r); c = mix(c, vec3(1., .30, .02), a.g); c = mix(c, vec3(.53), a.b);
    // The bracket follows a hand that is near it.
    vec2 mid = vec2(436.5, 417.) + tilt * 9.; vec2 lead = clamp(M - mid, -vec2(150., 60.), vec2(150., 60.)) * hot * .24 * exp(-dot(M - mid, M - mid) / 90000.); mid += lead; vec2 q = abs(p - mid) - vec2(111.5, 68.5); float edge = aa(abs(max(q.x, q.y)) - .75) * step(-26., min(q.x, q.y)); c = mix(c, vec3(.86), edge);
    for (int i = 0; i < 11; i++) { vec2 s = i == 0 ? vec2(376., 394.) : i == 1 ? vec2(396., 409.) : i == 2 ? vec2(418., 409.) : i == 3 ? vec2(423., 432.) : i == 4 ? vec2(443., 443.) : i == 5 ? vec2(471., 446.) : i == 6 ? vec2(460., 392.) : i == 7 ? vec2(497., 416.) : i == 8 ? vec2(418., 388.) : i == 9 ? vec2(448., 416.) : vec2(376., 446.);
      float f = float(i); s += lead + vec2(sin(T * W30 * (2. + mod(f, 3.)) + f * 2.1), cos(T * W30 * (3. + mod(f, 2.)) + f * 1.3)) * vec2(13., 9.); vec2 away = s - M; s += away / (length(away) + 8.) * 26. * exp(-dot(away, away) / 2600.) * hot; s += wave(s) * 2.2; s = clamp(s, mid - vec2(103., 60.), mid + vec2(103., 60.));
      float held = i > 7 ? 1. : exp(-dot(s - M, s - M) / 3600.) * hot; vec2 e = abs(p - s) - 6.4; c = mix(c, mix(vec3(.36), vec3(.32, .68, .60), held), aa(abs(max(e.x, e.y)) - .75)); }
    // The grid answers pressure with density.
    if (p.x > 34. && p.x < 545. && p.y > 736. && p.y < 902.) { vec2 g = (p - vec2(37., 740.)) / 7., n = floor(g + .5); vec2 at = n * 7. + vec2(37., 740.); float load = .5 + .5 * sin(length(at - vec2(290. + 220. * sin(T * W30), 820.)) * .045 - T * W30 * 6.); load = load * load * .75 + 1.8 * near(at, 70.) + hit(at, 30.) * 2.4; c = mix(c, mix(vec3(.30), vec3(.45, .86, .77), clamp(load - .5, 0., 1.)), aa(length(p - at) - (.55 + load * .95)) * .95); }
    c = mix(c, vec3(.325, .69, .605), box(p, vec4(0., 732., 29., 906.))); c = mix(c, vec3(.05), b.b);
    float line = floor((p.y - 728.) / 23.), now = mod(T * .8, 8.); c = mix(c, vec3(.93), b.r * (.78 + .22 * step(line, now))); c = mix(c, vec3(.24), b.g);
    return c + grain(p, 1.4) * .035; }`,
}

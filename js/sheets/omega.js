// OMEGA. Mist, five lenses, and columns of digits that fan out like light leaving a slit.
import { type, lines, cutType } from '../kit.js'
const LOG = ['41207 5', '6187943', '9018  9', '1416 3', '14212', '9987691', '7722768 8', '32015', '2 4830', '3 41293', '42503939', '8023632', '120144', '61', '8', '914', '424   5', '0 25', '41 74001', '9184 888', '442 87', '73869', '845737', '239', '7423', '70922', '1963', '3285', '67 3', '55 651', '9158', '', '68', '520']
export default {
  slug: 'omega', field: '01',
  a: [g => cutType(g, 'OMEGA', 26, 27, 168, 149, 8.6), g => lines(g, LOG, 20, 250, 27.72, { face: 'mono', size: 22, weight: 400 }), g => type(g, 'K2-90', 384, 1176, { cap: 41, weight: 500, fit: 158 })],
  glsl: `
  vec3 mist(vec2 p) {
    vec2 o = orbit(1.) * .5, q = p * .0032; vec2 w = vec2(vnoise(q + o), vnoise(q + 7. - o.yx)) - .5;
    vec3 c = field(p + w * 150. + vec2(18., 34.) * orbit(1.).yx + wave(p) * 3.); vec2 s = vec2(-50. + 60. * sin(T * W30), 270. + 50. * cos(T * W30));
    c += vec3(.12, .125, .13) * exp(-dot(p - s, p - s) / 42000.);              // the lamp off the left edge breathes
    return c + vec3(.20, .21, .23) * near(p, 190.); }
  vec3 sheet(vec2 p) {
    vec3 c = mist(p); vec2 l = p + tilt * 14.;
    // Five lenses. Each bends the mist once and multiplies, so two together are darker than one.
    vec2 pull = vec2(0.); vec3 dim = vec3(1.);
    for (int i = 0; i < 5; i++) { float k = float(i) - 2.; vec2 at = vec2(463. + k * (174. + 22. * sin(T * W30 * 2.)), 600.) - tilt * 22.; vec2 d = at - M; at += d / (length(d) + 60.) * 34. * hot * exp(-dot(d, d) / 90000.);
      vec2 lens = (p - at) / 149.; float m = disc(p, at, 149. + 5. * sin(T * W30 * 3. + k)); pull -= lens * dot(lens, lens) * 24. * m; dim *= mix(vec3(1.), vec3(.775, .795, .845), m); }
    if (dim.x < .999) c = mix(c, mist(p + pull), .7) * dim;
    vec3 a = ink(A, l + wave(p)), deep = pow(max(mist(p + vec2(10., 24.)), 0.), vec3(2.7, 2.6, 2.4)); c = mix(c, deep * vec3(.86, .92, .98) + vec3(.0, .008, .02), a.r * .97);
    c = mix(c, vec3(.17, .235, .35), a.b * .93);
    // The fan: thirteen rays leave one point, so the gaps between digits grow row by row. The loop slides it.
    float row = floor((p.y - 2.) / 27.72), slide = T / 30. * 42., s = 40. + 6.7 * (21. - abs(mod(row - slide, 42.) - 21.)) * (.75 + .25 * step(0., p.x - 465.)), n = 0., ray = floor((p.x - 465.) / s + .5);
    float at = 465. + ray * s; float id = hash1(vec2(ray + 9., row)), tick = floor(T * 3. + id * 9.), v = floor(hash1(vec2(tick, id * 91.)) * 10.);
    vec2 q = vec2((p.x - at) / 13.28 + .5, (p.y - 2. - row * 27.72) / 27.72); q.y = (q.y - .5) * 1.12 + .5; n = digit(vec2(q.x * .92 + .04, q.y), v) * step(.3, id) * (.55 + .35 * hash1(vec2(tick * 1.7, id)));
    float on = max(n, a.g * (.62 + .2 * hash1(vec2(floor(T * 6.), row)))); on *= 1. + 1.2 * near(p, 150.);
    c = mix(c, vec3(.88, .905, .94), clamp(on, 0., 1.) * .8);
    return c + grain(p, 1.9) * .15; }`,
}

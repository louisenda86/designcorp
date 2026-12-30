// REFRACTION. One beam, folded at a corner of the sheet, with four discs standing in its way.
import { type, lines, cutType } from '../kit.js'
const LOG = ['4:02.104  SAMPLE INTAKE OPENED', '4:02.118  SOURCE / QUARRY LOT 42', '4:02.129  OPERATOR / MAYA OKAFOR', '4:02.141  ASSET / RAW BLOCK STOCK', '4:02.156  GRAINS ON RECORD  11,400', '4:02.172  CORES CUT / 2,906', '4:02.188  REPEAT DENSITY FOUND / 34%', '4:02.201  LOCATING UNUSED STOCK', '4:02.219  MATERIAL / 14 T UNCUT RESERVE', '4:02.236  41 SAMPLES CONSIDERED', '4:02.251  40 SAMPLES DISCARDED', '4:02.269  GRADE RESOLVED / CLASS ONE', '4:02.284  YIELD SET AT 3X BASELINE', '4:02.301  ONE CORE CARRIED FORWARD'], UP = -Math.PI / 2, o = { face: 'cut', size: 11.6, weight: 500, track: -.55 }
export default {
  slug: 'refraction', field: '12',
  a: [g => { cutType(g, 'REFRA', 22, 958, 104, 92, 5.2); cutType(g, 'CTION', 22, 1068, 104, 92, 5.2) },
    g => { lines(g, LOG, 14, 25, 14.05, o); lines(g, LOG, 288, 21, 14.05, o) },
    g => { const k = { face: 'cut', size: 16.6, weight: 500, turn: UP, track: -.8 }; type(g, 'TONY.M', 917, 76, k); type(g, '#M6947 36523 NGR 963T5 67624', 917, 390, k); type(g, '12.10.26', 917, 1048, k); type(g, 'BRS-HDS', 917, 1172, k) }],
  glsl: `
  vec2 knee() { return mix(vec2(779., 1000.) + vec2(14., 9.) * orbit(2.), M, hot * .22) ; }
  float side(vec2 p, vec2 a, vec2 b) { vec2 d = normalize(b - a); return dot(p - a, vec2(-d.y, d.x)); }
  vec3 mist(vec2 p) { vec2 o = orbit(1.) * .45, q = p * .003; vec2 w = vec2(vnoise(q + o), vnoise(q + 5. - o.yx)) - .5; return field(p + w * 120. + vec2(20., 30.) * orbit(1.) + wave(p) * 3.); }
  float glow(float d, float w) { return exp(-abs(d) / w); }
  vec3 sheet(vec2 p) {
    vec2 k = knee(), u = vec2(600. + 40. * sin(T * W30), -20.), l = vec2(0., 372. + 22. * cos(T * W30 * 2.)), l2 = vec2(0., 262. + 16. * sin(T * W30 * 3.));
    vec3 c = mist(p); float right = -side(p, k, u), low = side(p, k, l), up = side(p, mix(k, l, .32), l2), run = length(p - k), above = smoothstep(6., -6., p.y - k.y);
    // right > 0: left of the steep edge. low > 0: above the shallow edge. Between them is the beam.
    float body = smoothstep(-4., 9., right) * smoothstep(-4., 9., low) * above, wedge = smoothstep(-3., 6., low) * smoothstep(5., -4., up) * above * smoothstep(280., 340., run);
    c = mix(c, c * vec3(.95, .96, 1.06) + vec3(.004, .008, .03), body);
    c = mix(c, c * vec3(.80, .90, 1.24) + vec3(0., .02, .05), wedge * .85);
    // Discs multiply inside the beam and nowhere else.
    vec4 d[4]; d[0] = vec4(415., 360., 208., 124.); d[1] = vec4(510., 528., 148., 114.); d[2] = vec4(614., 720., 115., 115.); d[3] = vec4(686., 843., 65., 65.);
    float fan = smoothstep(560., 90., run) * body; c = mix(c, vec3(.835, .86, .875), fan * .9);
    for (int i = 0; i < 4; i++) { vec2 e = p - d[i].xy - (k - vec2(779., 1000.)) * (float(i) + 1.) * .2 + tilt * (14. + 5. * float(i)); e = rot(i < 2 ? -.52 + .1 * sin(T * W30 * 2. + float(i)) : 0.) * e; float m = aa((length(e / d[i].zw) - 1.) * d[i].w);
      vec3 t = i == 0 ? mix(vec3(.60, .635, .75), vec3(.74, .77, .86), smoothstep(-160., 120., e.x)) : i == 1 ? mix(vec3(.50, .53, .62), vec3(.80, .82, .90), smoothstep(-30., 150., length(e))) : i == 2 ? mix(vec3(.50, .56, .86), vec3(.93, .97, .965), smoothstep(-70., 30., e.y + e.x * -.25 + (vnoise(p * .012 + orbit(2.)) - .5) * 60.)) : vec3(.84, .875, .865); c = mix(c, c * t, m * .95); }
    float haze = .7 + .3 * vnoise(p * .012 + orbit(3.) * 2.), far = smoothstep(1150., 300., run), in1 = above, in2 = above * step(p.x, k.x);
    // Edges of the beam: a pale core and blue scatter that dies away from the knee.
    float s = (glow(right, 3.) * .42 + glow(right, 15.) * .5 * step(0., right) + glow(right, 6.) * .2) * in1 * (.55 + .45 * far) + (glow(low, 2.8) * .34 + glow(low, 11.) * .42) * in2 * (.6 + .4 * far) + (glow(up, 2.6) * .30 + glow(up, 9.) * .26) * in2 * step(-6., low) * smoothstep(270., 340., run);
    c += (vec3(.20, .27, .62) * s * .62 + vec3(.55, .74, .78) * s * s * .5) * haze;
    // What leaves the knee falls straight down, wider and weaker.
    vec2 q = p - k; float fall = step(0., q.y) * smoothstep(3., -7., abs(q.x + q.y * .11) - (4. + q.y * .13)); c = mix(c, vec3(.965, .97, .985), fall * smoothstep(0., 40., q.y) * .8); c += vec3(.4, .5, .9) * exp(-length(q) / 16.) * .75;
    c += vec3(.16, .18, .30) * near(p, 170.);
    vec2 t = p + tilt * 12. + wave(p); vec3 a = ink(A, t); c = mix(c, pow(max(mist(p + vec2(20., 16.)), 0.), vec3(1.95, 1.85, 1.72)) * vec3(.98, 1.02, 1.06), a.r * .9);
    float line = floor((p.y - 14.) / 14.05), now = mod(T * 1.2, 16.); c = mix(c, vec3(.90, .93, .97), a.g * (.72 + .28 * smoothstep(1.2, 0., abs(line - now)))); c = mix(c, vec3(.03, .035, .05), a.b * .95);
    return c + grain(p, 1.9) * .15; }`,
}

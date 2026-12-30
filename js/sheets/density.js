// Density. Weight without an object: three shelves of teal, one slow core, a floor of dots.
import { type, lines } from '../kit.js'
const LOG = ['.104  SAMPLE INTAKE OPENED', '.118  SOURCE / QUARRY LOT 42', '.129  OPERATOR / MAYA OKAFOR', '.141  ASSET / RAW BLOCK STOCK', '.156  GRAINS ON RECORD  11,400', '.172  CORES CUT / 2,906', '.188  REPEAT DENSITY FOUND / 34%', '.201  LOCATING UNUSED STOCK', '.219  MATERIAL / 14 T UNCUT RESERVE', '.236  41 SAMPLES CONSIDERED', '.251  40 SAMPLES DISCARDED', '.269  GRADE RESOLVED / CLASS ONE', '.284  YIELD SET AT 3X BASELINE', '.301  ONE CORE CARRIED FORWARD', '', 'TABLE', 'ATOR              MAYA OKAFOR', 'CE                MT-0417 · ATLAS', 'AT                CLASS ONE, 6 WEEKS', 'ENCE              11,400 GRAIN READS', 'LES               60', 'ED                OCT 21', 'ESSED             OCT 27', 'ASSAY             NOV 3', 'E                 $720 / TONNE', 'L                 $43,200', 'E MARGIN          86.2%', 'D CONFIDENCE      95.7%', 'E VALIDITY        48 HOURS', '', 'ND TABLE HEADER', 'ING FACTORS', '', 'ND TABLE', 'N EVIDENCE        96 / 100', 'READINESS         94 / 100', 'RANCE FIT         98 / 100', 'AGE QUALITY       92 / 100', 'ATOR TIME COST    95 / 100', 'TURE RISK         97 / 100', 'RSIBILITY         100 / 100', 'ALL CONFIDENCE    95.7%']
export default {
  slug: 'density',
  a: [g => type(g, 'Density', 22, 243, { cap: 189, weight: 540, fit: 872, track: -8 }), g => lines(g, LOG, 1, 8, 15, { face: 'cut', size: 11.8, weight: 500, track: .0 }), g => type(g, 'ONE CORE', 462.5, 465, { size: 28.5, weight: 540, align: 'center', fit: 136 })],
  b: [g => { type(g, 'LOT 42 · 11,400 / 2,906 · GRADE I · 23.10.2026 · ', 0, 700, { face: 'cut', size: 33, weight: 500, fit: 927 }); type(g, '0418 · 60 SMP · 86.2 / 95.7 · 14 T HELD · 48 H · ', 0, 760, { face: 'cut', size: 33, weight: 500, fit: 927 }) }, g => type(g, 'MT-0418', 29, 771, { size: 27, weight: 500, fit: 102 }), g => type(g, 'UNIT:215', 919, 1159, { size: 19.5, weight: 600, fit: 86, turn: -Math.PI / 2 })],
  glsl: `
  vec3 sheet(vec2 p) {
    float beat = T * W30; vec3 c = vec3(.835, .838, .838) + (fbm(p * .006 + 3.) - .5) * .035;
    // Shelves. Each fills from its own floor upward; the pointer adds load where it is.
    float load = .12 * sin(beat * 2.) , side = smoothstep(0., 220., p.x) * smoothstep(927., 780., p.x); vec3 teal = vec3(.53, .735, .745);
    float s1 = smoothstep(300. - 60. * load, 512., p.y) * step(p.y, 519.), s2 = smoothstep(560., 673., p.y) * step(519., p.y) * step(p.y, 673.) * .62, s3 = smoothstep(715., 778., p.y) * step(673., p.y) * step(p.y, 778.) * .30;
    float shelf = s1 * s1 * (.86 + .14 * side) + s2 * (.7 + .3 * side) + s3; shelf *= 1. + .16 * sin(beat * 3. + p.y * .01); shelf += near(p, 150.) * .35 * step(p.y, 778.) + hit(p, 26.) * .3 * step(p.y, 1028.); c = mix(c, teal, clamp(shelf, 0., 1.));
    vec2 t = p + tilt * 12. + wave(p); vec3 a = ink(A, t), roll = ink(A, vec2(p.x, p.y) + tilt * 4.);
    c = mix(c, c * vec3(.545, .55, .555), a.r * .97);
    float line = floor((p.y + 3.) / 15.), now = mod(T * 2., 46.); c = mix(c, mix(vec3(.96), vec3(.80, .97, .98), step(p.y, 210.)), roll.g * (.62 + .38 * smoothstep(3., 0., abs(line - now))));
    vec2 lock = abs(p + tilt * 8. - vec2(463.5, 455.5)) - vec2(101.5 + 5. * sin(beat * 5.), 21.7); c = mix(c, vec3(1., .33, .02), aa(max(abs(lock.x), abs(lock.y)) - 5.8)); c = mix(c, vec3(.03), a.b);
    // The core: six grains of three, turning once a loop, tighter when you hold near it.
    vec2 q = p - vec2(463., 598.) + tilt * 14.; float squeeze = 1. - .22 * near(vec2(463., 598.), 130.), turn = beat; float core = 0.; for (int i = 0; i < 6; i++) { float an = turn + float(i) * PI / 3.; vec2 u = vec2(cos(an), sin(an)), v = vec2(-u.y, u.x), at = u * 39. * squeeze; core = max(core, max(disc(q, at - u * 6.6, 6.7), max(disc(q, at + u * 5. + v * 7.4, 6.7), disc(q, at + u * 5. - v * 7.4, 6.7)))); } c = mix(c, vec3(.45, .47, .475), core);
    c = mix(c, vec3(1., .33, .02), ink(B, p + tilt * 8.).g);
    float m1 = ink(B, vec2(mod(p.x + T * 30.9, 927.), p.y - 268.)).r * step(935., p.y) * step(p.y, 977.), m2 = ink(B, vec2(mod(p.x - T * 30.9, 927.), p.y - 251.)).r * step(978., p.y) * step(p.y, 1022.); c = mix(c, vec3(.975), clamp(m1 + m2, 0., 1.));
    // Floor: density you can press into.
    if (p.y > 1028. && p.x < 898.) { vec2 n = floor(p / 4.6) + .5, at = n * 4.6; float d = .5 + .5 * sin(at.x * .012 + sin(at.y * .02 + beat * 2.) * 1.6 - beat * 3.); d = .72 + .5 * d + 1.4 * near(at, 90.) + hit(at, 34.) * 1.6; c = mix(c, vec3(.13), aa(length(p - at) - d * .92) * .9); }
    c = mix(c, vec3(.29, .635, .645), box(p, vec4(898., 1028., 927., 1200.))); c = mix(c, vec3(.05), ink(B, p).b * step(898., p.x));
    return c + grain(p, 1.6) * .10 + (vnoise(vec2(p.x * .5 + p.y * .3, p.y * .9)) - .5) * .03; }`,
}

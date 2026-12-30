// INDEX 1.722. Two letters cropped until they are only plates, and the plates bend the light behind them.
import { type, lines, cutType, poly } from '../kit.js'
const R = [[0, 0], [605, 0], [684, 80], [684, 352], [610, 352], [684, 428], [684, 554], [563, 554], [563, 478], [437, 352], [119, 352], [119, 554], [0, 554]], HOLE = [[119, 69], [499, 69], [563, 133], [563, 231], [119, 231]], E = [[0, 594], [684, 594], [684, 715], [119, 715], [119, 836], [624, 836], [624, 957], [119, 957], [119, 1200], [0, 1200]]
export default {
  slug: 'index-1722', field: '02',
  a: [g => { g.beginPath(); poly(g, R); poly(g, HOLE); poly(g, E); g.fill('evenodd') },
    g => { type(g, 'INDEX 1.722', 138, 554, { size: 21.5, weight: 400, fit: 104 }); lines(g, ['Light does not bend because it wants to. It bends', 'because it cannot cross a boundary without losing speed,', 'and losing speed on one side before the other is what', 'turns a straight line into an angle.'], 138, 998, 16.7, { size: 13.4, weight: 500, track: .22 }); '11.12.26'.split('').reduce((x, c) => { cutType(g, c, c === '.' ? x - 6 : x, 1147, 43, 37, 0); return x + (c === '.' ? 34 : 48.5) }, 140) },
    g => type(g, 'TONY.M', 545, 554, { size: 21.5, weight: 500, fit: 71, align: 'right' })],
  glsl: `
  vec3 mist(vec2 p) {
    vec2 o = orbit(1.) * .5, q = p * .0030; vec2 w = vec2(vnoise(q + 3. + o), vnoise(q + 11. - o.yx)) - .5;
    vec3 c = field(p + w * 130. + vec2(16., 36.) * orbit(1.) + wave(p) * 3.); return c + vec3(.24, .25, .27) * near(p, 210.); }
  vec3 sheet(vec2 p) {
    vec3 c = mist(p), dim = vec3(1.); vec2 pull = vec2(0.);
    for (int i = -2; i < 6; i++) { float y = 149. + 225. * (float(i) + fract(T / 30.)); vec2 at = vec2(884., y) - tilt * 26., lens = (p - at) / 149.; float m = disc(p, at, 149.); pull -= lens * dot(lens, lens) * 26. * m; dim *= mix(vec3(1.), vec3(.80, .803, .815), m); }
    if (dim.x < .999) c = mix(c, mist(p + pull), .7) * dim;
    // Inside the plate the light arrives from somewhere else: that is the whole poster.
    vec2 l = p + tilt * 16.; float bend = 1.722 * sin(T * W30 * 2.) * .5; vec2 off = vec2(38., 26.) * bend + (p - M) * -.12 * hot;
    vec3 a = ink(A, l), dark = pow(max(mist(p + off), 0.), vec3(1.84, 1.8, 1.72)) * vec3(.95, .97, 1.); c = mix(c, dark, a.r * .96);
    float lip = ink(A, l - vec2(2.2, 2.2)).r - a.r; c += vec3(.07, .075, .085) * lip * (1. - a.r);
    c = mix(c, vec3(.24, .30, .43), a.g * .82); c = mix(c, vec3(.03, .035, .05), a.b * .92);
    return c + grain(p, 1.9) * .155; }`,
}

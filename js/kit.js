// The print shop: poster coordinates, lettering, and the GLSL every sheet shares.
// A sheet is 927 by 1200 units, x to the right and y down, as in the posters.
import * as THREE from '../vendor/three.module.min.js'
import { NOISE } from './paint.js'
export const W = 927, H = 1200, INKS = ['#f00', '#0f0', '#00f']

const FACE = { sans: '"Inter Tight", Helvetica, Arial, sans-serif', mono: '"Geist Mono", ui-monospace, monospace', cut: '"Kode Mono", ui-monospace, monospace', kaku: '"Zen Kaku", sans-serif' }
// One line of type. x, y is the baseline. cap: height of a capital; fit: exact width; track: extra space per letter.
export function type(g, text, x, y, { face = 'sans', size, cap, weight = 500, track = 0, fit, align = 'left', turn = 0, bold = 0 } = {}) {
  const ratio = { sans: .727, mono: .71, cut: .70, kaku: .88 }[face]; size ??= cap / ratio
  g.save(); g.font = `${weight} ${size}px ${FACE[face]}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.translate(x, y); g.rotate(turn)
  const at = [...text].map((_, i, a) => g.measureText(a.slice(0, i).join('')).width + i * track), wide = g.measureText(text).width + track * (text.length - 1)
  let k = 1; if (fit) k = fit / wide
  if (align === 'right') g.translate(-wide * k, 0); if (align === 'center') g.translate(-wide * k / 2, 0)
  g.scale(k, 1); if (bold) { g.lineWidth = bold; g.lineJoin = 'round'; g.strokeStyle = g.fillStyle }
  ;[...text].forEach((c, i) => { if (bold) g.strokeText(c, at[i], 0); g.fillText(c, at[i], 0) }); g.restore(); return wide * k
}
export const lines = (g, list, x, y, step, o) => list.forEach((s, i) => type(g, s, x, y + i * step, o))
// Set a paragraph edge to edge, as the posters do.
export function justify(g, rows, x, y, step, wide, o) {
  rows.forEach((row, r) => { const words = row.split(' '); g.save(); const size = o.size; g.font = `${o.weight || 500} ${size}px ${FACE[o.face || 'sans']}`; const w = words.map(s => g.measureText(s).width + (o.track || 0) * (s.length - 1)), gap = words.length > 1 ? (wide - w.reduce((a, b) => a + b, 0)) / (words.length - 1) : 0; g.restore()
    let at = x; words.forEach((s, i) => { type(g, s, at, y + r * step, o); at += w[i] + gap }) })
}
export const poly = (g, pts) => { g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath() }
export const dash = (g, x0, y0, x1, y1, on, off, w) => { g.save(); g.setLineDash([on, off]); g.lineWidth = w; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore() }
export const rail = (g, x0, y0, x1, y1, w) => { g.save(); g.lineWidth = w; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore() }

// The cut alphabet of OMEGA, REFRACTION and the dates: one stroke, 168 by 149, corners sliced at 45 degrees.
export const CUT = {
  O: [[[34, 0], [168, 0], [168, 149], [0, 149], [0, 34]], [[46, 30], [138, 30], [138, 119], [30, 119], [30, 46]]],
  M: [[[0, 0], [28, 0], [84, 56], [140, 0], [168, 0], [168, 149], [138, 149], [138, 48], [92, 97], [76, 97], [30, 48], [30, 149], [0, 149]]],
  E: [[[0, 0], [168, 0], [168, 30], [30, 30], [30, 60], [153, 60], [153, 89], [30, 89], [30, 119], [168, 119], [168, 149], [0, 149]]],
  G: [[[34, 0], [168, 0], [168, 30], [46, 30], [30, 46], [30, 119], [138, 119], [138, 89], [84, 89], [84, 60], [168, 60], [168, 149], [0, 149], [0, 34]]],
  A: [[[34, 0], [134, 0], [168, 34], [168, 149], [138, 149], [138, 99], [30, 99], [30, 149], [0, 149], [0, 34]], [[46, 30], [122, 30], [138, 46], [138, 69], [30, 69], [30, 46]]],
  R: [[[0, 0], [134, 0], [168, 34], [168, 76], [152, 88], [168, 106], [168, 149], [138, 149], [138, 116], [122, 99], [30, 99], [30, 149], [0, 149]], [[30, 30], [122, 30], [138, 46], [138, 69], [30, 69]]],
  F: [[[0, 0], [168, 0], [168, 30], [30, 30], [30, 60], [153, 60], [153, 89], [30, 89], [30, 149], [0, 149]]],
  C: [[[34, 0], [168, 0], [168, 30], [46, 30], [30, 46], [30, 119], [168, 119], [168, 149], [0, 149], [0, 34]]],
  T: [[[0, 0], [168, 0], [168, 30], [99, 30], [99, 149], [69, 149], [69, 30], [0, 30]]],
  I: [[[0, 0], [168, 0], [168, 30], [99, 30], [99, 119], [168, 119], [168, 149], [0, 149], [0, 119], [69, 119], [69, 30], [0, 30]]],
  N: [[[0, 0], [38, 0], [138, 104], [138, 0], [168, 0], [168, 149], [130, 149], [30, 45], [30, 149], [0, 149]]],
  1: [[[14, 0], [99, 0], [99, 112], [168, 112], [168, 149], [0, 149], [0, 112], [60, 112], [60, 37], [14, 37]]],
  2: [[[0, 0], [140, 0], [168, 28], [168, 92], [40, 92], [40, 112], [168, 112], [168, 149], [0, 149], [0, 58], [128, 58], [128, 37], [0, 37]]],
  6: [[[34, 0], [168, 0], [168, 37], [54, 37], [40, 50], [40, 58], [168, 58], [168, 149], [0, 149], [0, 34]], [[40, 92], [128, 92], [128, 112], [40, 112]]],
  '.': [[[64, 112], [104, 112], [104, 149], [64, 149]]],
}
export function cutType(g, text, x, y, w, h, gap) { let at = x; g.beginPath(); for (const c of text) { for (const ring of CUT[c]) poly(g, ring.map(([a, b]) => [at + a / 168 * w, y + b / 149 * h])); at += w + gap } g.fill('evenodd') }

// Three separate printing plates in one texture: red, green and blue are masks, not colours.
export function plates(draws, scale = 1.7) {
  const c = document.createElement('canvas'); c.width = Math.round(W * scale); c.height = Math.round(H * scale); const g = c.getContext('2d')
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.scale(scale, scale); g.globalCompositeOperation = 'lighter'
  draws.forEach((f, i) => { if (!f) return; g.save(); g.fillStyle = g.strokeStyle = INKS[i]; f(g); g.restore() })
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t
}
// Digits 0-9 in a strip, for sheets whose numbers never sit still.
export function digits() { const c = document.createElement('canvas'); c.width = 640; c.height = 112; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 640, 112); g.fillStyle = '#fff'; for (let i = 0; i < 10; i++) type(g, String(i), i * 64 + 32, 92, { face: 'cut', size: 104, weight: 400, align: 'center' }); const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t }
// Measured light: 16 by 20 colours, smoothed in the shader.
export function fieldTexture(hex) { const n = 16 * 20, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) d[i * 4 + k] = parseInt(hex.substr(i * 6 + k * 2, 2), 16); d[i * 4 + 3] = 255 } const t = new THREE.DataTexture(d, 16, 20); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t }

export const GLSL = `
  precision highp float; precision highp int;
  in vec2 uvs; out vec4 oC;
  uniform float T, hot, px, stir; uniform vec2 M, tilt; uniform vec4 K[4]; uniform sampler2D A, B, F, D, S;
  #define PI 3.14159265
  #define W30 .20943951
  ${NOISE}
  float aa(float d) { return clamp(.5 - d / px, 0., 1.); }
  float box(vec2 p, vec4 r) { vec2 q = abs(p - (r.xy + r.zw) * .5) - (r.zw - r.xy) * .5; return aa(max(q.x, q.y)); }
  float disc(vec2 p, vec2 c, float r) { return aa(length(p - c) - r); }
  float ringAt(vec2 p, vec2 c, float r, float w) { return aa(abs(length(p - c) - r) - w * .5); }
  float seg(vec2 p, vec2 a, vec2 b, float w) { vec2 e = b - a, q = p - a; return aa(length(q - e * clamp(dot(q, e) / dot(e, e), 0., 1.)) - w * .5); }
  float hl(vec2 p, float y, float w) { return aa(abs(p.y - y) - w * .5); }
  float vl(vec2 p, float x, float w) { return aa(abs(p.x - x) - w * .5); }
  float inside(vec2 p) { return step(0., p.x) * step(p.x, 927.) * step(0., p.y) * step(p.y, 1200.); }
  vec3 ink(sampler2D s, vec2 p) { return texture(s, vec2(p.x / 927., 1. - p.y / 1200.)).rgb * inside(p); }
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  vec2 orbit(float k) { return vec2(cos(T * W30 * k), sin(T * W30 * k)); }           // closes every 30 seconds
  float fbm(vec2 p) { return vnoise(p) * .54 + vnoise(p * 2.1 + 9.) * .29 + vnoise(p * 4.3 + 3.) * .17; }
  // Film grain, new twelve times a second.
  float grain(vec2 p, float size) { vec2 s = vec2(floor(T * 12.) * 7.31, floor(T * 12.) * 3.17); return (vnoise(p / size + s) - .5) * .7 + (hash1(floor(p * 1.25) + s) - .5) * .6; }
  float digit(vec2 q, float n) { return any(greaterThan(abs(q - .5), vec2(.5))) ? 0. : texture(D, vec2((n + q.x) / 10., 1. - q.y)).r; } // q in 0..1
  vec4 cub(float x) { vec4 n = vec4(1., 2., 3., 4.) - x, s = n * n * n; float a = s.x, b = s.y - 4. * s.x, c = s.z - 4. * s.y + 6. * s.x; return vec4(a, b, c, 6. - a - b - c) / 6.; }
  vec3 field(vec2 p) { // bicubic, so sixteen samples read as mist
    vec2 n = vec2(16., 20.), q = clamp(p / vec2(927., 1200.), -.04, 1.04) * (n - 1.) + .5, i = floor(q - .5), f = q - .5 - i; vec4 x = cub(f.x), y = cub(f.y);
    vec4 s = vec4(x.x + x.y, x.z + x.w, y.x + y.y, y.z + y.w), o = (i.xxyy + vec4(-.5, 1.5, -.5, 1.5) + vec4(x.y, x.w, y.y, y.w) / s) / n.xxyy;
    float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);
    return mix(mix(texture(F, o.yw).rgb, texture(F, o.xw).rgb, sx), mix(texture(F, o.yz).rgb, texture(F, o.xz).rgb, sx), sy); }
  // A press sends a ring through the paper.
  vec2 wave(vec2 p) { vec2 d = vec2(0.); for (int i = 0; i < 4; i++) { vec2 q = p - K[i].xy; float l = length(q) + .01, r = K[i].z * 520.; d += q / l * exp(-pow((l - r) / 60., 2.)) * exp(-K[i].z * 2.4) * K[i].w * 26.; } return d; }
  float hit(vec2 p, float w) { float s = 0.; for (int i = 0; i < 4; i++) { float l = length(p - K[i].xy); s += exp(-pow((l - K[i].z * 520.) / w, 2.)) * exp(-K[i].z * 2.4) * K[i].w; } return s; }
  float near(vec2 p, float r) { float d = length(p - M) / r; return exp(-d * d) * hot; }
  vec3 mul(vec3 c, vec3 k, float a) { return mix(c, c * k, a); }
  float weave(vec2 p) { return sin(p.x * 1.62 + sin(p.y * .7) * .5) * sin(p.y * 1.62 + sin(p.x * .6) * .5); }
`

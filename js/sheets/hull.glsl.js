// The craft two sheets share: a sharp nose, a tail the shutter could not hold.
export const HULL = `
  float sdPoly(vec2 p, vec2 v[14]) { float d = dot(p - v[0], p - v[0]), s = 1.; for (int i = 0, j = 13; i < 14; j = i, i++) { vec2 e = v[j] - v[i], w = p - v[i], b = w - e * clamp(dot(w, e) / dot(e, e), 0., 1.); d = min(d, dot(b, b)); bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x); if (all(c) || all(not(c))) s = -s; } return s * sqrt(d); }
  // q: hull units, nose at 0,0, 100 units to the notch of the tail. Returns how solid the craft is there.
  float hull(vec2 q, float soft) {
    vec2 v[14]; v[0] = vec2(3.0, .9); v[1] = vec2(5.2, -1.6); v[2] = vec2(9.6, -4.2); v[3] = vec2(14.6, -8.2); v[4] = vec2(18.6, -11.2); v[5] = vec2(23.6, -12.4); v[6] = vec2(52., -14.); v[7] = vec2(80., -18.6); v[8] = vec2(101., -23.6); v[9] = vec2(115., -13.); v[10] = vec2(100., -4.4); v[11] = vec2(111., 14.6); v[12] = vec2(64., 3.8); v[13] = vec2(8., 2.6);
    float d = sdPoly(q, v) - 3., w = mix(.28, 9.5, smoothstep(28., 104., q.x)) * soft; return smoothstep(w, -w, d); }
  // Rushing light. It wraps after a whole number of cells, so the thirtieth second meets the first.
  float wrapped(vec2 p, float n) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash1(vec2(mod(i.x, n), i.y) + 17.), hash1(vec2(mod(i.x + 1., n), i.y) + 17.), f.x), mix(hash1(vec2(mod(i.x, n), i.y + 1.) + 17.), hash1(vec2(mod(i.x + 1., n), i.y + 1.) + 17.), f.x), f.y); }
  float streak(vec2 p, float fine, float speed) { float n = floor(speed * 30. + .5), x = p.x * .0035 + T * n / 30.; return wrapped(vec2(x, p.y * fine), n) * .6 + wrapped(vec2(p.x * .0091 + 4. + T * n / 15., p.y * fine * 2.7), n * 2.) * .4; }`

// Loop time turned into musical state, read from the measured score.
import { BPM, LOOP, BED, RATE, SCORE } from './score.js'
import { shared } from './paint.js'
const read = (text, t) => { const f = t * RATE, i = Math.floor(f), k = f - i, n = text.length, a = parseInt(text[i % n], 36), b = parseInt(text[(i + 1) % n], 36); return (a + (b - a) * k) / 35 }
let kick = 0, hat = 0
// t: picture time. heard: position in the 60 second music bed. A hit rises at once and falls slowly.
export function clock(t, heard, bed, dt) {
  const s = SCORE[bed], at = ((heard % BED) + BED) % BED, fall = Math.exp(-dt * 5.5)
  kick = Math.max(kick * fall, read(s.low, at) ** 1.6); hat = Math.max(hat * Math.exp(-dt * 9), read(s.high, at) ** 1.4)
  shared.time.value = t; shared.beat.value = at * BPM / 60; shared.kick.value = kick; shared.snare.value = hat
  return { kick, hat, beat: at * BPM / 60 }
}

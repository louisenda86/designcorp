// Two music beds locked to the picture, moving air, and one-shot sounds.
import { BED } from './score.js'
const PAD = .25, FILES = { rain: 'study', room: 'night' }, SHOTS = ['bell', 'chime', 'breeze', 'drop', 'key']

export class Sound {
  constructor() { this.on = false; this.bytes = {}; this.buffers = {}; this.bed = 'rain'; this.glass = false }
  preload() { for (const n of [...Object.values(FILES), ...SHOTS]) this.bytes[n] ||= fetch(`audio/${n}.mp3`).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer() }); for (const p of Object.values(this.bytes)) p.catch(() => {}) }
  async enable(getTime) {
    this.on = true
    if (!this.ctx) {
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }), gain = v => { const g = c.createGain(); g.gain.value = v; return g }
      this.out = gain(0); const limit = c.createDynamicsCompressor(); limit.threshold.value = -4; limit.ratio.value = 10; limit.attack.value = .003; limit.release.value = .16; this.out.connect(limit).connect(c.destination)
      // Music passes through a pane: open in the scenes, closed while you read a sheet.
      this.pane = c.createBiquadFilter(); this.pane.type = 'lowpass'; this.pane.frequency.value = 14000; this.pane.Q.value = .4; this.pane.connect(this.out)
      this.beds = { rain: gain(0), room: gain(0) }; for (const g of Object.values(this.beds)) g.connect(this.pane); this.fx = gain(.8); this.fx.connect(this.out)
      const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5 } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[d.length - 4000 + i] * (1 - k) }
      const s = c.createBufferSource(); s.buffer = n; s.loop = true; s.loopEnd = (d.length - 4000) / c.sampleRate; this.air = gain(0); this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 500; s.connect(this.tone).connect(this.air).connect(this.out); s.start()
      c.resume(); this.preload(); this.ready = Promise.all(Object.entries(this.bytes).map(async ([k, p]) => { this.buffers[k] = await c.decodeAudioData(await p) }))
    }
    await this.ctx.resume(); await this.ready; if (!this.sources) this.cue(getTime()); this.enter(this.bed, this.glass, .05); if (this.on) this.out.gain.setTargetAtTime(.9, this.ctx.currentTime, .25)
  }
  mute() { this.on = false; this.out?.gain.setTargetAtTime(0, this.ctx.currentTime, .08) }
  // Start both beds together, `pos` seconds in.
  cue(pos) {
    this.halt(); if (!this.buffers.study) return; const c = this.ctx, when = c.currentTime + .05
    this.sources = Object.entries(FILES).map(([bed, n]) => { const s = c.createBufferSource(); s.buffer = this.buffers[n]; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + BED; s.connect(this.beds[bed]); s.start(when, PAD + (pos + .05) % BED); return s }); this.origin = when - .05 - pos
  }
  halt() { this.sources?.forEach(s => { try { s.stop() } catch {} }); this.sources = null }
  time() { return this.sources && this.ctx.state === 'running' ? ((this.ctx.currentTime - this.origin - Math.min(.25, this.ctx.outputLatency || this.ctx.baseLatency || 0)) % BED + BED) % BED : null }
  enter(bed, glass, slope = .45) { this.bed = bed; this.glass = glass; if (!this.ctx) return; const now = this.ctx.currentTime; for (const [n, g] of Object.entries(this.beds)) g.gain.setTargetAtTime(n === bed ? (glass ? .62 : .78) : 0, now, slope); this.pane.frequency.setTargetAtTime(glass ? 1500 : 14000, now, slope * .6) }
  wind(level, freq) { if (!this.ctx) return; const now = this.ctx.currentTime; this.air.gain.setTargetAtTime(level, now, .3); this.tone.frequency.setTargetAtTime(freq, now, .3) }
  hit(name, gain = 1, rate = 1, pan = 0, delay = 0) {
    if (!this.on || !this.buffers[name] || this.ctx.state !== 'running') return
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.(); s.buffer = this.buffers[name]; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g); if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(this.fx) } else g.connect(this.fx); s.start(c.currentTime + delay)
  }
}

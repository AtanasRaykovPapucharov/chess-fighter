/**
 * Синтезирани звукови ефекти с Web Audio API (без аудио файлове).
 */
let ctx = null
let master = null
let muted = false
try {
  muted = localStorage.getItem('cf_muted') === '1'
} catch {
  /* ignore */
}

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = 0.55
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function noiseBuffer(c, dur) {
  const len = Math.floor(c.sampleRate * dur)
  const b = c.createBuffer(1, len, c.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
  return b
}

function env(g, t, a, peak, dur) {
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + a)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
}

function noise({ dur = 0.2, freq = 1000, q = 1, type = 'bandpass', peak = 0.5, sweepTo = null, delay = 0 }) {
  const c = ac()
  if (!c || muted) return
  const t = c.currentTime + delay
  const src = c.createBufferSource()
  src.buffer = noiseBuffer(c, dur)
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.setValueAtTime(freq, t)
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur)
  f.Q.value = q
  const g = c.createGain()
  env(g, t, 0.005, peak, dur)
  src.connect(f).connect(g).connect(master)
  src.start(t)
  src.stop(t + dur + 0.05)
}

function tone({ freq = 120, to = 40, dur = 0.2, type = 'sine', peak = 0.6, delay = 0 }) {
  const c = ac()
  if (!c || muted) return
  const t = c.currentTime + delay
  const o = c.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur)
  const g = c.createGain()
  env(g, t, 0.005, peak, dur)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + dur + 0.05)
}

export const sfx = {
  get muted() {
    return muted
  },
  setMuted(v) {
    muted = v
    try {
      localStorage.setItem('cf_muted', v ? '1' : '0')
    } catch {
      /* ignore */
    }
  },
  unlock() {
    ac()
  },
  whoosh() {
    noise({ dur: 0.18, freq: 600, sweepTo: 2600, q: 0.8, peak: 0.25 })
  },
  hit(heavy = false) {
    tone({ freq: heavy ? 150 : 210, to: heavy ? 38 : 60, dur: heavy ? 0.28 : 0.16, peak: heavy ? 0.9 : 0.6 })
    noise({ dur: heavy ? 0.14 : 0.08, freq: heavy ? 900 : 1600, q: 0.7, peak: heavy ? 0.6 : 0.4 })
  },
  block() {
    tone({ freq: 880, to: 620, dur: 0.12, type: 'square', peak: 0.12 })
    noise({ dur: 0.1, freq: 3500, type: 'highpass', peak: 0.3 })
  },
  land() {
    tone({ freq: 90, to: 30, dur: 0.35, peak: 0.8 })
    noise({ dur: 0.25, freq: 300, type: 'lowpass', peak: 0.4 })
  },
  power() {
    tone({ freq: 160, to: 640, dur: 0.6, type: 'sawtooth', peak: 0.08 })
    tone({ freq: 240, to: 960, dur: 0.6, type: 'triangle', peak: 0.12 })
  },
  blast() {
    noise({ dur: 0.5, freq: 400, sweepTo: 4000, q: 0.6, peak: 0.4 })
    tone({ freq: 300, to: 90, dur: 0.5, type: 'triangle', peak: 0.3 })
  },
  ko() {
    tone({ freq: 120, to: 25, dur: 1.2, peak: 1 })
    noise({ dur: 0.9, freq: 200, type: 'lowpass', peak: 0.6 })
  },
  shield() {
    tone({ freq: 520, to: 1040, dur: 0.25, type: 'triangle', peak: 0.18 })
    tone({ freq: 780, to: 1560, dur: 0.25, type: 'sine', peak: 0.12, delay: 0.05 })
  },
  move() {
    tone({ freq: 420, to: 300, dur: 0.07, type: 'triangle', peak: 0.12 })
  },
  bell() {
    for (const [i, f] of [880, 1320, 1760].entries()) tone({ freq: f, to: f * 0.98, dur: 1.2, type: 'sine', peak: 0.12 / (i + 1) })
  },
  win() {
    ;[523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, to: f, dur: 0.25, type: 'triangle', peak: 0.18, delay: i * 0.11 }))
  },
  lose() {
    ;[392, 330, 262].forEach((f, i) => tone({ freq: f, to: f * 0.97, dur: 0.35, type: 'triangle', peak: 0.16, delay: i * 0.16 }))
  },
  coin() {
    tone({ freq: 988, to: 988, dur: 0.08, type: 'square', peak: 0.08 })
    tone({ freq: 1319, to: 1319, dur: 0.25, type: 'square', peak: 0.08, delay: 0.08 })
  },
}

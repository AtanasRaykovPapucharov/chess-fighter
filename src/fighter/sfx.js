/**
 * Звук: синтезирани ефекти + процедурна музика + диктор (Web Audio + SpeechSynthesis).
 * Без аудио файлове – всичко се генерира в реално време.
 *
 * Верига:
 *   източници ─► dry ─┬────────────────────────────┐
 *                     ├► ранни отражения L/R (ширина)┤
 *                     └► reverb (конволюция) ───────┴► sfxBus ─► "glue" компресор ─► low-shelf (плътност)
 *   музика ─► ducking (сваля се при удар) ─► топъл филтър ──────────────────────────► лимитер ─► master
 */
let ctx = null
let master, comp, dry, verbSend, musicBus, sfxBus, noiseBuf, shaper, duckNode
const DEFAULT_VOL = { master: 0.3, sfx: 0.85, music: 0.35, voice: 0.45 } // в началото звукът е на 30%
const prefs = (() => {
  try {
    let vol = { ...DEFAULT_VOL }
    try {
      vol = { ...vol, ...JSON.parse(localStorage.getItem('cf_volume') || '{}') }
    } catch {
      /* ignore */
    }
    // еднократно: всички започват с общ звук 30% (и тези със стари настройки)
    if (!localStorage.getItem('cf_vol_v2')) {
      vol.master = DEFAULT_VOL.master
      localStorage.setItem('cf_volume', JSON.stringify(vol))
      localStorage.setItem('cf_vol_v2', '1')
    }
    return {
      muted: localStorage.getItem('cf_muted') === '1',
      music: localStorage.getItem('cf_music') !== '0',
      voice: localStorage.getItem('cf_voice') !== '0',
      vol,
    }
  } catch {
    return { muted: false, music: true, voice: true, vol: { ...DEFAULT_VOL } }
  }
})()
const MUSIC_BASE = 0.32
const save = (k, v) => {
  try {
    localStorage.setItem(k, v ? '1' : '0')
  } catch {
    /* ignore */
  }
}

function impulse(c, seconds = 1.8, decay = 3.2) {
  const len = Math.floor(c.sampleRate * seconds)
  const b = c.createBuffer(2, len, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
  }
  return b
}

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    // браузърът не пуска звук преди първото докосване/клик – не създаваме контекста по-рано (иначе предупреждения и "заключен" звук)
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null
    ctx = new AC()
    comp = ctx.createDynamicsCompressor()
    // лимитер на изхода
    comp.threshold.value = -9
    comp.knee.value = 6
    comp.ratio.value = 12
    comp.attack.value = 0.002
    comp.release.value = 0.18
    master = ctx.createGain()
    master.gain.value = prefs.muted ? 0 : prefs.vol.master
    // общ "тон": по-плътно и ниско, без остри високи честоти
    const warmth = ctx.createBiquadFilter()
    warmth.type = 'lowshelf'
    warmth.frequency.value = 160
    warmth.gain.value = 3
    const tame = ctx.createBiquadFilter()
    tame.type = 'highshelf'
    tame.frequency.value = 2600
    tame.gain.value = -8
    const air = ctx.createBiquadFilter()
    air.type = 'lowpass'
    air.frequency.value = 6000
    air.Q.value = 0.5
    comp.connect(warmth).connect(tame).connect(air).connect(master).connect(ctx.destination)
    // ефекти: "лепило" (компресор) + повече ниски честоти = по-плътен звук
    sfxBus = ctx.createGain()
    sfxBus.gain.value = prefs.vol.sfx
    const glue = ctx.createDynamicsCompressor()
    glue.threshold.value = -16
    glue.knee.value = 8
    glue.ratio.value = 3
    glue.attack.value = 0.008
    glue.release.value = 0.15
    const shelf = ctx.createBiquadFilter()
    shelf.type = 'lowshelf'
    shelf.frequency.value = 120
    shelf.gain.value = 4
    const presence = ctx.createBiquadFilter()
    presence.type = 'peaking'
    presence.frequency.value = 3200
    presence.Q.value = 0.8
    presence.gain.value = -3 // без "пискливост"
    const makeup = ctx.createGain()
    makeup.gain.value = 1.35
    sfxBus.connect(glue).connect(shelf).connect(presence).connect(makeup).connect(comp)
    dry = ctx.createGain()
    dry.connect(sfxBus)
    // ранни отражения – две къси закъснения наляво и надясно (ширина и "тяло")
    for (const [time, pan, gain] of [
      [0.011, -0.75, 0.22],
      [0.017, 0.75, 0.2],
      [0.029, -0.3, 0.1],
    ]) {
      const dl = ctx.createDelay(0.1)
      dl.delayTime.value = time
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 5200
      const g = ctx.createGain()
      g.gain.value = gain
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain()
      if (p.pan) p.pan.value = pan
      dry.connect(dl).connect(lp).connect(g).connect(p).connect(sfxBus)
    }
    const verb = ctx.createConvolver()
    verb.buffer = impulse(ctx)
    verbSend = ctx.createGain()
    verbSend.gain.value = 0.35
    verbSend.connect(verb).connect(sfxBus)
    // музика – през мек нискочестотен филтър + собствен лек ревърб
    musicBus = ctx.createGain()
    musicBus.gain.value = 0.0001
    duckNode = ctx.createGain()
    const warm = ctx.createBiquadFilter()
    warm.type = 'lowpass'
    warm.frequency.value = 1700
    musicBus.connect(duckNode).connect(warm).connect(comp)
    const mverb = ctx.createConvolver()
    mverb.buffer = impulse(ctx, 2.6, 2.4)
    const mverbGain = ctx.createGain()
    mverbGain.gain.value = 0.35
    warm.connect(mverbGain).connect(mverb).connect(comp)
    const len = ctx.sampleRate * 2
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    shaper = ctx.createWaveShaper()
    const curve = new Float32Array(1024)
    for (let i = 0; i < 1024; i++) {
      const x = (i / 1023) * 2 - 1
      curve[i] = Math.tanh(x * 3)
    }
    shaper.curve = curve
    shaper.connect(dry)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

// ------------------------------------------------------------ строителни блокове
function out(node, { pan = 0, verb = 0.2, drive = false } = {}) {
  let n = node
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner()
    p.pan.value = Math.max(-1, Math.min(1, pan))
    n.connect(p)
    n = p
  }
  n.connect(drive ? shaper : dry)
  if (verb > 0) {
    const g = ctx.createGain()
    g.gain.value = verb
    n.connect(g).connect(verbSend)
  }
}

function env(param, t, a, peak, d, sustain = 0.0001) {
  param.cancelScheduledValues(t)
  param.setValueAtTime(0.0001, t)
  param.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a)
  param.exponentialRampToValueAtTime(Math.max(0.0001, sustain), t + a + d)
}

function tone({ f = 220, f2 = null, dur = 0.2, type = 'sine', peak = 0.5, at = 0, a = 0.004, pan = 0, verb = 0.15, drive = false, dest = null }) {
  const c = ac()
  if (!c || prefs.muted) return
  const t = c.currentTime + at
  const o = c.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(f, t)
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur)
  const g = c.createGain()
  env(g.gain, t, a, peak, dur)
  o.connect(g)
  if (dest) g.connect(dest)
  else out(g, { pan, verb, drive })
  o.start(t)
  o.stop(t + a + dur + 0.05)
}

function noise({ dur = 0.2, f = 1000, f2 = null, q = 1, type = 'bandpass', peak = 0.4, at = 0, a = 0.003, pan = 0, pan2 = null, verb = 0.15, dest = null, drive = false }) {
  const c = ac()
  if (!c || prefs.muted) return
  const t = c.currentTime + at
  const src = c.createBufferSource()
  src.buffer = noiseBuf
  src.loop = true
  const fl = c.createBiquadFilter()
  fl.type = type
  fl.Q.value = q
  fl.frequency.setValueAtTime(f, t)
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur)
  const g = c.createGain()
  env(g.gain, t, a, peak, dur)
  src.connect(fl).connect(g)
  if (dest) g.connect(dest)
  else if (pan2 != null && c.createStereoPanner) {
    const p = c.createStereoPanner()
    p.pan.setValueAtTime(pan, t)
    p.pan.linearRampToValueAtTime(pan2, t + dur)
    g.connect(p)
    out(p, { verb, drive })
  } else out(g, { pan, verb, drive })
  src.start(t, Math.random())
  src.stop(t + a + dur + 0.05)
}

/** Акорд от леко разстроени осцилатори през филтър с "размах" – плътни синт-ефекти */
function sweep({ freqs = [110], detune = 9, type = 'sawtooth', dur = 0.6, cut = 300, cut2 = 4000, q = 6, peak = 0.15, at = 0, a = 0.01, pan = 0, verb = 0.4 }) {
  const c = ac()
  if (!c || prefs.muted) return
  const t = c.currentTime + at
  const fl = c.createBiquadFilter()
  fl.type = 'lowpass'
  fl.Q.value = q
  fl.frequency.setValueAtTime(cut, t)
  fl.frequency.exponentialRampToValueAtTime(cut2, t + dur * 0.7)
  const g = c.createGain()
  env(g.gain, t, a, peak, dur)
  fl.connect(g)
  out(g, { pan, verb })
  for (const f of freqs)
    for (const d of [-detune, detune]) {
      const o = c.createOscillator()
      o.type = type
      o.frequency.setValueAtTime(f, t)
      o.detune.value = d
      o.connect(fl)
      o.start(t)
      o.stop(t + a + dur + 0.05)
    }
}

/** Музиката се "отдръпва" за миг при силен удар (sidechain) */
function duck(depth = 0.45, release = 0.35) {
  if (!ctx || !duckNode) return
  const t = ctx.currentTime
  duckNode.gain.cancelScheduledValues(t)
  duckNode.gain.setValueAtTime(duckNode.gain.value, t)
  duckNode.gain.linearRampToValueAtTime(1 - depth, t + 0.01)
  duckNode.gain.setTargetAtTime(1, t + 0.06, release / 3)
}

/** Нискочестотен "удар" – суб-бас, който дава тежест */
function sub(f = 60, f2 = 35, dur = 0.25, peak = 0.7, at = 0, pan = 0) {
  tone({ f, f2, dur, peak, at, pan: pan * 0.3, verb: 0, a: 0.002 })
}

// ------------------------------------------------------------ музика (лек lo-fi / синтуейв)
const music = {
  on: false,
  timer: null,
  step: 0,
  next: 0,
  intensity: 0, // 0 спокойно · 1 напрегнато · 2 кулминация
  bpm: 96,
  baseBpm: 96, // темпото на противника (тема)
  tr: 0, // транспониране на темата (полутонове)
  dark: false, // по-мрачна тема (малка секунда в пада)
}
/** диктор за текущия противник: височина, скорост и предпочитан глас */
const announcer = { pitch: 0.95, rate: 1, prefer: null }
// A-минор: Am – F – C – G
const CHORDS = [
  [57, 60, 64],
  [53, 57, 60],
  [48, 52, 55],
  [55, 59, 62],
]
const ROOTS = [45, 41, 48, 43]
const ARP = [0, 1, 2, 1, 0, 2, 1, 2]
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12)

function scheduleStep(i, t) {
  const at = t - ctx.currentTime
  const bar = Math.floor(i / 16) % 4
  const s = i % 16
  const lvl = music.intensity
  const M = { verb: 0, dest: musicBus }
  const tr = music.tr
  // мек бас-барабан
  if (s === 0 || s === 8 || (lvl > 0 && (s === 4 || s === 12)) || s === 10) {
    tone({ f: 110, f2: 42, dur: 0.18, peak: 0.45, at, ...M })
    tone({ f: 58, f2: 40, dur: 0.24, peak: 0.3, at, ...M })
    noise({ dur: 0.012, f: 1600, q: 1, peak: 0.05, at, ...M })
  }
  // лек "rim" на 3-то време
  if (s === 12 || (lvl > 0 && s === 4)) noise({ dur: 0.06, f: 1100, q: 2, peak: 0.1, at, ...M })
  // тих хай-хет
  if (s % 4 === 2 || (lvl > 0 && s % 2 === 1)) noise({ dur: 0.03, f: 4200, q: 1.2, peak: 0.022, at, ...M })
  // пад – дълги меки акорди в началото на всеки такт
  if (s === 0)
    for (const n of CHORDS[bar]) {
      tone({ f: midi(n + tr), dur: 2.0, type: 'triangle', a: 0.35, peak: 0.035, at, ...M })
      tone({ f: midi(n + tr) * 1.004, dur: 2.0, type: 'sine', a: 0.4, peak: 0.022, at, ...M })
    }
  // мрачна тема / кулминация: тиха малка секунда над корена – напрежение
  if (s === 0 && (music.dark || lvl > 1)) tone({ f: midi(CHORDS[bar][0] + tr + 1), dur: 1.8, type: 'sine', a: 0.5, peak: lvl > 1 ? 0.03 : 0.018, at, ...M })
  // бас (триъгълна вълна, мек)
  if (s === 0 || s === 6 || s === 10) {
    tone({ f: midi(ROOTS[bar] + tr), dur: 0.42, type: 'triangle', peak: 0.2, at, ...M })
    tone({ f: midi(ROOTS[bar] + tr - 12), dur: 0.46, type: 'sine', peak: 0.16, at, ...M })
  }
  // кулминация: пулсиращ бас на всяка осмина и тъпан на 16-ти
  if (lvl > 1 && s % 2 === 1) tone({ f: midi(ROOTS[bar] + tr - 12), dur: 0.14, type: 'sine', peak: 0.09, at, ...M })
  if (lvl > 1 && (s === 14 || s === 15)) tone({ f: 150, f2: 70, dur: 0.1, peak: 0.22, at, ...M })
  // арпеджио – синусови "камбанки"
  if (s % 2 === 0) {
    const n = CHORDS[bar][ARP[(s / 2) % 8]] + tr + (lvl > 0 && s >= 8 ? 12 : 0)
    tone({ f: midi(n), dur: 0.38, type: 'sine', peak: 0.05, at, ...M })
  }
}

function musicTick() {
  const spb = 60 / music.bpm / 4 // 16-ти
  while (music.next < ctx.currentTime + 0.12) {
    scheduleStep(music.step++, music.next)
    music.next += spb
  }
}

// ------------------------------------------------------------ диктор
function say(text, { pitch = 0.95, rate = 1, prefer = null } = {}) {
  pitch = Math.max(0.1, pitch * 0.78) // по-нисък глас
  if (prefs.muted || !prefs.voice || !('speechSynthesis' in window)) return
  try {
    const u = new SpeechSynthesisUtterance(text)
    const voices = speechSynthesis.getVoices()
    const en = voices.filter((v) => /^en/i.test(v.lang))
    // предпочитан глас според противника: женски (f) или мъжки (m)
    const fem = /female|samantha|victoria|karen|moira|tessa|zira|susan|google us english|uk english female/i
    const male = /male|daniel|fred|alex|google uk english male|david|mark/i
    u.voice = (prefer === 'f' ? en.find((v) => fem.test(v.name)) : prefer === 'm' ? en.find((v) => male.test(v.name) && !fem.test(v.name)) : null) || en.find((v) => /en[-_](US|GB)/i.test(v.lang) && male.test(v.name)) || en[0] || null
    u.lang = 'en-US'
    u.pitch = pitch
    u.rate = rate
    u.volume = Math.max(0, Math.min(1, prefs.vol.voice * prefs.vol.master))
    speechSynthesis.cancel()
    speechSynthesis.speak(u)
  } catch {
    /* ignore */
  }
}

// ------------------------------------------------------------ публично API
export const sfx = {
  get muted() {
    return prefs.muted
  },
  get musicOn() {
    return prefs.music
  },
  get voiceOn() {
    return prefs.voice
  },
  get volumes() {
    return { ...prefs.vol }
  },
  /** k: master | sfx | music | voice, v: 0..1 */
  setVolume(k, v) {
    prefs.vol[k] = Math.max(0, Math.min(1, v))
    try {
      localStorage.setItem('cf_volume', JSON.stringify(prefs.vol))
    } catch {
      /* ignore */
    }
    if (!ctx) return
    const now = ctx.currentTime
    if (k === 'master' && !prefs.muted) master.gain.setTargetAtTime(prefs.vol.master, now, 0.05)
    if (k === 'sfx') sfxBus.gain.setTargetAtTime(prefs.vol.sfx, now, 0.05)
    if (k === 'music' && music.on) musicBus.gain.setTargetAtTime(MUSIC_BASE * prefs.vol.music, now, 0.1)
  },
  setMuted(v) {
    prefs.muted = v
    save('cf_muted', v)
    if (master) master.gain.setTargetAtTime(v ? 0 : prefs.vol.master, ctx.currentTime, 0.05)
    if (v && 'speechSynthesis' in window) speechSynthesis.cancel()
  },
  setMusic(v) {
    prefs.music = v
    save('cf_music', v)
    if (!v) this.stopMusic()
  },
  setVoice(v) {
    prefs.voice = v
    save('cf_voice', v)
  },
  unlock() {
    ac()
  },

  // ---- музика
  startMusic() {
    if (!prefs.music || music.on) return
    const c = ac()
    if (!c) {
      // още няма докосване (напр. битката е отворена след презареждане) – музиката тръгва при първото
      if (!music.pending) {
        music.pending = true
        const go = () => {
          window.removeEventListener('pointerdown', go, true)
          window.removeEventListener('keydown', go, true)
          if (music.pending) {
            music.pending = false
            this.startMusic()
          }
        }
        window.addEventListener('pointerdown', go, true)
        window.addEventListener('keydown', go, true)
      }
      return
    }
    music.pending = false
    music.on = true
    music.step = 0
    music.next = c.currentTime + 0.1
    musicBus.gain.setTargetAtTime(MUSIC_BASE * prefs.vol.music, c.currentTime, 0.6)
    music.timer = setInterval(musicTick, 25)
  },
  stopMusic() {
    music.pending = false
    if (!music.on) return
    music.on = false
    clearInterval(music.timer)
    if (musicBus) musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2)
  },
  setIntensity(level) {
    music.intensity = level
    music.bpm = music.baseBpm + (level > 1 ? 26 : level > 0 ? 14 : 0)
  },
  /** тема и диктор за противника: { tr, bpm, dark, pitch, rate, voice: 'm' | 'f' } */
  setTheme(th = {}) {
    music.tr = th.tr || 0
    music.baseBpm = th.bpm || 96
    music.dark = !!th.dark
    music.bpm = music.baseBpm
    announcer.pitch = th.pitch ?? 0.95
    announcer.rate = th.rate ?? 1
    announcer.prefer = th.voice || null
  },

  // ---- диктор
  announce(text, opts = {}) {
    // гласът на дикора за текущия противник; opts.pitch/rate са относителни (1 = по подразбиране)
    say(text, { pitch: announcer.pitch * ((opts.pitch ?? 0.95) / 0.95), rate: announcer.rate * (opts.rate ?? 1), prefer: announcer.prefer })
  },

  // ---- бой (на слоеве: транзиент + плясък + тяло + суб + "опашка")
  whoosh(power = 1, pan = 0) {
    noise({ dur: 0.16 + power * 0.08, f: 320, f2: 1500 + power * 500, q: 1.2, peak: 0.18 + power * 0.1, pan: pan * 0.3, pan2: pan, verb: 0.1 })
    noise({ dur: 0.18 + power * 0.06, f: 260, f2: 900, type: 'lowpass', q: 0.7, peak: 0.16 + power * 0.12, pan: pan * 0.3, pan2: pan, verb: 0.05 })
    noise({ dur: 0.12, f: 1800, f2: 700, q: 2, peak: 0.08, at: 0.06, verb: 0 })
  },
  hit(level = 'light', pan = 0) {
    const heavy = level !== 'light'
    // транзиент (щракване) + "плат"
    noise({ dur: 0.014, f: 2000, q: 0.9, peak: 0.6, pan, verb: 0 })
    noise({ dur: 0.04, f: 2800, q: 1, peak: 0.08, at: 0.004, pan, verb: 0.05 })
    // плясък
    noise({ dur: heavy ? 0.09 : 0.06, f: heavy ? 1150 : 1700, q: 1.1, peak: heavy ? 0.7 : 0.5, pan, verb: heavy ? 0.25 : 0.12 })
    // тяло с дисторшън
    tone({ f: heavy ? 170 : 230, f2: heavy ? 48 : 72, dur: heavy ? 0.22 : 0.13, peak: heavy ? 0.95 : 0.78, pan, drive: true, verb: 0.1 })
    // суб – тежестта
    sub(heavy ? 62 : 78, heavy ? 33 : 46, heavy ? 0.4 : 0.2, heavy ? 1 : 0.75, 0, pan)
    if (heavy) {
      // "хрущене" и стая
      noise({ dur: 0.11, f: 900, q: 0.8, peak: 0.42, at: 0.005, pan, verb: 0.35, drive: true })
      noise({ dur: 0.4, f: 420, f2: 140, type: 'lowpass', peak: 0.32, at: 0.01, pan, verb: 0.45 })
      duck(0.55, 0.45)
    } else duck(0.25, 0.25)
    if (level === 'super') {
      sweep({ freqs: [110, 165], type: 'sawtooth', dur: 0.35, cut: 2200, cut2: 300, q: 4, peak: 0.08, verb: 0.5 })
      noise({ dur: 0.5, f: 2400, f2: 900, q: 0.7, peak: 0.14, at: 0.03, verb: 0.6 })
      sub(46, 26, 0.6, 0.9, 0.02)
      duck(0.75, 0.8)
    }
  },
  spar(pan = 0) {
    noise({ dur: 0.03, f: 1500, q: 1, peak: 0.22, pan, verb: 0.05 })
    tone({ f: 320, f2: 160, dur: 0.06, peak: 0.2, pan, verb: 0.05 })
    sub(110, 70, 0.07, 0.25, 0, pan)
  },
  block(pan = 0) {
    noise({ dur: 0.016, f: 1800, q: 0.9, peak: 0.45, pan, verb: 0 })
    // плътно "тук" + метален отзвук
    noise({ dur: 0.07, f: 420, q: 1.2, peak: 0.45, pan, verb: 0.1, drive: true })
    sub(120, 68, 0.14, 0.6, 0, pan)
    for (const [f, p] of [
      [310, 0.18],
      [565, 0.11],
      [935, 0.06],
    ])
      tone({ f, f2: f * 0.98, dur: 0.35, type: 'sine', peak: p, pan, verb: 0.4 })
    tone({ f: 160, f2: 90, dur: 0.1, peak: 0.4, pan, drive: true, verb: 0 })
    duck(0.3, 0.3)
  },
  jump() {
    noise({ dur: 0.2, f: 300, f2: 1400, q: 1, peak: 0.2, verb: 0.1 })
    noise({ dur: 0.08, f: 180, type: 'lowpass', peak: 0.2, verb: 0 })
  },
  land(pan = 0) {
    tone({ f: 110, f2: 32, dur: 0.38, peak: 0.95, pan, drive: true, verb: 0.3 })
    sub(64, 30, 0.42, 0.85, 0, pan)
    noise({ dur: 0.35, f: 400, f2: 120, type: 'lowpass', peak: 0.5, pan, verb: 0.3 })
    noise({ dur: 0.14, f: 1200, q: 1.5, peak: 0.07, at: 0.03, pan, verb: 0.2 })
    duck(0.35, 0.4)
  },
  quake() {
    tone({ f: 60, f2: 25, dur: 0.8, peak: 1, verb: 0.5, drive: true })
    sub(42, 22, 0.9, 0.9)
    noise({ dur: 0.7, f: 250, f2: 80, type: 'lowpass', peak: 0.6, verb: 0.5 })
    noise({ dur: 0.5, f: 1800, f2: 600, q: 0.8, peak: 0.12, at: 0.05, verb: 0.5 })
    duck(0.6, 0.8)
  },
  power() {
    sweep({ freqs: [110, 165], type: 'sawtooth', dur: 0.8, cut: 180, cut2: 2200, q: 5, peak: 0.13, verb: 0.5 })
    tone({ f: 55, f2: 110, dur: 0.8, type: 'sine', peak: 0.3, verb: 0.2 })
    noise({ dur: 0.8, f: 400, f2: 2400, q: 3, peak: 0.08, verb: 0.5 })
  },
  blast() {
    noise({ dur: 0.6, f: 200, f2: 2200, q: 0.8, peak: 0.5, verb: 0.5 })
    sweep({ freqs: [420, 210], type: 'sawtooth', dur: 0.6, cut: 6000, cut2: 300, q: 3, peak: 0.12, verb: 0.5 })
    sub(70, 30, 0.6, 0.85)
    duck(0.6, 0.6)
  },
  ko() {
    tone({ f: 140, f2: 22, dur: 1.6, peak: 1, verb: 0.8, drive: true })
    sub(50, 20, 1.4, 1)
    noise({ dur: 1.2, f: 600, f2: 60, type: 'lowpass', peak: 0.7, verb: 0.8 })
    sweep({ freqs: [130.8, 196], type: 'sawtooth', dur: 1.6, cut: 3000, cut2: 200, q: 2, peak: 0.06, at: 0.2, verb: 0.9 })
    for (const [i, f] of [262, 330, 392].entries()) tone({ f, dur: 1.4, type: 'triangle', peak: 0.08, at: 0.25 + i * 0.05, verb: 0.9 })
    duck(0.9, 2.2)
  },
  shield() {
    tone({ f: 262, f2: 523, dur: 0.3, type: 'triangle', peak: 0.2, verb: 0.6 })
    tone({ f: 392, f2: 784, dur: 0.3, type: 'sine', peak: 0.12, at: 0.06, verb: 0.6 })
    tone({ f: 130, f2: 196, dur: 0.35, type: 'sine', peak: 0.22, verb: 0.3 })
    noise({ dur: 0.4, f: 1800, q: 1, peak: 0.04, verb: 0.6 })
  },
  crowd(power = 1) {
    // "публика" – филтриран шум с бавна вълна
    noise({ dur: 1.4 + power * 0.6, f: 900, f2: 1300, q: 0.5, peak: 0.12 * power, a: 0.25, verb: 0.6 })
    noise({ dur: 1.2 + power * 0.5, f: 1300, f2: 1000, q: 0.6, peak: 0.06 * power, a: 0.3, verb: 0.6 })
    noise({ dur: 1.6 + power * 0.5, f: 380, f2: 520, q: 0.7, peak: 0.07 * power, a: 0.3, verb: 0.5 })
  },

  // ---- шах
  move() {
    // дървено "тък" – щракване + кухо тяло
    noise({ dur: 0.018, f: 1500, q: 2, peak: 0.4, verb: 0.05 })
    tone({ f: 520, f2: 380, dur: 0.06, type: 'sine', peak: 0.22, verb: 0.08 })
    tone({ f: 240, f2: 150, dur: 0.07, type: 'sine', peak: 0.3, verb: 0.05 })
  },
  capture() {
    noise({ dur: 0.02, f: 1300, q: 2, peak: 0.45, verb: 0.05 })
    tone({ f: 460, f2: 300, dur: 0.06, peak: 0.22 })
    tone({ f: 220, f2: 130, dur: 0.08, type: 'sine', peak: 0.2, verb: 0.05 })
    tone({ f: 520, f2: 260, dur: 0.09, peak: 0.25, at: 0.05, verb: 0.15 })
    tone({ f: 190, f2: 110, dur: 0.09, type: 'sine', peak: 0.17, at: 0.05, verb: 0.08 })
  },
  check() {
    tone({ f: 494, dur: 0.12, type: 'triangle', peak: 0.1, verb: 0.3 })
    tone({ f: 659, dur: 0.18, type: 'triangle', peak: 0.1, at: 0.1, verb: 0.3 })
  },
  tick(urgent = false) {
    tone({ f: urgent ? 880 : 660, dur: 0.03, type: 'triangle', peak: urgent ? 0.09 : 0.05, verb: 0 })
  },
  timeout() {
    for (let i = 0; i < 3; i++) tone({ f: 165, dur: 0.18, type: 'triangle', peak: 0.18, at: i * 0.22, verb: 0.3 })
  },
  bell() {
    for (const [i, f] of [440, 660, 880, 1318].entries()) tone({ f, f2: f * 0.995, dur: 1.6, type: 'sine', peak: 0.16 / (i + 1), verb: 0.6 })
  },
  win() {
    ;[262, 330, 392, 523, 659].forEach((f, i) => tone({ f, dur: 0.32, type: 'triangle', peak: 0.2, at: i * 0.1, verb: 0.5 }))
    this.crowd(1.2)
  },
  lose() {
    ;[392, 349, 311, 262].forEach((f, i) => tone({ f, f2: f * 0.97, dur: 0.4, type: 'triangle', peak: 0.17, at: i * 0.18, verb: 0.5 }))
  },
  coin() {
    tone({ f: 494, dur: 0.08, type: 'triangle', peak: 0.1, verb: 0.2 })
    tone({ f: 659, dur: 0.3, type: 'triangle', peak: 0.1, at: 0.08, verb: 0.3 })
  },
  ui() {
    tone({ f: 392, f2: 466, dur: 0.05, type: 'triangle', peak: 0.08, verb: 0.1 })
  },
}

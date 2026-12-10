/**
 * Седмични предизвикателства (сезони).
 * Всяка седмица (понеделник–неделя) има 3 задачи, избрани детерминирано от пула.
 * Напредъкът се смята от историята на срещите и от Школата – без отделно броене.
 * Сезон = календарен месец; всяка изцяло завършена седмица дава сезонна значка.
 */
export const WEEKLY_REWARD = { coin: 'USDT', amount: 15 }
export const WEEKLY_BONUS = { coin: 'USDT', amount: 25 }

const real = (g) => g.kind !== 'training' && g.kind !== 'local'
const wins = (L) => L.filter((g) => real(g) && g.result === 'win')

export const CHALLENGES = [
  { id: 'win3', icon: 'emoji_events', target: 3, calc: (L) => wins(L).length },
  { id: 'winBlack', icon: 'circle', target: 1, calc: (L) => wins(L).filter((g) => g.color === 'b').length },
  { id: 'combo3', icon: 'whatshot', target: 3, calc: (L) => L.filter(real).reduce((s, g) => s + (g.combos || 0), 0) },
  { id: 'ko2', icon: 'sports_mma', target: 2, calc: (L) => wins(L).filter((g) => ['checkmate', 'ko'].includes(g.reason)).length },
  { id: 'brill2', icon: 'auto_awesome', target: 2, calc: (L) => L.filter(real).reduce((s, g) => s + (g.brilliants || 0), 0) },
  { id: 'clean1', icon: 'verified', target: 1, calc: (L) => wins(L).filter((g) => !g.blunders).length },
  { id: 'modes2', icon: 'tune', target: 2, calc: (L) => new Set(wins(L).map((g) => g.mode || 'classic')).size },
  { id: 'opp3', icon: 'groups', target: 3, calc: (L) => new Set(L.filter(real).map((g) => g.botId)).size },
  { id: 'fast1', icon: 'bolt', target: 1, calc: (L) => wins(L).filter((g) => g.moves <= 25).length },
  { id: 'bet1', icon: 'paid', target: 1, calc: (L) => wins(L).filter((g) => g.kind === 'bet' || (!g.kind && g.stakeUsd > 0)).length },
  { id: 'school2', icon: 'school', target: 2, calc: (L, x) => x.drills },
  { id: 'mist3', icon: 'psychology', target: 3, calc: (L, x) => x.mistakes },
  { id: 'gauntlet1', icon: 'military_tech', target: 1, calc: (L, x) => x.gauntlets },
]

/** Понеделник 00:00 (местно време) на седмицата на ts */
export function weekStart(ts = Date.now()) {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}
/** ключ на седмицата, напр. 2026-12-07 (датата на понеделника) */
export function weekKey(ts = Date.now()) {
  const d = new Date(weekStart(ts))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
/** сезон = месецът, в който е понеделникът на седмицата */
export function seasonOf(ts = Date.now()) {
  const d = new Date(weekStart(ts))
  return { year: d.getFullYear(), month: d.getMonth(), key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }
}

/** 3 различни задачи за седмицата (детерминирано по ключа на седмицата) */
export function weeklySet(ts = Date.now()) {
  const key = weekKey(ts)
  let h = 0
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const pool = [...CHALLENGES]
  const out = []
  while (out.length < 3) {
    h = (h * 1103515245 + 12345) >>> 0
    out.push(pool.splice(h % pool.length, 1)[0])
  }
  return out
}

/** Напредък по задачите на седмицата */
export function weeklyProgress({ history = [], combos = {}, mistakes = {}, gauntlets = [] }, ts = Date.now()) {
  const from = weekStart(ts)
  const L = history.filter((g) => g.date >= from)
  const extra = {
    drills: Object.values(combos || {}).filter((c) => (c?.at || 0) >= from).length,
    mistakes: Object.values(mistakes || {}).filter((m) => (m?.at || 0) >= from).length,
    gauntlets: (gauntlets || []).filter((g) => g.won && g.at >= from).length,
  }
  return weeklySet(ts).map((c) => {
    const v = c.calc(L, extra)
    return { ...c, value: Math.min(v, c.target), done: v >= c.target }
  })
}

/** Профил: външен вид на бойца, статистика, история на битките */
import { defineStore, acceptHMRUpdate } from 'pinia'
import { computed, watch } from 'vue'
import { perUserState } from './perUser'
import { BOTS, botIndex } from '@/engine/bots'
import { STAR_KINDS, starsNeeded, checkAchievements } from '@/engine/progress'
import { COMBOS, DRILLS, drillsOfCombo, setCustomCombos } from '@/engine/combos'
import { setMoneyMode } from '@/utils/moneyMode'

export const FIGHTER_PALETTE = {
  primary: ['#4fe3c1', '#8b7cff', '#ff8a7a', '#ffc857', '#7ab8ff', '#ff6b8b', '#f4f1ff', '#2f2d5c'],
  band: ['#8b7cff', '#ff2d55', '#4fe3c1', '#ffb020', '#2f7dff', '#e04fff', '#1b1733', '#ffffff'],
  secondary: ['#eafff8', '#ffffff', '#ffe0e7', '#fff1d6', '#dfe8ff', '#1b1733'],
  skin: ['#f7d7bd', '#f0c7a3', '#d9a47c', '#b57b55', '#8d5f45', '#5e3d2c'],
  hair: ['#2b2040', '#141414', '#5a3a22', '#a8401e', '#e2bb6a', '#9a9aa8', '#e9e4ff', '#ff6b8b', '#4fe3c1', '#4a7dff'],
}

/** Залагане е разрешено само ако (победи − загуби) срещу противника е под тази граница */
export const BET_LIMIT = 3

export const DEFAULT_FIGHT = {
  mode: 'classic',
  speed: 1,
  camera: 'dynamic',
  fx: 'high',
  shake: true,
  slowmo: true,
  numbers: true,
  badges: true,
  engine: 'stockfish', // 'stockfish' | 'builtin' – двигател за анализ, подсказки и силните ботове
  quality: true, // оценка на всеки ход (!! Brilliant, ★ Great, ✓ Best …)
  evalBar: true,
  danger: true,
  haptics: true, // вибрация при удари (телефон)
}

const defaults = () => ({
  nickname: '',
  motto: '',
  colors: { primary: '#4fe3c1', secondary: '#eafff8', skin: '#f0c7a3', band: '#8b7cff', hair: '#2b2040' },
  // legalDots: точки за възможните ходове; lastMove: оцветяване на последния ход; autoQueen: промоция направо в царица
  board: { theme: 'lavender', pieces: 'flat', speed: 'fast', coords: true, legalDots: true, lastMove: true, autoQueen: false },
  defaultMinutes: 3,
  // предпочитания за нова битка и за самата битка
  prefs: { color: 'w', coin: 'auto', pct: 10, confirmResign: true, premoves: true, money: 'coins' },
  // интерфейс: фон, движение, къде излизат известията
  ui: { bg: 'night', motion: 'auto', notify: 'top' },
  arena: 'random',
  style: 'mixed',
  fight: { ...DEFAULT_FIGHT },
  cosmetic: { pose: 'victory', aura: 'gold' }, // победна поза и аура
  look: { hair: 'spiky', beard: 'none', brows: 'fierce', build: 'normal', height: 'normal', headband: 'auto' },
  stats: { games: 0, wins: 0, losses: 0, draws: 0, wageredUsd: 0, wonUsd: 0, profitUsd: 0, bestStreak: 0, brilliants: 0, blunders: 0, damage: 0, knockouts: 0 },
  history: [],
  records: null, // { botId: { w, l, d } } – баланс на победите срещу всеки противник
  beaten: null, // победени противници (остават отключени завинаги)
  mapSeen: null, // id на противника, до който е стигнал маркерът на картата (за анимацията на пътуването)
  stars: {}, // { botId: { win, clean, ko } } – до 3 звезди на противник
  achievements: {}, // { id: timestamp }
  winStreak: 0,
  seenBots: [], // отключени противници, които играчът вече е видял ("Нов!" значка)
  dailyDone: null, // 'YYYY-MM-DD' – решено ежедневно предизвикателство
  dailyStreak: { n: 0, best: 0, last: null }, // поредни дни с решено ежедневно предизвикателство
  rush: { best: 0, plays: 0, last: 0 }, // „Мат атака“: най-добър резултат
  weekly: { key: null, claimed: {}, bonus: false }, // седмичните предизвикателства (наградите)
  seasonBadges: [], // ключовете на изцяло завършените седмици
  gauntlets: [], // изминати серии: { id, won, at, wins }
  gauntletRun: null, // текущата серия: { id, bots, idx, wins, status }
  customCombos: [], // комбота от Ковачницата: { id, name, icon, color, chain, bonus, pattern, on }
  mistakes: {}, // { 'gameId:ply': { at } } – решени пъзели от собствените грешки
  combos: {}, // { comboId: { stars, at } } – минати уроци в Школата (наученото комбо)
})

export const useProfileStore = defineStore('profile', () => {
  const state = perUserState('profile', defaults)
  // режимът на парите (монети / крипто / без залози) – за форматирането и портфейла
  watch(() => state.value.prefs?.money, (m) => setMoneyMode(m || 'coins'), { immediate: true })
  // комботата от Ковачницата се регистрират, за да ги намират битката, дневникът и повторението
  watch(() => state.value.customCombos, (l) => setCustomCombos(l), { immediate: true, deep: true })
  // миграция на стари профили (без настройки на дъската)
  if (!state.value.board) state.value.board = defaults().board
  state.value.fight = { ...DEFAULT_FIGHT, quality: state.value.fight?.badges ?? true, ...(state.value.fight || {}) }
  // миграция (за всеки потребител при зареждане): старите победи от историята отключват противниците
  function ensureProgress() {
    if (Array.isArray(state.value.beaten)) return
    state.value.beaten = [...new Set((state.value.history || []).filter((g) => g.result === 'win' && g.kind !== 'training').map((g) => g.botId))]
    state.value.mapSeen = BOTS[frontier()].id
  }

  // ---- баланс срещу всеки противник (залагането е разрешено само при баланс < BET_LIMIT)
  function ensureRecords() {
    if (state.value.records && typeof state.value.records === 'object') return
    const r = {}
    for (const g of state.value.history || []) {
      if (g.kind === 'training') continue // тренировките не влизат в баланса
      const x = (r[g.botId] ||= { w: 0, l: 0, d: 0 })
      if (g.result === 'win') x.w++
      else if (g.result === 'loss') x.l++
      else x.d++
    }
    state.value.records = r
  }
  function recordVs(botId) {
    ensureRecords()
    const x = state.value.records[botId] || { w: 0, l: 0, d: 0 }
    return { ...x, net: x.w - x.l }
  }
  /** 5:3 -> +2 < 3 -> може; 8:5 -> +3 -> не може */
  const canBet = (botId) => recordVs(botId).net < BET_LIMIT

  /** Противникът е отключен: първият, вече победен, или предишният е победен */
  function isUnlocked(id) {
    ensureProgress()
    const i = botIndex(id)
    if (i <= 0) return true
    const beaten = state.value.beaten || []
    if (beaten.includes(id)) return true
    // специално условие (напр. Фантома: научени комбота в Школата)
    const u = BOTS[i].unlock
    if (u?.combos) return learnedCombos.value.length >= u.combos
    // иначе – предишният по ред (без специалните) е победен
    const prev = BOTS.slice(0, i).filter((b) => !b.unlock).pop()
    return !!prev && beaten.includes(prev.id)
  }
  function isBeaten(id) {
    ensureProgress()
    return (state.value.beaten || []).includes(id)
  }
  /** Индекс на последния отключен противник */
  function frontier() {
    let k = 0
    BOTS.forEach((b, i) => {
      if (!b.unlock && isUnlocked(b.id)) k = i
    })
    return k
  }
  /** Отбелязва победа; връща id на новоотключения противник (ако има) */
  function markBeaten(id) {
    const before = frontier()
    if (!isBeaten(id)) state.value.beaten.push(id)
    const after = frontier()
    return after > before ? BOTS[after].id : null
  }

  const winRate = computed(() => (state.value.stats.games ? Math.round((state.value.stats.wins / state.value.stats.games) * 100) : 0))
  const level = computed(() => 1 + Math.floor(Math.sqrt(state.value.stats.wins * 3 + state.value.stats.games)))

  function recordGame(g) {
    const s = state.value.stats
    s.games++
    if (g.result === 'win') s.wins++
    else if (g.result === 'loss') s.losses++
    else s.draws++
    s.wageredUsd += g.stakeUsd || 0
    s.wonUsd += g.payoutUsd || 0
    s.profitUsd += (g.payoutUsd || 0) - (g.stakeUsd || 0)
    s.bestStreak = Math.max(s.bestStreak, g.bestStreak || 0)
    s.brilliants += g.brilliants || 0
    s.blunders += g.blunders || 0
    s.damage += g.damage || 0
    if (g.result === 'win' && ['checkmate', 'ko'].includes(g.reason)) s.knockouts++
    state.value.winStreak = g.result === 'win' ? (state.value.winStreak || 0) + 1 : g.result === 'loss' ? 0 : state.value.winStreak || 0
    ensureRecords()
    const rec = (state.value.records[g.botId] ||= { w: 0, l: 0, d: 0 })
    if (g.result === 'win') rec.w++
    else if (g.result === 'loss') rec.l++
    else rec.d++
    addHistory(g)
  }

  /** запис в историята (тренировките влизат само тук – без статистика) */
  const HISTORY_MAX = 1000
  function addHistory(g) {
    if (!Array.isArray(state.value.history)) state.value.history = []
    state.value.history = [g, ...state.value.history.filter((x) => x.id !== g.id)].slice(0, HISTORY_MAX)
  }
  function removeHistory(id) {
    state.value.history = (state.value.history || []).filter((x) => x.id !== id)
  }

  const unlockedIndex = computed(() => frontier())

  // ---- звезди
  const starsOf = (botId) => {
    const s = state.value.stars?.[botId] || {}
    return STAR_KINDS.filter((k) => s[k]).length
  }
  const totalStars = computed(() => BOTS.reduce((n, b) => n + starsOf(b.id), 0))
  /** записва звездите от победа; връща колко нови звезди са спечелени */
  function addStars(botId, got) {
    if (!state.value.stars) state.value.stars = {}
    const cur = (state.value.stars[botId] ||= {})
    let gained = 0
    for (const k of STAR_KINDS)
      if (got[k] && !cur[k]) {
        cur[k] = true
        gained++
      }
    return gained
  }
  /** елемент от външния вид, който се отключва със звезди */
  const lookNeeds = (kind, value) => starsNeeded(kind, value)
  const isLookUnlocked = (kind, value) => totalStars.value >= starsNeeded(kind, value)

  // ---- постижения
  function unlockAchievements(g) {
    if (!state.value.achievements) state.value.achievements = {}
    const ids = checkAchievements({ ...g, totalStars: totalStars.value, winStreak: state.value.winStreak }, state.value.achievements)
    for (const id of ids) state.value.achievements[id] = Date.now()
    return ids
  }
  function grantAchievement(id) {
    if (!state.value.achievements) state.value.achievements = {}
    if (state.value.achievements[id]) return false
    state.value.achievements[id] = Date.now()
    return true
  }

  // ---- Школа на комбинациите
  // state.combos е по уроци ({ drillId: { stars } }); комбо е научено, ако е минат поне един негов урок
  const isDrillDone = (drillId) => !!state.value.combos?.[drillId]
  const isComboLearned = (comboId) => drillsOfCombo(comboId).some((d) => isDrillDone(d.id))
  const learnedCombos = computed(() => COMBOS.filter((c) => isComboLearned(c.id)).map((c) => c.id))
  const drillsDone = computed(() => DRILLS.filter((d) => isDrillDone(d.id)).length)
  /** записва минат урок; връща { first, better } */
  /** extra: { line, mistakes, hints } – изиграните ходове (за повторението) */
  function saveDrill(id, stars, extra = {}) {
    if (!state.value.combos) state.value.combos = {}
    const cur = state.value.combos[id]
    const first = !cur
    const better = !cur || stars >= cur.stars
    // пазим най-доброто минаване; при равни звезди – последното (повторението е "свежо")
    if (better) state.value.combos[id] = { stars, at: Date.now(), ...extra }
    return { first, better }
  }

  // ---- "Нов!" противник
  const isNew = (botId) => botIndex(botId) > 0 && isUnlocked(botId) && !isBeaten(botId) && !(state.value.seenBots || []).includes(botId)
  function markSeen(botId) {
    if (!state.value.seenBots) state.value.seenBots = []
    if (!state.value.seenBots.includes(botId)) state.value.seenBots.push(botId)
  }

  return { state, addHistory, removeHistory, isDrillDone, isComboLearned, learnedCombos, drillsDone, saveDrill, starsOf, totalStars, addStars, lookNeeds, isLookUnlocked, unlockAchievements, grantAchievement, isNew, markSeen, winRate, level, recordGame, recordVs, canBet, isUnlocked, isBeaten, markBeaten, frontier, unlockedIndex }
})

if (import.meta.hot) import.meta.hot.accept(acceptHMRUpdate(useProfileStore, import.meta.hot))

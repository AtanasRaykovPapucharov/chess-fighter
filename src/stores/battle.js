/**
 * Активна битка (пази се в localStorage -> може да се продължи след презареждане).
 */
import { defineStore, acceptHMRUpdate } from 'pinia'
import { computed } from 'vue'
import { perUserState } from './perUser'
import { useWalletStore, COINS } from './wallet'
import { useProfileStore } from './profile'
import { getBot, BOTS } from '@/engine/bots'
import { freshFighterState } from '@/engine/combat'
import { getFens } from '@/utils/fens'
import { VARIANTS, random960 } from '@/engine/variants'
import { openingFor } from '@/engine/openings'
import { newSetup, place, isDone, finalFen, completeRandom, EMPTY_FEN } from '@/engine/placement'

/** награда за спечелена серия: на противник */
export const GAUNTLET_PRIZE = 10
import { uid } from '@/utils/format'
import { arenaOf, LOCATIONS } from '@/engine/locations'
import { MODES } from '@/engine/modes'
import { t } from '@/i18n'
import { mainCoin } from '@/utils/money'

const defaults = () => ({ active: null })

export const useBattleStore = defineStore('battle', () => {
  const state = perUserState('battle', defaults)
  const wallet = useWalletStore()
  const profile = useProfileStore()

  const active = computed(() => state.value.active)
  // при игра на едно устройство вторият играч е "приятел" с избрани име, цветове и стил
  const bot = computed(() => {
    const a = state.value.active
    if (!a) return null
    const b = getBot(a.botId)
    return a.local ? { ...b, colors: a.local.colors || b.colors, style: a.local.style || b.style, look: a.local.look || b.look } : b
  })
  const isPlaying = computed(() => state.value.active?.status === 'playing')

  /**
   * friendly: приятелски бой без залог (напр. когато балансът срещу противника е +3 или повече)
   * place:    терен (клуб) – може да се избира само срещу вече победен противник
   */
  function start({ botId, color, coin, stake, minutes = 0, mode = 'classic', friendly = false, place = null, training = false, variant = 'standard', gauntlet = null, local = null }) {
    if (training || gauntlet || local) friendly = true
    if (!VARIANTS[variant]) variant = 'standard'
    if (!MODES[mode]) mode = 'classic'
    if (isPlaying.value) throw new Error(t('err.active'))
    if (!local && !profile.isUnlocked(botId)) throw new Error(t('err.locked'))
    if (!friendly && !profile.canBet(botId)) throw new Error(t('err.betLimit'))
    let arenaId = arenaOf(botId) // всяка арена е свързана с клуба на противника
    if (place && profile.isBeaten(botId)) {
      const loc = LOCATIONS.find((l) => l.id === place)
      if (loc && loc.bots.some((id) => profile.isUnlocked(id))) arenaId = loc.arena
    }
    const b = getBot(botId)
    const startFen960 = variant === '960' ? random960() : variant === 'placement' ? EMPTY_FEN : null
    const playerColor = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color
    const id = uid()
    const locked = friendly ? 0 : wallet.placeBet(coin, stake, id, 'tx.betVs', { bot: b.name, botId: b.id })
    state.value.active = {
      id,
      botId,
      playerColor,
      coin,
      stake: locked,
      friendly,
      training, // тренировка: без залог, с връщане на ходове; не се брои в статистиката
      charge: { piece: null, used: false, hit: false }, // "зареден удар" – веднъж на битка
      snaps: [], // състоянието на бойците преди всеки ход (за връщане на ход)
      stakeUsd: wallet.usd(coin, locked),
      multiplier: b.multiplier,
      startedAt: Date.now(),
      startFen: startFen960 || getFens().start,
      sans: [],
      fen: startFen960 || getFens().start,
      variant,
      // свободна подредба: кой какво е поставил (null, когато подредбата е готова)
      setup: variant === 'placement' ? newSetup() : null,
      gauntlet, // { id, idx, total, bots, wins } – серия срещу няколко противника
      local, // { name, colors, style, flip } – втори играч на същото устройство
      log: [],
      mode,
      fighters: { player: freshFighterState(mode), bot: freshFighterState(mode) },
      lastMove: null,
      evalWhite: 0,
      mateIn: null,
      status: 'playing',
      result: null,
      introDone: false,
      // шахматен часовник (ms за всеки играч); null = без часовник
      clock: minutes ? { initial: minutes * 60000, w: minutes * 60000, b: minutes * 60000 } : null,
      minutes: minutes || 0,
      arenaId,
      place: place || null,
    }
    return state.value.active
  }

  /** Свободна подредба: поставя фигура; когато всичко е поставено, партията започва от получената позиция */
  function placePiece(side, piece, file) {
    const a = state.value.active
    if (!a?.setup || a.status !== 'playing') return false
    if (!place(a.setup, side, piece, file)) return false
    if (isDone(a.setup)) finishSetup(a)
    return true
  }
  function finishSetup(a) {
    if (!a.setup) return
    if (!isDone(a.setup)) completeRandom(a.setup)
    a.startFen = a.fen = finalFen(a.setup)
    a.setup = null
  }

  /** Ходът влиза веднага (дъската не чака боя) */
  function pushMove({ san, fen, lastMove, clock }) {
    const a = state.value.active
    if (!a) return
    a.sans.push(san)
    a.fen = fen
    a.lastMove = lastMove
    if (clock && a.clock) Object.assign(a.clock, clock)
  }

  /** Резултатът от анализа и боя идва по-късно (опашка от размени) */
  function addExchange({ entry, fighters, evalWhite, mateIn }) {
    const a = state.value.active
    if (!a) return
    ;(a.snaps ||= []).push(JSON.parse(JSON.stringify(a.fighters)))
    a.log.push(entry)
    a.fighters = fighters
    if (evalWhite != null) a.evalWhite = evalWhite
    a.mateIn = mateIn ?? null
  }

  function saveClock(clock) {
    const a = state.value.active
    if (a?.clock && clock) Object.assign(a.clock, { w: Math.max(0, clock.w), b: Math.max(0, clock.b) })
  }

  /** При K.O. по точки ходовете след нокаута отпадат (боят е свършил преди тях) */
  function truncate(n) {
    const a = state.value.active
    if (!a || a.sans.length <= n) return
    a.sans.length = n
  }

  /** Тренировка: връща последните n полуходa (сансовете, дневника и бойците) */
  function undo(n) {
    const a = state.value.active
    if (!a || !a.training || a.status !== 'playing' || n <= 0) return
    const len = Math.max(0, a.sans.length - n)
    a.sans.length = len
    a.log.length = Math.min(a.log.length, len)
    if (a.snaps?.length > len) {
      a.fighters = a.snaps[len]
      a.snaps.length = len
    }
    const last = a.log[len - 1]
    a.evalWhite = last?.ev ?? 0
    a.mateIn = null
  }

  /** Зареден удар: избира се фигура веднъж на битка */
  function armCharge(piece) {
    const a = state.value.active
    if (!a || a.charge?.used) return
    a.charge = { piece, used: false, hit: false }
  }

  function setIntroDone() {
    if (state.value.active) state.value.active.introDone = true
  }

  /** winner: 'player' | 'bot' | 'draw' */
  function finish(winner, reason) {
    // край по време на подредбата (предаване/изтекло време) – довършваме я, за да има валидна позиция за повторението
    if (state.value.active?.setup) finishSetup(state.value.active)
    const a = state.value.active
    if (!a || a.status !== 'playing') return a?.result
    const result = winner === 'player' ? 'win' : winner === 'bot' ? 'loss' : 'draw'
    const b = getBot(a.botId)
    const payout = a.friendly
      ? 0
      : wallet.settle({
      coin: a.coin,
      stake: a.stake,
      multiplier: a.multiplier,
      result,
      battleId: a.id,
      noteKey: result === 'win' ? 'tx.winVs' : result === 'draw' ? 'tx.drawVs' : 'tx.lossVs',
      noteParams: { bot: b.name, botId: b.id },
    })
    const mine = a.log.filter((e) => e.side === 'player')
    let streak = 0
    let bestStreak = 0
    for (const e of mine) {
      streak = ['brilliant', 'great', 'best'].includes(e.quality) ? streak + 1 : 0
      bestStreak = Math.max(bestStreak, streak)
    }
    a.status = 'finished'
    const common = {
      id: a.id,
      date: Date.now(),
      botId: a.botId,
      botName: b.name,
      result,
      reason,
      moves: Math.ceil(a.sans.length / 2),
      color: a.playerColor,
      mode: a.mode || 'classic',
      kind: a.training ? 'training' : a.gauntlet ? 'gauntlet' : a.friendly ? 'friendly' : 'bet',
      variant: a.variant || 'standard',
      opening: openingFor(a.startFen, a.sans),
      arenaId: a.arenaId,
      minutes: a.minutes,
      duration: a.startedAt ? Date.now() - a.startedAt : null,
      combos: (a.combos || []).length,
      gauntlet: a.gauntlet ? a.gauntlet.id : null,
    }
    if (a.local) {
      // игра на едно устройство: без залог, статистика и отключване – само в историята
      a.result = { winner, reason, result, payout: 0, payoutUsd: 0, endedAt: Date.now(), unlocked: null, local: true }
      profile.addHistory({ ...common, kind: 'local', botName: a.local.name, coin: a.coin, stake: 0, stakeUsd: 0, payout: 0, payoutUsd: 0 })
      return a.result
    }
    if (a.training) {
      // тренировката не се брои: без статистика, звезди, отключване и постижения – само в историята
      a.result = { winner, reason, result, payout: 0, payoutUsd: 0, endedAt: Date.now(), unlocked: null, training: true }
      profile.addHistory({ ...common, coin: a.coin, stake: 0, stakeUsd: 0, payout: 0, payoutUsd: 0 })
      return a.result
    }
    // победа -> противникът остава отключен завинаги и отключва следващия
    const unlocked = result === 'win' ? profile.markBeaten(a.botId) : null
    const blunders = mine.filter((e) => e.quality === 'blunder').length
    const mistakes = mine.filter((e) => e.quality === 'mistake').length
    const pf = a.fighters?.player || {}
    const hpPct = pf.maxHp ? Math.round((pf.hp / pf.maxHp) * 100) : null
    // звезди: победа / без груба грешка / с нокаут
    const starsGained = result === 'win' ? profile.addStars(a.botId, { win: true, clean: blunders === 0, ko: ['checkmate', 'ko'].includes(reason) }) : 0
    a.result = { winner, reason, result, payout, payoutUsd: wallet.usd(a.coin, payout), endedAt: Date.now(), unlocked, starsGained, achievements: [] }
    profile.recordGame({
      ...common,
      coin: a.coin,
      stake: a.stake,
      stakeUsd: a.stakeUsd,
      payout,
      payoutUsd: wallet.usd(a.coin, payout),
      bestStreak,
      brilliants: mine.filter((e) => e.quality === 'brilliant').length,
      blunders: mine.filter((e) => e.quality === 'blunder').length,
      damage: a.log.filter((e) => e.side === 'player').reduce((s, e) => s + (e.damage || 0), 0),
    })
    a.result.achievements = profile.unlockAchievements({
      result,
      reason,
      botId: a.botId,
      mode: a.mode,
      moves: Math.ceil(a.sans.length / 2),
      brilliants: mine.filter((e) => e.quality === 'brilliant').length,
      blunders,
      mistakes,
      hpPct,
      chargedHit: !!a.charge?.hit,
    })
    if (a.gauntlet) a.result.gauntlet = advanceGauntlet(a, result)
    return a.result
  }

  // ---------------------------------------------------------------- серии (gauntlet)
  /** Обновява текущата серия след битка; връща състоянието ѝ */
  function advanceGauntlet(a, result) {
    const run = profile.state.gauntletRun
    if (!run || run.id !== a.gauntlet.id) return null
    if (result === 'win') {
      run.wins++
      run.idx++
      if (run.idx >= run.bots.length) {
        run.status = 'won'
        const prize = GAUNTLET_PRIZE * run.bots.length
        wallet.grant(mainCoin(), prize, 'tx.gauntlet')
        run.prize = prize
        profile.state.gauntlets = [{ id: run.id, won: true, at: Date.now(), wins: run.wins, total: run.bots.length }, ...(profile.state.gauntlets || [])].slice(0, 50)
      }
    } else {
      run.status = 'lost'
      profile.state.gauntlets = [{ id: run.id, won: false, at: Date.now(), wins: run.wins, total: run.bots.length }, ...(profile.state.gauntlets || [])].slice(0, 50)
    }
    return { ...run }
  }

  /** Нова серия: n противника от отключените, от по-слаб към по-силен */
  function newGauntlet(n = 3) {
    const pool = BOTS.filter((b) => profile.isUnlocked(b.id))
    const picked = []
    const copy = [...pool]
    while (picked.length < Math.min(n, pool.length)) picked.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0])
    picked.sort((x, y) => x.elo - y.elo)
    profile.state.gauntletRun = { id: uid(), bots: picked.map((b) => b.id), idx: 0, wins: 0, status: 'active', startedAt: Date.now(), minutes: 2, mode: profile.state.fight?.mode || 'classic' }
    return profile.state.gauntletRun
  }

  /** Следващата битка от текущата серия */
  function startGauntletBattle(color = 'random') {
    const run = profile.state.gauntletRun
    if (!run || run.status !== 'active') throw new Error('no gauntlet')
    return start({
      botId: run.bots[run.idx],
      color,
      coin: mainCoin(),
      stake: 0,
      minutes: run.minutes,
      mode: run.mode,
      gauntlet: { id: run.id, idx: run.idx, total: run.bots.length },
    })
  }

  function dismiss() {
    if (state.value.active?.status === 'playing') return
    state.value.active = null
  }

  const coinMeta = computed(() => (state.value.active ? COINS[state.value.active.coin] : null))

  return { state, active, bot, isPlaying, coinMeta, newGauntlet, startGauntletBattle, start, placePiece, pushMove, addExchange, saveClock, setIntroDone, truncate, undo, armCharge, finish, dismiss }
})

if (import.meta.hot) import.meta.hot.accept(acceptHMRUpdate(useBattleStore, import.meta.hot))

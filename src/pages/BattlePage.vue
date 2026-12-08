<template>
  <q-page class="battle-page q-pa-sm q-pa-md-md">
    <div v-if="a" class="battle-grid">
      <!-- 3D АРЕНА -->
      <div class="arena-area">
        <FighterArena ref="arenaRef" :player-colors="profile.state.colors" :bot-colors="bot.colors">
          <BattleHud
            :left="{ name: playerName, sub: hudSub('player'), colors: profile.state.colors, ...hud.player }"
            :right="{ name: bot.name, sub: hudSub('bot'), colors: bot.colors, thinking, ...hud.bot }"
            :center="a.status === 'playing' ? 'VS' : 'K.O.'"
            :center-sub="`Ход ${moveNo}`"
          />
        </FighterArena>
      </div>

      <!-- ДЪСКА -->
      <div class="board-area">
        <div class="status-bar glass q-mb-sm row items-center no-wrap">
          <span class="turn-dot" :class="statusClass" />
          <span class="text-weight-bold q-ml-sm ellipsis">{{ statusText }}</span>
          <q-space />
          <q-btn
            flat
            dense
            no-caps
            icon="lightbulb"
            :label="$q.screen.gt.xs ? `Подсказка (${hintsLeft})` : String(hintsLeft)"
            :disable="!myTurn || !hintsLeft || hintLoading"
            :loading="hintLoading"
            class="q-mr-xs"
            @click="getHint"
          />
          <q-btn flat dense no-caps icon="flag" color="negative" :label="$q.screen.gt.xs ? 'Предай се' : ''" :disable="a.status !== 'playing' || busy" @click="resign" />
        </div>
        <div class="row no-wrap board-row">
          <EvalBar class="q-mr-sm" :cp="a.evalWhite" :mate-in="a.mateIn" :flipped="orientation === 'black'" />
          <div class="col">
            <ChessBoard
              :fen="fen"
              :orientation="orientation"
              :turn="orientation"
              :interactive="myTurn"
              :legal-moves="legalMoves"
              :last-move="a.lastMove"
              :check-square="checkSquare"
              :badge="badge"
              :hint="hint"
              @move="onPlayerMove"
            />
          </div>
        </div>
      </div>

      <!-- ИНФО + ХОДОВЕ -->
      <div class="info-area">
        <div class="bet glass q-pa-md q-mb-md row items-center no-wrap">
          <CoinIcon :coin="a.coin" :size="36" />
          <div class="q-ml-md col">
            <div class="text-caption text-muted">Залог</div>
            <div class="font-display text-weight-bold">{{ fmtNum(a.stake, coinMeta.decimals) }} {{ a.coin }}</div>
          </div>
          <div class="text-right">
            <div class="text-caption text-muted">Печалба ×{{ a.multiplier }}</div>
            <div class="font-display text-positive text-weight-bold">+{{ fmtNum(a.stake * a.multiplier, coinMeta.decimals) }}</div>
          </div>
        </div>
        <div class="feed-card glass q-pa-sm">
          <MoveFeed :log="a.log" :player-name="playerName" :bot-name="bot.name" />
        </div>
      </div>
    </div>

    <!-- РЕЗУЛТАТ -->
    <q-dialog v-model="showResult" persistent transition-show="jump-up">
      <q-card v-if="a && a.result" class="result-card q-pa-lg text-center">
        <div class="result-icon">{{ a.result.result === 'win' ? '🏆' : a.result.result === 'draw' ? '🤝' : '💫' }}</div>
        <div class="font-display result-title" :class="a.result.result">
          {{ a.result.result === 'win' ? 'ПОБЕДА!' : a.result.result === 'draw' ? 'РЕМИ' : 'ЗАГУБА' }}
        </div>
        <div class="text-muted q-mb-md">{{ REASONS[a.result.reason] || '' }}</div>
        <div class="payout-box q-mb-md" :class="a.result.result">
          <template v-if="a.result.result === 'win'">
            <div class="text-caption">Печелиш</div>
            <div class="font-display text-h5">+{{ fmtNum(a.result.payout, coinMeta.decimals) }} {{ a.coin }}</div>
            <div class="text-caption">≈ {{ fmtUsd(a.result.payoutUsd) }}</div>
          </template>
          <template v-else-if="a.result.result === 'draw'">
            <div class="text-caption">Залогът се връща</div>
            <div class="font-display text-h5">{{ fmtNum(a.stake, coinMeta.decimals) }} {{ a.coin }}</div>
          </template>
          <template v-else>
            <div class="text-caption">Губиш залога</div>
            <div class="font-display text-h5">−{{ fmtNum(a.stake, coinMeta.decimals) }} {{ a.coin }}</div>
          </template>
        </div>
        <div class="row q-col-gutter-sm q-mb-lg stats">
          <div class="col-4">
            <div class="font-display text-h6">{{ accuracy }}%</div>
            <div class="text-caption text-muted">точност</div>
          </div>
          <div class="col-4">
            <div class="font-display text-h6">{{ dealt }}</div>
            <div class="text-caption text-muted">нанесена щета</div>
          </div>
          <div class="col-4">
            <div class="font-display text-h6">{{ Math.ceil(a.sans.length / 2) }}</div>
            <div class="text-caption text-muted">хода</div>
          </div>
        </div>
        <div class="row q-gutter-sm justify-center">
          <q-btn class="soft-btn" outline no-caps label="Към арената" icon="home" @click="leave" />
          <q-btn class="soft-btn btn-glow" unelevated no-caps label="Реванш" icon="replay" :disable="!canRematch" @click="rematch" />
        </div>
        <div v-if="!canRematch" class="text-caption text-muted q-mt-sm">Нямаш достатъчно {{ a.coin }} за същия залог.</div>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick, markRaw } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { Chess } from 'chess.js'
import FighterArena from '@/components/FighterArena.vue'
import BattleHud from '@/components/BattleHud.vue'
import ChessBoard from '@/components/ChessBoard.vue'
import EvalBar from '@/components/EvalBar.vue'
import MoveFeed from '@/components/MoveFeed.vue'
import CoinIcon from '@/components/CoinIcon.vue'
import { useBattleStore } from '@/stores/battle'
import { useProfileStore } from '@/stores/profile'
import { useWalletStore } from '@/stores/wallet'
import { useAuthStore } from '@/stores/auth'
import { engine } from '@/engine/engineClient'
import { resolveExchange, QUALITY } from '@/engine/combat'
import { fmtNum, fmtUsd } from '@/utils/format'
import { sfx } from '@/fighter/sfx'

defineOptions({ name: 'BattlePage' })

const $q = useQuasar()
const router = useRouter()
const battle = useBattleStore()
const profile = useProfileStore()
const wallet = useWalletStore()
const auth = useAuthStore()

const a = computed(() => battle.active)
const bot = computed(() => battle.bot)
const coinMeta = computed(() => battle.coinMeta)
const playerName = computed(() => profile.state.nickname || auth.username)

const arenaRef = ref(null)
let game = markRaw(new Chess())
let alive = true

const fen = ref(game.fen())
const sideToMove = ref('w')
const checkSquare = ref(null)
const busy = ref(true)
const thinking = ref(false)
const badge = ref(null)
const hint = ref(null)
const hintsLeft = ref(3)
const hintLoading = ref(false)
const showResult = ref(false)
const hud = reactive({ player: { hp: 100, meter: 0, guard: 0 }, bot: { hp: 100, meter: 0, guard: 0 } })

const REASONS = {
  checkmate: 'Мат – нокаут!',
  resign: 'Предаване',
  stalemate: 'Пат',
  threefold: 'Трикратно повторение',
  insufficient: 'Недостатъчен материал',
  fifty: 'Правило на 50-те хода',
}

const orientation = computed(() => (a.value?.playerColor === 'b' ? 'black' : 'white'))
const myTurn = computed(() => !!a.value && a.value.status === 'playing' && !busy.value && sideToMove.value === a.value.playerColor)
const moveNo = computed(() => Math.floor((a.value?.sans.length || 0) / 2) + 1)
const statusText = computed(() => {
  if (!a.value) return ''
  if (a.value.status !== 'playing') return 'Битката приключи'
  if (thinking.value) return `${bot.value.name} мисли…`
  if (busy.value) return 'Ударите летят…'
  return checkSquare.value && myTurn.value ? 'Шах! Защити се' : 'Твой ход'
})
const statusClass = computed(() => (a.value?.status !== 'playing' ? 'over' : myTurn.value ? 'mine' : 'wait'))
const hudSub = (side) => {
  const color = side === 'player' ? a.value.playerColor : a.value.playerColor === 'w' ? 'b' : 'w'
  return color === 'w' ? '♔ Бели' : '♚ Черни'
}

const ACC = { brilliant: 100, great: 100, best: 100, excellent: 92, good: 78, forced: 100, inaccuracy: 50, mistake: 25, blunder: 0 }
const accuracy = computed(() => {
  const mine = (a.value?.log || []).filter((e) => e.side === 'player')
  if (!mine.length) return 0
  return Math.round(mine.reduce((s, e) => s + (ACC[e.quality] ?? 70), 0) / mine.length)
})
const dealt = computed(() => (a.value?.log || []).filter((e) => e.side === 'player').reduce((s, e) => s + (e.damage || 0), 0))
const canRematch = computed(() => a.value && (wallet.balances[a.value.coin] || 0) >= a.value.stake)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const arena = () => arenaRef.value?.arena

// ------------------------------------------------------------ chess helpers
function legalMoves(from) {
  try {
    return game.moves({ square: from, verbose: true }).map((m) => ({ to: m.to, promotion: m.promotion }))
  } catch {
    return []
  }
}

function sync() {
  fen.value = game.fen()
  sideToMove.value = game.turn()
  checkSquare.value = null
  if (game.inCheck()) {
    const k = game.findPiece({ type: 'k', color: game.turn() })
    checkSquare.value = k?.[0] || null
  }
}

// ------------------------------------------------------------ флоу на битката
async function init() {
  if (!a.value) return router.replace('/')
  game = markRaw(new Chess(a.value.startFen))
  for (const san of a.value.sans) game.move(san)
  sync()
  Object.assign(hud.player, a.value.fighters.player)
  Object.assign(hud.bot, a.value.fighters.bot)
  badge.value = null
  hint.value = null
  hintsLeft.value = 3
  busy.value = true

  await nextTick()
  // изчакваме 3D арената
  for (let i = 0; i < 50 && !arena(); i++) await sleep(30)
  const A = arena()
  if (!A || !alive) return
  A.setFighters({ player: profile.state.colors, bot: bot.value.colors })
  A.resetPositions()

  if (a.value.status === 'finished') {
    await A.finale(a.value.result.winner)
    showResult.value = true
    return
  }
  if (!a.value.introDone) {
    arenaRef.value.shout('ROUND 1', { color: '#8b7cff', sub: `${playerName.value} vs ${bot.value.name}`, duration: 1400 })
    await A.intro()
    await sleep(300)
    arenaRef.value.shout('FIGHT!', { color: '#ff8a7a', duration: 900 })
    await sleep(700)
    battle.setIntroDone()
  }
  if (!alive) return
  if (game.isGameOver()) return checkEnd()
  if (game.turn() !== a.value.playerColor) await botTurn()
  else busy.value = false
}

async function onPlayerMove({ from, to, promotion }) {
  if (!myTurn.value) return
  busy.value = true
  hint.value = null
  sfx.unlock()
  const fenBefore = game.fen()
  let mv
  try {
    mv = game.move({ from, to, promotion })
  } catch {
    sync()
    busy.value = false
    return
  }
  sync()
  sfx.move()
  await processMove('player', fenBefore, mv)
  if (!alive) return
  if (await checkEnd()) return
  await botTurn()
}

async function botTurn() {
  if (!alive || a.value.status !== 'playing') return
  busy.value = true
  thinking.value = true
  const b = bot.value
  const fenBefore = game.fen()
  const t0 = performance.now()
  let res
  try {
    res = await engine.bestMove({ fen: fenBefore, depth: b.depth, timeMs: b.timeMs, randomness: b.randomness, blunderRate: b.blunderRate })
  } catch (e) {
    console.error(e)
  }
  await sleep(Math.max(0, 450 - (performance.now() - t0)))
  thinking.value = false
  if (!alive || !res) return
  const mv = game.move({ from: res.from, to: res.to, promotion: res.promotion })
  sync()
  sfx.move()
  await processMove('bot', fenBefore, mv)
  if (!alive) return
  if (await checkEnd()) return
  busy.value = false
}

/** Сърцето: анализ на хода -> бойна размяна -> анимация */
async function processMove(side, fenBefore, mv) {
  const other = side === 'player' ? 'bot' : 'player'
  let analysis
  try {
    analysis = await engine.analyze({ fen: fenBefore, from: mv.from, to: mv.to, promotion: mv.promotion, timeMs: 380, maxDepth: 4 })
  } catch (e) {
    console.error('analysis failed – using a simple fallback', e)
    analysis = {
      quality: 'good',
      piece: mv.piece,
      captured: mv.captured || null,
      isCapture: !!mv.captured,
      isCheck: game.inCheck(),
      isMate: game.isCheckmate(),
      isPromotion: !!mv.promotion,
      isCastle: /[kq]/.test(mv.flags),
      wpBefore: 0.5,
      wpAfter: 0.5,
      advance: 1,
      centralization: 0,
      evalWhite: a.value.evalWhite,
      mateIn: null,
      bestSan: null,
      cpLoss: 0,
    }
  }
  if (!alive) return
  const f = a.value.fighters
  const { plan, atk, def } = resolveExchange(analysis, f[side], f[other])
  const q = QUALITY[plan.quality]
  badge.value = { square: mv.to, text: q.short, color: q.color }

  battle.commitMove({
    san: mv.san,
    fen: game.fen(),
    lastMove: { from: mv.from, to: mv.to },
    evalWhite: analysis.evalWhite,
    mateIn: analysis.mateIn,
    fighters: { [side]: atk, [other]: def },
    entry: {
      side,
      color: mv.color,
      san: mv.san,
      piece: mv.piece,
      quality: plan.quality,
      action: plan.action,
      actionName: plan.actionName,
      reaction: plan.reaction,
      damage: plan.damage,
      tags: plan.tags,
      bestSan: analysis.bestSan,
      cpLoss: analysis.cpLoss,
    },
  })

  const AR = arenaRef.value
  const A = arena()
  if (!A || !AR) {
    Object.assign(hud[side], atk)
    Object.assign(hud[other], def)
    return
  }
  // надпис за качеството над атакуващия
  AR.float(side, `${q.short} ${q.label}`, { color: q.color, size: 0.75, part: 'top', dy: -18 })
  if (plan.quality === 'brilliant') AR.shout('BRILLIANT!!', { color: q.color, sub: plan.actionName })
  else if (plan.isSuper) AR.shout('SUPER!', { color: '#ffd36e', sub: plan.actionName })
  else if (plan.quality === 'blunder') AR.shout('ГАФ??', { color: q.color, sub: 'гардата е отворена!', duration: 1000 })

  await A.exchange(plan, side, {
    onImpact: ({ last, index }) => {
      if (!alive) return
      if (!last) {
        AR.float(other, 'HIT', { color: '#fff', size: 0.7, part: 'head' })
        return
      }
      Object.assign(hud[side], atk)
      Object.assign(hud[other], def)
      if (plan.reaction === 'block') AR.float(other, `БЛОК −${plan.damage}`, { color: '#9fe8ff', part: 'head' })
      else if (plan.reaction === 'dodge') AR.float(other, 'ИЗБЯГВА', { color: '#d6d2ff', part: 'head' })
      else if (plan.damage) AR.float(other, `−${plan.damage}`, { color: plan.crit ? '#ffd36e' : '#ff8a9b', size: plan.damage >= 15 ? 1.6 : 1.15, part: 'head' })
      if (plan.heal) AR.float(side, `+${plan.heal} HP`, { color: '#4fe3a0', part: 'head' })
      if (plan.selfDamage) AR.float(side, `−${plan.selfDamage}`, { color: '#ff8a9b', part: 'head' })
      plan.tags
        .filter((t) => !['K.O.', 'SUPER!'].includes(t))
        .forEach((t, i) => AR.float(side, t, { color: '#fff', size: 0.7, part: 'top', dy: -50, delay: 220 * (i + 1) }))
      if (plan.reaction === 'ko') AR.shout('K.O.', { color: '#ff6b81', duration: 2200 })
      void index
    },
  })
  Object.assign(hud[side], atk)
  Object.assign(hud[other], def)
}

async function checkEnd() {
  if (!game.isGameOver()) return false
  let winner = 'draw'
  let reason = 'stalemate'
  if (game.isCheckmate()) {
    winner = game.turn() === a.value.playerColor ? 'bot' : 'player'
    reason = 'checkmate'
  } else if (game.isThreefoldRepetition()) reason = 'threefold'
  else if (game.isInsufficientMaterial()) reason = 'insufficient'
  else if (game.isDrawByFiftyMoves()) reason = 'fifty'
  await endBattle(winner, reason)
  return true
}

async function endBattle(winner, reason, resign = false) {
  busy.value = true
  const res = battle.finish(winner, reason)
  const AR = arenaRef.value
  if (winner === 'draw') AR?.shout('DRAW', { color: '#7ab8ff', sub: REASONS[reason], duration: 1800 })
  await arena()?.finale(winner, { resign })
  if (!alive) return
  if (res?.result === 'win') {
    sfx.win()
    AR?.shout('YOU WIN!', { color: '#4fe3c1', duration: 1600 })
  } else if (res?.result === 'loss') {
    sfx.lose()
    AR?.shout('YOU LOSE', { color: '#ff6b81', duration: 1600 })
  }
  await sleep(1300)
  if (alive) showResult.value = true
}

function resign() {
  $q.dialog({
    title: 'Предаване?',
    message: 'Ще загубиш залога си. Сигурен ли си?',
    cancel: { flat: true, label: 'Не, бием се!', noCaps: true },
    ok: { label: 'Предавам се', color: 'negative', unelevated: true, noCaps: true },
  }).onOk(() => endBattle('bot', 'resign', true))
}

async function getHint() {
  if (!myTurn.value || !hintsLeft.value) return
  hintLoading.value = true
  try {
    const r = await engine.bestMove({ fen: game.fen(), depth: 4, timeMs: 700 })
    hint.value = { from: r.from, to: r.to }
    hintsLeft.value--
  } finally {
    hintLoading.value = false
  }
}

function leave() {
  showResult.value = false
  battle.dismiss()
  router.push('/')
}

async function rematch() {
  const { botId, coin, stake, playerColor } = a.value
  showResult.value = false
  battle.dismiss()
  try {
    battle.start({ botId, coin, stake, color: playerColor === 'w' ? 'b' : 'w' }) // сменяме цветовете
    sfx.coin()
    await init()
  } catch (e) {
    $q.notify({ type: 'negative', message: e.message })
    router.push('/')
  }
}

onMounted(() => {
  alive = true
  init()
})
onBeforeUnmount(() => {
  alive = false
})
</script>

<style scoped lang="scss">
.battle-page {
  max-width: 1520px;
  margin: 0 auto;
}
.battle-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(340px, 560px) minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  grid-template-areas:
    'board arena'
    'board info';
}
.arena-area {
  grid-area: arena;
  aspect-ratio: 16 / 9;
  min-height: 300px;
}
.board-area {
  grid-area: board;
}
.info-area {
  grid-area: info;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.feed-card {
  flex: 1;
  min-height: 220px;
  max-height: 360px;
}
.status-bar {
  padding: 8px 12px;
  border-radius: 16px;
}
.turn-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
  &.mine {
    background: #4fe3c1;
    box-shadow: 0 0 10px #4fe3c1;
    animation: pulse-soft 1.2s infinite;
  }
  &.wait {
    background: #ffc857;
  }
  &.over {
    background: #888;
  }
}
.board-row {
  align-items: stretch;
}
.result-card {
  width: 420px;
  max-width: 94vw;
}
.result-icon {
  font-size: 3.4rem;
  line-height: 1;
}
.result-title {
  font-size: 2.2rem;
  font-weight: 800;
  margin-top: 8px;
  &.win {
    color: #4fe3c1;
  }
  &.loss {
    color: #ff8a9b;
  }
  &.draw {
    color: #7ab8ff;
  }
}
.payout-box {
  padding: 14px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.05);
  &.win {
    background: rgba(79, 227, 160, 0.12);
    color: #a6f5c6;
  }
  &.loss {
    background: rgba(255, 107, 129, 0.1);
    color: #ffb3bf;
  }
}
@media (max-width: 1023px) {
  .battle-grid {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto;
    grid-template-areas:
      'arena'
      'board'
      'info';
  }
  .arena-area {
    aspect-ratio: 16 / 10;
    min-height: 220px;
  }
  .board-area {
    max-width: 640px;
    width: 100%;
    margin: 0 auto;
  }
}
</style>

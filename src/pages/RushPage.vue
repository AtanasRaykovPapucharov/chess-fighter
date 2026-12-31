<script setup>
/**
 * „Мат атака“: 3 минути, 3 живота – реши колкото можеш повече задачи „мат в 1/2“.
 * Верен ход – напред; грешен – губиш живот и виждаш верния ход. Серия от верни – огънче.
 */
import { ref, computed, onBeforeUnmount } from 'vue'
import { useQuasar } from 'quasar'
import { Chess } from 'chess.js'
import ChessBoard from '@/components/ChessBoard.vue'
import TouchLockBtn from '@/components/TouchLockBtn.vue'
import { rushQueue, RUSH_REWARD } from '@/engine/rushPuzzles'
import { useProfileStore } from '@/stores/profile'
import { useWalletStore } from '@/stores/wallet'
import { economyOn } from '@/utils/moneyMode'
import { coinSym } from '@/utils/money'
import { sfx } from '@/fighter/sfx'
import { t } from '@/i18n'

const $q = useQuasar()
const profile = useProfileStore()
const wallet = useWalletStore()
const boardCfg = computed(() => profile.state.board || {})
const rushStats = computed(() => ({ best: 0, plays: 0, last: 0, ...(profile.state.rush || {}) }))

const DURATION = 180
const LIVES = 3

const phase = ref('intro') // intro | play | over
const score = ref(0)
const lives = ref(LIVES)
const streak = ref(0)
const bestStreak = ref(0)
const left = ref(DURATION)
const flash = ref('') // ok | bad
const newBest = ref(false)
const reward = ref(0)

let queue = []
let qi = 0
const pz = ref(null)
let game = new Chess()
const fen = ref(game.fen())
const step = ref(0)
const busy = ref(false)
const lastMove = ref(null)
const hint = ref(null)
const me = computed(() => pz.value?.fen.split(' ')[1] || 'w')
const legalMoves = (from) => game.moves({ square: from, verbose: true }).map((m) => ({ to: m.to, promotion: m.promotion }))
const checkSquare = computed(() => {
  fen.value // реактивност
  if (!game.inCheck()) return null
  return game.findPiece({ type: 'k', color: game.turn() })?.[0] || null
})
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const mmss = computed(() => {
  const s = Math.max(0, Math.ceil(left.value))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
})

let timer = 0
let endAt = 0
function tick() {
  left.value = Math.max(0, (endAt - performance.now()) / 1000)
  if (left.value <= 10 && Math.ceil(left.value) !== lastTick) {
    lastTick = Math.ceil(left.value)
    sfx.tick?.(true)
  }
  if (left.value <= 0) finish()
}
let lastTick = 0

function load(i) {
  pz.value = queue[i % queue.length]
  game = new Chess(pz.value.fen)
  fen.value = pz.value.fen
  step.value = 0
  lastMove.value = null
  hint.value = null
  busy.value = false
}

function start() {
  sfx.unlock?.()
  queue = rushQueue()
  qi = 0
  score.value = 0
  lives.value = LIVES
  streak.value = 0
  bestStreak.value = 0
  newBest.value = false
  reward.value = 0
  left.value = DURATION
  endAt = performance.now() + DURATION * 1000
  lastTick = 0
  clearInterval(timer)
  timer = setInterval(tick, 100)
  load(qi)
  phase.value = 'play'
  sfx.bell?.()
}

function blink(kind) {
  flash.value = kind
  setTimeout(() => (flash.value = ''), 380)
}

async function next() {
  if (phase.value !== 'play') return
  qi++
  load(qi)
}

async function onMove({ from, to, promotion }) {
  if (phase.value !== 'play' || busy.value) return
  let mv
  try {
    mv = game.move({ from, to, promotion })
  } catch {
    fen.value = game.fen()
    return
  }
  busy.value = true
  fen.value = game.fen()
  lastMove.value = { from: mv.from, to: mv.to }
  const uci = mv.from + mv.to + (mv.promotion || '')
  const P = pz.value
  const mated = game.isCheckmate()
  const ok = mated || (step.value === 0 && P.first.includes(uci))
  if (!ok) {
    // грешка: губиш живот и виждаш верния ход
    sfx.block?.()
    blink('bad')
    lives.value--
    streak.value = 0
    game.undo()
    fen.value = game.fen()
    const right = step.value === 0 ? P.first[0] : null
    if (right) hint.value = { from: right.slice(0, 2), to: right.slice(2, 4) }
    await sleep(900)
    if (lives.value <= 0) return finish()
    return next()
  }
  sfx[mv.captured ? 'capture' : 'move']?.()
  if (mated) {
    score.value++
    streak.value++
    bestStreak.value = Math.max(bestStreak.value, streak.value)
    blink('ok')
    if (streak.value % 5 === 0) sfx.power?.()
    await sleep(380)
    return next()
  }
  // мат в 2: защитата
  step.value = 1
  const reply = P.replies?.[uci]
  await sleep(320)
  if (phase.value !== 'play') return
  if (!reply) return next()
  const r = game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] })
  fen.value = game.fen()
  lastMove.value = { from: r.from, to: r.to }
  sfx.move?.()
  busy.value = false
}

function finish() {
  if (phase.value !== 'play') return
  clearInterval(timer)
  phase.value = 'over'
  busy.value = true
  const st = rushStats.value
  newBest.value = score.value > st.best
  profile.state.rush = { best: Math.max(st.best, score.value), plays: st.plays + 1, last: score.value }
  if (score.value > 0) {
    reward.value = score.value * RUSH_REWARD.perSolve
    wallet.grant(RUSH_REWARD.coin, reward.value, 'tx.rush')
  }
  if (score.value >= 10) profile.grantAchievement?.('rush10')
  sfx[newBest.value ? 'win' : 'ko']?.()
  if (newBest.value && score.value > 0) $q.notify({ icon: 'emoji_events', color: 'warning', textColor: 'dark', message: t('rush.newBest', { n: score.value }) })
}

onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <q-page class="rush-page q-pa-md q-pa-md-lg">
    <div class="rush-wrap">
      <!-- заглавие -->
      <div class="row items-center no-wrap q-mb-md">
        <div class="cf-dialog__icon" style="--dlg-accent: #ff6b81"><q-icon name="bolt" size="24px" /></div>
        <div class="q-ml-md col">
          <h2 class="font-display title q-my-none">{{ $t('rush.title') }}</h2>
          <div class="text-muted text-caption">{{ $t('rush.sub', { min: DURATION / 60, lives: LIVES }) }}</div>
        </div>
      </div>

      <!-- старт -->
      <div v-if="phase === 'intro'" class="glass q-pa-lg intro" data-rush-intro>
        <div class="row q-col-gutter-md q-mb-md">
          <div class="col-6">
            <div class="stat"><div class="font-display v">{{ rushStats.best }}</div><div class="text-caption text-muted">{{ $t('rush.best') }}</div></div>
          </div>
          <div class="col-6">
            <div class="stat"><div class="font-display v">{{ rushStats.plays }}</div><div class="text-caption text-muted">{{ $t('rush.plays') }}</div></div>
          </div>
        </div>
        <ul class="rules text-muted">
          <li>{{ $t('rush.rule1') }}</li>
          <li>{{ $t('rush.rule2', { lives: LIVES }) }}</li>
          <li v-if="economyOn()">{{ $t('rush.rule3', { n: RUSH_REWARD.perSolve, coin: coinSym(RUSH_REWARD.coin) }) }}</li>
        </ul>
        <q-btn class="cf-btn btn-glow full-width q-mt-md" size="lg" unelevated no-caps icon="bolt" :label="$t('rush.start')" data-rush-start @click="start" />
      </div>

      <!-- игра -->
      <template v-else>
        <div class="hud glass row items-center no-wrap q-mb-sm" data-rush-hud>
          <div class="score font-display" data-rush-score>{{ score }}</div>
          <div class="q-ml-sm col">
            <div class="text-caption text-muted">{{ pz ? $t('daily.mateIn', { n: pz.mate }) + ' · ' + (me === 'w' ? $t('common.white') : $t('common.black')) : '' }}</div>
            <div class="row items-center no-wrap">
              <q-icon v-for="i in LIVES" :key="i" :name="i <= lives ? 'favorite' : 'favorite_border'" :color="i <= lives ? 'negative' : 'grey-7'" size="18px" />
              <span v-if="streak >= 2" class="flame q-ml-sm"><q-icon name="local_fire_department" size="16px" />{{ streak }}</span>
            </div>
          </div>
          <TouchLockBtn kind="board" />
          <div class="timer font-display" :class="{ low: left <= 15 }" data-rush-timer>{{ mmss }}</div>
        </div>
        <div class="board-box" :class="flash">
          <ChessBoard
            :fen="fen"
            :orientation="me === 'b' ? 'black' : 'white'"
            :turn="me === 'b' ? 'black' : 'white'"
            :interactive="phase === 'play' && !busy && game.turn() === me"
            :legal-moves="legalMoves"
            :last-move="lastMove"
            :check-square="checkSquare"
            :hint="hint"
            :theme="boardCfg.theme"
            :pieces="boardCfg.pieces"
            :speed="boardCfg.speed"
            :coords="boardCfg.coords"
            @move="onMove"
          />
        </div>
        <div v-if="phase === 'play'" class="row justify-end q-mt-sm">
          <q-btn flat dense no-caps icon="stop_circle" color="negative" :label="$t('rush.stop')" @click="finish" />
        </div>
      </template>

      <!-- край -->
      <q-dialog :model-value="phase === 'over'" persistent>
        <div class="glass over q-pa-lg text-center" data-rush-over>
          <q-icon :name="newBest ? 'emoji_events' : 'bolt'" size="44px" :color="newBest ? 'warning' : 'secondary'" />
          <div class="font-display text-h4 q-mt-sm">{{ score }}</div>
          <div class="text-muted">{{ $t('rush.solved') }}</div>
          <div class="row q-col-gutter-sm q-mt-md">
            <div class="col-6"><div class="stat"><div class="font-display v">{{ rushStats.best }}</div><div class="text-caption text-muted">{{ $t('rush.best') }}</div></div></div>
            <div class="col-6"><div class="stat"><div class="font-display v">{{ bestStreak }}</div><div class="text-caption text-muted">{{ $t('rush.streak') }}</div></div></div>
          </div>
          <div v-if="reward && economyOn()" class="text-positive text-weight-bold q-mt-md">+{{ reward }} {{ coinSym(RUSH_REWARD.coin) }}</div>
          <div class="row q-gutter-sm justify-center q-mt-lg">
            <q-btn class="cf-btn cf-btn--ghost" unelevated no-caps icon="home" :label="$t('battle.toArena')" to="/" @click="phase = 'intro'" />
            <q-btn class="cf-btn btn-glow" unelevated no-caps icon="replay" :label="$t('rush.again')" data-rush-again @click="start" />
          </div>
        </div>
      </q-dialog>
    </div>
  </q-page>
</template>

<style scoped lang="scss">
.rush-wrap {
  max-width: 600px;
  margin: 0 auto;
}
.title {
  font-size: clamp(1.4rem, 5vw, 2rem);
}
.stat {
  border-radius: 16px;
  padding: 12px;
  text-align: center;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--cf-border);
  .v {
    font-size: 1.6rem;
  }
}
.rules {
  padding-left: 18px;
  margin: 0;
  line-height: 1.6;
}
.hud {
  padding: 8px 10px 8px 14px;
  border-radius: 16px;
  gap: 4px;
}
.score {
  font-size: 2rem;
  min-width: 44px;
  text-align: center;
  color: #4fe3c1;
}
.flame {
  display: inline-flex;
  align-items: center;
  font-weight: 800;
  color: #ffb84d;
}
.timer {
  font-size: 1.4rem;
  padding: 4px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  font-variant-numeric: tabular-nums;
  &.low {
    color: #ff6b81;
    animation: pulse-soft 1s infinite;
  }
}
.board-box {
  border-radius: 20px;
  transition: box-shadow 0.2s;
  &.ok {
    box-shadow: 0 0 0 3px #4fe3c1, 0 0 40px -6px #4fe3c1;
  }
  &.bad {
    box-shadow: 0 0 0 3px #ff6b81, 0 0 40px -6px #ff6b81;
    animation: shake 0.35s;
  }
}
@keyframes shake {
  25% {
    transform: translateX(-6px);
  }
  50% {
    transform: translateX(5px);
  }
  75% {
    transform: translateX(-3px);
  }
}
.over {
  width: min(92vw, 380px);
  border-radius: 24px;
}
</style>

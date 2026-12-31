<template>
  <q-page class="daily-page q-pa-sm q-pa-md-md">
    <BattleLayout landscape land-back="/">
      <template #arena>
        <div class="arena-area">
          <FighterArena
            ref="arenaRef"
            :player-colors="profile.state.colors"
            :bot-colors="master.colors"
            arena-id="temple"
            :player-style="profile.state.style || 'mixed'"
            :bot-style="master.style"
            :player-look="profile.state.look"
            :bot-look="master.look"
            :fight="fightCfg"
          >
            <BattleHud
              :left="{ name: profile.state.nickname || auth.displayName, sub: $t('daily.you'), colors: profile.state.colors, fstyle: profile.state.style, look: profile.state.look, ...hud.player }"
              :right="{ name: $t('botNames.' + master.id), sub: $t('daily.master'), colors: master.colors, fstyle: master.style, look: master.look, ...hud.bot }"
              center="DAILY"
              :center-sub="$t('daily.mateIn', { n: pz.mate })"
            />
          </FighterArena>
        </div>
        <div id="daily-under-arena" />
        <!-- телефон (изправен): инфото е под дъската, за да е дъската близо до арената -->
        <Teleport defer :to="layoutMode === 'phone' ? '#daily-under-board' : '#daily-under-arena'">
        <div class="glass q-pa-md q-mt-md info" data-daily-info>
          <div class="row items-center no-wrap">
            <div class="cf-dialog__icon"><q-icon name="today" size="24px" /></div>
            <div class="q-ml-md col">
              <div class="section-title">{{ $t('daily.title') }}</div>
              <div class="text-muted">{{ $t('daily.rules', { n: pz.mate }) }}</div>
              <div v-if="streakNow" class="streak-chip q-mt-xs" data-streak><q-icon name="local_fire_department" /> {{ $t('daily.streakDays', { n: streakNow }) }}</div>
            </div>
          </div>
          <div class="reward q-mt-md row items-center no-wrap" :class="{ done: doneToday }">
            <q-icon :name="doneToday ? 'check_circle' : 'redeem'" size="22px" class="q-mr-sm" />
            <span v-if="$econ.on || doneToday">{{ doneToday ? $t('daily.claimed') : $t('daily.reward', { n: DAILY_REWARD.amount, coin: $coin(DAILY_REWARD.coin) }) }}</span>
          </div>
          <div v-if="state === 'solved'" class="row q-gutter-sm q-mt-md">
            <q-btn unelevated no-caps class="cf-btn btn-glow col" icon="sports_kabaddi" :label="$t('daily.toArena')" to="/" data-daily-arena-panel />
            <q-btn unelevated no-caps class="cf-btn cf-btn--ghost col" icon="school" :label="$t('school.short')" to="/school" />
          </div>
        </div>
        </Teleport>
      </template>

      <template #board>
        <div class="board-area">
          <div class="status-bar glass q-mb-sm row items-center no-wrap">
            <span class="turn-dot" :class="state" />
            <span class="text-weight-bold q-ml-sm ellipsis" data-daily-status>{{ statusText }}</span>
            <q-space />
            <TouchLockBtn kind="board" />
            <q-btn flat dense no-caps icon="lightbulb" :label="$q.screen.gt.sm ? $t('daily.hint') : ''" :disable="state !== 'play' || busy" class="q-mr-xs" @click="showHint" />
            <q-btn flat dense no-caps icon="restart_alt" :label="$q.screen.gt.sm ? $t('daily.restart') : ''" :disable="busy" data-daily-restart @click="restart" />
          </div>
          <ChessBoard
            :fen="fen"
            :orientation="pz.fen.includes(' b ') ? 'black' : 'white'"
            :turn="pz.fen.includes(' b ') ? 'black' : 'white'"
            :interactive="state === 'play' && !busy && game.turn() === me"
            :legal-moves="legalMoves"
            :last-move="lastMove"
            :check-square="checkSquare"
            :hint="hint"
            :theme="boardCfg.theme"
            :pieces="boardCfg.pieces"
            :speed="boardCfg.speed"
            :coords="boardCfg.coords"
            :mate="state === 'solved' ? { title: $t('board.mate'), sub: $t('daily.solved'), win: true } : null"
            @move="onMove"
          >
            <template #mate-actions>
              <q-btn unelevated no-caps class="cf-btn btn-glow" icon="sports_kabaddi" :label="$t('daily.toArena')" to="/" data-daily-arena />
              <q-btn unelevated no-caps class="cf-btn cf-btn--ghost" icon="school" :label="$t('school.short')" to="/school" />
            </template>
          </ChessBoard>
          <div id="daily-under-board" data-fit-ignore />
        </div>
      </template>
    </BattleLayout>
  </q-page>
</template>

<script setup>
/** Ежедневно предизвикателство: "мат в N", всеки ход е удар */
import { coinSym } from '@/utils/money'
import { economyOn } from '@/utils/moneyMode'
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useQuasar } from 'quasar'
import { Chess } from 'chess.js'
import BattleLayout from '@/components/BattleLayout.vue'
import { useBattleMode } from '@/utils/battleMode'
import FighterArena from '@/components/FighterArena.vue'
import BattleHud from '@/components/BattleHud.vue'
import ChessBoard from '@/components/ChessBoard.vue'
import TouchLockBtn from '@/components/TouchLockBtn.vue'
import { useProfileStore, DEFAULT_FIGHT } from '@/stores/profile'
import { useWalletStore } from '@/stores/wallet'
import { useAuthStore } from '@/stores/auth'
import { getBot } from '@/engine/bots'
import { resolveExchange, freshFighterState } from '@/engine/combat'
import { quickAnalysis } from '@/engine/quickAnalysis'
import { dailyPuzzle, todayKey, DAILY_REWARD, nextStreak, STREAK_BONUS, liveStreak } from '@/engine/puzzles'
import { BOARD_THEMES } from '@/utils/themes'
import { sfx } from '@/fighter/sfx'
import { t } from '@/i18n'

defineOptions({ name: 'DailyPage' })
const $q = useQuasar()
const layoutMode = useBattleMode($q, true)
const profile = useProfileStore()
const wallet = useWalletStore()
const auth = useAuthStore()
const master = getBot('sensei')
const pz = dailyPuzzle()
const me = pz.fen.split(' ')[1]
const fightCfg = computed(() => ({ ...DEFAULT_FIGHT, ...(profile.state.fight || {}) }))
const boardCfg = computed(() => profile.state.board || {})
const doneToday = computed(() => profile.state.dailyDone === todayKey())
// текущата поредица (жива, ако последно е решено днес или вчера)
const streakNow = computed(() => liveStreak(profile.state.dailyStreak))

let game = new Chess(pz.fen)
const fen = ref(pz.fen)
const lastMove = ref(null)
const hint = ref(null)
const step = ref(0)
const state = ref('play') // play | wrong | solved
const busy = ref(false)
const phase = ref('') // strike – твоят удар | defend – противникът се защитава
const arenaRef = ref(null)
const hud = reactive({ player: freshFighterState(), bot: freshFighterState() })
let alive = true

const checkSquare = computed(() => {
  void fen.value
  if (!game.inCheck()) return null
  const b = game.board()
  for (const row of b) for (const p of row) if (p && p.type === 'k' && p.color === game.turn()) return p.square
  return null
})
const statusText = computed(() =>
  state.value === 'solved' ? t('daily.solved') : state.value === 'wrong' ? t('daily.wrong') : busy.value ? (phase.value === 'defend' ? t('daily.wait') : t('daily.strike')) : t('daily.yourMove', { n: pz.mate - step.value }),
)
const legalMoves = (from) => game.moves({ square: from, verbose: true }).map((m) => ({ to: m.to, promotion: m.promotion }))
const A = () => arenaRef.value?.arena
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function fight(side, analysis) {
  const other = side === 'player' ? 'bot' : 'player'
  const { plan, atk, def } = resolveExchange(analysis, hud[side], hud[other], 'classic')
  plan.actionName = plan.actionName || ''
  if (!A()) {
    Object.assign(hud[side], atk)
    Object.assign(hud[other], def)
    return plan
  }
  await A().exchange(plan, side, {
    onImpact: ({ last }) => {
      if (!last) return
      Object.assign(hud[side], atk)
      Object.assign(hud[other], def)
    },
  })
  Object.assign(hud[side], atk)
  Object.assign(hud[other], def)
  return plan
}

async function onMove({ from, to, promotion }) {
  if (state.value !== 'play' || busy.value) return
  let mv
  try {
    mv = game.move({ from, to, promotion })
  } catch {
    fen.value = game.fen()
    return
  }
  sfx.unlock()
  busy.value = true
  hint.value = null
  fen.value = game.fen()
  lastMove.value = { from: mv.from, to: mv.to }
  const uci = mv.from + mv.to + (mv.promotion || '')
  const mated = game.isCheckmate()
  const ok = mated || (step.value === 0 && pz.first.includes(uci)) || (step.value === 1 && pz.second?.includes(uci))
  if (!ok) {
    // грешен ход: бойецът ти се спъва и получава удар
    sfx.block()
    state.value = 'wrong'
    await fight('player', quickAnalysis(mv, 'blunder'))
    arenaRef.value?.shout(t('daily.wrongShout'), { color: '#ff6b81', duration: 1000 })
    await sleep(900)
    if (alive) restart()
    return
  }
  step.value++
  phase.value = 'strike'
  sfx[mv.captured ? 'capture' : 'move']?.()
  await fight('player', quickAnalysis(mv, mated && pz.mate > 1 ? 'brilliant' : 'best'))
  if (!alive) return
  if (mated) return solved()
  // защитата на противника (главният вариант на Stockfish)
  const reply = pz.replies?.[uci]
  phase.value = 'defend'
  await sleep(300)
  const r = game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] })
  fen.value = game.fen()
  lastMove.value = { from: r.from, to: r.to }
  sfx.move?.()
  await fight('bot', quickAnalysis(r, 'forced'))
  busy.value = false
}

async function solved() {
  state.value = 'solved'
  busy.value = false
  arenaRef.value?.shout('K.O.', { color: '#4fe3c1', sub: t('daily.solved'), duration: 1800 })
  sfx.ko?.()
  if (!doneToday.value) {
    profile.state.dailyDone = todayKey()
    wallet.grant(DAILY_REWARD.coin, DAILY_REWARD.amount, 'tx.daily')
    // поредни дни: на всеки 7-и – бонус
    const st = nextStreak(profile.state.dailyStreak)
    profile.state.dailyStreak = st
    if (st.n >= 7) profile.grantAchievement('streak7')
    if (st.n % STREAK_BONUS.every === 0) {
      wallet.grant(STREAK_BONUS.coin, STREAK_BONUS.amount, 'tx.streak')
      $q.notify({ icon: 'local_fire_department', color: 'warning', textColor: 'dark', message: economyOn() ? t('daily.streakBonus', { n: st.n, amount: STREAK_BONUS.amount, coin: coinSym(STREAK_BONUS.coin) }) : t('daily.streakDays', { n: st.n }) })
    }
    const got = profile.grantAchievement('daily')
    sfx.coin()
    $q.notify({ type: 'positive', icon: 'redeem', message: (economyOn() ? t('daily.rewardGot', { n: DAILY_REWARD.amount, coin: coinSym(DAILY_REWARD.coin) }) : t('daily.solvedOff')) + (got ? ' · ' + t('ach.daily.name') : '') })
  }
  await A()?.finale('player')
}

function restart() {
  game = new Chess(pz.fen)
  fen.value = pz.fen
  lastMove.value = null
  hint.value = null
  step.value = 0
  state.value = 'play'
  busy.value = false
  Object.assign(hud.player, freshFighterState())
  Object.assign(hud.bot, freshFighterState())
  A()?.resetPositions?.()
}

function showHint() {
  const u = step.value === 0 ? pz.first[0] : pz.second?.[0]
  if (u) hint.value = { from: u.slice(0, 2), to: u.slice(2, 4) }
}

onMounted(async () => {
  await nextTick()
  for (let i = 0; i < 50 && !A(); i++) await sleep(30)
  const a = A()
  if (!a) return
  a.setFighters({ player: profile.state.colors, bot: master.colors })
  const th = BOARD_THEMES[boardCfg.value.theme]
  if (th) a.setFloorColors(th.light, th.dark)
  a.resetPositions()
})
onBeforeUnmount(() => (alive = false))
</script>

<style scoped lang="scss">
.streak-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  font-weight: 800;
  font-size: 0.8rem;
  color: #ffb84d;
  background: rgba(255, 140, 60, 0.12);
  border: 1px solid rgba(255, 140, 60, 0.3);
}
:global(.battle-split.land #daily-under-arena) {
  flex: 0 1 auto;
  max-height: 46%;
  overflow: auto;
  border-radius: 16px;
}
:global(.battle-split.land #daily-under-arena .info) {
  margin-top: 0 !important;
}
.arena-area {
  aspect-ratio: 16 / 9;
  min-height: 240px;
}
.status-bar {
  padding: 8px 12px;
  border-radius: 16px;
}
.turn-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #4fe3c1;
  box-shadow: 0 0 10px #4fe3c1;
  &.wrong {
    background: #ff6b81;
    box-shadow: 0 0 10px #ff6b81;
  }
  &.solved {
    background: #ffd36e;
    box-shadow: 0 0 10px #ffd36e;
  }
}
.reward {
  padding: 10px 14px;
  border-radius: 14px;
  font-weight: 700;
  background: rgba(255, 211, 110, 0.08);
  border: 1px solid rgba(255, 211, 110, 0.3);
  color: #ffe6a8;
  &.done {
    background: rgba(79, 227, 193, 0.08);
    border-color: rgba(79, 227, 193, 0.35);
    color: #a6f5e0;
  }
}
</style>

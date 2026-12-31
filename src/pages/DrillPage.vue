<template>
  <q-page class="drill-page q-pa-sm q-pa-md-md">
    <BattleLayout landscape land-back="/school">
      <template #arena>
        <div class="arena-area">
          <FighterArena
            ref="arenaRef"
            :player-colors="profile.state.colors"
            :bot-colors="coach.colors"
            arena-id="temple"
            :player-style="profile.state.style || 'mixed'"
            :bot-style="coach.style"
            :player-look="profile.state.look"
            :bot-look="coach.look"
            :fight="fightCfg"
          >
            <BattleHud
              :left="{ name: profile.state.nickname || auth.displayName, sub: $t('daily.you'), colors: profile.state.colors, fstyle: profile.state.style, look: profile.state.look, ...hud.player }"
              :right="{ name: $t('botNames.' + coach.id), sub: $t('school.coach'), colors: coach.colors, fstyle: coach.style, look: coach.look, ...hud.bot }"
              center="SCHOOL"
              :center-sub="combo.name"
            />
          </FighterArena>
        </div>

        <div id="drill-under-arena" />
        <!-- урокът: под арената (компютър) или под дъската (телефон – дъската остава близо до арената) -->
        <Teleport defer :to="$q.screen.lt.md && !landMode ? '#drill-under-board' : '#drill-under-arena'">
        <div class="glass q-pa-md q-mt-md lesson" data-drill-info>
          <div class="row items-center no-wrap">
            <div class="cf-dialog__icon" :style="{ '--dlg-accent': combo.color }"><q-icon :name="combo.icon" size="24px" /></div>
            <div class="q-ml-md col min-w-0">
              <div class="text-caption text-muted">{{ $t('school.lesson', { n: drillNo }) }} · {{ $t('drill.' + drill.id + '.motif') }}</div>
              <div class="section-title ellipsis">{{ $t('drill.' + drill.id + '.title') }}</div>
            </div>
            <q-btn flat round dense icon="list" to="/school"><q-tooltip>{{ $t('school.all') }}</q-tooltip></q-btn>
          </div>

          <div class="idea q-mt-md">
            <div class="text-caption text-weight-bold text-secondary q-mb-xs">{{ $t('school.idea') }}</div>
            {{ $t('drill.' + drill.id + '.idea') }}
          </div>

          <!-- верига от удари: свети с напредъка -->
          <div class="chain q-mt-md row items-center no-wrap" data-chain>
            <template v-for="(act, i) in combo.chain" :key="i">
              <div class="link" :class="{ lit: i < lit }" :style="{ '--lc': combo.color }">{{ ACTIONS[act].name }}</div>
              <q-icon v-if="i < combo.chain.length - 1" name="chevron_right" class="text-muted" />
            </template>
          </div>

          <transition name="fade" mode="out-in">
            <div :key="coachKey" class="coach q-mt-md row no-wrap" :class="coachMsg.kind" data-coach>
              <q-icon :name="coachIcon" size="20px" class="q-mr-sm q-mt-xs" />
              <div>{{ coachMsg.text }}</div>
            </div>
          </transition>

          <div v-if="state === 'done'" class="result q-mt-md" data-drill-result>
            <div class="row items-center no-wrap">
              <StarRow :n="stars" size="22px" />
              <div class="q-ml-sm text-weight-bold">{{ $t('school.doneTitle') }}</div>
            </div>
            <div class="text-caption text-muted q-mt-xs">{{ $t('school.doneText', { name: combo.name }) }} · {{ $t('school.mistakes', { n: mistakes }) }} · {{ $t('school.hints', { n: hints }) }}</div>
            <div class="row q-gutter-sm q-mt-sm">
              <q-btn unelevated no-caps class="cf-btn cf-btn--ghost col-auto" icon="replay" :label="$t('school.again')" @click="restart" />
              <q-btn unelevated no-caps class="cf-btn cf-btn--ghost col-auto" icon="slow_motion_video" :label="$t('school.replay')" data-drill-replay @click="replay" />
              <q-btn v-if="nextDrill" unelevated no-caps class="cf-btn btn-glow col-auto" icon="arrow_forward" :label="$t('school.next')" :to="'/school/' + nextDrill.id" data-drill-next />
              <q-btn unelevated no-caps class="cf-btn col-auto" :class="nextDrill ? 'cf-btn--ghost' : 'btn-glow'" icon="sports_kabaddi" :label="$t('school.toArena')" to="/" />
            </div>
          </div>
          <div v-else class="reward q-mt-md row items-center no-wrap" :class="{ done: learned }">
            <q-icon :name="learned ? 'check_circle' : 'redeem'" size="20px" class="q-mr-sm" />
            <span class="col">{{ learned ? $t('school.learned') + ' · ' + combo.name : !$econ.on ? $t('school.learnCombo', { name: combo.name }) : $t('school.reward', { n: DRILL_REWARD.amount, coin: $coin(DRILL_REWARD.coin) }) }}</span>
            <q-btn v-if="learned && state === 'play' && idx === 0 && !busy" flat dense no-caps icon="slow_motion_video" :label="$t('school.replay')" data-drill-replay-start @click="replay" />
          </div>
        </div>
        </Teleport>
      </template>

      <template #board>
        <div class="board-area">
          <div class="status-bar glass q-mb-sm row items-center no-wrap">
            <span class="turn-dot" :class="state" />
            <q-icon v-if="state === 'replay'" name="slow_motion_video" size="18px" class="q-ml-sm text-accent" />
            <span class="text-weight-bold q-ml-sm ellipsis" data-drill-status>{{ statusText }}</span>
            <q-space />
            <TouchLockBtn kind="board" />
            <q-btn v-if="state !== 'replay'" flat dense no-caps icon="lightbulb" :label="$q.screen.gt.sm ? $t('school.hint') : ''" :disable="state !== 'play' || busy" class="q-mr-xs" data-drill-hint @click="showHint" />
            <q-btn v-if="state === 'replay'" flat dense no-caps icon="stop" :label="$q.screen.gt.sm ? $t('school.stop') : ''" data-drill-stop @click="stopReplay" />
            <q-btn v-else flat dense no-caps icon="restart_alt" :label="$q.screen.gt.sm ? $t('school.restart') : ''" :disable="busy" @click="restart" />
          </div>
          <ChessBoard
            :fen="fen"
            :orientation="me === 'b' ? 'black' : 'white'"
            :turn="me === 'b' ? 'black' : 'white'"
            :interactive="state === 'play' && !busy && game.turn() === me"
            :legal-moves="legalMoves"
            :last-move="lastMove"
            :check-square="checkSquare"
            :hint="hint"
            :theme="boardCfg.theme"
            :pieces="boardCfg.pieces"
            :speed="boardCfg.speed"
            :coords="boardCfg.coords"
            :mate="state === 'done' ? { title: $t('school.done'), sub: combo.name, win: true, icon: combo.icon } : null"
            @move="onMove"
          >
            <template #mate-actions>
              <q-btn unelevated no-caps class="cf-btn cf-btn--ghost" icon="replay" :label="$t('school.again')" @click="restart" />
              <q-btn unelevated no-caps class="cf-btn cf-btn--ghost" icon="slow_motion_video" :label="$t('school.replay')" data-drill-replay-board @click="replay" />
              <q-btn v-if="nextDrill" unelevated no-caps class="cf-btn btn-glow" icon="arrow_forward" :label="$t('school.next')" :to="'/school/' + nextDrill.id" />
              <q-btn unelevated no-caps class="cf-btn" :class="nextDrill ? 'cf-btn--ghost' : 'btn-glow'" icon="sports_kabaddi" :label="$t('school.toArena')" to="/" data-drill-arena />
            </template>
          </ChessBoard>
          <div id="drill-under-board" data-fit-ignore />
        </div>
      </template>
    </BattleLayout>
  </q-page>
</template>

<script setup>
/**
 * Урок от Школата на комбинациите: поредица от ходове -> поредица от удари -> КОМБО.
 * Грешният ход не връща урока в началото – треньорът обяснява и ходът се връща.
 */
import { coinSym } from '@/utils/money'
import { economyOn } from '@/utils/moneyMode'
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { Chess } from 'chess.js'
import BattleLayout from '@/components/BattleLayout.vue'
import { useBattleMode } from '@/utils/battleMode'
import FighterArena from '@/components/FighterArena.vue'
import BattleHud from '@/components/BattleHud.vue'
import ChessBoard from '@/components/ChessBoard.vue'
import TouchLockBtn from '@/components/TouchLockBtn.vue'
import StarRow from '@/components/StarRow.vue'
import { useProfileStore, DEFAULT_FIGHT } from '@/stores/profile'
import { useWalletStore } from '@/stores/wallet'
import { useAuthStore } from '@/stores/auth'
import { getBot } from '@/engine/bots'
import { resolveExchange, freshFighterState, ACTIONS } from '@/engine/combat'
import { playComboChain } from '@/fighter/comboFx'
import { quickAnalysis } from '@/engine/quickAnalysis'
import { DRILLS, getDrill, comboOfDrill, moveFeatures, DRILL_REWARD, drillStars } from '@/engine/combos'
import { BOTS } from '@/engine/bots'
import { BOARD_THEMES } from '@/utils/themes'
import { sfx } from '@/fighter/sfx'
import { t } from '@/i18n'

defineOptions({ name: 'DrillPage' })
const $q = useQuasar()
// легнал телефон: урокът е под арената (дъската е отляво на цялата височина)
const layoutMode = useBattleMode($q, true)
const landMode = computed(() => layoutMode.value === 'land')
const route = useRoute()
const router = useRouter()
const profile = useProfileStore()
const wallet = useWalletStore()
const auth = useAuthStore()
const coach = getBot('sensei')
const fightCfg = computed(() => ({ ...DEFAULT_FIGHT, ...(profile.state.fight || {}) }))
const boardCfg = computed(() => profile.state.board || {})

const drill = ref(getDrill(route.params.id) || DRILLS[0])
const combo = computed(() => comboOfDrill(drill.value))
const drillIdx = computed(() => DRILLS.findIndex((d) => d.id === drill.value.id))
const drillNo = computed(() => drillIdx.value + 1)
const nextDrill = computed(() => DRILLS[drillIdx.value + 1] || null)
const learned = computed(() => profile.isDrillDone(drill.value.id))
const me = computed(() => drill.value.fen.split(' ')[1])

let game = new Chess(drill.value.fen)
const fen = ref(drill.value.fen)
const lastMove = ref(null)
const hint = ref(null)
const idx = ref(0) // текуща стъпка
const state = ref('play') // play | done
const busy = ref(false)
const phase = ref('')
const mistakes = ref(0)
const hints = ref(0)
const stars = ref(0)
const coachMsg = ref({ kind: 'task', text: '' })
const coachKey = ref(0)
const arenaRef = ref(null)
const hud = reactive({ player: freshFighterState(), bot: freshFighterState() })
let alive = true
let run = 0 // номер на опита (рестартът спира старата анимация на комбото)
let played = [] // приетите ходове (за отговорите, зависещи от хода)

const total = computed(() => drill.value.steps.length)
const lit = computed(() => (state.value === 'done' || (state.value === 'replay' && idx.value >= total.value) ? combo.value.chain.length : Math.floor((idx.value / total.value) * combo.value.chain.length)))
const taskText = (i) => t(`drill.${drill.value.id}.s${i + 1}`)
const coachIcon = computed(() => ({ good: 'check_circle', wrong: 'error_outline', also: 'info', done: 'emoji_events' })[coachMsg.value.kind] || 'sports')
const checkSquare = computed(() => {
  void fen.value
  if (!game.inCheck()) return null
  for (const row of game.board()) for (const p of row) if (p && p.type === 'k' && p.color === game.turn()) return p.square
  return null
})
const statusText = computed(() =>
  state.value === 'replay'
    ? t('school.replayOf', { n: Math.max(1, idx.value), total: total.value })
    : state.value === 'done'
    ? t('school.doneTitle')
    : busy.value
      ? phase.value === 'defend'
        ? t('school.wait')
        : t('school.strike')
      : t('school.step', { n: idx.value + 1, total: total.value }) + ' · ' + taskText(idx.value),
)
const legalMoves = (from) => game.moves({ square: from, verbose: true }).map((m) => ({ to: m.to, promotion: m.promotion }))
const A = () => arenaRef.value?.arena
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
function say(kind, text) {
  coachMsg.value = { kind, text }
  coachKey.value++
}

async function fight(side, analysis) {
  const other = side === 'player' ? 'bot' : 'player'
  const { plan, atk, def } = resolveExchange(analysis, hud[side], hud[other], 'classic')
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

function takeBack() {
  game.undo()
  fen.value = game.fen()
  const h = game.history({ verbose: true })
  const lm = h[h.length - 1]
  lastMove.value = lm ? { from: lm.from, to: lm.to } : null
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
  const my = run // ако урокът се смени/рестартира по време на анимацията – спираме
  busy.value = true
  hint.value = null
  fen.value = game.fen()
  lastMove.value = { from: mv.from, to: mv.to }
  const uci = mv.from + mv.to + (mv.promotion || '')
  const st = drill.value.steps[idx.value]
  const AR = arenaRef.value

  if (!st.ok.includes(uci)) {
    const also = (st.also || []).includes(uci)
    if (also) {
      // добър ход, но не е целта на урока – без наказание
      say('also', t('school.also') + (t(`drill.${drill.value.id}.also`) || '') + ' ' + taskText(idx.value))
      AR?.shout(t('school.alsoShout'), { color: '#7ab8ff', duration: 900 })
      sfx.ui?.()
      await sleep(700)
    } else {
      mistakes.value++
      say('wrong', t('school.wrong') + taskText(idx.value))
      AR?.shout(t('school.wrongShout'), { color: '#ff6b81', duration: 900 })
      sfx.block()
      await fight('player', quickAnalysis(mv, 'mistake'))
    }
    if (!alive || my !== run) return
    takeBack()
    busy.value = false
    return
  }

  // верен ход: удар
  played.push(uci)
  const feats = moveFeatures(game, mv)
  phase.value = 'strike'
  sfx[mv.captured ? 'capture' : 'move']?.()
  idx.value++
  const isLast = idx.value >= total.value
  say(isLast ? 'done' : 'good', t('school.good') + t(`drill.${drill.value.id}.w${idx.value}`) + (isLast ? '' : ' → ' + taskText(idx.value)))
  await fight('player', quickAnalysis(mv, 'best', { isFork: feats.fork }))
  if (!alive || my !== run) return
  if (isLast) return complete()

  // отговорът на противника
  const reply = typeof st.reply === 'string' ? st.reply : st.reply?.[uci]
  phase.value = 'defend'
  await sleep(250)
  if (my !== run) return
  if (reply) {
    const r = game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] })
    fen.value = game.fen()
    lastMove.value = { from: r.from, to: r.to }
    sfx.move?.()
    await fight('bot', quickAnalysis(r, 'forced'))
  }
  busy.value = false
}

/** КОМБО: веригата от удари + запис + награда */
async function complete() {
  state.value = 'done'
  busy.value = false
  const c = combo.value
  stars.value = drillStars(mistakes.value, hints.value)
  // скрити противници, които се отключват от Школата (за съобщение, ако току-що са се появили)
  const hiddenBefore = BOTS.filter((b) => b.unlock && !profile.isUnlocked(b.id)).map((b) => b.id)
  const { first } = profile.saveDrill(drill.value.id, stars.value, { line: [...played], mistakes: mistakes.value, hints: hints.value })
  if (first) {
    wallet.grant(DRILL_REWARD.coin, DRILL_REWARD.amount, 'tx.drill')
    const got = [profile.grantAchievement('combo') && t('ach.combo.name'), DRILLS.every((d) => profile.isDrillDone(d.id)) && profile.grantAchievement('sensei') && t('ach.sensei.name')].filter(Boolean)
    sfx.coin()
    $q.notify({ type: 'positive', icon: c.icon, message: (economyOn() ? t('school.rewardGot', { name: c.name, n: DRILL_REWARD.amount, coin: coinSym(DRILL_REWARD.coin) }) : t('school.comboGot', { name: c.name })) + (got.length ? ' · ' + got.join(' · ') : '') })
    for (const id of hiddenBefore)
      if (profile.isUnlocked(id))
        $q.notify({ icon: 'help', color: 'deep-purple-9', timeout: 7000, message: t('school.secretUnlocked', { name: t('botNames.' + id) }), actions: [{ label: t('school.toArena'), color: 'white', handler: () => router.push('/') }] })
  }
  const my = run
  await playComboChain(A(), arenaRef.value, c, 'player', c.bonus, {
    shout: t('school.done'),
    isAlive: () => alive && my === run,
    onHit: (d) => (hud.bot.hp = Math.max(1, hud.bot.hp - d)),
  })
}

function restart() {
  run++
  game = new Chess(drill.value.fen)
  fen.value = drill.value.fen
  lastMove.value = null
  hint.value = null
  idx.value = 0
  state.value = 'play'
  busy.value = false
  mistakes.value = 0
  hints.value = 0
  played = []
  say('task', t('school.task', { t: taskText(0) }))
  Object.assign(hud.player, freshFighterState())
  Object.assign(hud.bot, freshFighterState())
  A()?.resetPositions?.()
}

/**
 * ПОВТОРЕНИЕ на урока: изиграните ходове (или основният вариант), ударите,
 * обясненията на треньора и накрая цялото комбо – без да се записва нищо.
 */
async function replay() {
  restart()
  const my = run
  const alive2 = () => alive && my === run
  const d = drill.value
  const saved = profile.state.combos?.[d.id]
  const line = saved?.line?.length === d.steps.length ? saved.line : d.steps.map((st) => st.ok[0])
  state.value = 'replay'
  busy.value = true
  say('task', t('school.replayStart'))
  arenaRef.value?.shout('REPLAY', { color: '#8b7cff', sub: t('drill.' + d.id + '.title'), duration: 1100 })
  await sleep(1100)
  for (let i = 0; i < line.length; i++) {
    if (!alive2()) return
    const uci = line[i]
    const mv = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
    fen.value = game.fen()
    lastMove.value = { from: mv.from, to: mv.to }
    idx.value = i + 1
    phase.value = 'strike'
    sfx[mv.captured ? 'capture' : 'move']?.()
    say(i === line.length - 1 ? 'done' : 'good', `${i + 1}. ${mv.san} – ` + t(`drill.${d.id}.w${i + 1}`))
    const feats = moveFeatures(game, mv)
    await fight('player', quickAnalysis(mv, 'best', { isFork: feats.fork }))
    if (!alive2()) return
    const st = d.steps[i]
    const reply = typeof st.reply === 'string' ? st.reply : st.reply?.[uci]
    if (reply) {
      phase.value = 'defend'
      await sleep(350)
      if (!alive2()) return
      const r = game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] })
      fen.value = game.fen()
      lastMove.value = { from: r.from, to: r.to }
      sfx.move?.()
      await fight('bot', quickAnalysis(r, 'forced'))
    }
    await sleep(500)
  }
  if (!alive2()) return
  const c = combo.value
  await playComboChain(A(), arenaRef.value, c, 'player', c.bonus, {
    shout: t('school.done'),
    isAlive: alive2,
    onHit: (dm) => (hud.bot.hp = Math.max(1, hud.bot.hp - dm)),
  })
  if (!alive2()) return
  // резултатът от записаното минаване
  stars.value = saved?.stars || 1
  mistakes.value = saved?.mistakes ?? 0
  hints.value = saved?.hints ?? 0
  busy.value = false
  state.value = 'done'
}

/** Спира повторението и връща урока в началото */
function stopReplay() {
  restart()
}

function showHint() {
  const u = drill.value.steps[idx.value]?.ok[0]
  if (!u) return
  hints.value++
  hint.value = { from: u.slice(0, 2), to: u.slice(2, 4) }
}

// следващ урок – същата страница с друг :id
watch(
  () => route.params.id,
  (id) => {
    if (!id || route.name !== 'drill') return
    const d = getDrill(id)
    if (!d) return router.replace('/school')
    drill.value = d
    restart()
    if (route.query.replay && profile.isDrillDone(d.id)) replay()
  },
)

onMounted(async () => {
  if (!getDrill(route.params.id)) return router.replace('/school')
  say('task', t('school.task', { t: taskText(0) }))
  await nextTick()
  for (let i = 0; i < 50 && !A(); i++) await sleep(30)
  const a = A()
  if (!a) return
  a.setFighters({ player: profile.state.colors, bot: coach.colors })
  const th = BOARD_THEMES[boardCfg.value.theme]
  if (th) a.setFloorColors(th.light, th.dark)
  a.resetPositions()
  // /school/<id>?replay=1 – направо повторението (от картата в Школата)
  if (route.query.replay && learned.value) {
    await sleep(400)
    replay()
  }
})
onBeforeUnmount(() => (alive = false))
</script>

<style scoped lang="scss">
.arena-area {
  aspect-ratio: 16 / 9;
  min-height: 240px;
}
/* легнал телефон: урокът под арената се превърта, арената взима останалото */
:global(.battle-split.land #drill-under-arena) {
  flex: 0 1 auto;
  max-height: 46%;
  overflow: auto;
  border-radius: 16px;
}
:global(.battle-split.land #drill-under-arena .lesson) {
  margin-top: 0 !important;
  padding: 10px 12px !important;
}
.min-w-0 {
  min-width: 0;
}
.status-bar {
  height: 48px;
  padding: 0 6px 0 14px;
  border-radius: 16px;
  overflow: hidden;
}
.turn-dot {
  flex-shrink: 0;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #4fe3c1;
  box-shadow: 0 0 10px #4fe3c1;
  &.done {
    background: #ffd36e;
    box-shadow: 0 0 10px #ffd36e;
  }
  &.replay {
    background: #8b7cff;
    box-shadow: 0 0 10px #8b7cff;
  }
}
.idea {
  padding: 12px 14px;
  border-radius: 14px;
  line-height: 1.5;
  background: rgba(255, 255, 255, 0.04);
}
.chain {
  gap: 4px;
  overflow-x: auto;
  .link {
    flex-shrink: 0;
    padding: 5px 10px;
    border-radius: 99px;
    font-size: 0.75rem;
    font-weight: 800;
    white-space: nowrap;
    color: var(--cf-muted);
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.08);
    transition:
      background 0.3s,
      color 0.3s,
      box-shadow 0.3s;
    &.lit {
      color: #10112a;
      background: var(--lc);
      border-color: transparent;
      box-shadow: 0 0 16px -4px var(--lc);
    }
  }
}
.coach {
  min-height: 52px;
  padding: 10px 14px;
  border-radius: 14px;
  line-height: 1.45;
  background: rgba(139, 124, 255, 0.08);
  border: 1px solid rgba(139, 124, 255, 0.25);
  &.good,
  &.done {
    background: rgba(79, 227, 193, 0.08);
    border-color: rgba(79, 227, 193, 0.35);
  }
  &.wrong {
    background: rgba(255, 107, 129, 0.08);
    border-color: rgba(255, 107, 129, 0.35);
  }
  &.also {
    background: rgba(122, 184, 255, 0.08);
    border-color: rgba(122, 184, 255, 0.35);
  }
}
.result {
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255, 211, 110, 0.07);
  border: 1px solid rgba(255, 211, 110, 0.3);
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

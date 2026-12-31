<template>
  <q-page class="replay-page q-pa-sm q-pa-md-md">
    <div v-if="!rep" class="flex flex-center column q-pa-xl text-muted">
      <q-icon name="videocam_off" size="48px" class="q-mb-md" />
      <div>{{ $t('replay.notFound') }}</div>
      <q-btn class="soft-btn q-mt-md" outline no-caps to="/history" :label="$t('nav.history')" />
    </div>

    <BattleLayout v-else :fit="false">
      <template #arena="{ mobile }">
        <div class="arena-area">
          <FighterArena
            ref="arenaRef"
            :player-colors="rep.playerColors"
            :bot-colors="rep.botColors"
            :arena-id="rep.arenaId || 'temple'"
            :player-style="rep.playerStyle"
            :bot-style="rep.botStyle"
            :player-look="rep.playerLook || {}"
            :bot-look="botLook"
            :fight="fightCfg"
          >
            <BattleHud
              :left="{ name: rep.playerName, sub: sideLabel(rep.playerColor), colors: rep.playerColors, fstyle: rep.playerStyle, look: rep.playerLook, ...hud.player }"
              :right="{ name: botName, sub: sideLabel(rep.playerColor === 'w' ? 'b' : 'w'), colors: rep.botColors, fstyle: rep.botStyle, look: botLook, ...hud.bot }"
              center="REPLAY"
              :center-sub="$t('battle.move', { n: Math.floor(idx / 2) + 1 })"
              :mode="modeChip"
            />
          </FighterArena>
        </div>
        <div v-if="!mobile" class="info-area">
          <div class="feed-card glass q-pa-sm">
            <MoveFeed :log="rep.log" :player-name="rep.playerName" :bot-name="botName" :active="idx - 1" @select="jumpTo($event + 1)" :show-quality="fightCfg.quality" :opening="opening" />
          </div>
        </div>
      </template>

      <template #board="{ mobile }">
        <div class="board-area">
          <div class="controls glass q-mb-sm">
            <div class="row items-center no-wrap q-gutter-x-xs">
              <q-btn flat round dense icon="first_page" :disable="busy" @click="jumpTo(0)" />
              <q-btn flat round dense icon="skip_previous" :disable="busy || idx === 0" @click="jumpTo(idx - 1)" />
              <q-btn round unelevated class="play-btn" :icon="playing ? 'pause' : 'play_arrow'" @click="togglePlay" />
              <q-btn flat round dense icon="skip_next" :disable="busy || idx >= total" @click="stepOnce" />
              <q-btn flat round dense icon="last_page" :disable="busy" @click="jumpTo(total)" />
              <q-space />
              <q-btn-toggle v-model="speed" dense no-caps unelevated rounded toggle-color="primary" class="speed" :options="[1, 2, 3].map((v) => ({ value: v, label: v + '×' }))" />
              <q-btn flat round dense icon="download" data-replay-pgn @click="downloadPgn"><q-tooltip>{{ $t('history.pgn') }}</q-tooltip></q-btn>
              <q-btn flat round dense icon="history" to="/history"><q-tooltip>{{ $t('nav.history') }}</q-tooltip></q-btn>
              <q-btn flat round dense :icon="fsMode ? 'fullscreen_exit' : 'fullscreen'" data-replay-fs @click="toggleFullscreen('battle')"><q-tooltip>{{ fsMode ? $t('fs.exit') : $t('fs.battle') }}</q-tooltip></q-btn>
            </div>
            <q-slider
              class="q-mt-xs"
              :model-value="idx"
              :min="0"
              :max="total"
              :step="1"
              color="secondary"
              :disable="busy"
              label
              :label-value="`${idx} / ${total}`"
              @change="jumpTo"
            />
            <div class="row items-center text-caption text-muted">
              <span>{{ $t('replay.vs', { name: botName }) }} · {{ fmtDate(rep.date) }}</span>
              <q-space />
              <span class="res" :class="rep.result.result">{{ $t('profile.res.' + rep.result.result) }} · {{ $t('reasonShort.' + rep.result.reason) }}</span>
            </div>
            <!-- разбор: шанс за победа след всеки ход + най-лошият ход -->
            <div v-if="hasEval" class="analysis q-mt-sm">
              <div class="row items-center q-mb-xs">
                <span class="text-caption text-weight-bold">{{ $t('replay.analysis') }}</span>
                <q-space />
                <span class="text-caption text-muted q-mr-sm">{{ $t('replay.accuracy', { n: accuracy }) }}</span>
                <q-btn v-if="worst >= 0" dense flat no-caps size="sm" icon="report" color="negative" :label="$t('replay.worst')" :disable="busy" data-worst @click="jumpTo(worst)" />
              </div>
              <EvalGraph :log="rep.log" :player-color="rep.playerColor" :active="idx - 1" @select="jumpTo($event + 1)" />
            </div>
            <!-- ключови моменти: грешките ти и по-добрият ход (стрелка върху дъската) -->
            <div v-if="moments.length" class="moments q-mt-sm" data-moments>
              <div class="text-caption text-weight-bold q-mb-xs">{{ $t('replay.moments', { n: moments.length }) }}</div>
              <div class="row q-gutter-xs">
                <q-btn
                  v-for="m in moments"
                  :key="m.i"
                  dense
                  unelevated
                  no-caps
                  size="sm"
                  class="moment"
                  :class="[m.quality, { on: idx === m.i }]"
                  :data-moment="m.i"
                  @click="jumpTo(m.i)"
                >
                  {{ m.no }}. {{ m.san }}{{ QUALITY[m.quality]?.short }} → {{ m.best }}
                </q-btn>
              </div>
            </div>
            <div v-if="moment" class="better q-mt-sm row items-center no-wrap" data-better>
              <q-icon name="lightbulb" size="20px" class="q-mr-sm text-warning" />
              <div class="col">
                {{ $t('replay.betterA') }} <b class="text-negative">{{ moment.san }}</b> · {{ $t('replay.betterB') }}
                <b class="text-positive">{{ moment.best }}</b>
              </div>
            </div>
          </div>
          <ChessBoard
            :fen="fens[idx]"
            :orientation="rep.playerColor === 'b' ? 'black' : 'white'"
            :interactive="false"
            :legal-moves="() => []"
            :last-move="idx ? moves[idx - 1] : null"
            :badge="fightCfg.quality ? badge : null"
            :check-square="checkSquares[idx]"
            :theme="boardCfg.theme"
            :pieces="boardCfg.pieces"
            :speed="boardCfg.speed"
            :coords="boardCfg.coords"
            :mate="replayMate"
            :arrows="moment ? [{ from: moment.playedFrom, to: moment.playedTo, color: '#ff6b81' }, { from: moment.bestFrom, to: moment.bestTo, color: '#4fe3c1' }] : []"
          />
        </div>
        <div v-if="mobile" class="info-area">
          <div class="feed-card glass q-pa-sm">
            <MoveFeed :log="rep.log" :player-name="rep.playerName" :bot-name="botName" :active="idx - 1" @select="jumpTo($event + 1)" :show-quality="fightCfg.quality" :opening="opening" />
          </div>
        </div>
      </template>
    </BattleLayout>
  </q-page>
</template>

<script setup>
/** Повторение на битка: шахът и боят се изиграват отново ход по ход */
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { Chess } from 'chess.js'
import { openingFor } from '@/engine/openings'
import BattleLayout from '@/components/BattleLayout.vue'
import FighterArena from '@/components/FighterArena.vue'
import BattleHud from '@/components/BattleHud.vue'
import ChessBoard from '@/components/ChessBoard.vue'
import MoveFeed from '@/components/MoveFeed.vue'
import EvalGraph from '@/components/EvalGraph.vue'
import { useReplaysStore } from '@/stores/replays'
import { useProfileStore } from '@/stores/profile'
import { QUALITY, freshFighterState, tagKey } from '@/engine/combat'
import { styleMoveName } from '@/fighter/styles'
import { BOARD_THEMES } from '@/utils/themes'
import { getBot } from '@/engine/bots'
import { fmtDate } from '@/utils/format'
import { t } from '@/i18n'
import { sfx } from '@/fighter/sfx'
import { getMode } from '@/engine/modes'
import { getCombo } from '@/engine/combos'
import { playComboChain } from '@/fighter/comboFx'
import { DEFAULT_FIGHT } from '@/stores/profile'
import { buildPgn, downloadText } from '@/utils/pgn'
import { fsMode, toggleFullscreen, exitFullscreen } from '@/utils/fullscreen'

defineOptions({ name: 'ReplayPage' })

const route = useRoute()
const replays = useReplaysStore()
const profile = useProfileStore()
const rep = computed(() => replays.get(route.params.id))
function downloadPgn() {
  const r = rep.value
  if (!r) return
  downloadText(`chess-fighter-${new Date(r.date).toISOString().slice(0, 10)}-${r.botId}.pgn`, buildPgn(r, { playerName: r.playerName, botName: botName.value }))
}
const botLook = computed(() => (rep.value ? getBot(rep.value.botId).look || {} : {}))
const botName = computed(() => (rep.value ? rep.value.botName || t('botNames.' + rep.value.botId) : ''))
const boardCfg = computed(() => profile.state.board || { theme: 'lavender', pieces: 'flat', speed: 'fast', coords: true })

const fightCfg = computed(() => ({ ...DEFAULT_FIGHT, ...(profile.state.fight || {}) }))
const modeId = computed(() => rep.value?.mode || 'classic')
const modeChip = computed(() => {
  const m = getMode(modeId.value)
  return { name: t('modes.' + modeId.value + '.name'), icon: m.icon, color: m.color }
})

const arenaRef = ref(null)
const idx = ref(0) // брой изиграни ходове
const playing = ref(false)
const busy = ref(false)
const speed = ref(1)
const badge = ref(null)
const hud = reactive({ player: freshFighterState(modeId.value), bot: freshFighterState(modeId.value) })
let alive = true

const total = computed(() => rep.value?.sans.length || 0)
// дебютът до текущия ход
const opening = computed(() => (rep.value ? openingFor(rep.value.startFen, rep.value.sans.slice(0, idx.value)) : null))
const arena = () => arenaRef.value?.arena
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const sideLabel = (c) => (c === 'w' ? t('common.white') : t('common.black'))

// позиции и ходове
const replayData = computed(() => {
  const r = rep.value
  if (!r) return { fens: [], moves: [], checks: [] }
  const g = new Chess(r.startFen)
  const fens = [g.fen()]
  const moves = []
  const checks = [null]
  for (const san of r.sans) {
    const m = g.move(san)
    moves.push({ from: m.from, to: m.to })
    fens.push(g.fen())
    checks.push(g.inCheck() ? g.findPiece({ type: 'k', color: g.turn() })?.[0] || null : null)
  }
  return { fens, moves, checks }
})
const fens = computed(() => replayData.value.fens)
// pop-up "Шах и мат!" в края на повторението
const replayMate = computed(() => {
  const r = rep.value?.result
  if (!r || r.reason !== 'checkmate' || idx.value < fens.value.length - 1) return null
  return { title: t('board.mate'), sub: r.winner === 'player' ? t('board.mateYou', { name: botName.value }) : t('board.mateBot', { name: botName.value }), win: r.winner === 'player' }
})
const moves = computed(() => replayData.value.moves)
const checkSquares = computed(() => replayData.value.checks)

function hudAt(i) {
  const fresh = { player: freshFighterState(modeId.value), bot: freshFighterState(modeId.value) }
  if (!i) return fresh
  for (let k = i - 1; k >= 0; k--) {
    const after = rep.value.log[k]?.after
    if (after) return { player: { ...fresh.player, ...after.player }, bot: { ...fresh.bot, ...after.bot } }
  }
  return fresh
}

function setBadge(i) {
  const e = rep.value.log[i - 1]
  if (!i || !e) return (badge.value = null)
  const q = QUALITY[e.quality]
  badge.value = { square: moves.value[i - 1].to, text: q.short, color: q.color }
}

// клик по време на анимация (напр. ключов момент или ход от списъка) – изпълнява се веднага след нея
let pendingJump = null
function jumpTo(i) {
  playing.value = false
  if (busy.value) {
    pendingJump = i
    return
  }
  idx.value = Math.max(0, Math.min(total.value, i))
  Object.assign(hud.player, hudAt(idx.value).player)
  Object.assign(hud.bot, hudAt(idx.value).bot)
  setBadge(idx.value)
  arena()?.resetPositions()
}

/** Изиграва следващия ход с бойната размяна */
async function stepOnce() {
  if (busy.value || idx.value >= total.value) return
  busy.value = true
  const i = idx.value
  const e = rep.value.log[i]
  idx.value = i + 1
  setBadge(idx.value)
  if (e?.captured || /x/.test(e?.san || '')) sfx.capture()
  else sfx.move()
  const A = arena()
  const AR = arenaRef.value
  const target = hudAt(idx.value)
  if (A && AR && e?.plan) {
    const side = e.side
    const other = side === 'player' ? 'bot' : 'player'
    const plan = { ...e.plan, actionName: e.actionName }
    const styled = styleMoveName(plan.styleAs || (side === 'player' ? rep.value.playerStyle : rep.value.botStyle), plan.action)
    if (styled) plan.actionName = styled
    const q = QUALITY[plan.quality]
    const nums = fightCfg.value.numbers
    if (fightCfg.value.quality) AR.float(side, `${q.short} ${t('quality.' + plan.quality)}`, { color: q.color, size: 0.75, part: 'top', dy: -18 })
    await A.exchange(plan, side, {
      onImpact: ({ last }) => {
        if (!last) return nums && AR.float(other, t('battle.hit'), { color: '#fff', size: 0.7, part: 'head' })
        Object.assign(hud.player, target.player)
        Object.assign(hud.bot, target.bot)
        if (plan.reaction === 'ko') AR.shout('K.O.', { color: '#ff6b81', sub: (plan.tags || []).includes('hpko') ? t('tags.hpko') : '', duration: 2000 })
        if (!nums) return
        if (plan.reaction === 'block') AR.float(other, t('battle.block', { n: plan.damage }), { color: '#9fe8ff', part: 'head' })
        else if (plan.reaction === 'dodge') AR.float(other, t('battle.dodge'), { color: '#d6d2ff', part: 'head' })
        else if (plan.damage) AR.float(other, `−${plan.damage}`, { color: plan.crit ? '#ffd36e' : '#ff8a9b', size: plan.damage >= 15 ? 1.6 : 1.15, part: 'head' })
        ;(plan.tags || [])
          .filter((tag) => !['ko', 'super', 'hpko'].includes(tag))
          .forEach((tag, k) => AR.float(side, t(...tagKey(tag)), { color: '#fff', size: 0.7, part: 'top', dy: -50, delay: 220 * (k + 1) }))
      },
    })
    const cmb = e.combo && (getCombo(e.combo.id) || (e.combo.chain ? e.combo : null))
    if (cmb) await playComboChain(A, AR, cmb, side, e.combo.dmg, { shout: t('school.battleShout') })
  }
  Object.assign(hud.player, target.player)
  Object.assign(hud.bot, target.bot)
  // край на записа
  if (idx.value >= total.value && A) {
    const r = rep.value.result
    const resign = ['resign', 'timeout'].includes(r.reason)
    if (r.reason === 'resign') {
      AR?.shout('T.K.O.', { color: '#ff9a5b', sub: t('battle.tkoSub'), duration: 1500 })
      await sleep(900)
    }
    await A.finale(r.winner, { resign })
    AR?.shout(r.result === 'win' ? 'YOU WIN!' : r.result === 'draw' ? 'DRAW' : 'YOU LOSE', { color: r.result === 'win' ? '#4fe3c1' : r.result === 'draw' ? '#7ab8ff' : '#ff6b81', duration: 1600 })
  }
  busy.value = false
  if (pendingJump !== null) {
    const j = pendingJump
    pendingJump = null
    jumpTo(j)
  }
}

async function playLoop() {
  while (alive && playing.value && idx.value < total.value) {
    await stepOnce()
    await sleep(350 / speed.value)
  }
  playing.value = false
}

// ---- разбор
const hasEval = computed(() => !!rep.value?.log?.some((e) => e.ev != null || e.mate != null))
const ACC = { brilliant: 100, great: 100, best: 100, excellent: 92, good: 78, forced: 100, inaccuracy: 50, mistake: 25, blunder: 0 }
const accuracy = computed(() => {
  const mine = (rep.value?.log || []).filter((e) => e.side === 'player')
  return mine.length ? Math.round(mine.reduce((s, e) => s + (ACC[e.quality] ?? 70), 0) / mine.length) : 0
})
/**
 * Ключови моменти: ходовете на играча с неточност/грешка/груба грешка, за които
 * анализът (Stockfish или вграденият двигател) е намерил по-добър ход (bestSan).
 * i = брой изиграни ходове ПРЕДИ грешката (позицията, в която е трябвало да се избере).
 */
const moments = computed(() => {
  const r = rep.value
  if (!r) return []
  const out = []
  r.log.forEach((e, i) => {
    if (e.side !== 'player' || !['inaccuracy', 'mistake', 'blunder'].includes(e.quality) || !e.bestSan || e.bestSan === e.san) return
    try {
      const g = new Chess(fens.value[i])
      const b = g.move(e.bestSan)
      const p = moves.value[i]
      out.push({ i, no: Math.floor(i / 2) + 1, san: e.san, best: e.bestSan, quality: e.quality, bestFrom: b.from, bestTo: b.to, playedFrom: p.from, playedTo: p.to })
    } catch {
      /* bestSan от вградения двигател може да е в друга нотация – пропускаме */
    }
  })
  return out
})
const moment = computed(() => (playing.value || busy.value ? null : moments.value.find((m) => m.i === idx.value) || null))

/** позицията ПРЕДИ най-лошия ход на играча (по загубен шанс за победа) */
const worst = computed(() => {
  let best = -1
  let loss = 0.04
  ;(rep.value?.log || []).forEach((e, i) => {
    const l = e.wpLoss ?? (e.quality === 'blunder' ? 0.3 : e.quality === 'mistake' ? 0.15 : 0)
    if (e.side === 'player' && l > loss) {
      loss = l
      best = i
    }
  })
  return best
})

// ---- клавиши: ← → ход, интервал – пусни/спри, Home/End
function onKey(e) {
  if (e.target?.closest?.('input, textarea') || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'ArrowLeft' && !busy.value && idx.value > 0) jumpTo(idx.value - 1)
  else if (e.key === 'ArrowRight' && !busy.value && idx.value < total.value) stepOnce()
  else if (e.key === ' ') togglePlay()
  else if (e.key === 'Home' && !busy.value) jumpTo(0)
  else if (e.key === 'End' && !busy.value) jumpTo(total.value)
  else return
  e.preventDefault()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

function togglePlay() {
  sfx.unlock()
  if (playing.value) {
    playing.value = false
    return
  }
  if (idx.value >= total.value) jumpTo(0)
  playing.value = true
  if (idx.value === 0) arenaRef.value?.shout('REPLAY', { color: '#8b7cff', duration: 900 })
  playLoop()
}

watch(speed, (v) => {
  const A = arena()
  if (A) A.timeScale = v
})

onMounted(async () => {
  alive = true
  if (!rep.value) return
  await nextTick()
  for (let i = 0; i < 50 && !arena(); i++) await sleep(30)
  const A = arena()
  if (!A) return
  const th = BOARD_THEMES[boardCfg.value.theme]
  if (th) A.setFloorColors(th.light, th.dark)
  jumpTo(0)
  // повторението тръгва веднага след натискането на бутона
  await sleep(450)
  if (alive && !playing.value && idx.value === 0) togglePlay()
})
onBeforeUnmount(() => {
  if (fsMode.value) exitFullscreen()
  alive = false
  playing.value = false
})
</script>

<style scoped lang="scss">
.moments .moment {
  font-weight: 700;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.06);
  &.blunder {
    color: #ff8a9a;
  }
  &.mistake {
    color: #ffb36b;
  }
  &.inaccuracy {
    color: #ffe08a;
  }
  &.on {
    box-shadow: 0 0 0 2px #4fe3c1;
  }
}
.better {
  padding: 8px 12px;
  border-radius: 12px;
  background: rgba(79, 227, 193, 0.08);
  border: 1px solid rgba(79, 227, 193, 0.3);
  font-size: 0.85rem;
}
.replay-page {
  max-width: 1520px;
  margin: 0 auto;
}
.arena-area {
  aspect-ratio: 16 / 9;
  min-height: 260px;
  flex-shrink: 0;
}
.info-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.feed-card {
  flex: 1;
  min-height: 220px;
  max-height: 420px;
}
.controls {
  padding: 8px 12px;
  border-radius: 16px;
}
.play-btn {
  background: linear-gradient(135deg, #8b7cff, #4fe3c1);
  color: #10112a;
}
.speed {
  background: rgba(255, 255, 255, 0.05);
  :deep(.q-btn) {
    padding: 2px 10px;
    font-weight: 700;
  }
}
.res {
  font-weight: 800;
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
@media (max-width: 1023px) {
  .arena-area {
    aspect-ratio: 16 / 10;
    min-height: 220px;
  }
}
/* телефон: бутоните на повторението се пренасят на втори ред, вместо да излизат от екрана */
@media (max-width: 599px) {
  .controls > .row {
    flex-wrap: wrap;
    row-gap: 4px;
  }
  .controls .speed {
    order: 10;
  }
}
</style>

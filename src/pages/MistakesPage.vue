<template>
  <q-page class="mistakes-page q-pa-md q-pa-md-lg">
    <div class="row items-end q-col-gutter-md q-mb-md">
      <div class="col">
        <div class="text-caption text-weight-bold text-secondary">{{ $t('mist.progress', { n: solvedN, total: list.length }) }}</div>
        <h2 class="font-display title q-my-xs">{{ $t('mist.title') }}</h2>
        <div class="text-muted">{{ $t('mist.sub') }}</div>
      </div>
      <div class="col-auto">
        <q-btn flat no-caps icon="school" :label="$t('school.title')" to="/school" />
      </div>
    </div>

    <div v-if="loading" class="glass q-pa-xl text-center"><q-spinner size="32px" color="secondary" /></div>
    <div v-else-if="!list.length" class="glass q-pa-xl text-center" data-mist-empty>
      <q-icon name="psychology" size="48px" class="text-muted" />
      <div class="q-mt-sm">{{ $t('mist.empty') }}</div>
      <q-btn unelevated no-caps class="cf-btn btn-glow q-mt-md" icon="sports_kabaddi" :label="$t('daily.toArena')" to="/" />
    </div>

    <div v-else class="layout">
      <div class="board-col">
        <div class="status-bar glass q-mb-sm row items-center no-wrap">
          <span class="turn-dot" :class="state" />
          <span class="text-weight-bold q-ml-sm ellipsis" data-mist-status>{{ statusText }}</span>
          <q-space />
          <TouchLockBtn kind="board" />
          <q-btn flat dense no-caps icon="lightbulb" :label="$q.screen.gt.xs ? $t('school.hint') : ''" :disable="state !== 'play'" data-mist-hint @click="hintOn = true" />
          <q-btn flat dense no-caps icon="visibility" :label="$q.screen.gt.xs ? $t('mist.show') : ''" :disable="state === 'busy'" data-mist-show @click="reveal" />
        </div>
        <ChessBoard
          :fen="fen"
          :orientation="cur.color === 'b' ? 'black' : 'white'"
          :turn="cur.color === 'b' ? 'black' : 'white'"
          :interactive="state === 'play'"
          :legal-moves="legalMoves"
          :last-move="lastMove"
          :hint="hintOn && state === 'play' ? { from: cur.bestUci.slice(0, 2), to: cur.bestUci.slice(0, 2) } : null"
          :arrows="arrows"
          :theme="boardCfg.theme"
          :pieces="boardCfg.pieces"
          :speed="boardCfg.speed"
          :coords="boardCfg.coords"
          @move="onMove"
        />
      </div>

      <div class="side-col">
        <div class="glass q-pa-md">
          <div class="row items-center no-wrap">
            <BotAvatar :colors="bot.colors" :fstyle="bot.style" :look="bot.look" :size="44" />
            <div class="q-ml-md col min-w-0">
              <div class="text-weight-bold ellipsis">{{ $t('mist.vs', { name: $t('botNames.' + cur.botId) }) }}</div>
              <div class="text-caption text-muted">{{ fmtDate(cur.date) }} · {{ $t('mist.moveNo', { n: cur.no }) }}</div>
            </div>
            <q-btn flat round dense icon="slow_motion_video" :to="`/replay/${cur.gameId}`"><q-tooltip>{{ $t('replay.watch') }}</q-tooltip></q-btn>
          </div>
          <div class="ctx q-mt-md">
            {{ $t('mist.ctx', { san: cur.san, q: $t('quality.' + cur.quality) }) }}
          </div>
          <transition name="fade" mode="out-in">
            <div :key="msgKey" class="coach q-mt-md row no-wrap" :class="msg.kind" data-mist-msg>
              <q-icon :name="msg.kind === 'good' ? 'check_circle' : msg.kind === 'wrong' ? 'error_outline' : 'psychology'" size="20px" class="q-mr-sm q-mt-xs" />
              <div>{{ msg.text }}</div>
            </div>
          </transition>
          <div class="row q-gutter-sm q-mt-md">
            <q-btn unelevated no-caps class="cf-btn cf-btn--ghost" icon="restart_alt" :label="$t('school.restart')" :disable="state === 'busy'" @click="load(pos)" />
            <q-btn unelevated no-caps class="cf-btn btn-glow" icon="arrow_forward" :label="$t('mist.next')" :disable="state === 'busy'" data-mist-next @click="next" />
          </div>
        </div>

        <div class="glass q-pa-md q-mt-md list">
          <div class="text-caption text-weight-bold q-mb-sm">{{ $t('mist.all') }}</div>
          <button v-for="(m, i) in list" :key="m.key" type="button" class="item row items-center no-wrap" :class="{ on: i === pos, done: solved(m) }" :data-mist-item="i" @click="load(i)">
            <q-icon :name="solved(m) ? 'check_circle' : 'radio_button_unchecked'" size="16px" class="q-mr-sm" />
            <span class="ellipsis col">{{ $t('botNames.' + m.botId) }} · {{ $t('mist.moveNo', { n: m.no }) }}</span>
            <span class="q" :class="m.quality">{{ m.san }}{{ QUALITY[m.quality]?.short }}</span>
          </button>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup>
/** Пъзели от собствените грешки: намери по-добрия ход в позицията, където си сгрешил */
import { coinSym } from '@/utils/money'
import { economyOn } from '@/utils/moneyMode'
import { ref, computed, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { Chess } from 'chess.js'
import ChessBoard from '@/components/ChessBoard.vue'
import TouchLockBtn from '@/components/TouchLockBtn.vue'
import BotAvatar from '@/components/BotAvatar.vue'
import { useProfileStore } from '@/stores/profile'
import { useReplaysStore } from '@/stores/replays'
import { useWalletStore } from '@/stores/wallet'
import { collectMistakes, MISTAKE_REWARD } from '@/engine/mistakes'
import { engine } from '@/engine/engineClient'
import { getBot, BOTS } from '@/engine/bots'
import { QUALITY } from '@/engine/combat'
import { fmtDate } from '@/utils/format'
import { sfx } from '@/fighter/sfx'
import { t } from '@/i18n'

defineOptions({ name: 'MistakesPage' })
const $q = useQuasar()
const profile = useProfileStore()
const replays = useReplaysStore()
const wallet = useWalletStore()
const boardCfg = computed(() => profile.state.board || {})

const loading = ref(true)
const list = ref([])
const pos = ref(0)
const cur = computed(() => list.value[pos.value] || {})
const bot = computed(() => getBot(cur.value.botId) || BOTS[0])
let game = new Chess()
const fen = ref(game.fen())
const lastMove = ref(null)
const arrows = ref([])
const hintOn = ref(false)
const state = ref('play') // play | busy | done
const msg = ref({ kind: 'task', text: '' })
const msgKey = ref(0)
const say = (kind, text) => {
  msg.value = { kind, text }
  msgKey.value++
}
const solved = (m) => !!profile.state.mistakes?.[m.key]
const solvedN = computed(() => list.value.filter(solved).length)
const statusText = computed(() => (state.value === 'done' ? t('mist.solved') : state.value === 'busy' ? t('mist.checking') : t('mist.find')))
const legalMoves = (from) => game.moves({ square: from, verbose: true }).map((m) => ({ to: m.to, promotion: m.promotion }))

function load(i) {
  pos.value = i
  game = new Chess(cur.value.fen)
  fen.value = cur.value.fen
  lastMove.value = null
  arrows.value = []
  hintOn.value = false
  state.value = 'play'
  say('task', t('mist.task'))
}
function next() {
  const n = list.value.findIndex((m, i) => i > pos.value && !solved(m))
  load(n >= 0 ? n : (pos.value + 1) % list.value.length)
}

function success(text) {
  state.value = 'done'
  const first = !solved(cur.value)
  if (!profile.state.mistakes) profile.state.mistakes = {}
  profile.state.mistakes[cur.value.key] = { at: Date.now(), hint: hintOn.value }
  sfx.win?.()
  say('good', text)
  arrows.value = [{ from: cur.value.bestUci.slice(0, 2), to: cur.value.bestUci.slice(2, 4), color: '#4fe3c1' }]
  if (first && !hintOn.value && economyOn()) {
    wallet.grant(MISTAKE_REWARD.coin, MISTAKE_REWARD.amount, 'tx.mistake')
    $q.notify({ type: 'positive', icon: 'psychology', message: t('mist.reward', { n: MISTAKE_REWARD.amount, coin: coinSym(MISTAKE_REWARD.coin) }) })
  }
}

async function onMove({ from, to, promotion }) {
  if (state.value !== 'play') return
  let mv
  try {
    mv = game.move({ from, to, promotion })
  } catch {
    fen.value = game.fen()
    return
  }
  fen.value = game.fen()
  lastMove.value = { from: mv.from, to: mv.to }
  const uci = mv.from + mv.to + (mv.promotion || '')
  if (uci === cur.value.bestUci) return success(t('mist.right', { san: mv.san }))
  // друг ход: питаме двигателя дали е също толкова добър
  state.value = 'busy'
  say('task', t('mist.checking'))
  let ok = false
  try {
    const a = await engine.analyze({ fen: cur.value.fen, from, to, promotion, timeMs: 700 })
    ok = ['brilliant', 'great', 'best', 'excellent'].includes(a?.quality)
  } catch {
    ok = false
  }
  if (ok) return success(t('mist.alsoGood', { san: mv.san, best: cur.value.best }))
  sfx.block?.()
  say('wrong', t('mist.wrong', { san: mv.san }))
  setTimeout(() => {
    game.undo()
    fen.value = game.fen()
    lastMove.value = null
    state.value = 'play'
  }, 700)
}

function reveal() {
  state.value = 'done'
  arrows.value = [
    { from: cur.value.played.from, to: cur.value.played.to, color: '#ff6b81' },
    { from: cur.value.bestUci.slice(0, 2), to: cur.value.bestUci.slice(2, 4), color: '#4fe3c1' },
  ]
  say('task', t('mist.answer', { san: cur.value.san, best: cur.value.best }))
}

onMounted(async () => {
  await replays.migrate()
  list.value = await collectMistakes(profile.state.history || [], replays)
  loading.value = false
  if (list.value.length) {
    const first = list.value.findIndex((m) => !solved(m))
    load(first >= 0 ? first : 0)
  }
})
</script>

<style scoped lang="scss">
.title {
  font-size: clamp(1.6rem, 3.2vw, 2.3rem);
}
.min-w-0 {
  min-width: 0;
}
.layout {
  display: grid;
  grid-template-columns: minmax(0, 560px) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}
@media (max-width: 900px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
.status-bar {
  height: 48px;
  padding: 0 6px 0 14px;
  border-radius: 16px;
}
.turn-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #4fe3c1;
  &.done {
    background: #ffd36e;
  }
  &.busy {
    background: #8b7cff;
  }
}
.ctx {
  padding: 10px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  line-height: 1.45;
}
.coach {
  min-height: 48px;
  padding: 10px 14px;
  border-radius: 14px;
  line-height: 1.45;
  background: rgba(139, 124, 255, 0.08);
  border: 1px solid rgba(139, 124, 255, 0.25);
  &.good {
    background: rgba(79, 227, 193, 0.08);
    border-color: rgba(79, 227, 193, 0.35);
  }
  &.wrong {
    background: rgba(255, 107, 129, 0.08);
    border-color: rgba(255, 107, 129, 0.35);
  }
}
.list {
  max-height: 420px;
  overflow-y: auto;
  .item {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    cursor: pointer;
    padding: 8px 10px;
    border-radius: 10px;
    font-size: 0.85rem;
    &:hover {
      background: rgba(255, 255, 255, 0.05);
    }
    &.on {
      background: rgba(139, 124, 255, 0.15);
    }
    &.done {
      color: #a6f5e0;
    }
  }
  .q {
    font-weight: 800;
    &.blunder {
      color: #ff8a9a;
    }
    &.mistake {
      color: #ffb36b;
    }
  }
}
</style>

<template>
  <q-page class="history-page q-pa-md q-pa-md-lg">
    <div class="row items-end q-col-gutter-md q-mb-md">
      <div class="col-12 col-md">
        <h2 class="font-display title q-my-none">{{ $t('history.title') }}</h2>
        <div class="text-muted">{{ $t('history.sub') }}</div>
      </div>
      <div class="col-12 col-md-auto">
        <q-btn
          unelevated
          no-caps
          class="cf-btn cf-btn--ghost"
          icon="download"
          :label="$t('history.exportAll')"
          :disable="!filtered.some((g) => replays.has(g.id))"
          data-export-all
          @click="exportAll"
        />
      </div>
    </div>

    <!-- обобщение за избраните срещи -->
    <section class="summary q-mb-md" data-history-summary>
      <div class="sum glass">
        <div class="font-display val">{{ sum.n }}</div>
        <div class="text-caption text-muted">{{ $t('history.games') }}</div>
      </div>
      <div class="sum glass">
        <div class="font-display val">
          <span class="text-positive">{{ sum.w }}</span> / <span class="text-info">{{ sum.d }}</span> / <span class="text-negative">{{ sum.l }}</span>
        </div>
        <div class="text-caption text-muted">{{ $t('history.wdl') }}</div>
      </div>
      <div class="sum glass">
        <div class="font-display val">{{ sum.rate }}%</div>
        <div class="text-caption text-muted">{{ $t('history.rate') }}</div>
      </div>
      <div v-if="$econ.on" class="sum glass wide">
        <div class="font-display val" :class="sum.net >= 0 ? 'text-positive' : 'text-negative'">{{ sum.net >= 0 ? '+' : '' }}{{ fmtUsdEur(sum.net) }}</div>
        <div class="text-caption text-muted">{{ $t('history.net') }}</div>
      </div>
    </section>

    <!-- филтри -->
    <section class="glass filters q-pa-md q-mb-md row items-center q-col-gutter-sm">
      <div class="col-12 col-sm-6 col-md-3">
        <q-select v-model="f.bot" :options="botOpts" emit-value map-options dense outlined :label="$t('history.opponent')" data-filter-bot />
      </div>
      <div class="col-12 col-sm-6 col-md-3">
        <q-btn-toggle v-model="f.result" spread dense no-caps unelevated rounded toggle-color="secondary" toggle-text-color="dark" class="toggle" :options="resultOpts" data-filter-result />
      </div>
      <div class="col-6 col-md-2">
        <q-select v-model="f.kind" :options="kindOpts" emit-value map-options dense outlined :label="$t('history.kind')" data-filter-kind />
      </div>
      <div class="col-6 col-md-2">
        <q-select v-model="f.mode" :options="modeOpts" emit-value map-options dense outlined :label="$t('history.mode')" />
      </div>
      <div class="col-12 col-md-2 row no-wrap items-center">
        <q-select v-model="f.sort" :options="sortOpts" emit-value map-options dense outlined class="col" :label="$t('history.sort')" />
        <q-btn v-if="dirty" flat round dense icon="filter_alt_off" class="q-ml-xs" @click="reset"><q-tooltip>{{ $t('history.clear') }}</q-tooltip></q-btn>
      </div>
    </section>

    <!-- списък, групиран по дни -->
    <section v-if="shown.length" class="list">
      <template v-for="grp in groups" :key="grp.key">
        <div class="day text-caption text-weight-bold text-muted q-mt-md q-mb-xs">{{ grp.label }}</div>
        <div v-for="g in grp.items" :key="g.id" class="row-item glass row items-center no-wrap" :class="g.result" :data-history-row="g.id">
          <BotAvatar :colors="botOf(g).colors" :fstyle="botOf(g).style" :look="botOf(g).look" :size="44" />
          <div class="q-ml-md col min-w-0">
            <div class="row items-center no-wrap">
              <span class="text-weight-bold ellipsis">{{ g.kind === 'local' ? $t('mist.vs', { name: g.botName }) : $t('botNames.' + g.botId) }}</span>
              <span class="res q-ml-sm" :class="g.result">{{ $t('profile.res.' + g.result) }}</span>
            </div>
            <div class="meta text-caption text-muted">
              <span>{{ fmtTime(g.date) }}</span>
              <span>{{ $t('reasonShort.' + g.reason) }}</span>
              <span>{{ $t('profile.movesN', { n: g.moves }) }}</span>
              <span v-if="g.duration">{{ fmtDur(g.duration) }}</span>
              <span class="chip">{{ g.color === 'w' ? $t('common.white') : $t('common.black') }}</span>
              <span v-if="g.opening" class="chip opening-chip"><q-icon name="menu_book" size="12px" /> {{ loc(g.opening) }}</span>
              <span v-if="g.variant && g.variant !== 'standard'" class="chip">{{ $t('variants.' + g.variant + '.name') }}</span>
              <span v-if="g.mode" class="chip"><q-icon :name="getMode(g.mode).icon" size="12px" :style="{ color: getMode(g.mode).color }" /> {{ $t('modes.' + g.mode + '.name') }}</span>
              <span class="chip" :class="kindOf(g)">{{ kindLabel(kindOf(g)) }}</span>
            </div>
          </div>
          <div v-if="$econ.on" class="money text-right q-mx-md gt-xs">
            <template v-if="kindOf(g) === 'bet'">
              <div class="text-weight-bold" :class="g.payoutUsd - g.stakeUsd >= 0 ? 'text-positive' : 'text-negative'">{{ g.payoutUsd - g.stakeUsd >= 0 ? '+' : '' }}{{ fmtUsd(g.payoutUsd - g.stakeUsd) }}</div>
              <div class="text-caption text-muted">{{ $t('history.stake') }} {{ fmtCoin(g.stake, g.coin) }} {{ $coin(g.coin) }}</div>
            </template>
            <div v-else class="text-caption text-muted">—</div>
          </div>
          <div class="actions row no-wrap items-center">
            <q-btn v-if="replays.has(g.id)" unelevated no-caps dense class="cf-btn btn-glow replay-btn" icon="slow_motion_video" :label="$q.screen.gt.sm ? $t('replay.watch') : ''" :to="`/replay/${g.id}`" data-history-replay />
            <q-btn v-else flat dense no-caps disable icon="videocam_off" :label="$q.screen.gt.sm ? $t('history.noReplay') : ''">
              <q-tooltip>{{ $t('history.noReplayTip') }}</q-tooltip>
            </q-btn>
            <q-btn flat round dense icon="more_vert">
              <q-menu anchor="bottom right" self="top right">
                <q-list style="min-width: 200px">
                  <q-item v-close-popup clickable :disable="!replays.has(g.id)" @click="exportOne(g)">
                    <q-item-section avatar><q-icon name="download" /></q-item-section>
                    <q-item-section>{{ $t('history.pgn') }}</q-item-section>
                  </q-item>
                  <q-item v-close-popup clickable @click="remove(g)">
                    <q-item-section avatar><q-icon name="delete" color="negative" /></q-item-section>
                    <q-item-section>{{ $t('history.delete') }}</q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </div>
        </div>
      </template>
      <div v-if="shown.length < filtered.length" class="text-center q-mt-md">
        <q-btn unelevated no-caps class="cf-btn cf-btn--ghost" icon="expand_more" :label="$t('history.more', { n: filtered.length - shown.length })" data-history-more @click="page++" />
      </div>
    </section>
    <div v-else class="glass empty q-pa-xl text-center">
      <q-icon name="history" size="48px" class="text-muted" />
      <div class="q-mt-sm">{{ all.length ? $t('history.noMatch') : $t('profile.noGames') }}</div>
      <q-btn v-if="!all.length" unelevated no-caps class="cf-btn btn-glow q-mt-md" icon="sports_kabaddi" :label="$t('daily.toArena')" to="/" />
      <q-btn v-else flat no-caps color="secondary" class="q-mt-sm" :label="$t('history.clear')" @click="reset" />
    </div>
  </q-page>
</template>

<script setup>
/** История на всички срещи: филтри, обобщение, повторение и PGN за всяка */
import { computed, reactive, ref, watch, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import BotAvatar from '@/components/BotAvatar.vue'
import { useProfileStore } from '@/stores/profile'
import { useReplaysStore } from '@/stores/replays'
import { useAuthStore } from '@/stores/auth'
import { BOTS, getBot } from '@/engine/bots'
import { MODE_KEYS, getMode } from '@/engine/modes'
import { fmtUsd, fmtUsdEur } from '@/utils/format'
import { buildPgn, downloadText } from '@/utils/pgn'
import { confirmDialog } from '@/utils/dialogs'
import { t, numLocale, loc } from '@/i18n'

defineOptions({ name: 'HistoryPage' })
const $q = useQuasar()
const profile = useProfileStore()
const replays = useReplaysStore()
const auth = useAuthStore()
const PAGE = 25

const DEF = { bot: null, result: 'all', kind: null, mode: null, sort: 'new' }
const f = reactive({ ...DEF })
const page = ref(1)
const dirty = computed(() => Object.keys(DEF).some((k) => f[k] !== DEF[k]))
const reset = () => Object.assign(f, DEF)
watch(f, () => (page.value = 1))

const all = computed(() => profile.state.history || [])
const botOf = (g) => getBot(g.botId) || BOTS[0]
const kindOf = (g) => g.kind || (g.stakeUsd > 0 ? 'bet' : 'friendly')
const kindLabel = (k) => t('history.kinds.' + k)
const net = (g) => (kindOf(g) === 'bet' ? (g.payoutUsd || 0) - (g.stakeUsd || 0) : 0)

const botOpts = computed(() => [
  { value: null, label: t('history.allOpp') },
  ...BOTS.filter((b) => all.value.some((g) => g.botId === b.id)).map((b) => ({ value: b.id, label: t('botNames.' + b.id) })),
])
const resultOpts = computed(() => ['all', 'win', 'draw', 'loss'].map((v) => ({ value: v, label: v === 'all' ? t('history.all') : t('history.res.' + v) })))
const kindOpts = computed(() => [{ value: null, label: t('history.all') }, ...['bet', 'friendly', 'training', 'gauntlet', 'local'].map((k) => ({ value: k, label: kindLabel(k) }))])
const modeOpts = computed(() => [{ value: null, label: t('history.all') }, ...MODE_KEYS.map((m) => ({ value: m, label: t('modes.' + m + '.name') }))])
const sortOpts = computed(() => ['new', 'old', 'best', 'worst', 'long'].map((v) => ({ value: v, label: t('history.sorts.' + v) })))

const filtered = computed(() => {
  let list = all.value.filter(
    (g) =>
      (!f.bot || g.botId === f.bot) &&
      (f.result === 'all' || g.result === f.result) &&
      (!f.kind || kindOf(g) === f.kind) &&
      (!f.mode || (g.mode || 'classic') === f.mode),
  )
  const by = {
    new: (a, b) => b.date - a.date,
    old: (a, b) => a.date - b.date,
    best: (a, b) => net(b) - net(a),
    worst: (a, b) => net(a) - net(b),
    long: (a, b) => (b.moves || 0) - (a.moves || 0),
  }[f.sort]
  return [...list].sort(by)
})
const shown = computed(() => filtered.value.slice(0, page.value * PAGE))

const sum = computed(() => {
  const L = filtered.value
  const w = L.filter((g) => g.result === 'win').length
  const d = L.filter((g) => g.result === 'draw').length
  const l = L.filter((g) => g.result === 'loss').length
  return { n: L.length, w, d, l, rate: L.length ? Math.round((w / L.length) * 100) : 0, net: L.reduce((s, g) => s + net(g), 0) }
})

// групи по дни (само при подредба по дата)
const dayKey = (ts) => new Date(ts).toDateString()
function dayLabel(ts) {
  const d = new Date(ts)
  const today = new Date()
  const y = new Date(Date.now() - 86400000)
  if (d.toDateString() === today.toDateString()) return t('history.today')
  if (d.toDateString() === y.toDateString()) return t('history.yesterday')
  return new Intl.DateTimeFormat(numLocale.value, { weekday: 'long', day: 'numeric', month: 'long', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' }).format(d)
}
const groups = computed(() => {
  if (!['new', 'old'].includes(f.sort)) return [{ key: 'all', label: t('history.sorts.' + f.sort), items: shown.value }]
  const out = []
  for (const g of shown.value) {
    const k = dayKey(g.date)
    if (!out.length || out[out.length - 1].key !== k) out.push({ key: k, label: dayLabel(g.date), items: [] })
    out[out.length - 1].items.push(g)
  }
  return out
})

const fmtTime = (ts) => new Intl.DateTimeFormat(numLocale.value, { hour: '2-digit', minute: '2-digit' }).format(new Date(ts))
function fmtDur(ms) {
  const s = Math.round(ms / 1000)
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
const fmtCoin = (v, coin) => (v == null ? '' : coin === 'USDT' || coin === 'USDC' ? (+v).toFixed(2) : String(+(+v).toPrecision(4)))

const names = (g) => ({ playerName: profile.state.nickname || auth.displayName || 'Player', botName: g.kind === 'local' ? g.botName : t('botNames.' + g.botId) })
async function exportOne(g) {
  const r = await replays.load(g.id)
  if (!r) return
  downloadText(`chess-fighter-${new Date(g.date).toISOString().slice(0, 10)}-${g.botId}.pgn`, buildPgn(r, names(g)))
}
async function exportAll() {
  const parts = []
  for (const g of filtered.value) {
    if (!replays.has(g.id)) continue
    const r = await replays.load(g.id)
    if (r) parts.push(buildPgn(r, names(g)))
  }
  if (parts.length) downloadText(`chess-fighter-history-${new Date().toISOString().slice(0, 10)}.pgn`, parts.join('\n'))
  $q.notify({ type: 'positive', icon: 'download', message: t('history.exported', { n: parts.length }) })
}
function remove(g) {
  confirmDialog($q, { title: t('history.deleteTitle'), message: t('history.deleteMsg'), icon: 'delete', tone: 'danger', okLabel: t('history.delete') }).onOk(() => {
    profile.removeHistory(g.id)
    replays.remove(g.id)
  })
}

onMounted(() => replays.migrate())
</script>

<style scoped lang="scss">
.title {
  font-size: clamp(1.6rem, 3.2vw, 2.3rem);
}
.min-w-0 {
  min-width: 0;
}
.summary {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
  .sum {
    padding: 14px 16px;
    border-radius: 18px;
  }
  .wide {
    grid-column: span 2;
  }
  .val {
    font-size: 1.35rem;
    font-weight: 800;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
@media (max-width: 700px) {
  .summary {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    .sum {
      padding: 10px 10px;
    }
    .val {
      font-size: 1.1rem;
    }
    .wide {
      grid-column: span 3;
    }
  }
}
.toggle {
  border: 1px solid var(--cf-border);
}
.row-item {
  padding: 10px 12px;
  border-radius: 16px;
  margin-bottom: 8px;
  border-left: 3px solid transparent;
  &.win {
    border-left-color: #4fe3c1;
  }
  &.loss {
    border-left-color: #ff6b81;
  }
  &.draw {
    border-left-color: #7ab8ff;
  }
}
.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  margin-top: 2px;
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0 8px;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.06);
    &.bet {
      color: #ffd36e;
    }
    &.training {
      color: #7ab8ff;
    }
  }
}
.res {
  flex-shrink: 0;
  font-size: 0.68rem;
  font-weight: 800;
  padding: 1px 8px;
  border-radius: 99px;
  &.win {
    color: #10112a;
    background: #4fe3c1;
  }
  &.loss {
    color: #fff;
    background: #ff6b81;
  }
  &.draw {
    color: #10112a;
    background: #7ab8ff;
  }
}
.money {
  min-width: 120px;
}
.actions {
  gap: 4px;
  flex-shrink: 0;
}
</style>

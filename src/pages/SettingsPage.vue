<template>
  <q-page class="page q-pa-md q-pa-md-lg">
    <h2 class="font-display title">{{ $t('settings.title') }}</h2>

    <div class="settings-grid">
      <section class="glass q-pa-lg design">
        <div class="section-title q-mb-md">{{ $t('settings.design') }}</div>
        <div class="row q-col-gutter-lg">
          <div class="col-12 col-md-7">
            <BoardSettings />
          </div>
          <div class="col-12 col-md-5">
            <div class="preview-board" :class="'pieces-' + board.pieces">
              <ChessBoard
                :fen="PREVIEW_FEN"
                orientation="white"
                :interactive="false"
                :legal-moves="() => []"
                :last-move="{ from: 'g1', to: 'f3' }"
                :badge="{ square: 'f3', text: '★', color: '#7ee08a' }"
                :theme="board.theme"
                :pieces="board.pieces"
                :speed="board.speed"
                :coords="board.coords"
              />
            </div>
          </div>
        </div>
      </section>

      <section class="glass q-pa-lg design fight-section">
        <div class="section-title q-mb-md">{{ $t('settings.fight') }}</div>
        <FightSettings />
      </section>

      <section class="glass q-pa-lg">
        <div class="section-title q-mb-md">{{ $t('settings.battle') }}</div>
        <div class="label">{{ $t('settings.clock') }}</div>
        <q-btn-toggle
          v-model="profile.state.defaultMinutes"
          spread
          no-caps
          unelevated
          rounded
          toggle-color="secondary"
          toggle-text-color="dark"
          class="toggle"
          :options="[0, 1, 2, 3, 5].map((v) => ({ value: v, label: v ? $t('bet.min', { n: v }) : '∞' }))"
        />
        <div class="label q-mt-lg">{{ $t('settings.money') }}</div>
        <q-btn-toggle v-model="prefs.money" spread no-caps unelevated rounded toggle-color="secondary" toggle-text-color="dark" class="toggle" :options="moneyOpts" data-pref-money />
        <div class="text-caption text-muted q-mt-xs">{{ $t('settings.moneyHint.' + (prefs.money || 'coins')) }}</div>
        <div class="label q-mt-lg">{{ $t('settings.color') }}</div>
        <q-btn-toggle v-model="prefs.color" spread no-caps unelevated rounded toggle-color="secondary" toggle-text-color="dark" class="toggle" :options="colorOpts" data-pref-color />
        <div v-if="$econ.on" class="row q-col-gutter-md q-mt-sm">
          <div v-if="$econ.crypto" class="col-12 col-sm-6">
            <div class="label q-mt-sm">{{ $t('settings.coin') }}</div>
            <q-select v-model="prefs.coin" :options="coinOpts" emit-value map-options dense outlined data-pref-coin />
          </div>
          <div class="col-12 col-sm-6">
            <div class="label q-mt-sm">{{ $t('settings.pct') }}</div>
            <q-btn-toggle v-model="prefs.pct" spread dense no-caps unelevated rounded toggle-color="primary" class="toggle" :options="[5, 10, 25, 50].map((v) => ({ value: v, label: v + '%' }))" />
          </div>
        </div>
        <div class="column q-mt-md q-gutter-y-xs">
          <q-toggle v-model="prefs.confirmResign" dense color="secondary" :label="$t('settings.confirmResign')" data-pref-confirm />
          <q-toggle v-model="prefs.premoves" dense color="secondary" :label="$t('settings.premoves')" />
        </div>
        <div class="label q-mt-lg">{{ $t('settings.language') }}</div>
        <LangSwitch />
      </section>

      <!-- интерфейс -->
      <section class="glass q-pa-lg" data-settings-ui>
        <div class="section-title q-mb-md">{{ $t('settings.ui') }}</div>
        <div class="label">{{ $t('settings.bg') }}</div>
        <div class="bgs">
          <button v-for="b in BGS" :key="b.id" type="button" class="bg" :class="{ on: ui.bg === b.id }" :style="{ '--b1': b.c1, '--b2': b.c2 }" :data-bg-opt="b.id" @click="ui.bg = b.id">
            <span class="sw" />
            <span class="tname">{{ $t('settings.bgs.' + b.id) }}</span>
          </button>
        </div>
        <div class="label q-mt-lg">{{ $t('settings.motion') }}</div>
        <q-btn-toggle v-model="ui.motion" spread no-caps unelevated rounded toggle-color="primary" class="toggle" :options="['auto', 'full', 'reduced'].map((v) => ({ value: v, label: $t('settings.motions.' + v) }))" />
        <div class="text-caption text-muted q-mt-xs">{{ $t('settings.motionHint') }}</div>
        <div class="label q-mt-lg">{{ $t('settings.notify') }}</div>
        <q-btn-toggle v-model="ui.notify" spread no-caps unelevated rounded toggle-color="primary" class="toggle" :options="['top', 'bottom'].map((v) => ({ value: v, label: $t('settings.notifyPos.' + v) }))" />
        <q-btn flat no-caps color="secondary" icon="restart_alt" class="q-mt-lg" :label="$t('settings.resetUi')" @click="resetUi" />
      </section>

      <!-- архив на прогреса (пренос между устройства) -->
      <section class="glass q-pa-lg" data-backup>
        <div class="section-title q-mb-sm">{{ $t('backup.title') }}</div>
        <div class="text-caption text-muted q-mb-md">{{ $t('backup.sub') }}</div>
        <div class="row q-gutter-sm">
          <q-btn unelevated no-caps class="cf-btn btn-glow" icon="download" :label="$t('backup.export')" :loading="busy" data-backup-export @click="doExport" />
          <q-btn unelevated no-caps class="cf-btn cf-btn--ghost" icon="upload" :label="$t('backup.import')" :disable="busy" data-backup-import @click="fileEl.click()" />
          <input ref="fileEl" type="file" accept="application/json,.json" class="hidden" data-backup-file @change="onFile" />
        </div>
        <div class="text-caption text-muted q-mt-sm">{{ $t('backup.note') }}</div>
      </section>

      <section class="glass q-pa-lg">
        <SoundSettings />
      </section>
    </div>
  </q-page>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useAuthStore } from '@/stores/auth'
import { exportBackup, importBackup, validBackup } from '@/utils/backup'
import { downloadText } from '@/utils/pgn'
import { confirmDialog } from '@/utils/dialogs'
import BoardSettings from '@/components/BoardSettings.vue'
import SoundSettings from '@/components/SoundSettings.vue'
import FightSettings from '@/components/FightSettings.vue'
import LangSwitch from '@/components/LangSwitch.vue'
import ChessBoard from '@/components/ChessBoard.vue'
import { useProfileStore } from '@/stores/profile'
import { COIN_KEYS } from '@/stores/wallet'
import { t } from '@/i18n'

defineOptions({ name: 'SettingsPage' })

const $q = useQuasar()
const profile = useProfileStore()
const board = computed(() => profile.state.board)
const prefs = computed(() => profile.state.prefs)
const ui = computed(() => profile.state.ui)
const BGS = [
  { id: 'night', c1: '#0f1026', c2: '#3a2f7a' },
  { id: 'midnight', c1: '#07070d', c2: '#1a1a2a' },
  { id: 'ocean', c1: '#071a26', c2: '#14527a' },
  { id: 'forest', c1: '#0b1a14', c2: '#1f6a48' },
  { id: 'ember', c1: '#1c0d10', c2: '#7a2a22' },
  { id: 'slate', c1: '#15171c', c2: '#3c4250' },
]
const colorOpts = computed(() => [
  { value: 'w', label: t('common.white') },
  { value: 'b', label: t('common.black') },
  { value: 'random', label: t('common.random') },
])
const moneyOpts = computed(() => [
  { value: 'coins', label: '◈ ' + t('settings.moneys.coins'), icon: undefined },
  { value: 'crypto', label: '₿ ' + t('settings.moneys.crypto') },
  { value: 'off', label: t('settings.moneys.off') },
])
const coinOpts = computed(() => [{ value: 'auto', label: t('settings.coinAuto') }, ...COIN_KEYS.map((k) => ({ value: k, label: k }))])
const auth = useAuthStore()
const fileEl = ref(null)
const busy = ref(false)
async function doExport() {
  busy.value = true
  try {
    const b = await exportBackup(auth.username, profile.state.nickname || auth.displayName)
    const name = (profile.state.nickname || 'hero').replace(/[^\p{L}\p{N}_-]+/gu, '_')
    downloadText(`chess-fighter-${name}-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(b), 'application/json')
    $q.notify({ type: 'positive', icon: 'download', message: t('backup.exported', { n: Object.keys(b.replays).length }) })
  } finally {
    busy.value = false
  }
}
async function onFile(e) {
  const f = e.target.files?.[0]
  e.target.value = ''
  if (!f) return
  let b
  try {
    b = JSON.parse(await f.text())
  } catch {
    b = null
  }
  if (!validBackup(b)) return $q.notify({ type: 'negative', message: t('backup.invalid') })
  confirmDialog($q, {
    title: t('backup.confirmTitle'),
    message: t('backup.confirmMsg', { hero: b.hero || '?', date: new Date(b.at).toLocaleString() }),
    icon: 'upload',
    tone: 'danger',
    okLabel: t('backup.import'),
  }).onOk(async () => {
    busy.value = true
    await importBackup(auth.username, b)
    location.reload()
  })
}

function resetUi() {
  profile.state.ui = { bg: 'night', motion: 'auto', notify: 'top' }
}
const PREVIEW_FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4'
</script>

<style scoped lang="scss">
.page {
  max-width: 1440px;
  margin: 0 auto;
}
.title {
  font-size: clamp(1.8rem, 4vw, 2.6rem);
  font-weight: 800;
  margin: 4px 0 18px;
}
.settings-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  .design {
    grid-column: 1 / -1;
  }
}
.bgs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  .bg {
    all: unset;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 6px;
    border-radius: 14px;
    border: 2px solid transparent;
    background: rgba(255, 255, 255, 0.04);
    &.on {
      border-color: #4fe3c1;
    }
    .sw {
      height: 38px;
      border-radius: 10px;
      background: radial-gradient(circle at 20% 0%, var(--b2), var(--b1) 70%);
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
    }
    .tname {
      font-size: 0.75rem;
      font-weight: 700;
      text-align: center;
    }
  }
}
.preview-board {
  max-width: 420px;
  margin: 0 auto;
}
.label {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--cf-muted);
  margin-bottom: 8px;
}
.toggle {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 14px;
  :deep(.q-btn) {
    font-weight: 700;
  }
}
@media (max-width: 900px) {
  .settings-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

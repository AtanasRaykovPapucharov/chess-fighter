<template>
  <q-page class="gauntlet-page q-pa-md q-pa-md-lg">
    <h2 class="font-display title q-my-xs">{{ $t('gauntlet.title') }}</h2>
    <div class="text-muted q-mb-lg">{{ $econ.on ? $t('gauntlet.sub', { n: GAUNTLET_PRIZE, coin: $coin(mainCoin()) }) : $t('gauntlet.subOff') }}</div>

    <section v-if="run && run.status === 'active'" class="glass q-pa-lg q-mb-lg" data-gauntlet-run>
      <div class="section-title q-mb-md">{{ $t('gauntlet.current') }} · {{ $t('gauntlet.progress', { n: run.wins, total: run.bots.length }) }}</div>
      <div class="ladder row items-center no-wrap q-mb-md">
        <template v-for="(id, i) in run.bots" :key="id + i">
          <div class="rung column items-center" :class="{ done: i < run.idx, now: i === run.idx }">
            <BotAvatar :colors="getBot(id).colors" :fstyle="getBot(id).style" :look="getBot(id).look" :size="54" />
            <div class="text-caption text-weight-bold q-mt-xs text-center ellipsis">{{ $t('botNames.' + id) }}</div>
            <q-icon v-if="i < run.idx" name="check_circle" color="positive" />
          </div>
          <q-icon v-if="i < run.bots.length - 1" name="chevron_right" size="22px" class="text-muted" />
        </template>
      </div>
      <div class="row q-gutter-sm">
        <q-btn unelevated no-caps class="cf-btn btn-glow" icon="sports_kabaddi" :label="$t('gauntlet.fight', { name: $t('botNames.' + run.bots[run.idx]) })" :disable="battle.isPlaying" data-gauntlet-go @click="go" />
        <q-btn flat no-caps color="negative" icon="close" :label="$t('gauntlet.abandon')" @click="abandon" />
      </div>
      <div v-if="battle.isPlaying" class="text-caption text-muted q-mt-sm">{{ $t('gauntlet.busy') }}</div>
    </section>

    <section v-else class="glass q-pa-lg q-mb-lg" data-gauntlet-new>
      <div class="section-title q-mb-md">{{ $t('gauntlet.new') }}</div>
      <div class="label">{{ $t('gauntlet.length') }}</div>
      <q-btn-toggle v-model="len" spread no-caps unelevated rounded toggle-color="secondary" toggle-text-color="dark" class="toggle q-mb-md" :options="[3, 5].map((v) => ({ value: v, label: $t('gauntlet.opps', { n: v }) }))" />
      <div class="text-caption text-muted q-mb-md">{{ $econ.on ? $t('gauntlet.rules', { n: GAUNTLET_PRIZE * len, coin: $coin(mainCoin()) }) : $t('gauntlet.rulesOff') }}</div>
      <q-btn unelevated no-caps class="cf-btn btn-glow" icon="military_tech" :label="$t('gauntlet.start')" :disable="battle.isPlaying || unlocked < 2" data-gauntlet-start @click="startNew" />
      <div v-if="unlocked < 2" class="text-caption text-warning q-mt-sm">{{ $t('gauntlet.needMore') }}</div>
      <div v-else-if="run && run.status !== 'active'" class="text-caption q-mt-md" :class="run.status === 'won' ? 'text-positive' : 'text-negative'">
        {{ run.status === 'won' ? $econ.on ? $t('gauntlet.lastWon', { n: run.prize, coin: $coin(mainCoin()) }) : $t('gauntlet.won0') : $t('gauntlet.lastLost', { n: run.wins, total: run.bots.length }) }}
      </div>
    </section>

    <section v-if="past.length" class="glass q-pa-lg">
      <div class="section-title q-mb-md">{{ $t('gauntlet.past') }}</div>
      <div v-for="g in past" :key="g.id" class="past row items-center no-wrap">
        <q-icon :name="g.won ? 'emoji_events' : 'heart_broken'" :color="g.won ? 'warning' : 'negative'" class="q-mr-sm" />
        <span class="col">{{ fmtDate(g.at) }}</span>
        <span class="text-weight-bold">{{ g.wins }}/{{ g.total }}</span>
      </div>
    </section>
  </q-page>
</template>

<script setup>
/** Серия (gauntlet): няколко противника подред; загуба = край, всички победи = награда */
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import BotAvatar from '@/components/BotAvatar.vue'
import { useBattleStore, GAUNTLET_PRIZE } from '@/stores/battle'
import { useProfileStore } from '@/stores/profile'
import { BOTS, getBot } from '@/engine/bots'
import { fmtDate } from '@/utils/format'
import { confirmDialog } from '@/utils/dialogs'
import { t } from '@/i18n'
import { mainCoin } from '@/utils/money'

defineOptions({ name: 'GauntletPage' })
const $q = useQuasar()
const router = useRouter()
const battle = useBattleStore()
const profile = useProfileStore()
const len = ref(3)
const run = computed(() => profile.state.gauntletRun)
const past = computed(() => (profile.state.gauntlets || []).slice(0, 10))
const unlocked = computed(() => BOTS.filter((b) => profile.isUnlocked(b.id)).length)

function go() {
  try {
    battle.startGauntletBattle(profile.state.prefs?.color || 'random')
    router.push('/battle')
  } catch (e) {
    $q.notify({ type: 'negative', message: e.message })
  }
}
function startNew() {
  battle.newGauntlet(len.value)
  go()
}
function abandon() {
  confirmDialog($q, { title: t('gauntlet.abandon'), message: t('gauntlet.abandonMsg'), icon: 'close', tone: 'danger', okLabel: t('gauntlet.abandon') }).onOk(() => {
    const r = profile.state.gauntletRun
    profile.state.gauntlets = [{ id: r.id, won: false, at: Date.now(), wins: r.wins, total: r.bots.length }, ...(profile.state.gauntlets || [])].slice(0, 50)
    profile.state.gauntletRun = { ...r, status: 'lost' }
  })
}
</script>

<style scoped lang="scss">
.title {
  font-size: clamp(1.6rem, 3.2vw, 2.3rem);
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
  max-width: 420px;
}
.ladder {
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
}
.rung {
  width: 96px;
  flex-shrink: 0;
  padding: 8px;
  border-radius: 16px;
  opacity: 0.6;
  &.done {
    opacity: 1;
  }
  &.now {
    opacity: 1;
    background: rgba(255, 138, 91, 0.12);
    box-shadow: 0 0 0 2px #ff8a5b;
  }
  .ellipsis {
    max-width: 90px;
  }
}
.past {
  padding: 6px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}
</style>

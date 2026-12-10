<template>
  <q-page class="local-page q-pa-md q-pa-md-lg">
    <h2 class="font-display title q-my-xs">{{ $t('local.title') }}</h2>
    <div class="text-muted q-mb-lg">{{ $t('local.sub') }}</div>

    <section class="glass q-pa-lg form">
      <div class="row q-col-gutter-lg">
        <div class="col-12 col-md-6">
          <div class="label">{{ $t('local.p1') }}</div>
          <q-input v-model="p1" dense outlined maxlength="20" data-local-p1 />
          <div class="label q-mt-md">{{ $t('local.p2') }}</div>
          <q-input v-model="p2" dense outlined maxlength="20" data-local-p2 />
          <div class="label q-mt-md">{{ $t('local.p2look') }}</div>
          <div class="row items-center q-gutter-sm">
            <button v-for="(c, i) in PALETTES" :key="i" type="button" class="pal" :class="{ on: pal === i }" @click="pal = i">
              <BotAvatar :colors="c" :fstyle="style2" :size="40" />
            </button>
          </div>
          <div class="label q-mt-md">{{ $t('local.p2style') }}</div>
          <q-select v-model="style2" :options="styleOpts" emit-value map-options dense outlined />
        </div>
        <div class="col-12 col-md-6">
          <div class="label">{{ $t('local.white') }}</div>
          <q-btn-toggle v-model="white" spread no-caps unelevated rounded toggle-color="secondary" toggle-text-color="dark" class="toggle" :options="whiteOpts" />
          <div class="label q-mt-md">{{ $t('settings.clock') }}</div>
          <q-btn-toggle v-model="minutes" spread no-caps unelevated rounded toggle-color="primary" class="toggle" :options="[0, 1, 3, 5, 10].map((v) => ({ value: v, label: v ? $t('bet.min', { n: v }) : '∞' }))" />
          <div class="label q-mt-md">{{ $t('bet.mode') }}</div>
          <ModePicker v-model="mode" dense />
          <div class="label q-mt-md">{{ $t('variants.label') }}</div>
          <VariantPicker v-model="variant" />
          <q-toggle v-model="flip" class="q-mt-md" color="secondary" :label="$t('local.flip')" />
        </div>
      </div>
      <q-btn unelevated no-caps size="lg" class="cf-btn btn-glow q-mt-lg" icon="sports_kabaddi" :label="$t('local.start')" :disable="battle.isPlaying" data-local-start @click="start" />
      <div v-if="battle.isPlaying" class="text-caption text-warning q-mt-sm">{{ $t('gauntlet.busy') }}</div>
    </section>
  </q-page>
</template>

<script setup>
/** Двама играчи на едно устройство: шах + 3D бой, без залози и статистика */
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import BotAvatar from '@/components/BotAvatar.vue'
import ModePicker from '@/components/ModePicker.vue'
import VariantPicker from '@/components/VariantPicker.vue'
import { useBattleStore } from '@/stores/battle'
import { useProfileStore } from '@/stores/profile'
import { useAuthStore } from '@/stores/auth'
import { STYLE_IDS } from '@/fighter/styles'
import { t } from '@/i18n'
import { mainCoin } from '@/utils/money'

defineOptions({ name: 'LocalPage' })
const $q = useQuasar()
const router = useRouter()
const battle = useBattleStore()
const profile = useProfileStore()
const auth = useAuthStore()

const PALETTES = [
  { primary: '#ff8a5b', secondary: '#fff1ea', skin: '#e0b08a', band: '#7ab8ff', hair: '#3a2418' },
  { primary: '#7ab8ff', secondary: '#eaf4ff', skin: '#f0c7a3', band: '#ffd36e', hair: '#1d1a2e' },
  { primary: '#ff6b8b', secondary: '#ffe8ee', skin: '#c99272', band: '#4fe3c1', hair: '#2a1410' },
  { primary: '#ffd36e', secondary: '#2a2416', skin: '#8d5a3b', band: '#ff6b81', hair: '#0f0c0a' },
]
const p1 = ref(profile.state.nickname || auth.displayName || t('local.p1'))
const p2 = ref(profile.state.localName || t('botNames.friend'))
const pal = ref(0)
const style2 = ref('mixed')
const white = ref('p1')
const minutes = ref(5)
const mode = ref(profile.state.fight?.mode || 'classic')
const variant = ref('standard')
const flip = ref(true)
const styleOpts = computed(() => STYLE_IDS.map((s) => ({ value: s, label: t('styles.' + s) })))
const whiteOpts = computed(() => [
  { value: 'p1', label: p1.value || t('local.p1') },
  { value: 'p2', label: p2.value || t('local.p2') },
  { value: 'random', label: t('common.random') },
])

function start() {
  try {
    if (p1.value.trim()) profile.state.nickname = p1.value.trim()
    profile.state.localName = p2.value.trim()
    const color = white.value === 'random' ? 'random' : white.value === 'p1' ? 'w' : 'b'
    battle.start({
      botId: 'friend',
      color,
      coin: mainCoin(),
      stake: 0,
      minutes: minutes.value,
      mode: mode.value,
      variant: variant.value,
      local: { name: p2.value.trim() || t('botNames.friend'), colors: PALETTES[pal.value], style: style2.value, flip: flip.value },
    })
    router.push('/battle')
  } catch (e) {
    $q.notify({ type: 'negative', message: e.message })
  }
}
</script>

<style scoped lang="scss">
.title {
  font-size: clamp(1.6rem, 3.2vw, 2.3rem);
}
.form {
  max-width: 1100px;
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
}
.pal {
  all: unset;
  cursor: pointer;
  padding: 4px;
  border-radius: 14px;
  border: 2px solid transparent;
  &.on {
    border-color: #4fe3c1;
  }
}
</style>

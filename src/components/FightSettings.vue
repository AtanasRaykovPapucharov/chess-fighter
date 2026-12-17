<script setup>
/** Настройки на боя: скорост, камера, ефекти, тръскане, забавен каданс, надписи... */
import { computed } from 'vue'
import { useQuasar } from 'quasar'
import ModePicker from './ModePicker.vue'
import { useProfileStore, DEFAULT_FIGHT } from '@/stores/profile'
import { t } from '@/i18n'

defineProps({ compact: Boolean })
const profile = useProfileStore()
const $q = useQuasar()
if (!profile.state.fight) profile.state.fight = { ...DEFAULT_FIGHT }
const f = computed(() => profile.state.fight)

const speedOpts = [1, 1.5, 2].map((v) => ({ value: v, label: v + '×' }))
const cameraOpts = computed(() => ['dynamic', 'cinematic', 'classic'].map((v) => ({ value: v, label: t('fight.cameraOpts.' + v) })))
const fxOpts = computed(() => ['low', 'medium', 'high'].map((v) => ({ value: v, label: t('fight.fxOpts.' + v) })))
const engineOpts = computed(() => ['stockfish', 'builtin'].map((v) => ({ value: v, label: t('fight.engineOpts.' + v) })))
const toggles = ['shake', 'slowmo', 'numbers', 'evalBar', 'danger', ...($q.platform.has.touch ? ['haptics'] : [])]
</script>

<template>
  <div class="fight-settings" :class="{ compact }">
    <div v-if="!compact" class="block">
      <div class="label">{{ $t('fight.defaultMode') }}</div>
      <ModePicker v-model="f.mode" />
    </div>

    <div class="grid3">
      <div>
        <div class="label">{{ $t('fight.speed') }}</div>
        <q-btn-toggle v-model="f.speed" spread dense no-caps unelevated rounded toggle-color="primary" class="toggle" :options="speedOpts" />
      </div>
      <div>
        <div class="label">{{ $t('fight.camera') }}</div>
        <q-btn-toggle v-model="f.camera" spread dense no-caps unelevated rounded toggle-color="primary" class="toggle" :options="cameraOpts" />
      </div>
      <div>
        <div class="label">{{ $t('fight.fx') }}</div>
        <q-btn-toggle v-model="f.fx" spread dense no-caps unelevated rounded toggle-color="secondary" toggle-text-color="dark" class="toggle" :options="fxOpts" />
      </div>
    </div>

    <!-- оценка на ходовете – отделно и на видно място -->
    <div class="quality-row row items-center no-wrap q-mt-md" :class="{ on: f.quality }">
      <div class="q-icon-tile"><q-icon name="grading" size="20px" /></div>
      <div class="col q-ml-sm">
        <div class="text-weight-bold">{{ $t('fight.quality') }}</div>
        <div class="text-caption text-muted ellipsis-2-lines">{{ $t('fight.qualityHint') }}</div>
      </div>
      <q-toggle v-model="f.quality" color="secondary" data-quality-toggle />
    </div>

    <div class="engine-row q-mt-md">
      <div class="label">{{ $t('fight.engine') }}</div>
      <div class="row items-center q-gutter-sm no-wrap">
        <q-btn-toggle v-model="f.engine" dense no-caps unelevated rounded toggle-color="primary" class="toggle" :options="engineOpts" data-engine-toggle />
        <router-link to="/licenses" class="lic-link text-caption"><q-icon name="gavel" size="14px" /> GPL-3.0 · {{ $t('lic.link') }}</router-link>
      </div>
      <div class="text-caption text-muted q-mt-xs">{{ $t('fight.engineHint') }}</div>
    </div>

    <div class="switches">
      <q-toggle v-for="k in toggles" :key="k" v-model="f[k]" dense color="secondary" :label="$t('fight.' + k)" class="sw" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.block {
  margin-bottom: 18px;
}
.label {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--cf-muted);
  margin-bottom: 8px;
}
.grid3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.compact .grid3 {
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
}
.toggle {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 14px;
  :deep(.q-btn) {
    font-weight: 700;
    padding: 4px 8px;
  }
}
.switches {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 18px;
}
.compact .switches {
  grid-template-columns: minmax(0, 1fr);
  margin-top: 12px;
  gap: 8px;
}
.lic-link {
  color: #8fe9d4;
  text-decoration: none;
  white-space: nowrap;
}
.quality-row {
  padding: 10px 12px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.07);
  transition: border-color 0.2s, background 0.2s;
  &.on {
    border-color: rgba(79, 227, 193, 0.35);
    background: rgba(79, 227, 193, 0.06);
  }
}
.q-icon-tile {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 12px;
  color: #4fe3c1;
  background: rgba(79, 227, 193, 0.12);
}
.sw {
  font-size: 0.85rem;
}
@media (max-width: 760px) {
  .grid3,
  .switches {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

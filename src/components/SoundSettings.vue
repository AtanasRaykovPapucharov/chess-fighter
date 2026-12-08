<template>
  <div class="sound-settings">
    <div class="row items-center q-mb-sm">
      <div class="section-title">{{ $t('sound.title') }}</div>
      <q-space />
      <q-toggle :model-value="!st.muted" color="secondary" :label="$t('sound.on')" left-label @update:model-value="setS('muted', !$event)" />
    </div>
    <div v-for="k in ['master', 'sfx', 'music', 'voice']" :key="k" class="vol-row row items-center no-wrap" :class="{ off: st.muted }">
      <q-icon :name="VOL_ICON[k]" size="18px" class="q-mr-sm" />
      <div class="vol-label">{{ $t('sound.' + k) }}</div>
      <q-slider
        class="col q-mx-sm"
        :model-value="Math.round(st.vol[k] * 100)"
        :min="0"
        :max="100"
        :step="5"
        color="secondary"
        :disable="st.muted"
        @update:model-value="setVolume(k, $event / 100)"
        @change="sfx.ui()"
      />
      <q-toggle
        v-if="k === 'music' || k === 'voice'"
        dense
        :model-value="st[k]"
        color="secondary"
        :disable="st.muted"
        @update:model-value="setS(k, $event)"
      />
      <span v-else class="vol-num">{{ Math.round(st.vol[k] * 100) }}</span>
    </div>
  </div>
</template>

<script setup>
import { useRoute } from 'vue-router'
import { soundState as st, setSound, setVolume } from '@/fighter/soundState'
import { sfx } from '@/fighter/sfx'

const route = useRoute()
const VOL_ICON = { master: 'volume_up', sfx: 'sports_mma', music: 'music_note', voice: 'record_voice_over' }
const setS = (k, v) => setSound(k, v, { inBattle: route.name === 'battle' })
</script>

<style scoped lang="scss">
.vol-row {
  min-height: 40px;
  &.off {
    opacity: 0.45;
  }
}
.vol-label {
  width: 84px;
  font-weight: 700;
  font-size: 0.82rem;
}
.vol-num {
  width: 30px;
  text-align: right;
  font-size: 0.75rem;
  color: var(--cf-muted);
  font-variant-numeric: tabular-nums;
}
</style>

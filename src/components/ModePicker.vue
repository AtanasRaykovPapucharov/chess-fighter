<script setup>
/** Избор на режим на боя (Класика, Улични правила, Ярост, Внезапна смърт, Желязна воля) */
import { MODES, MODE_KEYS } from '@/engine/modes'
import { sfx } from '@/fighter/sfx'

const model = defineModel({ type: String, default: 'classic' })
defineProps({ dense: Boolean })

function pick(k) {
  model.value = k
  sfx.ui()
}
</script>

<template>
  <div>
  <div class="modes" :class="{ dense }">
    <button
      v-for="k in MODE_KEYS"
      :key="k"
      type="button"
      class="mode"
      :class="{ active: model === k }"
      :style="{ '--mc': MODES[k].color }"
      :data-mode="k"
      @click="pick(k)"
    >
      <div class="row items-center no-wrap">
        <span class="ico"><q-icon :name="MODES[k].icon" size="18px" /></span>
        <span class="name">{{ $t('modes.' + k + '.name') }}</span>
        <q-space />
        <span class="hp">{{ MODES[k].hp }} HP</span>
      </div>
      <div v-if="!dense" class="desc">{{ $t('modes.' + k + '.desc') }}</div>
      <div class="ko">{{ MODES[k].koByHp ? $t('modes.koHp') : $t('modes.koMate') }}</div>
    </button>
  </div>
  <div v-if="dense" class="dense-desc" :style="{ '--mc': MODES[model]?.color }">
    <q-icon name="info" size="14px" /> {{ $t('modes.' + model + '.desc') }}
  </div>
  </div>
</template>

<style scoped lang="scss">
.modes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 8px;
}
.modes.dense {
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
}
.mode {
  all: unset;
  box-sizing: border-box;
  cursor: pointer;
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.07);
  transition:
    background 0.2s,
    border-color 0.2s,
    transform 0.15s;
  &:hover {
    background: rgba(255, 255, 255, 0.07);
    transform: translateY(-1px);
  }
  &.active {
    background: color-mix(in srgb, var(--mc) 14%, rgba(255, 255, 255, 0.03));
    border-color: color-mix(in srgb, var(--mc) 70%, transparent);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--mc) 35%, transparent), 0 8px 24px -14px var(--mc);
  }
}
.ico {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 9px;
  margin-right: 8px;
  color: var(--mc);
  background: color-mix(in srgb, var(--mc) 16%, transparent);
}
.name {
  font-weight: 800;
  font-size: 0.86rem;
}
.hp {
  font-size: 0.7rem;
  font-weight: 800;
  color: var(--mc);
  margin-left: 6px;
  white-space: nowrap;
}
.desc {
  margin-top: 6px;
  font-size: 0.74rem;
  line-height: 1.35;
  color: var(--cf-muted);
}
.dense-desc {
  margin-top: 8px;
  font-size: 0.76rem;
  color: var(--cf-muted);
  .q-icon {
    color: var(--mc);
    vertical-align: -2px;
  }
}
.ko {
  margin-top: 6px;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  opacity: 0.75;
}
</style>

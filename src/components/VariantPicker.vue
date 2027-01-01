<script setup>
/** Избор на шахматен вариант: класически, Chess960, Цар на хълма, Свободна подредба */
import { VARIANTS, VARIANT_KEYS } from '@/engine/variants'
defineProps({ modelValue: { type: String, default: 'standard' } })
defineEmits(['update:modelValue'])
</script>

<template>
  <div class="variants">
    <button
      v-for="k in VARIANT_KEYS"
      :key="k"
      type="button"
      class="var"
      :class="{ on: modelValue === k }"
      :style="{ '--vc': VARIANTS[k].color }"
      :data-variant="k"
      @click="$emit('update:modelValue', k)"
    >
      <q-icon :name="VARIANTS[k].icon" size="20px" />
      <div class="txt">
        <div class="name">{{ $t('variants.' + k + '.name') }}</div>
        <div class="desc">{{ $t('variants.' + k + '.desc') }}</div>
      </div>
    </button>
  </div>
</template>

<style scoped lang="scss">
.variants {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
@media (max-width: 600px) {
  .variants {
    grid-template-columns: minmax(0, 1fr);
  }
}
.var {
  all: unset;
  box-sizing: border-box;
  cursor: pointer;
  display: flex;
  gap: 8px;
  align-items: flex-start;
  padding: 10px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: var(--vc);
  &.on {
    background: color-mix(in srgb, var(--vc) 14%, transparent);
    border-color: var(--vc);
  }
  .txt {
    color: var(--cf-text);
    min-width: 0;
  }
  .name {
    font-weight: 800;
    font-size: 0.85rem;
  }
  .desc {
    font-size: 0.7rem;
    color: var(--cf-muted);
    line-height: 1.3;
  }
}
</style>

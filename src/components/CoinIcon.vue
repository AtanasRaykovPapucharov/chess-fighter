<template>
  <span class="coin" :style="{ '--c': meta.color, width: size + 'px', height: size + 'px', fontSize: size * 0.52 + 'px' }">
    {{ meta.symbol }}
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { COINS } from '@/stores/wallet'
const props = defineProps({ coin: { type: String, required: true }, size: { type: Number, default: 28 } })
const meta = computed(() => COINS[props.coin] || { symbol: '¤', color: '#999' })
</script>

<style scoped>
.coin {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-weight: 800;
  color: #12132b;
  background: radial-gradient(circle at 30% 25%, #fff 0%, var(--c) 45%, color-mix(in srgb, var(--c), #000 25%) 100%);
  box-shadow: 0 4px 14px -4px var(--c);
  flex-shrink: 0;
}
</style>

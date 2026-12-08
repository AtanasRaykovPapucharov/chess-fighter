<script setup>
import { computed } from 'vue'
import { fmtEval } from '@/utils/format'

const props = defineProps({
  cp: { type: Number, default: 0 }, // POV белите
  mateIn: { type: Number, default: null },
  flipped: { type: Boolean, default: false }, // true -> черните са долу
})
const whitePct = computed(() => {
  if (props.mateIn) return props.mateIn > 0 ? 100 : 0
  const wp = 1 / (1 + Math.pow(10, -props.cp / 400))
  return Math.max(4, Math.min(96, wp * 100))
})
const label = computed(() => fmtEval(props.cp, props.mateIn))
</script>

<template>
  <div class="eval-bar" :class="{ flipped }">
    <div class="white" :style="{ height: whitePct + '%' }" />
    <div class="lbl" :class="whitePct >= 50 ? 'on-white' : 'on-black'">{{ label }}</div>
  </div>
</template>

<style scoped lang="scss">
.eval-bar {
  position: relative;
  width: 18px;
  border-radius: 10px;
  overflow: hidden;
  background: #2a2654;
  display: flex;
  flex-direction: column-reverse;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.1);
}
.eval-bar.flipped {
  flex-direction: column;
}
.white {
  background: linear-gradient(180deg, #f6f4ff, #d9d3ff);
  transition: height 0.6s cubic-bezier(0.3, 1.2, 0.4, 1);
}
.lbl {
  position: absolute;
  left: 0;
  right: 0;
  text-align: center;
  font-size: 0.55rem;
  font-weight: 800;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  padding: 4px 0;
}
.on-white {
  bottom: 0;
  color: #2a2654;
}
.on-black {
  top: 0;
  color: #f1efff;
}
.flipped .on-white {
  bottom: auto;
  top: 0;
}
.flipped .on-black {
  top: auto;
  bottom: 0;
}
</style>

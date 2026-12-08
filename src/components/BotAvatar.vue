<template>
  <div class="bot-avatar" :style="style">
    <svg viewBox="0 0 64 64">
      <circle cx="32" cy="30" r="15" :fill="colors.skin" />
      <path d="M16 27c2-11 30-11 32 0" :fill="colors.hair || '#2b2040'" />
      <rect x="16" y="24" width="32" height="5" rx="2.5" :fill="colors.band" />
      <path d="M46 26l9-3-2 6z" :fill="colors.band" />
      <ellipse cx="26.5" cy="32" rx="2" ry="3" fill="#1b1733" />
      <ellipse cx="37.5" cy="32" rx="2" ry="3" fill="#1b1733" />
      <path d="M14 64c2-12 8-17 18-17s16 5 18 17z" :fill="colors.primary" />
      <path d="M27 47l5 8 5-8" fill="none" :stroke="colors.secondary" stroke-width="3" />
    </svg>
    <div v-if="piece" class="piece">{{ piece }}</div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
const props = defineProps({
  colors: { type: Object, required: true },
  size: { type: Number, default: 56 },
  piece: { type: String, default: '' },
})
const style = computed(() => ({
  width: props.size + 'px',
  height: props.size + 'px',
  background: `radial-gradient(circle at 50% 30%, ${props.colors.band}55, ${props.colors.primary}22 70%)`,
  borderColor: props.colors.band + '88',
}))
</script>

<style scoped>
.bot-avatar {
  position: relative;
  border-radius: 30%;
  border: 2px solid;
  overflow: hidden;
  flex-shrink: 0;
}
.bot-avatar svg {
  width: 100%;
  height: 100%;
  display: block;
}
.piece {
  position: absolute;
  right: 2px;
  bottom: 0;
  font-size: 18px;
  line-height: 1;
  filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.5));
}
</style>

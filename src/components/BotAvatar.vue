<template>
  <div class="bot-avatar" :style="wrapStyle">
    <svg viewBox="0 0 64 64">
      <!-- тяло -->
      <path d="M14 64c2-12 8-17 18-17s16 5 18 17z" :fill="shirt" />
      <path v-if="lapels" d="M27 47l5 8 5-8" fill="none" :stroke="colors.secondary" stroke-width="3" />
      <circle v-if="fstyle === 'muaythai'" cx="19" cy="57" r="3" :fill="colors.band" />
      <!-- глава -->
      <template v-if="fstyle === 'ninja'">
        <circle cx="32" cy="30" r="16" :fill="colors.primary" />
        <rect x="18" y="26" width="28" height="9" rx="4.5" :fill="colors.skin" />
        <ellipse cx="26.5" cy="30.5" rx="2" ry="2.6" fill="#1b1733" />
        <ellipse cx="37.5" cy="30.5" rx="2" ry="2.6" fill="#1b1733" />
        <rect x="16" y="21" width="32" height="4" rx="2" :fill="colors.band" />
        <path d="M46 23l9-4-1 6z" :fill="colors.band" />
      </template>
      <template v-else>
        <circle cx="32" cy="30" r="15" :fill="colors.skin" />
        <path d="M16 27c2-11 30-11 32 0" :fill="colors.hair || '#2b2040'" />
        <rect v-if="headband" x="16" y="24" width="32" :height="fstyle === 'muaythai' ? 6 : 5" rx="2.5" :fill="fstyle === 'muaythai' ? colors.secondary : colors.band" />
        <path v-if="headband && fstyle !== 'muaythai'" d="M46 26l9-3-2 6z" :fill="colors.band" />
        <ellipse cx="26.5" cy="32" rx="2" ry="3" fill="#1b1733" />
        <ellipse cx="37.5" cy="32" rx="2" ry="3" fill="#1b1733" />
      </template>
    </svg>
    <div v-if="badge" class="badge"><q-icon :name="badge" size="13px" /></div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { STYLES } from '@/fighter/styles'

const props = defineProps({
  colors: { type: Object, required: true },
  size: { type: Number, default: 56 },
  fstyle: { type: String, default: 'mixed' },
  showStyle: Boolean,
})
const bare = computed(() => ['boxing', 'muaythai'].includes(props.fstyle))
const shirt = computed(() => (bare.value ? props.colors.skin : props.colors.primary))
const lapels = computed(() => ['mixed', 'karate', 'taekwondo'].includes(props.fstyle))
const headband = computed(() => ['mixed', 'karate', 'muaythai'].includes(props.fstyle))
const badge = computed(() => (props.showStyle ? STYLES[props.fstyle]?.icon : ''))
const wrapStyle = computed(() => ({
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
.badge {
  position: absolute;
  right: 1px;
  bottom: 1px;
  width: 17px;
  height: 17px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(15, 16, 38, 0.85);
  color: #fff;
}
</style>

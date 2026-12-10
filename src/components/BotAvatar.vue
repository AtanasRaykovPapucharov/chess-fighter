<template>
  <div class="bot-avatar" :style="wrapStyle">
    <svg viewBox="0 0 64 64">
      <!-- тяло -->
      <path d="M14 64c2-12 8-17 18-17s16 5 18 17z" :fill="shirt" />
      <path v-if="lapels" d="M27 47l5 8 5-8" fill="none" :stroke="colors.secondary" stroke-width="3" />
      <circle v-if="fs === 'muaythai'" cx="19" cy="57" r="3" :fill="colors.band" />
      <!-- глава -->
      <template v-if="fs === 'ninja'">
        <circle cx="32" cy="30" r="16" :fill="colors.primary" />
        <rect x="18" y="26" width="28" height="9" rx="4.5" :fill="colors.skin" />
        <ellipse cx="26.5" cy="30.5" rx="2" ry="2.6" fill="#1b1733" />
        <ellipse cx="37.5" cy="30.5" rx="2" ry="2.6" fill="#1b1733" />
        <rect x="16" y="21" width="32" height="4" rx="2" :fill="colors.band" />
        <path d="M46 23l9-4-1 6z" :fill="colors.band" />
      </template>
      <template v-else>
        <!-- коса зад главата -->
        <circle v-if="L.hair === 'afro'" cx="32" cy="25" r="20" :fill="hairC" />
        <rect v-if="L.hair === 'long'" x="15" y="22" width="34" height="27" rx="11" :fill="hairC" />
        <circle cx="32" cy="30" r="15" :fill="colors.skin" />
        <!-- коса отгоре -->
        <path v-if="['spiky', 'short', 'ponytail', 'bun', 'long', 'braids'].includes(L.hair)" d="M16 27c2-11 30-11 32 0" :fill="hairC" />
        <path v-if="L.hair === 'buzz' || L.hair === 'mohawk'" d="M17.5 25c3-8 26-8 29 0" :fill="hairC" opacity="0.75" />
        <rect v-if="L.hair === 'mohawk'" x="29" y="8" width="6" height="17" rx="3" :fill="hairC" />
        <path v-if="L.hair === 'spiky'" d="M20 19l2-8 4 6 4-8 4 8 4-6 2 8z" :fill="hairC" />
        <circle v-if="L.hair === 'bun'" cx="32" cy="12" r="5.5" :fill="hairC" />
        <ellipse v-if="L.hair === 'ponytail'" cx="49" cy="32" rx="4" ry="9" :fill="hairC" />
        <template v-if="L.hair === 'braids'">
          <circle v-for="k in 3" :key="'l' + k" :cx="15" :cy="32 + k * 6" :r="3.4 - k * 0.4" :fill="hairC" />
          <circle v-for="k in 3" :key="'r' + k" :cx="49" :cy="32 + k * 6" :r="3.4 - k * 0.4" :fill="hairC" />
        </template>
        <rect v-if="headband" x="16" y="24" width="32" :height="fs === 'muaythai' ? 6 : 5" rx="2.5" :fill="fs === 'muaythai' ? colors.secondary : colors.band" />
        <path v-if="headband && fs !== 'muaythai'" d="M46 26l9-3-2 6z" :fill="colors.band" />
        <!-- лице -->
        <ellipse cx="26.5" cy="32" rx="2" ry="3" fill="#1b1733" />
        <ellipse cx="37.5" cy="32" rx="2" ry="3" fill="#1b1733" />
        <line x1="23.5" :y1="27.5 + browTilt" x2="29.5" :y2="27.5 - browTilt" :stroke="hairC" stroke-width="1.6" stroke-linecap="round" />
        <line x1="34.5" :y1="27.5 - browTilt" x2="40.5" :y2="27.5 + browTilt" :stroke="hairC" stroke-width="1.6" stroke-linecap="round" />
        <path v-if="L.beard === 'beard'" d="M18.5 33c2 9 7 12 13.5 12s11.5-3 13.5-12c-3 4-7 5-13.5 5s-10.5-1-13.5-5z" :fill="hairC" />
        <ellipse v-if="L.beard === 'goatee'" cx="32" cy="43" rx="3.2" ry="2.6" :fill="hairC" />
        <rect v-if="['beard', 'goatee', 'mustache'].includes(L.beard)" x="27" y="37" width="10" height="2.4" rx="1.2" :fill="hairC" />
        <!-- женска фигура: мигли и устни -->
        <template v-if="L.figure === 'f'">
          <path d="M24 29.3l-1.6-1.4M25.6 28.6l-0.9-1.8M40 29.3l1.6-1.4M38.4 28.6l0.9-1.8" stroke="#1b1733" stroke-width="1" stroke-linecap="round" />
          <path d="M29 39.2c1.8 1.4 4.2 1.4 6 0c-1 -0.6 -2 -0.4 -3 0c-1 -0.4 -2 -0.6 -3 0z" fill="#b8505e" />
        </template>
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
  look: { type: Object, default: () => ({}) },
})
const L = computed(() => ({ hair: 'spiky', beard: 'none', brows: 'fierce', ...props.look }))
const hairC = computed(() => props.colors.hair || '#2b2040')
// свиреп: вътрешните краища надолу; добродушен: нагоре
const browTilt = computed(() => ({ fierce: -1.3, neutral: 0, calm: 1 })[L.value.brows] ?? 0)
// "неизвестен стил" изглежда като нинджа (с качулка)
const fs = computed(() => (STYLES[props.fstyle]?.mystery ? 'ninja' : props.fstyle))
const bare = computed(() => ['boxing', 'muaythai'].includes(fs.value))
const shirt = computed(() => (bare.value ? props.colors.skin : props.colors.primary))
const lapels = computed(() => ['mixed', 'karate', 'taekwondo'].includes(fs.value))
const headband = computed(() => {
  const hb = props.look?.headband || 'auto'
  return hb === 'auto' ? ['mixed', 'karate', 'muaythai'].includes(fs.value) : hb === 'on'
})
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

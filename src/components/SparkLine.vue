<template>
  <svg :viewBox="`0 0 ${w} ${h}`" class="spark" preserveAspectRatio="none">
    <defs>
      <linearGradient :id="gid" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" :stop-color="color" stop-opacity="0.35" />
        <stop offset="1" :stop-color="color" stop-opacity="0" />
      </linearGradient>
    </defs>
    <path :d="area" :fill="`url(#${gid})`" />
    <path :d="line" fill="none" :stroke="color" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
  </svg>
</template>

<script setup>
import { computed } from 'vue'
const props = defineProps({ data: { type: Array, default: () => [] }, color: { type: String, default: '#8b7cff' } })
const w = 160
const h = 48
const gid = 'sg' + Math.random().toString(36).slice(2, 8)
const pts = computed(() => {
  const d = props.data
  if (d.length < 2) return []
  const min = Math.min(...d)
  const max = Math.max(...d)
  const span = max - min || 1
  return d.map((v, i) => [(i / (d.length - 1)) * w, h - 4 - ((v - min) / span) * (h - 8)])
})
const line = computed(() => pts.value.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(''))
const area = computed(() => (pts.value.length ? line.value + `L${w},${h}L0,${h}Z` : ''))
</script>

<style scoped>
.spark {
  width: 100%;
  height: 48px;
  display: block;
}
</style>

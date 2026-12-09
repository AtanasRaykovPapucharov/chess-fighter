<script setup>
/**
 * Разбор на партията: графика на шанса за победа (от гледна точка на играча) след всеки ход.
 * Червените точки са грешките на играча. Клик върху графиката -> скок до хода.
 */
import { computed } from 'vue'
import { QUALITY } from '@/engine/combat'

const props = defineProps({
  log: { type: Array, default: () => [] },
  playerColor: { type: String, default: 'w' },
  active: { type: Number, default: -1 }, // индекс на текущия ход в log
})
const emit = defineEmits(['select'])
const W = 600
const H = 110

const pts = computed(() =>
  props.log.map((e, i) => {
    let cp = e.mate != null && e.mate !== 0 ? Math.sign(e.mate) * 1500 : Math.max(-1500, Math.min(1500, e.ev ?? 0))
    if (props.playerColor === 'b') cp = -cp
    const wp = 1 / (1 + Math.pow(10, -cp / 400))
    return { i, x: props.log.length > 1 ? (i / (props.log.length - 1)) * W : W / 2, y: (1 - wp) * H, e }
  }),
)
const has = computed(() => props.log.some((e) => e.ev != null || e.mate != null))
const line = computed(() => pts.value.map((p, k) => (k ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' '))
const area = computed(() => (pts.value.length ? `M0 ${H / 2} ` + pts.value.map((p) => `L${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ` L${W} ${H / 2} Z` : ''))
const bad = computed(() => pts.value.filter((p) => p.e.side === 'player' && ['mistake', 'blunder', 'inaccuracy'].includes(p.e.quality)))
const cur = computed(() => pts.value[props.active] || null)

function click(ev) {
  const r = ev.currentTarget.getBoundingClientRect()
  const k = Math.round(((ev.clientX - r.left) / r.width) * Math.max(0, props.log.length - 1))
  emit('select', Math.max(0, Math.min(props.log.length - 1, k)))
}
</script>

<template>
  <div v-if="has" class="graph" data-eval-graph>
    <svg :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none" @click="click">
      <defs>
        <clipPath id="cf-top"><rect x="0" y="0" :width="W" :height="H / 2" /></clipPath>
        <clipPath id="cf-bot"><rect x="0" :y="H / 2" :width="W" :height="H / 2" /></clipPath>
      </defs>
      <rect :width="W" :height="H" fill="rgba(255,255,255,0.03)" />
      <path :d="area" fill="rgba(79,227,160,0.28)" clip-path="url(#cf-top)" />
      <path :d="area" fill="rgba(255,107,129,0.25)" clip-path="url(#cf-bot)" />
      <line x1="0" :y1="H / 2" :x2="W" :y2="H / 2" stroke="rgba(255,255,255,0.18)" stroke-dasharray="4 4" />
      <path :d="line" fill="none" stroke="#e9e6ff" stroke-width="1.6" vector-effect="non-scaling-stroke" />
      <line v-if="cur" :x1="cur.x" y1="0" :x2="cur.x" :y2="H" stroke="#8b7cff" stroke-width="2" vector-effect="non-scaling-stroke" />
    </svg>
    <!-- точки на грешките (HTML, за да не се разтягат) -->
    <div
      v-for="p in bad"
      :key="p.i"
      class="dot"
      :style="{ left: (p.x / W) * 100 + '%', top: (p.y / H) * 100 + '%', background: QUALITY[p.e.quality]?.color }"
      :title="p.e.san"
      @click.stop="emit('select', p.i)"
    />
  </div>
</template>

<style scoped>
.graph {
  position: relative;
  height: 110px;
  border-radius: 14px;
  overflow: hidden;
  cursor: pointer;
}
svg {
  width: 100%;
  height: 100%;
  display: block;
}
.dot {
  position: absolute;
  width: 10px;
  height: 10px;
  margin: -5px 0 0 -5px;
  border-radius: 50%;
  border: 2px solid #1a1a40;
  cursor: pointer;
}
</style>

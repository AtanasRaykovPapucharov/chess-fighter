<script setup>
/**
 * Свободна подредба: играчите се редуват и поставят фигурите от първия си ред.
 * Избери фигура отгоре и натисни празно поле на своя първи ред (светещите полета).
 */
import { ref, computed, watch } from 'vue'
import ChessBoard from './ChessBoard.vue'
import { allowedFiles, setupFen, squareOf, PIECE_ORDER } from '@/engine/placement'
import { pieceUrl } from '@/utils/themes'

const props = defineProps({
  setup: { type: Object, required: true },
  orientation: { type: String, default: 'white' },
  humanSides: { type: Array, default: () => ['w'] }, // кои страни подрежда човек (двама играчи – и двете)
  busy: Boolean, // компютърът мисли
  lastPlaced: { type: String, default: null }, // поле на последно поставената фигура
  theme: String,
  pieces: String,
  speed: String,
  coords: Boolean,
})
const emit = defineEmits(['place'])

const side = computed(() => props.setup.turn)
const human = computed(() => props.humanSides.includes(side.value) && !props.busy)
const pool = computed(() => props.setup.pool[side.value] || [])
const counts = computed(() => {
  const c = {}
  for (const p of pool.value) c[p] = (c[p] || 0) + 1
  return c
})
const selected = ref(null)
// при смяна на реда – избира се първата налична фигура (по-малко докосвания)
watch(
  () => [side.value, pool.value.length, human.value],
  () => {
    if (!human.value) return (selected.value = null)
    if (!selected.value || !counts.value[selected.value]) selected.value = PIECE_ORDER.find((p) => counts.value[p]) || null
  },
  { immediate: true },
)
const targets = computed(() => (human.value && selected.value ? allowedFiles(props.setup, side.value, selected.value) : []))
const fen = computed(() => setupFen(props.setup))
const last = computed(() => (props.lastPlaced ? { from: props.lastPlaced, to: props.lastPlaced } : null))
const pieceSet = computed(() => props.pieces || 'classic')
const noMoves = () => []

/** позиция на полето върху дъската (проценти) според ориентацията */
function cellStyle(file) {
  const rank = side.value === 'w' ? 0 : 7
  const col = props.orientation === 'white' ? file : 7 - file
  const row = props.orientation === 'white' ? 7 - rank : rank
  return { left: col * 12.5 + '%', top: row * 12.5 + '%' }
}
function put(file) {
  if (!human.value || !selected.value || !targets.value.includes(file)) return
  emit('place', { side: side.value, piece: selected.value, file })
}
</script>

<template>
  <div class="placement" data-placement>
    <div class="palette row items-center no-wrap" :class="{ waiting: !human }">
      <button
        v-for="p in PIECE_ORDER"
        :key="p"
        type="button"
        class="pp"
        :class="{ on: selected === p, gone: !counts[p] }"
        :disabled="!human || !counts[p]"
        :data-piece="p"
        :aria-label="$t('placement.piece.' + p)"
        @click="selected = p"
      >
        <img :src="pieceUrl(pieceSet, side, p)" alt="" draggable="false" />
        <span v-if="counts[p] > 1" class="cnt">×{{ counts[p] }}</span>
      </button>
    </div>
    <div class="pb-board">
      <ChessBoard :fen="fen" :orientation="orientation" :interactive="false" :legal-moves="noMoves" :last-move="last" :theme="theme" :pieces="pieces" :speed="speed" :coords="coords" />
      <div class="overlay">
        <button
          v-for="f in targets"
          :key="f"
          type="button"
          class="cell"
          :style="cellStyle(f)"
          :data-place-square="squareOf(side, f)"
          :aria-label="squareOf(side, f)"
          @click="put(f)"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.placement {
  width: 100%;
}
.palette {
  gap: 6px;
  margin-bottom: 8px;
  padding: 6px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--cf-border);
  justify-content: center;
  &.waiting {
    opacity: 0.55;
  }
}
.pp {
  all: unset;
  box-sizing: border-box;
  position: relative;
  flex: 1 1 0;
  max-width: 64px;
  aspect-ratio: 1;
  border-radius: 12px;
  cursor: pointer;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid transparent;
  transition: transform 0.15s, border-color 0.15s, background 0.15s;
  img {
    width: 78%;
    height: 78%;
    pointer-events: none;
  }
  &.on {
    border-color: #4fe3c1;
    background: rgba(79, 227, 193, 0.14);
    transform: translateY(-2px);
  }
  &.gone {
    opacity: 0.2;
    cursor: default;
  }
  &:focus-visible {
    outline: 2px solid #8b7cff;
  }
  .cnt {
    position: absolute;
    right: 3px;
    bottom: 1px;
    font-size: 0.68rem;
    font-weight: 800;
    color: var(--cf-text);
  }
}
.pb-board {
  position: relative;
}
.overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.cell {
  all: unset;
  pointer-events: auto;
  position: absolute;
  width: 12.5%;
  height: 12.5%;
  cursor: pointer;
  box-sizing: border-box;
  border-radius: 6px;
  background: radial-gradient(circle, rgba(79, 227, 193, 0.55) 0 18%, transparent 19%);
  box-shadow: inset 0 0 0 2px rgba(79, 227, 193, 0.55);
  animation: cellPulse 1.4s ease-in-out infinite;
  &:hover {
    background: rgba(79, 227, 193, 0.3);
  }
}
@keyframes cellPulse {
  50% {
    box-shadow: inset 0 0 0 3px rgba(79, 227, 193, 0.9);
  }
}
</style>

<script setup>
/**
 * Шахматна дъска (gchessboard web component) – надградена версия на приложения ChessBoard.vue.
 *  - легални цели при влачене (movestart -> setTargets)
 *  - валидиране на хода (moveend -> preventDefault при невалиден)
 *  - диалог за промоция
 *  - маркиране на последния ход, шах и значка за качеството на хода
 */
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import 'gchessboard'
import { boardVars, ensurePieceStyles, ANIM_SPEEDS } from '@/utils/themes'

defineOptions({ name: 'ChessBoard' })

const props = defineProps({
  fen: { type: String, required: true },
  orientation: { type: String, default: 'white' },
  turn: { type: String, default: 'white' },
  interactive: { type: Boolean, default: true },
  /** (from) => [{ to, promotion }] – легалните ходове от поле */
  legalMoves: { type: Function, required: true },
  lastMove: { type: Object, default: null },
  checkSquare: { type: String, default: null },
  badge: { type: Object, default: null }, // { square, text, color }
  hint: { type: Object, default: null }, // { from, to }
  theme: { type: String, default: 'lavender' },
  pieces: { type: String, default: 'classic' },
  speed: { type: String, default: 'fast' },
  coords: { type: Boolean, default: true },
  /** true -> ходът се записва като "премув" (изпълнява се, когато дойде редът ти) */
  premove: Boolean,
  premoveSquares: { type: Object, default: null }, // { from, to }
})
ensurePieceStyles()
const themeStyle = computed(() => boardVars(props.theme))
const animMs = computed(() => String(ANIM_SPEEDS[props.speed]?.ms ?? 110))
const emit = defineEmits(['move', 'premove'])

const board = ref(null)
const promo = ref({ open: false, from: null, to: null, color: 'w' })

function onMoveStart(e) {
  const targets = [...new Set(props.legalMoves(e.detail.from).map((m) => m.to))]
  e.detail.setTargets(targets)
}

function onMoveEnd(e) {
  const { from, to, piece } = e.detail
  const legal = props.legalMoves(from).filter((m) => m.to === to)
  if (!legal.length) {
    e.preventDefault()
    return
  }
  if (props.premove) {
    emit('premove', { from, to, promotion: legal.some((m) => m.promotion) ? 'q' : undefined })
    // връщаме фигурата – премувът само се маркира
    requestAnimationFrame(() => board.value && (board.value.fen = props.fen))
    return
  }
  if (legal.some((m) => m.promotion)) {
    promo.value = { open: true, from, to, color: piece.color === 'white' ? 'w' : 'b' }
    return
  }
  emit('move', { from, to })
}

function choosePromotion(p) {
  const { from, to } = promo.value
  promo.value.open = false
  emit('move', { from, to, promotion: p })
}

function cancelPromotion() {
  if (!promo.value.open) return
  promo.value.open = false
  // връщаме дъската към реалната позиция
  if (board.value) board.value.fen = props.fen
}

// ---- маркировки (слотове на gchessboard се добавят директно в DOM)
function renderMarks() {
  const el = board.value
  if (!el) return
  el.querySelectorAll('[data-cf-mark]').forEach((n) => n.remove())
  const add = (square, cls, html = '', style = {}) => {
    if (!square) return
    const d = document.createElement('div')
    d.setAttribute('slot', square)
    d.setAttribute('data-cf-mark', '')
    d.className = 'cf-mark ' + cls
    Object.assign(d.style, style)
    d.innerHTML = html
    el.appendChild(d)
  }
  if (props.lastMove) {
    add(props.lastMove.from, 'last')
    add(props.lastMove.to, 'last')
  }
  if (props.checkSquare) add(props.checkSquare, 'check')
  if (props.premoveSquares) {
    add(props.premoveSquares.from, 'premove')
    add(props.premoveSquares.to, 'premove')
  }
  if (props.hint) {
    add(props.hint.from, 'hint')
    add(props.hint.to, 'hint')
  }
  if (props.badge?.square) {
    add(props.badge.square, 'badge-wrap', `<span class="cf-badge" style="background:${props.badge.color}">${props.badge.text}</span>`)
  }
}

watch(() => [props.lastMove, props.checkSquare, props.badge, props.hint, props.premoveSquares], () => nextTick(renderMarks), { deep: true })
watch(
  () => props.fen,
  (f) => {
    if (board.value && board.value.fen !== f.split(' ')[0]) board.value.fen = f
  },
)

onMounted(() => {
  const el = board.value
  el.fen = props.fen
  el.addEventListener('movestart', onMoveStart)
  el.addEventListener('moveend', onMoveEnd)
  renderMarks()
})
onBeforeUnmount(() => {
  board.value?.removeEventListener('movestart', onMoveStart)
  board.value?.removeEventListener('moveend', onMoveEnd)
})

const PROMO = [
  { p: 'q', w: '♕', b: '♛', label: 'Царица' },
  { p: 'r', w: '♖', b: '♜', label: 'Топ' },
  { p: 'b', w: '♗', b: '♝', label: 'Офицер' },
  { p: 'n', w: '♘', b: '♞', label: 'Кон' },
]
</script>

<template>
  <div class="cf-board-wrap" :class="{ locked: !interactive }">
    <g-chess-board
      ref="board"
      class="cf-board"
      :class="'pieces-' + pieces"
      :style="themeStyle"
      :interactive="interactive"
      :orientation="orientation"
      :turn="turn"
      :animation-duration="animMs"
      :coordinates="coords ? 'inside' : 'hidden'"
    />
    <q-dialog v-model="promo.open" @hide="cancelPromotion">
      <q-card class="q-pa-md promo-card">
        <div class="section-title q-mb-sm text-center">Промоция!</div>
        <div class="text-muted text-center q-mb-md">Избери в какво да се превърне пешката</div>
        <div class="row q-gutter-sm justify-center">
          <q-btn
            v-for="x in PROMO"
            :key="x.p"
            class="promo-btn"
            unelevated
            @click="choosePromotion(x.p)"
          >
            <div class="column items-center">
              <span class="promo-piece">{{ promo.color === 'w' ? x.w : x.b }}</span>
              <span class="text-caption">{{ x.label }}</span>
            </div>
          </q-btn>
        </div>
      </q-card>
    </q-dialog>
  </div>
</template>

<style scoped lang="scss">
.cf-board-wrap {
  width: 100%;
  border-radius: 18px;
  overflow: hidden;
  box-shadow:
    0 20px 50px -20px rgba(0, 0, 0, 0.8),
    0 0 0 1px rgba(255, 255, 255, 0.08);
  transition: filter 0.3s ease;
}
.cf-board-wrap.locked {
  filter: saturate(0.85);
}
.cf-board {
  display: block;
  width: 100%;
  --coords-font-family: 'Manrope', sans-serif;
  --coords-font-size: 0.68rem;
  --inner-border-color: transparent;
}
.promo-card {
  min-width: 320px;
}
.promo-btn {
  background: rgba(255, 255, 255, 0.07);
  border-radius: 16px;
  padding: 8px 12px;
}
.promo-piece {
  font-size: 2.4rem;
  line-height: 1.1;
}
</style>

<style lang="scss">
/* слотнатите елементи са в light DOM -> глобални стилове */
.cf-mark {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.cf-mark.last {
  background: rgba(255, 214, 102, 0.38);
}
.cf-mark.check {
  background: radial-gradient(circle, rgba(255, 70, 100, 0.9) 0%, rgba(255, 70, 100, 0.45) 45%, transparent 72%);
}
.cf-mark.premove {
  background: rgba(122, 184, 255, 0.55);
  box-shadow: inset 0 0 0 3px rgba(160, 205, 255, 0.95);
}
.cf-mark.hint {
  background: rgba(79, 227, 193, 0.45);
  box-shadow: inset 0 0 0 3px rgba(79, 227, 193, 0.9);
}
.cf-mark.badge-wrap {
  z-index: 3;
}
.cf-badge {
  position: absolute;
  top: -6%;
  right: -6%;
  min-width: 42%;
  height: 42%;
  padding: 0 4%;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  font: 800 clamp(9px, 1.3vw, 14px) / 1 'Manrope', sans-serif;
  color: #10112a;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.45);
  border: 2px solid rgba(255, 255, 255, 0.85);
  animation: cf-pop 0.35s cubic-bezier(0.2, 1.6, 0.4, 1);
}
@keyframes cf-pop {
  from {
    transform: scale(0);
  }
  to {
    transform: scale(1);
  }
}
</style>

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
// pending = пешката е на последния ред, но фигурата още не е избрана
// (диалогът може да се затвори и после да се отвори отново с двоен клик)
const promo = ref({ open: false, pending: false, from: null, to: null, color: 'w' })

function onMoveStart(e) {
  if (promo.value.pending) {
    // докато чака избор на фигура, дъската не позволява други ходове
    e.detail.setTargets([])
    return
  }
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
    promo.value = { open: true, pending: true, from, to, color: piece.color === 'white' ? 'w' : 'b' }
    return
  }
  emit('move', { from, to })
}

function choosePromotion(p) {
  const { from, to } = promo.value
  promo.value.open = false
  promo.value.pending = false
  emit('move', { from, to, promotion: p })
}

/** Двоен клик върху дъската -> диалогът за промоция се отваря отново */
function reopenPromotion() {
  if (promo.value.pending && !promo.value.open) promo.value.open = true
}

/** Отказ от промоцията – пешката се връща на мястото си */
function cancelPromotion() {
  promo.value.open = false
  promo.value.pending = false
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
    promo.value.pending = false
    promo.value.open = false
    if (board.value && board.value.fen !== f.split(' ')[0]) board.value.fen = f
  },
)
// дъската е заключена (напр. край на битката) -> отменяме чакащата промоция
watch(
  () => props.interactive,
  (on) => {
    if (!on && promo.value.pending) cancelPromotion()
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
  { p: 'q', w: '♕', b: '♛' },
  { p: 'r', w: '♖', b: '♜' },
  { p: 'b', w: '♗', b: '♝' },
  { p: 'n', w: '♘', b: '♞' },
]
</script>

<template>
  <div class="cf-board-wrap" :class="{ locked: !interactive }" @dblclick="reopenPromotion">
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
    <transition name="fade">
      <div v-if="promo.pending && !promo.open" class="promo-pending row items-center no-wrap" @dblclick.stop>
        <q-icon name="touch_app" size="18px" class="q-mr-xs" />
        <span class="ellipsis">{{ $t('board.promoAgain') }}</span>
        <q-btn dense unelevated no-caps class="q-ml-sm pp-btn" :label="$t('board.promoChoose')" @click="promo.open = true" />
        <q-btn dense flat round size="sm" icon="undo" class="q-ml-xs" @click="cancelPromotion">
          <q-tooltip>{{ $t('board.promoCancel') }}</q-tooltip>
        </q-btn>
      </div>
    </transition>
    <q-dialog v-model="promo.open">
      <q-card class="q-pa-md promo-card">
        <div class="section-title q-mb-sm text-center">{{ $t('board.promo') }}</div>
        <div class="text-muted text-center q-mb-md">{{ $t('board.promoText') }}</div>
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
              <span class="text-caption">{{ $t('pieceNames.' + x.p) }}</span>
            </div>
          </q-btn>
        </div>
      </q-card>
    </q-dialog>
  </div>
</template>

<style scoped lang="scss">
.cf-board-wrap {
  position: relative;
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
.promo-pending {
  position: absolute;
  left: 50%;
  bottom: 10px;
  transform: translateX(-50%);
  z-index: 50;
  max-width: calc(100% - 20px);
  padding: 6px 8px 6px 12px;
  border-radius: 99px;
  font-size: 0.8rem;
  font-weight: 700;
  color: #fff;
  background: rgba(16, 14, 40, 0.88);
  border: 1px solid rgba(139, 124, 255, 0.55);
  box-shadow: 0 10px 30px -12px rgba(0, 0, 0, 0.9);
  backdrop-filter: blur(6px);
}
.pp-btn {
  background: linear-gradient(135deg, #8b7cff, #4fe3c1);
  color: #10112a;
  font-weight: 800;
  border-radius: 99px;
  padding: 0 10px;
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

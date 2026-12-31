<script setup>
import CfDialog from './CfDialog.vue'
/**
 * Шахматна дъска (gchessboard web component) – надградена версия на приложения ChessBoard.vue.
 *  - легални цели при влачене (movestart -> setTargets)
 *  - валидиране на хода (moveend -> preventDefault при невалиден)
 *  - диалог за промоция
 *  - маркиране на последния ход, шах и значка за качеството на хода
 */
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useProfileStore } from '@/stores/profile'
import 'gchessboard'
import { boardVars, ensurePieceStyles, ANIM_SPEEDS } from '@/utils/themes'
import { useTouchLock } from '@/utils/touchLock'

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
  /** Pop-up "Шах и мат!" върху дъската: { title, sub, win } */
  mate: { type: Object, default: null },
  /** Стрелки върху дъската: [{ from, to, color }] (напр. по-добрият ход в разбора) */
  arrows: { type: Array, default: () => [] },
})
const uidA = Math.random().toString(36).slice(2, 7)
ensurePieceStyles()
// предпочитания на играча за дъската (точки, последен ход, автоматична царица)
const profile = useProfileStore()
const prefs = computed(() => profile.state.board || {})
const themeStyle = computed(() => boardVars(props.theme))
const animMs = computed(() => String(ANIM_SPEEDS[props.speed]?.ms ?? 110))
const emit = defineEmits(['move', 'premove'])
// телефон: заключена дъска – превърта се през нея, ходът се прави с докосване (без влачене)
const touchLock = useTouchLock('board')
const touchLocked = computed(() => touchLock.locked.value && props.interactive)
let lockStyle = null
function applyTouchLock() {
  const root = board.value?.shadowRoot
  if (!root) return
  if (!lockStyle) {
    lockStyle = document.createElement('style')
    root.appendChild(lockStyle)
  }
  // вътре в дъската полетата със собствени фигури са touch-action:none – при заключване ги "отпускаме"
  lockStyle.textContent = touchLocked.value ? '[data-square].moveable,.coords,.arrows{touch-action:pan-x pan-y!important}' : ''
}
watch(touchLocked, () => applyTouchLock())
// стрелки: център на полето според ориентацията; върхът спира малко преди центъра на целта
const arrowShapes = computed(() =>
  (props.arrows || [])
    .filter((a) => a?.from && a?.to && a.from !== a.to)
    .map((a, i) => {
      const c = (sq) => {
        const f = sq.charCodeAt(0) - 97
        const r = +sq[1] - 1
        return props.orientation === 'black' ? [7 - f + 0.5, r + 0.5] : [f + 0.5, 7 - r + 0.5]
      }
      const [x1, y1] = c(a.from)
      let [x2, y2] = c(a.to)
      const len = Math.hypot(x2 - x1, y2 - y1)
      x2 -= ((x2 - x1) / len) * 0.32
      y2 -= ((y2 - y1) / len) * 0.32
      return { key: i + a.from + a.to, mid: 'cfarr' + uidA + i, x1, y1, x2, y2, color: a.color || '#4fe3c1' }
    }),
)

const board = ref(null)
// pending = пешката е на последния ред, но фигурата още не е избрана
// (диалогът може да се затвори и после да се отвори отново с двоен клик)
const mateHidden = ref(false)
watch(
  () => props.mate,
  () => (mateHidden.value = false),
)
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
    if (prefs.value.autoQueen) return emit('move', { from, to, promotion: 'q' })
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
  if (props.lastMove && prefs.value.lastMove !== false) {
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

watch(() => [props.lastMove, props.checkSquare, props.badge, props.hint, props.premoveSquares, prefs.value.lastMove], () => nextTick(renderMarks), { deep: true })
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
  applyTouchLock()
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
  <div class="cf-board-wrap" :class="{ locked: !interactive, 'no-dots': prefs.legalDots === false, 'touch-locked': touchLocked }" @dblclick="reopenPromotion">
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
    <!-- стрелки (разбор): координатите са в полета 0..8 -->
    <svg v-if="arrowShapes.length" class="cf-arrows" viewBox="0 0 8 8" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <marker v-for="a in arrowShapes" :id="a.mid" :key="a.mid" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" :fill="a.color" />
        </marker>
      </defs>
      <line v-for="a in arrowShapes" :key="a.key" :x1="a.x1" :y1="a.y1" :x2="a.x2" :y2="a.y2" :stroke="a.color" stroke-width="0.17" stroke-linecap="round" :marker-end="`url(#${a.mid})`" opacity="0.85" />
    </svg>
    <!-- ШАХ И МАТ -->
    <transition name="mate-pop">
      <div v-if="mate && !mateHidden" class="mate-veil" data-mate @click="mateHidden = true">
        <div class="mate-card" :class="{ win: mate.win, lose: mate.win === false }">
          <div v-if="mate.icon" class="mate-icon"><q-icon :name="mate.icon" /></div>
          <div v-else class="mate-king">♚</div>
          <div class="mate-title font-display">{{ mate.title }}</div>
          <div v-if="mate.sub" class="mate-sub">{{ mate.sub }}</div>
          <!-- бутони под надписа (напр. "Към Арена") – кликът по тях не затваря картата -->
          <div v-if="$slots['mate-actions']" class="mate-actions" @click.stop>
            <slot name="mate-actions" />
          </div>
        </div>
      </div>
    </transition>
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
    <CfDialog v-model="promo.open" :title="$t('board.promo')" :subtitle="$t('board.promoText')" icon="upgrade" tone="warning" :width="440">
      <div class="promo-grid">
        <button v-for="x in PROMO" :key="x.p" type="button" class="promo-btn" @click="choosePromotion(x.p)">
          <span class="promo-piece">{{ promo.color === 'w' ? x.w : x.b }}</span>
          <span class="promo-name">{{ $t('pieceNames.' + x.p) }}</span>
        </button>
      </div>
    </CfDialog>
  </div>
</template>

<style scoped lang="scss">
.cf-arrows {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 5;
}
.cf-board-wrap.touch-locked,
.cf-board-wrap.locked {
  /* заключена (телефон) или само за гледане – страницата се превърта през дъската */
  touch-action: pan-x pan-y;
  overscroll-behavior: auto;
}
.cf-board-wrap.no-dots :deep(g-chess-board) {
  --move-target-marker-color-dark-square: transparent;
  --move-target-marker-color-light-square: transparent;
}
.cf-board-wrap {
  position: relative;
  /* влаченето на фигура не превърта страницата (телефон) и не маркира текст */
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  overscroll-behavior: contain;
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
.mate-veil {
  position: absolute;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  cursor: pointer;
  background: radial-gradient(circle at 50% 50%, rgba(10, 8, 30, 0.35), rgba(10, 8, 30, 0.65));
  backdrop-filter: blur(1.5px);
}
.mate-card {
  --mc: #ff6b81;
  min-width: 58%;
  padding: 18px 26px 20px;
  border-radius: 24px;
  text-align: center;
  color: #fff;
  background: linear-gradient(180deg, #24234f, #1a1a40);
  border: 1px solid color-mix(in srgb, var(--mc) 55%, transparent);
  box-shadow:
    0 30px 70px -25px rgba(0, 0, 0, 0.9),
    0 0 40px -10px color-mix(in srgb, var(--mc) 60%, transparent);
  &.win {
    --mc: #4fe3c1;
  }
}
.mate-king {
  font-size: 3.4rem;
  line-height: 1;
  color: var(--mc);
  animation: mate-tilt 1.6s ease-in-out 0.3s both;
}
.mate-icon {
  font-size: 3rem;
  line-height: 1;
  color: var(--mc);
  animation: mate-spin 0.9s cubic-bezier(0.2, 1.4, 0.4, 1) 0.15s both;
}
@keyframes mate-spin {
  from {
    transform: scale(0.3) rotate(-120deg);
    opacity: 0;
  }
}
.mate-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 14px;
  cursor: default;
}
.mate-title {
  margin-top: 6px;
  font-size: clamp(1.4rem, 3.4vw, 2.2rem);
  font-weight: 800;
  letter-spacing: 0.04em;
  color: var(--mc);
}
.mate-sub {
  margin-top: 4px;
  font-size: 0.9rem;
  color: var(--cf-muted);
}
@keyframes mate-tilt {
  0% {
    transform: rotate(0);
  }
  40% {
    transform: rotate(-18deg);
  }
  70% {
    transform: rotate(78deg) translateY(6px);
  }
  100% {
    transform: rotate(90deg) translateY(10px);
  }
}
.mate-pop-enter-active {
  transition: opacity 0.25s ease;
  .mate-card {
    animation: mate-in 0.5s cubic-bezier(0.2, 1.5, 0.4, 1);
  }
}
.mate-pop-leave-active {
  transition: opacity 0.2s ease;
}
.mate-pop-enter-from,
.mate-pop-leave-to {
  opacity: 0;
}
@keyframes mate-in {
  from {
    transform: scale(0.6);
  }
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
.promo-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.promo-btn {
  all: unset;
  box-sizing: border-box;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 4px 8px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition:
    background 0.2s,
    border-color 0.2s,
    transform 0.15s;
  &:hover,
  &:focus-visible {
    background: color-mix(in srgb, var(--dlg-accent, #ffd36e) 14%, rgba(255, 255, 255, 0.04));
    border-color: color-mix(in srgb, var(--dlg-accent, #ffd36e) 60%, transparent);
    transform: translateY(-2px);
  }
}
.promo-piece {
  font-size: 2.5rem;
  line-height: 1.1;
}
.promo-name {
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--cf-muted);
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

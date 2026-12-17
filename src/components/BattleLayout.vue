<script setup>
/**
 * Двупанелно оформление за битка/повторение: дъска | арена, с q-splitter.
 * Бутонът в средата на разделителя разменя страните.
 * Съдържанието се мести с <Teleport> – 3D арената НЕ се пресъздава при размяна.
 */
import { computed, ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useQuasar } from 'quasar'
import { useProfileStore } from '@/stores/profile'
import { sfx } from '@/fighter/sfx'
import { useBattleMode, fitBattle } from '@/utils/battleMode'

const $q = useQuasar()
const profile = useProfileStore()
/**
 * Оформления:
 *  - desktop: дъска | арена (с разделител)
 *  - phone (телефон/таблет изправен): арена отгоре, дъската под нея – всичко се събира в един екран
 *  - land (телефон легнал): дъската отляво на цялата височина, арената и контролите отдясно
 */
const props = defineProps({
  landscape: Boolean, // легнал телефон: дъска | арена (само битката)
  fit: { type: Boolean, default: true }, // телефон: всичко в един екран
  landBack: { type: String, default: '' }, // легнал телефон без горна лента: бутон "назад" под арената
})
const mode = useBattleMode($q, props.landscape)
const splitRef = ref(null)
let raf = 0
function refit() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const root = splitRef.value?.$el?.parentElement
      if (props.fit) fitBattle(root, mode.value)
    }),
  )
}
defineExpose({ refit, mode })
let ro = null
onMounted(() => {
  nextTick(refit)
  setTimeout(refit, 150)
  setTimeout(refit, 700)
  window.addEventListener('resize', refit)
  window.visualViewport?.addEventListener('resize', refit)
  // шрифтове/съдържание, което се появява по-късно (часовник, лента) – дъската се преоразмерява
  ro = new ResizeObserver(refit)
  setTimeout(() => {
    const root = splitRef.value?.$el
    if (root) ro.observe(root)
  }, 200)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  ro?.disconnect()
  window.removeEventListener('resize', refit)
  window.visualViewport?.removeEventListener('resize', refit)
})
watch(mode, refit)
// легнал телефон: без горна/долна лента (всичко за дъската и арената)
watch(
  () => mode.value === 'land',
  (on) => document.documentElement.classList.toggle('cf-battle-land', on),
  { immediate: true },
)
onBeforeUnmount(() => document.documentElement.classList.remove('cf-battle-land'))
const mobile = computed(() => mode.value !== 'desktop')

const uid = Math.random().toString(36).slice(2, 8)
const ids = { before: `cf-pane-a-${uid}`, after: `cf-pane-b-${uid}`, ctl: `cf-pane-ctl-${uid}` }

// по подразбиране: дъската отляво, арената отдясно
const swapped = computed(() => !!profile.state.swapSides)
const split = computed({
  get: () => profile.state.boardSplit ?? 44,
  set: (v) => (profile.state.boardSplit = Math.round(v * 10) / 10),
})
// на телефон арената е отгоре, дъската под нея
const boardInBefore = computed(() => (mode.value === 'phone' ? false : !swapped.value))
const boardTo = computed(() => '#' + (boardInBefore.value ? ids.before : ids.after))
const arenaTo = computed(() => '#' + (boardInBefore.value ? ids.after : ids.before))

function swap() {
  profile.state.swapSides = !swapped.value
  split.value = 100 - split.value
  sfx.ui()
}
</script>

<template>
  <q-splitter
    ref="splitRef"
    v-model="split"
    :limits="[26, 74]"
    class="battle-split"
    :class="{ stacked: mode === 'phone', land: mode === 'land', 'board-first': boardInBefore, fit: fit && mode !== 'desktop' }"
    separator-class="split-sep"
    :disable="mobile"
  >
    <template #before>
      <div :id="ids.before" class="pane" />
    </template>
    <template #separator>
      <div class="sep">
        <div class="grip" />
        <q-btn
          round
          dense
          unelevated
          size="sm"
          icon="swap_horiz"
          class="swap-btn"
          @mousedown.stop
          @touchstart.stop
          @click.stop="swap"
        >
          <q-tooltip>{{ $t('battle.swap') }}</q-tooltip>
        </q-btn>
        <div class="grip" />
      </div>
    </template>
    <template #after>
      <div :id="ids.after" class="pane" />
    </template>
  </q-splitter>

  <Teleport defer :to="boardTo">
    <div class="pane-inner board-side">
      <slot name="board" :mobile="mobile" :mode="mode" :ctl-to="'#' + ids.ctl" />
    </div>
  </Teleport>
  <Teleport defer :to="arenaTo">
    <div class="pane-inner arena-side">
      <slot name="arena" :mobile="mobile" :mode="mode" />
      <!-- легнал телефон: статус и часовници идват тук, под арената -->
      <div v-show="mode === 'land'" :id="ids.ctl" class="land-ctl">
        <q-btn v-if="landBack" flat dense no-caps icon="arrow_back" :label="$t('common.back')" class="land-back" :to="landBack" data-land-back />
      </div>
    </div>
  </Teleport>
</template>

<style scoped lang="scss">
.battle-split {
  height: calc(100vh - 62px - 32px);
  min-height: 560px;
  :deep(.q-splitter__before),
  :deep(.q-splitter__after) {
    overflow: auto;
  }
  :deep(.split-sep) {
    width: 22px;
    background: transparent;
    cursor: col-resize;
  }
}
.pane {
  height: 100%;
}
.sep {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.grip {
  width: 4px;
  height: 46px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.12);
  transition: background 0.2s;
}
.battle-split :deep(.split-sep:hover) .grip {
  background: rgba(139, 124, 255, 0.6);
}
.swap-btn {
  background: linear-gradient(135deg, #8b7cff, #4fe3c1);
  color: #10112a;
  box-shadow: 0 6px 18px -6px rgba(110, 200, 255, 0.7);
  cursor: pointer;
  transition: transform 0.2s;
  &:hover {
    transform: rotate(180deg) scale(1.1);
  }
}
/* легнал телефон: дъската взима цялата височина, арената – останалата ширина */
.battle-split.land {
  height: var(--cf-land-h, calc(100dvh - 16px));
  min-height: 0;
  :deep(.q-splitter__separator) {
    display: none;
  }
  :deep(.q-splitter__panel) {
    overflow: hidden;
    height: var(--cf-land-h, calc(100dvh - 16px));
  }
  .pane {
    height: 100%;
  }
  &.board-first :deep(.q-splitter__before),
  &:not(.board-first) :deep(.q-splitter__after) {
    width: auto !important;
    flex: none;
  }
  &.board-first :deep(.q-splitter__after),
  &:not(.board-first) :deep(.q-splitter__before) {
    width: auto !important;
    flex: 1 1 0;
    min-width: 0;
  }
}
/* мобилно: панелите се нареждат един под друг (арена -> дъска -> ходове) */
.battle-split.stacked {
  height: auto;
  min-height: 0;
  flex-direction: column;
  :deep(.q-splitter__panel) {
    width: 100% !important;
    overflow: visible;
  }
  :deep(.q-splitter__separator) {
    display: none;
  }
  .pane {
    height: auto;
  }
}
</style>

<style lang="scss">
/* teleport-натото съдържание е извън scoped обхвата */
.pane-inner {
  display: flex;
  flex-direction: column;
  gap: 14px;
  height: 100%;
  min-height: 0;
  padding: 2px 6px;
}
.pane-inner.board-side .board-area {
  width: 100%;
  max-width: min(100%, calc(100vh - 250px));
  margin: 0 auto;
}
.battle-split.stacked .pane-inner {
  height: auto;
  gap: 8px;
  padding: 0 2px;
}
/* размерите на дъската и арената на телефон се смятат в BattlePage (--cf-board-w / --cf-arena-h) */
.battle-split.stacked .pane-inner.board-side .board-area {
  max-width: var(--cf-board-area-w, 640px);
}
.battle-split.land .pane-inner {
  gap: 6px;
  padding: 0 4px;
  height: var(--cf-land-h, calc(100dvh - 16px));
}
.battle-split.land .pane-inner.board-side {
  justify-content: center;
}
.battle-split.land .pane-inner.board-side .board-area {
  width: var(--cf-board-area-w, 360px);
  max-width: none;
  margin: 0;
}
/* телефон: височината на арената идва от fitBattle */
.battle-split.stacked.fit .arena-area {
  aspect-ratio: auto;
  height: var(--cf-arena-h, 220px);
  min-height: 0;
  transition: height 0.25s ease;
}
.battle-split.land .arena-area {
  aspect-ratio: auto;
  flex: 1 1 0;
  height: auto;
  min-height: 0;
}
.land-back {
  align-self: flex-start;
  border-radius: 12px;
}
.land-ctl {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
</style>

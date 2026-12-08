<script setup>
/**
 * Двупанелно оформление за битка/повторение: дъска | арена, с q-splitter.
 * Бутонът в средата на разделителя разменя страните.
 * Съдържанието се мести с <Teleport> – 3D арената НЕ се пресъздава при размяна.
 */
import { computed } from 'vue'
import { useQuasar } from 'quasar'
import { useProfileStore } from '@/stores/profile'
import { sfx } from '@/fighter/sfx'

const $q = useQuasar()
const profile = useProfileStore()
const mobile = computed(() => $q.screen.lt.md)

const uid = Math.random().toString(36).slice(2, 8)
const ids = { before: `cf-pane-a-${uid}`, after: `cf-pane-b-${uid}` }

// по подразбиране: дъската отляво, арената отдясно
const swapped = computed(() => !!profile.state.swapSides)
const split = computed({
  get: () => profile.state.boardSplit ?? 44,
  set: (v) => (profile.state.boardSplit = Math.round(v * 10) / 10),
})
// на телефон арената е отгоре, дъската под нея
const boardInBefore = computed(() => (mobile.value ? false : !swapped.value))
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
    v-model="split"
    :limits="[26, 74]"
    class="battle-split"
    :class="{ stacked: mobile }"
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
      <slot name="board" :mobile="mobile" />
    </div>
  </Teleport>
  <Teleport defer :to="arenaTo">
    <div class="pane-inner arena-side">
      <slot name="arena" :mobile="mobile" />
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
}
.battle-split.stacked .pane-inner.board-side .board-area {
  max-width: 640px;
}
</style>

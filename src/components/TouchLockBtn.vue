<script setup>
/** Бутон само с икона: заключено / отключено докосване (телефон) */
import { useTouchLock } from '@/utils/touchLock'
import { t } from '@/i18n'

const props = defineProps({
  kind: { type: String, default: 'board' },
  floating: Boolean, // в ъгъла на 3D изгледа
})
const lock = useTouchLock(props.kind)
</script>

<template>
  <q-btn
    v-if="lock.active"
    flat
    round
    dense
    class="touch-lock tool"
    :class="{ floating, open: !lock.locked.value }"
    :icon="lock.locked.value ? 'lock' : 'lock_open'"
    :aria-label="lock.locked.value ? t('lock.locked') : t('lock.unlocked')"
    :aria-pressed="!lock.locked.value"
    :data-touch-lock="kind"
    @click.stop="lock.toggle()"
  />
</template>

<style scoped>
.touch-lock {
  color: var(--cf-muted);
  transition: color 0.2s, background 0.2s;
}
.touch-lock.open {
  color: #4fe3c1;
}
.touch-lock.floating {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 6;
  background: rgba(14, 14, 38, 0.55);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(255, 255, 255, 0.12);
}
</style>

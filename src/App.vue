<template>
  <router-view />
</template>

<script setup>
/** Настройките на интерфейса (фон, движение, известия) се прилагат за цялото приложение */
import { watchEffect } from 'vue'
import { Notify, useQuasar } from 'quasar'
import { useProfileStore } from '@/stores/profile'

defineOptions({ name: 'App' })
// иконите без префикс (q-icon name="map") се рисуват със заоблените Material Icons Round –
// така браузърът сваля само един шрифт с икони вместо два (~130 KB по-малко)
const $q = useQuasar()
$q.iconMapFn = (name) => (/^[a-z0-9_]+$/.test(name) ? { cls: 'material-icons-round', content: name } : undefined)
const profile = useProfileStore()
const osReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

watchEffect(() => {
  const ui = profile.state.ui || {}
  const root = document.documentElement
  root.dataset.bg = ui.bg || 'night'
  const reduced = ui.motion === 'reduced' || (ui.motion !== 'full' && osReduced)
  root.classList.toggle('cf-reduce-motion', reduced)
  Notify.setDefaults({ position: ui.notify === 'bottom' ? 'bottom' : 'top' })
})
</script>

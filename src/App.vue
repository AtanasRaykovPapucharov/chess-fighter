<template>
  <router-view />
</template>

<script setup>
/** Настройките на интерфейса (фон, движение, известия) се прилагат за цялото приложение */
import { watchEffect } from 'vue'
import { Notify } from 'quasar'
import { useProfileStore } from '@/stores/profile'

defineOptions({ name: 'App' })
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

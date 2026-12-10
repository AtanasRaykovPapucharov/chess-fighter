/**
 * Глобални помощници за шаблоните:
 *   $coin(c)   – как се изписва монета ("◈" за измислените монети)
 *   $econ.on     – има ли залози и портфейл (режим ≠ 'off')
 *   $econ.crypto – режим 'crypto' (BTC, ETH, SOL, USDT, USD/EUR)
 */
import { defineBoot } from '#q-app'
import { reactive, computed } from 'vue'
import { coinSym } from '@/utils/money'
import { useProfileStore } from '@/stores/profile'
import { moneyMode } from '@/utils/moneyMode'

export default defineBoot(({ app }) => {
  const profile = useProfileStore()
  app.config.globalProperties.$coin = coinSym
  void profile // профилът синхронизира moneyMode
  app.config.globalProperties.$econ = reactive({ on: computed(() => moneyMode.value !== 'off'), crypto: computed(() => moneyMode.value === 'crypto'), mode: moneyMode })
})

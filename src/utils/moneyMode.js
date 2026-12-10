/**
 * Режим на парите (Настройки → Битка → Залози):
 *   'coins'  – измислени монети ◈ (по подразбиране)
 *   'crypto' – виртуално крипто (BTC, ETH, SOL, USDT) с цени на живо, USD и EUR
 *   'off'    – без залози и без портфейл
 * Стойността идва от профила (stores/profile.js я синхронизира); тук е реактивна,
 * за да я ползват и модули без Pinia (форматиране, портфейл).
 */
import { ref } from 'vue'

export const MONEY_MODES = ['coins', 'crypto', 'off']
export const moneyMode = ref('coins')
export const setMoneyMode = (m) => (moneyMode.value = MONEY_MODES.includes(m) ? m : 'coins')
export const isCrypto = () => moneyMode.value === 'crypto'
export const economyOn = () => moneyMode.value !== 'off'

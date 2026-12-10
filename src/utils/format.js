import { numLocale } from '@/i18n'
import { market } from '@/services/prices'
import { isCrypto } from './moneyMode'

/** монети ◈ (цели числа) – когато крипто е скрито, всички суми се показват така */
export const fmtCoins = (v) => {
  const n = new Intl.NumberFormat(numLocale.value, { maximumFractionDigits: 0 }).format(Math.round(Math.abs(v || 0)))
  return (v < -0.5 ? '−' : '') + '◈ ' + n
}

export const fmtUsd = (v, digits = 2) => {
  if (!isCrypto()) return fmtCoins(v)
  const n = new Intl.NumberFormat(numLocale.value, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(Math.abs(v || 0))
  return (v < 0 ? '−$' : '$') + n
}

export const fmtEur = (v, digits = 2) => {
  if (!isCrypto()) return fmtCoins(v)
  const n = new Intl.NumberFormat(numLocale.value, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(Math.abs(v || 0))
  return (v < 0 ? '−€' : '€') + n
}

/** USD -> EUR по текущия курс (Binance EURUSDT / CoinGecko / ЕЦБ) */
export const usdToEur = (usd) => (usd || 0) / (market.eurUsd || 1.16)
/** "$1 234,00 · €1 063,79" – навсякъде, където има стойност в USD, показваме и EUR */
export const fmtUsdEur = (usd, digits = 2) => (isCrypto() ? `${fmtUsd(usd, digits)} · ${fmtEur(usdToEur(usd), digits)}` : fmtCoins(usd))

export const fmtNum = (v, digits = 4) =>
  new Intl.NumberFormat(numLocale.value, { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(v || 0)

export const fmtDate = (ts) =>
  new Intl.DateTimeFormat(numLocale.value, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ts))

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export function fmtEval(cp, mateIn) {
  if (mateIn) return (mateIn > 0 ? '+' : '-') + 'M' + Math.abs(mateIn)
  const v = (cp || 0) / 100
  return (v > 0 ? '+' : '') + v.toFixed(1)
}

import { numLocale } from '@/i18n'

export const fmtUsd = (v, digits = 2) => {
  const n = new Intl.NumberFormat(numLocale.value, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(Math.abs(v || 0))
  return (v < 0 ? '−$' : '$') + n
}

export const fmtEur = (v, digits = 2) => {
  const n = new Intl.NumberFormat(numLocale.value, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(Math.abs(v || 0))
  return (v < 0 ? '−€' : '€') + n
}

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

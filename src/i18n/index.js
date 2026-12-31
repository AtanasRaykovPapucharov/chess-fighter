/**
 * Мини i18n (BG/EN). Реактивно: смяната на езика пререндерира всичко.
 * Работи и извън компоненти (stores, engine) – просто import { t }.
 */
import { ref, computed } from 'vue'
import bg from './bg.js'

// английският речник се зарежда само при нужда (по-малко JS за българските играчи)
const dicts = { bg }
const loaders = { en: () => import('./en.js') }
export async function ensureLocale(l) {
  if (!dicts[l] && loaders[l]) dicts[l] = (await loaders[l]()).default
}
let saved = 'bg'
try {
  saved = localStorage.getItem('cf_lang') || (navigator.language?.startsWith('bg') ? 'bg' : 'en')
} catch {
  /* ignore */
}
export const locale = ref(saved === 'en' ? 'en' : 'bg')
export const numLocale = computed(() => (locale.value === 'en' ? 'en-US' : 'bg-BG'))

const get = (o, path) => path.split('.').reduce((x, k) => (x == null ? x : x[k]), o)

export function t(key, params) {
  let s = get(dicts[locale.value], key)
  if (s == null) s = get(dicts.bg, key)
  if (s == null) return key
  if (typeof s === 'function') return s(params || {})
  // единствено|множествено число според {n}: '{n} победа|{n} победи'
  if (s.includes('|')) {
    const forms = s.split('|')
    s = Number(params?.n) === 1 ? forms[0] : forms[forms.length - 1]
  }
  if (params) s = s.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? ''))
  return s
}

/** Двуезични стойности { bg, en } (напр. описания на ботове) */
export const loc = (v) => (v && typeof v === 'object' ? (v[locale.value] ?? v.bg) : v)

let quasarLang = null
export function bindQuasar(Lang) {
  quasarLang = Lang
  applyQuasar()
}
async function applyQuasar() {
  if (!quasarLang) return
  const pack = locale.value === 'en' ? await import('quasar/lang/en-US.js') : await import('quasar/lang/bg.js')
  quasarLang.set(pack.default)
}

export async function setLocale(l) {
  const next = l === 'en' ? 'en' : 'bg'
  try {
    await ensureLocale(next)
  } catch {
    /* офлайн и без кеш – оставаме на текущия език */
    return
  }
  locale.value = next
  try {
    localStorage.setItem('cf_lang', locale.value)
  } catch {
    /* ignore */
  }
  if (typeof document !== 'undefined') document.documentElement.lang = locale.value
  applyQuasar()
}

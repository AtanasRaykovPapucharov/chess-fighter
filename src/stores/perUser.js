/**
 * Състояние, което се пази отделно за всеки потребител в localStorage.
 * При смяна на потребителя автоматично се зарежда неговото копие.
 */
import { ref, watch } from 'vue'
import { storage } from '@/utils/storage'
import { useAuthStore } from './auth'

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)
/**
 * Записаното състояние върху стойностите по подразбиране – и за вложените обекти
 * (напр. нови настройки в fight/board/stats се появяват и при стари профили).
 */
function merge(def, saved) {
  const out = { ...def, ...saved }
  for (const k of Object.keys(def)) if (isObj(def[k]) && isObj(saved?.[k])) out[k] = { ...def[k], ...saved[k] }
  return out
}

export function perUserState(prefix, defaults) {
  const auth = useAuthStore()
  const state = ref(defaults())
  let loading = false
  const keyOf = (u) => `${prefix}:${u.toLowerCase()}`

  watch(
    () => auth.username,
    (u) => {
      loading = true
      state.value = u ? merge(defaults(), storage.get(keyOf(u), {})) : defaults()
      queueMicrotask(() => (loading = false))
    },
    { immediate: true },
  )
  watch(
    state,
    (v) => {
      if (!loading && auth.username) storage.set(keyOf(auth.username), v)
    },
    { deep: true },
  )
  return state
}

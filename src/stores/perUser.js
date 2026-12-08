/**
 * Състояние, което се пази отделно за всеки потребител в localStorage.
 * При смяна на потребителя автоматично се зарежда неговото копие.
 */
import { ref, watch } from 'vue'
import { storage } from '@/utils/storage'
import { useAuthStore } from './auth'

export function perUserState(prefix, defaults) {
  const auth = useAuthStore()
  const state = ref(defaults())
  let loading = false
  const keyOf = (u) => `${prefix}:${u.toLowerCase()}`

  watch(
    () => auth.username,
    (u) => {
      loading = true
      state.value = u ? { ...defaults(), ...storage.get(keyOf(u), {}) } : defaults()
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

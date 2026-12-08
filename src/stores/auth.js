/**
 * Регистрация / вход. Потребителите се пазят в localStorage (демо).
 */
import { defineStore, acceptHMRUpdate } from 'pinia'
import { ref, computed, watch } from 'vue'
import { storage } from '@/utils/storage'
import { hashPassword, randomSalt } from '@/utils/hash'

const USERNAME_RE = /^[a-zA-Z0-9_Ѐ-ӿ]{3,16}$/

export const useAuthStore = defineStore('auth', () => {
  const users = ref(storage.get('users', {}))
  const session = ref(storage.get('session', null))

  watch(users, (v) => storage.set('users', v), { deep: true })
  watch(session, (v) => (v ? storage.set('session', v) : storage.remove('session')))

  const user = computed(() => (session.value ? users.value[session.value.toLowerCase()] || null : null))
  const isLoggedIn = computed(() => !!user.value)
  const username = computed(() => user.value?.username || '')

  function validate(name, password) {
    if (!USERNAME_RE.test(name || '')) return 'Името трябва да е 3–16 символа (букви, цифри, _).'
    if (!password || password.length < 6) return 'Паролата трябва да е поне 6 символа.'
    return null
  }

  async function register(name, password) {
    name = (name || '').trim()
    const err = validate(name, password)
    if (err) throw new Error(err)
    const key = name.toLowerCase()
    if (users.value[key]) throw new Error('Това име вече е заето.')
    const salt = randomSalt()
    const hash = await hashPassword(password, salt)
    users.value[key] = { username: name, salt, hash, createdAt: Date.now() }
    session.value = name
    return users.value[key]
  }

  async function login(name, password) {
    const key = (name || '').trim().toLowerCase()
    const u = users.value[key]
    if (!u) throw new Error('Няма такъв потребител.')
    const hash = await hashPassword(password || '', u.salt)
    if (hash !== u.hash) throw new Error('Грешна парола.')
    u.lastLogin = Date.now()
    session.value = u.username
    return u
  }

  function logout() {
    session.value = null
  }

  async function changePassword(oldPass, newPass) {
    const u = user.value
    if (!u) throw new Error('Не сте влезли.')
    if ((await hashPassword(oldPass || '', u.salt)) !== u.hash) throw new Error('Текущата парола е грешна.')
    if (!newPass || newPass.length < 6) throw new Error('Новата парола трябва да е поне 6 символа.')
    u.salt = randomSalt()
    u.hash = await hashPassword(newPass, u.salt)
  }

  function deleteAccount() {
    const u = user.value
    if (!u) return
    const key = u.username.toLowerCase()
    for (const k of ['profile', 'wallet', 'battle']) storage.remove(`${k}:${key}`)
    delete users.value[key]
    session.value = null
  }

  return { users, user, username, isLoggedIn, register, login, logout, changePassword, deleteAccount }
})

if (import.meta.hot) import.meta.hot.accept(acceptHMRUpdate(useAuthStore, import.meta.hot))

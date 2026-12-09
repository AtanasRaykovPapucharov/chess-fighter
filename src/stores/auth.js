/**
 * Регистрация / вход. Потребителите се пазят в localStorage (демо).
 */
import { defineStore, acceptHMRUpdate } from 'pinia'
import { ref, computed, watch } from 'vue'
import { storage } from '@/utils/storage'
import { hashPassword, randomSalt } from '@/utils/hash'
import { t } from '@/i18n'

const USERNAME_RE = /^[a-zA-Z0-9_Ѐ-ӿ]{3,16}$/

export const useAuthStore = defineStore('auth', () => {
  const users = ref(storage.get('users', {}))
  const session = ref(storage.get('session', null))

  watch(users, (v) => storage.set('users', v), { deep: true })
  watch(session, (v) => (v ? storage.set('session', v) : storage.remove('session')))

  const user = computed(() => (session.value ? users.value[session.value.toLowerCase()] || null : null))
  const isLoggedIn = computed(() => !!user.value)
  const username = computed(() => user.value?.username || '')
  /** името за показване: героят (бърз старт) или потребителското име */
  const displayName = computed(() => user.value?.hero || user.value?.username || '')

  /** Бърз старт без парола: само име на героя (докато входът е скрит) */
  function quickStart(heroName) {
    const hero = (heroName || '').trim().replace(/\s+/g, ' ')
    if (hero.length < 2 || hero.length > 20) throw new Error(t('err.heroName'))
    let key
    do key = 'hero_' + Math.random().toString(36).slice(2, 8)
    while (users.value[key])
    users.value[key] = { username: key, hero, guest: true, createdAt: Date.now() }
    session.value = key
    return users.value[key]
  }
  /** Продължи с вече създаден герой на това устройство */
  function continueAs(key) {
    if (!users.value[key]) throw new Error(t('err.noUser'))
    users.value[key].lastLogin = Date.now()
    session.value = users.value[key].username
  }
  function setHero(name) {
    if (user.value && name?.trim()) user.value.hero = name.trim().slice(0, 20)
  }

  function validate(name, password) {
    if (!USERNAME_RE.test(name || '')) return t('err.username')
    if (!password || password.length < 6) return t('err.password')
    return null
  }

  async function register(name, password) {
    name = (name || '').trim()
    const err = validate(name, password)
    if (err) throw new Error(err)
    const key = name.toLowerCase()
    if (users.value[key]) throw new Error(t('err.taken'))
    const salt = randomSalt()
    const hash = await hashPassword(password, salt)
    users.value[key] = { username: name, salt, hash, createdAt: Date.now() }
    session.value = name
    return users.value[key]
  }

  async function login(name, password) {
    const key = (name || '').trim().toLowerCase()
    const u = users.value[key]
    if (!u) throw new Error(t('err.noUser'))
    const hash = await hashPassword(password || '', u.salt)
    if (hash !== u.hash) throw new Error(t('err.wrongPass'))
    u.lastLogin = Date.now()
    session.value = u.username
    return u
  }

  function logout() {
    session.value = null
  }

  async function changePassword(oldPass, newPass) {
    const u = user.value
    if (!u) throw new Error(t('err.notLogged'))
    if ((await hashPassword(oldPass || '', u.salt)) !== u.hash) throw new Error(t('err.curPass'))
    if (!newPass || newPass.length < 6) throw new Error(t('err.newPass'))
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

  return { users, user, username, displayName, quickStart, continueAs, setHero, isLoggedIn, register, login, logout, changePassword, deleteAccount }
})

if (import.meta.hot) import.meta.hot.accept(acceptHMRUpdate(useAuthStore, import.meta.hot))

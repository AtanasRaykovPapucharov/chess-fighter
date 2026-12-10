/**
 * Повторения на битките – за ВСЯКА среща от историята.
 *
 * Самите записи (ходове, удари, HP след всеки ход) са в IndexedDB, защото са големи.
 * В localStorage (на потребител) е само индексът: кои срещи имат повторение.
 * Ако IndexedDB липсва, пазим последните 12 записа в localStorage, както преди.
 */
import { defineStore, acceptHMRUpdate } from 'pinia'
import { shallowReactive } from 'vue'
import { perUserState } from './perUser'
import { useAuthStore } from './auth'
import { idb } from '@/utils/idb'

const MAX = 400 // най-много повторения на потребител (най-старите се трият)
const MAX_LOCAL = 12 // резервен вариант без IndexedDB

export const useReplaysStore = defineStore('replays', () => {
  const state = perUserState('replays', () => ({ list: [], ids: [] }))
  const auth = useAuthStore()
  const cache = shallowReactive({})
  const keyOf = (id) => `replay:${(auth.username || '').toLowerCase()}:${id}`

  async function save(replay) {
    const r = JSON.parse(JSON.stringify(replay))
    cache[r.id] = r
    const ok = await idb.set(keyOf(r.id), r)
    if (ok) {
      const ids = [r.id, ...(state.value.ids || []).filter((x) => x !== r.id)]
      for (const old of ids.slice(MAX)) idb.del(keyOf(old))
      state.value.ids = ids.slice(0, MAX)
      // записът вече е в IndexedDB – махаме го от резервния списък
      if (state.value.list?.some((x) => x.id === r.id)) state.value.list = state.value.list.filter((x) => x.id !== r.id)
    } else {
      const list = (state.value.list || []).filter((x) => x.id !== r.id)
      list.unshift(r)
      state.value.list = list.slice(0, MAX_LOCAL)
    }
  }

  /** синхронно: от кеша или от стария списък в localStorage */
  const get = (id) => cache[id] || state.value.list?.find((r) => r.id === id) || null
  const has = (id) => !!cache[id] || (state.value.ids || []).includes(id) || !!state.value.list?.some((r) => r.id === id)

  /** зарежда запис от IndexedDB в кеша (преди да се отвори страницата за повторение) */
  async function load(id) {
    if (get(id)) return get(id)
    const r = await idb.get(keyOf(id))
    if (r) cache[id] = r
    return r
  }

  async function remove(id) {
    delete cache[id]
    state.value.ids = (state.value.ids || []).filter((x) => x !== id)
    state.value.list = (state.value.list || []).filter((x) => x.id !== id)
    await idb.del(keyOf(id))
  }

  /** еднократно: старите записи от localStorage отиват в IndexedDB */
  let migrating = false
  async function migrate() {
    if (migrating || !state.value.list?.length) return
    migrating = true
    if (await idb.available()) for (const r of [...state.value.list].reverse()) await save(r)
    migrating = false
  }

  return { state, save, get, has, load, remove, migrate }
})

if (import.meta.hot) import.meta.hot.accept(acceptHMRUpdate(useReplaysStore, import.meta.hot))

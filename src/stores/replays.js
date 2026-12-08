/** Записи на битките за повторение (последните 12 на потребител) */
import { defineStore, acceptHMRUpdate } from 'pinia'
import { perUserState } from './perUser'

const MAX = 12

export const useReplaysStore = defineStore('replays', () => {
  const state = perUserState('replays', () => ({ list: [] }))

  function save(replay) {
    const list = state.value.list.filter((r) => r.id !== replay.id)
    list.unshift(JSON.parse(JSON.stringify(replay)))
    state.value.list = list.slice(0, MAX)
  }
  const get = (id) => state.value.list.find((r) => r.id === id) || null
  const has = (id) => state.value.list.some((r) => r.id === id)

  return { state, save, get, has }
})

if (import.meta.hot) import.meta.hot.accept(acceptHMRUpdate(useReplaysStore, import.meta.hot))

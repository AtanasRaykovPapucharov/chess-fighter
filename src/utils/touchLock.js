import { reactive, computed } from 'vue'

/**
 * Телефон: интерактивните 2D/3D елементи (дъска с влачене, 3D боец за въртене) са "заключени" по подразбиране,
 * за да не пречат на превъртането. Заключена дъска: превърта се през нея, ходовете се правят с докосване
 * (поле -> поле); отключена – влачене на фигурите. Изборът се пази на устройството (не се синхронизира).
 */
const KEY = 'cf-touch-lock' // без "cf:" – това е настройка на устройството, не прогрес
export const isPhone = (() => {
  try {
    const coarse = window.matchMedia('(pointer: coarse)').matches
    const small = Math.min(window.screen?.width || 9999, window.screen?.height || 9999) <= 900
    return coarse && small
  } catch {
    return false
  }
})()

function load() {
  try {
    return { board: true, view3d: true, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return { board: true, view3d: true }
  }
}
const state = reactive(load())
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ board: state.board, view3d: state.view3d }))
  } catch {
    /* частен режим */
  }
}

/** kind: 'board' | 'view3d' */
export function useTouchLock(kind) {
  return {
    /** има ли смисъл от заключване (само на телефон) */
    active: isPhone,
    locked: computed(() => isPhone && state[kind] !== false),
    toggle() {
      state[kind] = state[kind] === false
      save()
    },
  }
}

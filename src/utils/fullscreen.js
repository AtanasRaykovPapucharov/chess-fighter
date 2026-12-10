/**
 * Цял екран за битката или само за дъската.
 * Ползваме цял екран на целия документ (така диалозите – промоция, предаване, резултат –
 * остават видими), а CSS класът на <html> казва какво да се покаже:
 *   cf-fs + cf-fs-battle – без горната/долната лента, битката заема екрана
 *   cf-fs + cf-fs-board  – само дъската, голяма и центрирана
 * Където браузърът не позволява цял екран (iPhone), остава "псевдо цял екран" (само класовете).
 */
import { ref } from 'vue'

export const fsMode = ref(null) // null | 'battle' | 'board'

function apply(mode) {
  const h = document.documentElement
  h.classList.toggle('cf-fs', !!mode)
  h.classList.toggle('cf-fs-battle', mode === 'battle')
  h.classList.toggle('cf-fs-board', mode === 'board')
  fsMode.value = mode
  // 3D арената и дъската преизчисляват размера си
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')))
}

let listening = false
function listen() {
  if (listening) return
  listening = true
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && fsMode.value) apply(null)
  })
  window.addEventListener('keydown', (e) => {
    // Esc при псевдо цял екран (без истински fullscreen)
    if (e.key === 'Escape' && fsMode.value && !document.fullscreenElement) apply(null)
  })
}

export async function enterFullscreen(mode) {
  listen()
  apply(mode)
  const el = document.documentElement
  if (!document.fullscreenElement && el.requestFullscreen) {
    try {
      await el.requestFullscreen({ navigationUI: 'hide' })
    } catch {
      /* псевдо цял екран */
    }
  }
}

export async function exitFullscreen() {
  apply(null)
  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen()
    } catch {
      /* ignore */
    }
  }
}

export function toggleFullscreen(mode) {
  return fsMode.value === mode ? exitFullscreen() : enterFullscreen(mode)
}

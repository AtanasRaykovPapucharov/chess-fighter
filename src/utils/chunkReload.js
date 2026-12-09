/**
 * Самовъзстановяване при липсващ JS модул (404 след ново публикуване).
 *
 * След нов deploy старите файлове в /assets изчезват, а отворен таб (или кеширан
 * index) може да поиска модул, който вече го няма. Тогава презареждаме страницата
 * веднъж, за да вземе новата версия. Ако и след това модулът липсва, показваме
 * кратко съобщение с бутон за пълно презареждане вместо празен екран.
 */
const KEY = 'cf:chunk-reload'
const RE = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i

export const isChunkError = (err) => RE.test(String(err?.message || err || ''))

function showBanner() {
  if (document.getElementById('cf-chunk-banner')) return
  const bg = (document.documentElement.lang || 'bg').startsWith('bg')
  const el = document.createElement('div')
  el.id = 'cf-chunk-banner'
  el.setAttribute('role', 'alert')
  el.style.cssText =
    'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99999;max-width:min(92vw,460px);padding:14px 18px;border-radius:16px;background:#1d1c45;color:#fff;font:600 14px/1.4 system-ui,sans-serif;box-shadow:0 20px 50px -15px #000;border:1px solid rgba(139,124,255,.5);display:flex;gap:12px;align-items:center'
  el.innerHTML = `<span style="flex:1">${bg ? 'Част от играта не се зареди (вероятно току-що е обновена). Презареди страницата.' : 'Part of the game failed to load (it was probably just updated). Please reload.'}</span>`
  const b = document.createElement('button')
  b.textContent = bg ? 'Презареди' : 'Reload'
  b.style.cssText = 'border:0;border-radius:12px;padding:9px 14px;font:700 14px system-ui,sans-serif;cursor:pointer;color:#10112a;background:linear-gradient(110deg,#8b7cff,#4fe3c1)'
  b.onclick = () => {
    sessionStorage.removeItem(KEY)
    location.reload()
  }
  el.appendChild(b)
  document.body.appendChild(el)
}

/** Презарежда веднъж на 30 секунди; иначе показва съобщение */
export function recoverFromChunkError() {
  const last = +sessionStorage.getItem(KEY) || 0
  if (Date.now() - last > 30000) {
    sessionStorage.setItem(KEY, String(Date.now()))
    location.reload()
    return true
  }
  showBanner()
  return false
}

export function installChunkReload(router) {
  // Vite: неуспешно предварително зареждане на модул/CSS
  window.addEventListener('vite:preloadError', (e) => {
    e.preventDefault()
    recoverFromChunkError()
  })
  // vue-router: неуспешен lazy import на страница
  router?.onError((err) => {
    if (isChunkError(err)) recoverFromChunkError()
  })
  window.addEventListener('unhandledrejection', (e) => {
    if (isChunkError(e.reason)) {
      e.preventDefault()
      recoverFromChunkError()
    }
  })
}

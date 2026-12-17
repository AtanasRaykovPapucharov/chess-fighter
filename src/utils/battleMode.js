import { computed } from 'vue'

/**
 * Оформление на битката според екрана:
 *  desktop – дъска | арена; phone – арена отгоре, дъска отдолу; land – легнал телефон (дъска | арена).
 */
export function useBattleMode($q, landscape = false) {
  return computed(() => {
    if (!$q.screen.lt.md) return 'desktop'
    const w = $q.screen.width
    const h = $q.screen.height
    return landscape && w > h && h <= 560 ? 'land' : 'phone'
  })
}

function shown(el) {
  return el && getComputedStyle(el).display !== 'none' ? el.offsetHeight : 0
}

/**
 * Размери за телефон (CSS променливи върху страницата):
 *  phone – дъската е колкото позволява ширината, но арена + лента + дъска да се събират на екрана,
 *          арената взима останалото място (--cf-board-area-w, --cf-arena-h);
 *  land  – дъската е на цялата височина, арената – вдясно (--cf-land-h, --cf-board-area-w).
 */
export function fitBattle(root, mode) {
  const VARS = ['--cf-board-area-w', '--cf-arena-h', '--cf-land-h']
  if (!root) return
  const area = root.querySelector('.board-area')
  const wrap = area?.querySelector('.cf-board-wrap')
  if (mode === 'desktop' || !area || !wrap || document.documentElement.classList.contains('cf-fs-board')) {
    VARS.forEach((v) => root.style.removeProperty(v))
    return
  }
  const vh = Math.round(window.visualViewport?.height || window.innerHeight)
  const pad = parseFloat(getComputedStyle(root).paddingTop) || 8
  // всичко в лентата на дъската, което не е самата дъска (оценка отстрани)
  const sideW = Math.max(0, Math.round(area.clientWidth - wrap.offsetWidth))
  // над дъската (лента, часовник) + под нея (часовник); съдържание с data-fit-ignore (бележки под дъската) не се брои
  const wr = wrap.getBoundingClientRect()
  const top0 = area.getBoundingClientRect().top
  let bottom = wr.bottom
  for (const c of area.children) {
    if (c.hasAttribute('data-fit-ignore') || !c.offsetHeight) continue
    bottom = Math.max(bottom, c.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(c).marginBottom) || 0))
  }
  const fixed = Math.max(0, Math.round(wr.top - top0 + (bottom - wr.bottom)))
  if (mode === 'land') {
    const h = vh - pad * 2
    const vw = root.clientWidth - pad * 2
    const board = Math.floor(Math.max(200, Math.min(h - fixed, vw * 0.56 - sideW)))
    root.style.setProperty('--cf-land-h', h + 'px')
    root.style.setProperty('--cf-board-area-w', board + sideW + 'px')
    root.style.removeProperty('--cf-arena-h')
    return
  }
  const arenaEl = root.querySelector('.arena-area')
  if (!arenaEl) return
  const footerH = shown(document.querySelector('.q-footer'))
  const ar = arenaEl.getBoundingClientRect()
  const top = ar.top + window.scrollY
  const between = Math.max(0, area.getBoundingClientRect().top - ar.bottom)
  const avail = vh - footerH - top - between - fixed - pad
  const wMax = (area.parentElement?.clientWidth || root.clientWidth) - sideW - 4
  const small = arenaEl.classList.contains('collapsed')
  // малък телефон: арената поне ~20% от височината; висок екран (таблет) – поне ~24%, за да не е само дъска
  const minArena = small ? 92 : Math.round(vh < 700 ? Math.min(200, Math.max(130, vh * 0.2)) : Math.min(380, Math.max(180, vh * 0.24)))
  const board = Math.floor(Math.max(230, Math.min(wMax, avail - minArena)))
  const arena = small ? 92 : Math.round(Math.max(minArena, Math.min(avail - board, (wMax + sideW) * 0.95)))
  root.style.setProperty('--cf-board-area-w', board + sideW + 'px')
  root.style.setProperty('--cf-arena-h', arena + 'px')
  root.style.removeProperty('--cf-land-h')
}

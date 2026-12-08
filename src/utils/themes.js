/**
 * Теми за дъската и комплекти фигури.
 * Фигурите (без "classic") се генерират като SVG – собствен геометричен дизайн,
 * без външни файлове и лицензи. Прилагат се през CSS ::part(piece-xx) на gchessboard.
 */

export const BOARD_THEMES = {
  lavender: { name: 'Лавандула', light: '#d9d4f5', dark: '#8a7fc9', accent: '#4fe3c1' },
  wood: { name: 'Дърво', light: '#f0d9b5', dark: '#b58863', accent: '#f6c344' },
  emerald: { name: 'Смарагд', light: '#eeeed2', dark: '#769656', accent: '#f6f669' },
  ocean: { name: 'Океан', light: '#dfe9f3', dark: '#6b8fb8', accent: '#7cf5ff' },
  candy: { name: 'Бонбон', light: '#ffe8f0', dark: '#f0a3bf', accent: '#7be6c8' },
  sunset: { name: 'Залез', light: '#ffe0c2', dark: '#e0846f', accent: '#ffd36e' },
  marble: { name: 'Мрамор', light: '#ececf2', dark: '#9b9cae', accent: '#8b7cff' },
  midnight: { name: 'Полунощ', light: '#55548c', dark: '#2c2a58', accent: '#ff6b8b' },
}

export const PIECE_SETS = {
  classic: { name: 'Класически' },
  flat: { name: 'Флат' },
  neon: { name: 'Неон' },
  candy: { name: 'Бонбони' },
  royal: { name: 'Злато и сребро' },
}

export const ANIM_SPEEDS = {
  instant: { name: 'Мигновено', ms: 0 },
  fast: { name: 'Бързо', ms: 110 },
  smooth: { name: 'Плавно', ms: 200 },
}

/** CSS променливи за gchessboard */
export function boardVars(key) {
  const t = BOARD_THEMES[key] || BOARD_THEMES.lavender
  const mix = (c, p) => `color-mix(in srgb, ${c}, ${t.accent} ${p}%)`
  return {
    '--square-color-light': t.light,
    '--square-color-dark': t.dark,
    '--square-color-light-hover': mix(t.light, 45),
    '--square-color-dark-hover': mix(t.dark, 45),
    '--square-color-light-active': mix(t.light, 60),
    '--square-color-dark-active': mix(t.dark, 60),
    '--outline-color-light-active': t.accent,
    '--outline-color-dark-active': t.accent,
    '--move-target-marker-color-dark-square': 'rgb(20 16 50 / 45%)',
    '--move-target-marker-color-light-square': 'rgb(20 16 50 / 38%)',
  }
}

// ---------------------------------------------------------------- геометрия на фигурите (viewBox 45×45)
const BASE = 'M11 35.2h23a2 2 0 0 1 2 2v1.3a1.5 1.5 0 0 1-1.5 1.5h-24A1.5 1.5 0 0 1 9 38.5v-1.3a2 2 0 0 1 2-2z'
const SHAPES = {
  p: {
    body: [
      'M22.5 8a5.2 5.2 0 0 1 3.3 9.2c2.6 1.4 4 3.6 4 5.7h-3c.6 3.6 2.8 6.6 5.3 8.6v3.7H12.9v-3.7c2.5-2 4.7-5 5.3-8.6h-3c0-2.1 1.4-4.3 4-5.7A5.2 5.2 0 0 1 22.5 8z',
      BASE,
    ],
    detail: ['M17 22.9h11'],
  },
  r: {
    body: ['M12 9h4.6v3.3h3.5V9h4.8v3.3h3.5V9H33v7.2l-3 2.8v11l3 3v2.2H12V33l3-3V19l-3-2.8z', BASE],
    detail: ['M15 19h15', 'M15 30h15'],
  },
  b: {
    body: [
      'M22.5 4.6a2.4 2.4 0 1 1 0 4.8a2.4 2.4 0 1 1 0-4.8z',
      'M22.5 10c-5 3.5-7.6 8-7.6 12 0 3.2 2 5 4.1 5.8L17.3 31h10.4l-1.7-3.2c2.1-.8 4.1-2.6 4.1-5.8 0-4-2.6-8.5-7.6-12z',
      'M14.5 31h16l1.6 4.2H12.9z',
      BASE,
    ],
    detail: ['M25 14.5l-4.4 5.2', 'M22.5 19.5v5', 'M20 22h5'],
  },
  n: {
    body: [
      'M14 35.2c0-7 3-10.6 6-13.2-1.5 0-4 1-5.5 2.3-1.5 1.3-3.9.7-4.3-1.3-.6-2.5.8-4.5 2.3-6L18 11.5l.5-4.6 2.7 2.8 1.8-3.3 1.5 3.6c6 1.5 9.5 7 9.5 14 0 4.5-1 8-1 11.2z',
      BASE,
    ],
    detail: ['M27.2 12.8c3.3 3.4 4.4 8.3 3.9 14.4'],
    dots: [[17.6, 14.3, 1.15], [12.3, 21.2, 0.7]],
  },
  q: {
    body: [
      'M11 13.5l4.6 12.6L17 12.4l5.5 12.3 5.5-12.3 1.4 13.7L34 13.5 31.5 31h-18z',
      'M13.3 31h18.4l1.3 4.2H12z',
      BASE,
    ],
    detail: ['M14.6 27.4h15.8'],
    dots: [[11, 11.6, 2.2], [17, 10.3, 2.2], [22.5, 9.6, 2.2], [28, 10.3, 2.2], [34, 11.6, 2.2]],
    dotsAreBody: true,
  },
  k: {
    body: [
      'M21.3 3.4h2.4v3h3v2.4h-3v3.4h-2.4V8.8h-3V6.4h3z',
      'M22.5 12.6c-2.5 0-3.5 2-3.3 3.6-5.2-2.2-9.7.8-8.7 5.8.7 3.5 3.5 6.5 4 9H30.5c.5-2.5 3.3-5.5 4-9 1-5-3.5-8-8.7-5.8.2-1.6-.8-3.6-3.3-3.6z',
      'M13.6 31h17.8l1.3 4.2H12.3z',
      BASE,
    ],
    detail: ['M22.5 16.6v14', 'M14.2 26.2c5-2 11.6-2 16.6 0'],
  },
}

// ---------------------------------------------------------------- стилове
const STYLES = {
  flat: {
    w: { fill: '#fbfaff', stroke: '#2b2550', detail: '#2b2550' },
    b: { fill: '#2f2a57', stroke: '#110e29', detail: '#d6d0ff' },
    width: 1.5,
    shadow: true,
  },
  neon: {
    w: { fill: 'rgba(30,60,60,0.55)', stroke: '#7dffe0', glow: '#4fe3c1', detail: '#d6fff6' },
    b: { fill: 'rgba(60,20,40,0.6)', stroke: '#ff9ab0', glow: '#ff4d7a', detail: '#ffe0e7' },
    width: 1.6,
    glow: true,
  },
  candy: {
    w: { grad: ['#ffffff', '#ffc9dc'], stroke: '#cf5a88', detail: '#cf5a88' },
    b: { grad: ['#b9a6ff', '#4b2fb5'], stroke: '#22135f', detail: '#f1ebff' },
    width: 1.4,
    gloss: true,
    shadow: true,
  },
  royal: {
    w: { grad: ['#ffffff', '#9ea7bd'], stroke: '#424860', detail: '#424860' },
    b: { grad: ['#ffe9a3', '#b07722'], stroke: '#4d2f06', detail: '#5a3a08' },
    width: 1.3,
    gloss: true,
    shadow: true,
  },
}

function pieceSvg(set, color, type) {
  const st = STYLES[set]
  const c = st[color]
  const sh = SHAPES[type]
  const fill = c.grad ? 'url(#g)' : c.fill
  const defs = []
  if (c.grad) defs.push(`<linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${c.grad[0]}"/><stop offset="1" stop-color="${c.grad[1]}"/></linearGradient>`)
  if (st.gloss) defs.push('<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>')
  let filter = ''
  if (st.glow) {
    defs.push(`<filter id="f" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="b"/><feFlood flood-color="${c.glow}"/><feComposite in2="b" operator="in" result="gl"/><feMerge><feMergeNode in="gl"/><feMergeNode in="gl"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`)
    filter = ' filter="url(#f)"'
  } else if (st.shadow) {
    defs.push('<filter id="f" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.2" stdDeviation="0.9" flood-color="#0b0820" flood-opacity=".45"/></filter>')
    filter = ' filter="url(#f)"'
  }
  const common = `stroke="${c.stroke}" stroke-width="${st.width}" stroke-linejoin="round" stroke-linecap="round"`
  const bodies = sh.body.map((d) => `<path d="${d}" fill="${fill}" ${common}/>`).join('')
  const dotsBody = sh.dotsAreBody ? (sh.dots || []).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${common}/>`).join('') : ''
  const gloss = st.gloss ? sh.body.map((d) => `<path d="${d}" fill="url(#s)"/>`).join('') : ''
  const details = (sh.detail || []).map((d) => `<path d="${d}" fill="none" stroke="${c.detail}" stroke-width="${st.width}" stroke-linecap="round"/>`).join('')
  const dots = !sh.dotsAreBody ? (sh.dots || []).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.detail}"/>`).join('') : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><defs>${defs.join('')}</defs><g${filter}>${dotsBody}${bodies}${gloss}${details}${dots}</g></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const cache = {}
export function pieceUrl(set, color, type) {
  const k = set + color + type
  return (cache[k] ||= pieceSvg(set, color, type))
}

/** Инжектира CSS правилата за всички комплекти (веднъж) */
let injected = false
export function ensurePieceStyles() {
  if (injected || typeof document === 'undefined') return
  injected = true
  const rules = []
  for (const set of Object.keys(STYLES))
    for (const color of ['w', 'b'])
      for (const type of 'pnbrqk')
        rules.push(`g-chess-board.pieces-${set}::part(piece-${color}${type}){background-image:url("${pieceUrl(set, color, type)}")}`)
  const el = document.createElement('style')
  el.id = 'cf-piece-sets'
  el.textContent = rules.join('\n')
  document.head.appendChild(el)
}

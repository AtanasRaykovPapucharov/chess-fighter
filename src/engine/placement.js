/**
 * "Свободна подредба": преди партията играчите се редуват (белите първи) и поставят по една фигура
 * от първия си ред (цар, царица, 2 топа, 2 офицера, 2 коня) на празно поле от своя първи ред.
 * Пешките са на обичайните места. Офицерите на един играч трябва да са на различни по цвят полета.
 * Рокадата е позволена само ако царят и съответният топ са на обичайните си полета (e1/a1/h1).
 */
export const BACK_PIECES = ['k', 'q', 'r', 'r', 'b', 'b', 'n', 'n']
export const PIECE_ORDER = ['k', 'q', 'r', 'b', 'n']
const FILES = 'abcdefgh'
export const EMPTY_FEN = '8/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1'

export function newSetup() {
  return {
    turn: 'w',
    rows: { w: Array(8).fill(null), b: Array(8).fill(null) },
    pool: { w: [...BACK_PIECES], b: [...BACK_PIECES] },
  }
}

export const isDone = (s) => !s || (s.pool.w.length === 0 && s.pool.b.length === 0)

/** Могат ли оставащите офицери още да застанат на различни цветове */
function feasible(row, pool) {
  const left = pool.filter((p) => p === 'b').length
  if (!left) return true
  const free = row.map((p, f) => (p ? -1 : f)).filter((f) => f >= 0)
  const placed = row.map((p, f) => (p === 'b' ? f % 2 : -1)).filter((x) => x >= 0)
  if (left === 2) return free.some((f) => f % 2 === 0) && free.some((f) => f % 2 === 1)
  // остава един: трябва да има свободно поле с другия цвят
  return placed.length ? free.some((f) => f % 2 !== placed[0]) : free.length > 0
}

/** Файловете (0..7), на които тази фигура може да се постави сега */
export function allowedFiles(s, side, piece) {
  const row = s.rows[side]
  const pool = s.pool[side]
  if (!pool.includes(piece)) return []
  const bishopAt = row.findIndex((p) => p === 'b')
  const out = []
  for (let f = 0; f < 8; f++) {
    if (row[f]) continue
    if (piece === 'b' && bishopAt >= 0 && f % 2 === bishopAt % 2) continue
    const row2 = row.slice()
    row2[f] = piece
    const pool2 = pool.slice()
    pool2.splice(pool2.indexOf(piece), 1)
    if (feasible(row2, pool2)) out.push(f)
  }
  return out
}

/** Поставя фигура; връща true при успех. Редът минава към другия играч (ако той има какво да постави). */
export function place(s, side, piece, file) {
  if (s.turn !== side || !allowedFiles(s, side, piece).includes(file)) return false
  s.rows[side][file] = piece
  s.pool[side].splice(s.pool[side].indexOf(piece), 1)
  const other = side === 'w' ? 'b' : 'w'
  s.turn = s.pool[other].length ? other : side
  return true
}

/** Квадратът на файла за дадения играч (a1..h1 за белите, a8..h8 за черните) */
export const squareOf = (side, file) => FILES[file] + (side === 'w' ? '1' : '8')

function rowFen(row, upper) {
  let out = ''
  let gap = 0
  for (const p of row) {
    if (!p) {
      gap++
      continue
    }
    if (gap) out += gap
    gap = 0
    out += upper ? p.toUpperCase() : p
  }
  return out + (gap ? gap : '')
}

/** FEN за показване по време на подредбата (може да е без цар) */
export function setupFen(s) {
  return `${rowFen(s.rows.b, false)}/pppppppp/8/8/8/8/PPPPPPPP/${rowFen(s.rows.w, true)} w - - 0 1`
}

/** Крайният FEN след подредбата – рокада само при цар и топ на обичайните им полета */
export function finalFen(s) {
  const castle = (side) => {
    const row = s.rows[side]
    if (row[4] !== 'k') return ''
    let c = ''
    if (row[7] === 'r') c += 'k'
    if (row[0] === 'r') c += 'q'
    return side === 'w' ? c.toUpperCase() : c
  }
  const rights = castle('w') + castle('b') || '-'
  return `${rowFen(s.rows.b, false)}/pppppppp/8/8/8/8/PPPPPPPP/${rowFen(s.rows.w, true)} w ${rights} - 0 1`
}

/** Ход на компютъра при подредбата: разумна, но разнообразна подредба */
export function botPlacement(s, side, rnd = Math.random) {
  const pool = [...new Set(s.pool[side])]
  // царят и топовете по-рано (за по-смислена подредба), останалото случайно
  const weight = { k: 3, r: 2, q: 1.5, b: 1, n: 1 }
  const opts = pool.map((p) => ({ p, w: weight[p] * (0.5 + rnd()) })).sort((a, b) => b.w - a.w)
  for (const { p } of opts) {
    const files = allowedFiles(s, side, p)
    if (!files.length) continue
    const pref = {
      k: (f) => (f >= 2 && f <= 5 ? 3 : 1),
      q: (f) => (f >= 2 && f <= 5 ? 2 : 1),
      r: (f) => (f <= 1 || f >= 6 ? 3 : 1),
      n: (f) => (f >= 1 && f <= 6 ? 2 : 1),
      b: () => 1,
    }[p]
    const total = files.reduce((t, f) => t + pref(f), 0)
    let x = rnd() * total
    for (const f of files) {
      x -= pref(f)
      if (x <= 0) return { piece: p, file: f }
    }
    return { piece: p, file: files[files.length - 1] }
  }
  return null
}

/** Довършва подредбата случайно (напр. при предаване по време на подредбата) */
export function completeRandom(s, rnd = Math.random) {
  for (let guard = 0; guard < 40 && !isDone(s); guard++) {
    const mv = botPlacement(s, s.turn, rnd)
    if (!mv) break
    place(s, s.turn, mv.piece, mv.file)
  }
  return s
}

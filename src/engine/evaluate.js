/**
 * Статична оценка на позиция (0x88 дъска от chess-legacy.js).
 * Връща оценка в сентипешки от гледна точка на БЕЛИТЕ.
 *
 * Компоненти:
 *  - материал
 *  - таблици за позиция на фигурите (PST) – "Simplified Evaluation Function" (T. Michniewski)
 *  - царят сменя таблицата си между мителшпил и ендшпил според фазата на играта
 *  - двойка офицери, сдвоени / изолирани / проходни пешки, топ на отворена линия
 */

export const VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
export const MATE = 100000

// Таблиците са записани от a8 (индекс 0) до h1 (индекс 63) от гледна точка на белите
// prettier-ignore
const PST = {
  p: [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 25, 25, 10,  5,  5,
     0,  0,  0, 20, 20,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0,
  ],
  n: [
    -50,-40,-30,-30,-30,-30,-40,-50,
    -40,-20,  0,  0,  0,  0,-20,-40,
    -30,  0, 10, 15, 15, 10,  0,-30,
    -30,  5, 15, 20, 20, 15,  5,-30,
    -30,  0, 15, 20, 20, 15,  0,-30,
    -30,  5, 10, 15, 15, 10,  5,-30,
    -40,-20,  0,  5,  5,  0,-20,-40,
    -50,-40,-30,-30,-30,-30,-40,-50,
  ],
  b: [
    -20,-10,-10,-10,-10,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5, 10, 10,  5,  0,-10,
    -10,  5,  5, 10, 10,  5,  5,-10,
    -10,  0, 10, 10, 10, 10,  0,-10,
    -10, 10, 10, 10, 10, 10, 10,-10,
    -10,  5,  0,  0,  0,  0,  5,-10,
    -20,-10,-10,-10,-10,-10,-10,-20,
  ],
  r: [
     0,  0,  0,  0,  0,  0,  0,  0,
     5, 10, 10, 10, 10, 10, 10,  5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
     0,  0,  0,  5,  5,  0,  0,  0,
  ],
  q: [
    -20,-10,-10, -5, -5,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5,  5,  5,  5,  0,-10,
     -5,  0,  5,  5,  5,  5,  0, -5,
      0,  0,  5,  5,  5,  5,  0, -5,
    -10,  5,  5,  5,  5,  5,  0,-10,
    -10,  0,  5,  0,  0,  0,  0,-10,
    -20,-10,-10, -5, -5,-10,-10,-20,
  ],
  k_mg: [
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -20,-30,-30,-40,-40,-30,-30,-20,
    -10,-20,-20,-20,-20,-20,-20,-10,
     20, 20,  0,  0,  0,  0, 20, 20,
     20, 30, 10,  0,  0, 10, 30, 20,
  ],
  k_eg: [
    -50,-40,-30,-20,-20,-30,-40,-50,
    -30,-20,-10,  0,  0,-10,-20,-30,
    -30,-10, 20, 30, 30, 20,-10,-30,
    -30,-10, 30, 40, 40, 30,-10,-30,
    -30,-10, 30, 40, 40, 30,-10,-30,
    -30,-10, 20, 30, 30, 20,-10,-30,
    -30,-30,  0,  0,  0,  0,-30,-30,
    -50,-30,-30,-30,-30,-30,-30,-50,
  ],
}

const PASSED_BONUS = [0, 120, 80, 50, 30, 15, 10, 0] // по "разстояние до промоция" (ред от гледна точка на страната)

/** Чисто материален баланс (бели − черни) */
export function material(board) {
  let s = 0
  for (let i = 0; i < 120; i++) {
    if (i & 0x88) {
      i += 7
      continue
    }
    const p = board[i]
    if (!p) continue
    s += p.color === 'w' ? VALUES[p.type] : -VALUES[p.type]
  }
  return s
}

/** Пълна статична оценка (бели POV) */
export function evaluate(board) {
  let mg = 0
  let eg = 0
  let phase = 0 // 0 = ендшпил ... 24 = начало
  let wb = 0
  let bb = 0
  const wPawnRows = [[], [], [], [], [], [], [], []]
  const bPawnRows = [[], [], [], [], [], [], [], []]
  const rooks = []
  let wk = -1
  let bk = -1

  for (let i = 0; i < 120; i++) {
    if (i & 0x88) {
      i += 7
      continue
    }
    const p = board[i]
    if (!p) continue
    const row = i >> 4
    const col = i & 7
    const white = p.color === 'w'
    const idx = white ? row * 8 + col : (7 - row) * 8 + col
    const sign = white ? 1 : -1
    const t = p.type

    if (t === 'k') {
      mg += sign * PST.k_mg[idx]
      eg += sign * PST.k_eg[idx]
      if (white) wk = i
      else bk = i
      continue
    }
    const v = VALUES[t] + PST[t][idx]
    mg += sign * v
    eg += sign * v

    if (t === 'n' || t === 'b') phase += 1
    else if (t === 'r') phase += 2
    else if (t === 'q') phase += 4

    if (t === 'b') white ? wb++ : bb++
    if (t === 'p') (white ? wPawnRows : bPawnRows)[col].push(row)
    if (t === 'r') rooks.push({ col, white })
  }

  let s = 0
  // двойка офицери
  if (wb >= 2) s += 30
  if (bb >= 2) s -= 30

  // пешечна структура
  for (let c = 0; c < 8; c++) {
    const w = wPawnRows[c]
    const b = bPawnRows[c]
    if (w.length > 1) s -= 12 * (w.length - 1)
    if (b.length > 1) s += 12 * (b.length - 1)
    const wIso = w.length && !(c > 0 && wPawnRows[c - 1].length) && !(c < 7 && wPawnRows[c + 1].length)
    const bIso = b.length && !(c > 0 && bPawnRows[c - 1].length) && !(c < 7 && bPawnRows[c + 1].length)
    if (wIso) s -= 10 * w.length
    if (bIso) s += 10 * b.length

    // проходни пешки
    for (const r of w) {
      let passed = true
      for (let cc = Math.max(0, c - 1); cc <= Math.min(7, c + 1) && passed; cc++) {
        for (const br of bPawnRows[cc]) if (br < r) passed = false
      }
      if (passed) s += PASSED_BONUS[r] || 0
    }
    for (const r of b) {
      let passed = true
      for (let cc = Math.max(0, c - 1); cc <= Math.min(7, c + 1) && passed; cc++) {
        for (const wr of wPawnRows[cc]) if (wr > r) passed = false
      }
      if (passed) s -= PASSED_BONUS[7 - r] || 0
    }
  }

  // топове на отворени/полуотворени линии
  for (const r of rooks) {
    const own = r.white ? wPawnRows[r.col] : bPawnRows[r.col]
    const opp = r.white ? bPawnRows[r.col] : wPawnRows[r.col]
    let bonus = 0
    if (!own.length) bonus = opp.length ? 10 : 20
    s += r.white ? bonus : -bonus
  }

  // защита на царя (пешечен щит) – важи основно в мителшпила
  const shield = (k, white) => {
    if (k < 0) return 0
    const dir = white ? -16 : 16
    let n = 0
    for (const d of [-1, 0, 1]) {
      const sq = k + dir + d
      if (!(sq & 0x88)) {
        const p = board[sq]
        if (p && p.type === 'p' && p.color === (white ? 'w' : 'b')) n++
      }
    }
    return n * 12
  }
  const ph = Math.min(phase, 24)
  const kingSafety = shield(wk, true) - shield(bk, false)

  return Math.round(((mg + kingSafety) * ph + eg * (24 - ph)) / 24) + s
}

/** Шанс за победа (0..1) по оценка в сентипешки – логистична крива като в съвременните енджини */
export function winProbability(cp) {
  if (cp >= MATE - 1000) return 1
  if (cp <= -MATE + 1000) return 0
  return 1 / (1 + Math.pow(10, -cp / 400))
}

/** Атакувани полета от фигура на поле sq (0x88) */
const OFFSETS = {
  n: [-18, -33, -31, -14, 18, 33, 31, 14],
  b: [-17, -15, 17, 15],
  r: [-16, 1, 16, -1],
  q: [-17, -16, -15, 1, 17, 16, 15, -1],
  k: [-17, -16, -15, 1, 17, 16, 15, -1],
}
export function attacksFrom(board, sq, piece) {
  const out = []
  if (piece.type === 'p') {
    const offs = piece.color === 'w' ? [-17, -15] : [17, 15]
    for (const o of offs) {
      const t = sq + o
      if (!(t & 0x88)) out.push(t)
    }
    return out
  }
  const slide = piece.type === 'b' || piece.type === 'r' || piece.type === 'q'
  for (const o of OFFSETS[piece.type]) {
    let t = sq
    for (;;) {
      t += o
      if (t & 0x88) break
      out.push(t)
      if (board[t] || !slide) break
    }
  }
  return out
}

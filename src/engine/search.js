/**
 * Търсачка: negamax + alpha-beta + quiescence + iterative deepening.
 * Работи директно върху бързия "суров" API на chess-legacy.js (приложения chess.js).
 */
import { evaluate, material, VALUES, MATE } from './evaluate.js'

const BITS = { CAPTURE: 2, EP_CAPTURE: 8, PROMOTION: 16 }
const TACTICAL = BITS.CAPTURE | BITS.EP_CAPTURE | BITS.PROMOTION
const INF = 1e9

class Timeout extends Error {}

function orderScore(m, pv) {
  if (pv && m.from === pv.from && m.to === pv.to && m.promotion === pv.promotion) return 1e6
  let s = 0
  if (m.captured) s += 10 * VALUES[m.captured] - (VALUES[m.piece] || 0) + 1000 // MVV-LVA
  if (m.promotion) s += VALUES[m.promotion] + 900
  return s
}

function sortMoves(moves, pv) {
  for (const m of moves) m._o = orderScore(m, pv)
  moves.sort((a, b) => b._o - a._o)
  return moves
}

export function createSearcher(chess, { evalFn = evaluate, deadline = Infinity, qDepth = 6 } = {}) {
  let nodes = 0
  let made = 0 // брой направени и още неотменени ходове (за възстановяване при timeout)

  const make = (m) => {
    chess.make_raw(m)
    made++
  }
  const undo = () => {
    chess.undo_raw()
    made--
  }
  const sideEval = () => {
    const e = evalFn(chess.raw_board())
    return chess.turn() === 'w' ? e : -e
  }
  const checkTime = () => {
    if ((++nodes & 1023) === 0 && performance.now() > deadline) throw new Timeout()
  }

  function quiesce(alpha, beta, ply, qd) {
    checkTime()
    const stand = sideEval()
    if (stand >= beta) return beta
    if (stand > alpha) alpha = stand
    if (qd <= 0) return alpha
    const us = chess.turn()
    const moves = sortMoves(
      chess.raw_moves(false).filter((m) => m.flags & TACTICAL),
      null,
    )
    for (const m of moves) {
      // delta pruning: взимане, което не може да вдигне alpha
      if (!m.promotion && stand + VALUES[m.captured || 'p'] + 200 < alpha) continue
      make(m)
      if (chess.side_in_check(us)) {
        undo()
        continue
      }
      const score = -quiesce(-beta, -alpha, ply + 1, qd - 1)
      undo()
      if (score >= beta) return beta
      if (score > alpha) alpha = score
    }
    return alpha
  }

  function negamax(depth, alpha, beta, ply) {
    checkTime()
    if (chess.half_moves() >= 100) return 0
    if (depth <= 0) return quiesce(alpha, beta, ply, qDepth)
    const us = chess.turn()
    const moves = sortMoves(chess.raw_moves(false), null)
    let legal = 0
    for (const m of moves) {
      make(m)
      if (chess.side_in_check(us)) {
        undo()
        continue
      }
      legal++
      const score = -negamax(depth - 1, -beta, -alpha, ply + 1)
      undo()
      if (score >= beta) return beta
      if (score > alpha) alpha = score
    }
    if (!legal) return chess.side_in_check(us) ? -MATE + ply : 0
    return alpha
  }

  /**
   * Търсене от корена. За ходове в прозорец `margin` около най-добрия оценката е точна –
   * така ботът може да избира "човешки" между почти равностойни ходове.
   */
  function root(depth, rootMoves, margin = 0, pv = null) {
    let best = -INF
    let bestMove = null
    const scores = []
    for (const m of sortMoves(rootMoves, pv)) {
      make(m)
      const alpha = best === -INF ? -INF : best - margin
      const score = -negamax(depth - 1, -INF, -alpha, 1)
      undo()
      scores.push({ move: m, score, exact: best === -INF || score > alpha })
      if (score > best) {
        best = score
        bestMove = m
      }
    }
    return { score: best, move: bestMove, scores }
  }

  function rewind() {
    while (made > 0) undo()
  }

  return {
    quiesce,
    negamax,
    root,
    rewind,
    get nodes() {
      return nodes
    },
  }
}

/**
 * Iterative deepening с ограничение по време.
 * @returns {{ move, score, depth, nodes, scores }} score е от гледна точка на страната на ход
 */
export function iterativeSearch(chess, { maxDepth = 3, timeMs = 500, margin = 0, minDepth = 1 } = {}) {
  const start = performance.now()
  const rootMoves = chess.raw_moves(true)
  if (!rootMoves.length) {
    const inCheck = chess.side_in_check(chess.turn())
    return { move: null, score: inCheck ? -MATE : 0, depth: 0, nodes: 0, scores: [] }
  }
  let result = null
  let nodes = 0
  for (let d = 1; d <= maxDepth; d++) {
    const deadline = d <= minDepth ? Infinity : start + timeMs
    const s = createSearcher(chess, { deadline })
    try {
      const r = s.root(d, rootMoves.slice(), margin, result?.move)
      nodes += s.nodes
      result = { ...r, depth: d }
      if (Math.abs(r.score) > MATE - 500) break // намерен мат – няма смисъл от по-дълбоко
    } catch (e) {
      s.rewind()
      nodes += s.nodes
      if (!(e instanceof Timeout)) throw e
      break
    }
    if (performance.now() - start > timeMs * 0.45) break // следващата итерация няма да се побере
  }
  return { ...result, nodes }
}

/** Търсене на фиксирана дълбочина с пълен прозорец (за оценка на изигран ход) */
export function fixedSearch(chess, depth) {
  const s = createSearcher(chess)
  if (depth <= 0) return s.quiesce(-INF, INF, 0, 6)
  return s.negamax(depth, -INF, INF, 0)
}

/** Материал след "успокояване" на размените (за откриване на жертви) – POV страната на ход */
export function settledMaterial(chess) {
  const s = createSearcher(chess, { evalFn: material, qDepth: 8 })
  return s.quiesce(-INF, INF, 0, 8)
}

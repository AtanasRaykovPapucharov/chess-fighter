/**
 * Клиент към engine.worker.js с Promise API.
 * Два отделни worker-а работят паралелно:
 *   - "search"   – ходовете на бота и подсказките
 *   - "analysis" – оценката на всеки изигран ход (за бойната система)
 * Така ботът мисли, докато предишната размяна още се анализира/анимира.
 * Ако Web Worker не е наличен, изчислява в главната нишка (fallback).
 */
import { Chess } from 'chess.js'
import { stockfish, uciToMove } from './stockfish.js'
import { MATE } from './evaluate.js'

function createLane(name) {
  let worker = null
  let failed = false
  let seq = 0
  const pending = new Map()

  function get() {
    if (worker || failed) return worker
    try {
      worker = new Worker(new URL('./engine.worker.js', import.meta.url), { type: 'module', name: `engine-${name}` })
      worker.onmessage = (e) => {
        const { id, result, error } = e.data
        const p = pending.get(id)
        if (!p) return
        pending.delete(id)
        error ? p.reject(new Error(error)) : p.resolve(result)
      }
      worker.onerror = (e) => {
        console.warn(`[engine:${name}] worker error, switching to main thread`, e)
        worker = null
        failed = true
        for (const [, p] of pending) p.reject(new Error('worker crashed'))
        pending.clear()
      }
    } catch (e) {
      console.warn(`[engine:${name}] no worker support`, e)
      failed = true
    }
    return worker
  }

  return function call(type, payload) {
    const w = get()
    if (!w) return runLocal(type, payload)
    const id = ++seq
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject })
      w.postMessage({ id, type, payload })
    }).catch(() => runLocal(type, payload))
  }
}

async function runLocal(type, payload) {
  const [{ Chess }, { findBotMove }, { analyzeMove }] = await Promise.all([
    import('./lib/chess-legacy.js'),
    import('./bot.js'),
    import('./analyze.js'),
  ])
  await new Promise((r) => setTimeout(r, 0))
  return type === 'bestmove' ? findBotMove(Chess, payload) : analyzeMove(Chess, payload)
}

const search = createLane('search')
const analysis = createLane('analysis')

// ---------------------------------------------------------------- Stockfish (по избор)
// 'stockfish' – анализът на ходовете, подсказките и най-силните ботове идват от Stockfish 19;
// 'builtin'   – само вграденият двигател. При грешка Stockfish автоматично отстъпва на вградения.
let mode = 'stockfish'

function after(fen, mv) {
  const g = new Chess(fen)
  const m = g.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' })
  return { g, m }
}

/** Оценка с Stockfish: най-добър ход и оценка преди хода + оценка след изиграния ход */
async function stockfishEval(payload) {
  const before = await stockfish.go({ fen: payload.fen, movetime: payload.sfBefore || 230 })
  const { g } = after(payload.fen, payload)
  let playedScore
  if (g.isCheckmate()) playedScore = MATE - 1
  else if (g.isDraw() || g.isStalemate()) playedScore = 0
  else {
    const uci = payload.from + payload.to + (payload.promotion || '')
    const isBest = before.bestmove && before.bestmove.slice(0, 4) === uci.slice(0, 4) && (before.bestmove[4] || '') === (payload.promotion || before.bestmove[4] || '')
    if (isBest) playedScore = before.internal
    else {
      const res = await stockfish.go({ fen: g.fen(), movetime: payload.sfAfter || 170 })
      playedScore = -res.internal
    }
  }
  return { bestUci: before.bestmove, bestScore: before.internal, playedScore, depth: before.depth, source: 'stockfish' }
}

/** Ход от Stockfish (с ограничена сила за ботовете) */
async function stockfishMove({ fen, elo = null, movetime = 600 }) {
  const r = await stockfish.go({ fen, elo, movetime })
  if (!r.bestmove) return null
  const { m } = after(fen, uciToMove(r.bestmove))
  return { from: m.from, to: m.to, promotion: m.promotion || undefined, san: m.san, score: r.internal, depth: r.depth, source: 'stockfish' }
}

export const engine = {
  setMode(m) {
    mode = m === 'builtin' ? 'builtin' : 'stockfish'
    if (mode === 'stockfish') stockfish.ensure()
  },
  get mode() {
    return mode
  },
  /** състояние на Stockfish: idle | loading | ready | failed */
  get stockfishState() {
    return stockfish.state
  },
  /**
   * payload.useStockfish: { elo, movetime } -> ход от Stockfish (силни ботове, подсказки)
   */
  async bestMove(payload) {
    if (mode === 'stockfish' && payload.useStockfish) {
      try {
        const r = await stockfishMove({ fen: payload.fen, ...payload.useStockfish })
        if (r) return r
      } catch (e) {
        console.warn('[stockfish] move failed – built-in engine', e?.message || e)
      }
    }
    return search('bestmove', payload)
  },
  async analyze(payload) {
    if (mode === 'stockfish') {
      try {
        const sf = await stockfishEval(payload)
        return await analysis('analyze', { ...payload, sf })
      } catch (e) {
        console.warn('[stockfish] analysis failed – built-in engine', e?.message || e)
      }
    }
    return analysis('analyze', payload)
  },
}

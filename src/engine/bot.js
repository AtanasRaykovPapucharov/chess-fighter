/**
 * Избор на ход за бота според неговия "характер" (дълбочина, време, случайност, гафове).
 */
import { iterativeSearch } from './search.js'

export function findBotMove(Chess, { fen, depth = 2, timeMs = 600, randomness = 0, blunderRate = 0 }) {
  const chess = new Chess(fen)
  const legal = chess.raw_moves(true)
  if (!legal.length) return null

  const toResult = (m, score = null, d = 0) => ({
    from: chess.algebraic(m.from),
    to: chess.algebraic(m.to),
    promotion: m.promotion || undefined,
    san: chess.move_san(m),
    score,
    depth: d,
  })

  // слабите ботове понякога правят "човешки" гаф – случаен ход
  if (blunderRate > 0 && Math.random() < blunderRate) {
    const m = legal[Math.floor(Math.random() * legal.length)]
    return toResult(m, null, 0)
  }

  const margin = Math.round(randomness * 220)
  const res = iterativeSearch(chess, { maxDepth: depth, timeMs, margin, minDepth: Math.min(depth, 2) })
  let pick = res.move

  if (margin > 0 && res.scores?.length) {
    const pool = res.scores.filter((s) => s.exact && s.score >= res.score - margin)
    if (pool.length > 1) {
      const temp = margin / 2.5 + 1
      const weights = pool.map((s) => Math.exp(-(res.score - s.score) / temp))
      const total = weights.reduce((a, b) => a + b, 0)
      let r = Math.random() * total
      for (let i = 0; i < pool.length; i++) {
        r -= weights[i]
        if (r <= 0) {
          pick = pool[i].move
          break
        }
      }
    }
  }
  return toResult(pick, res.score, res.depth)
}

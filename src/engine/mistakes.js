/**
 * Пъзели от собствените грешки: позициите преди грешка/груба грешка на играча
 * от записаните битки. Задачата е да се намери по-добрият ход (bestSan от анализа).
 */
import { Chess } from 'chess.js'

export const MISTAKE_REWARD = { coin: 'USDT', amount: 2 }
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

/** Пъзелите от един запис на битка */
export function mistakesOfReplay(r) {
  if (!r?.log?.length) return []
  const out = []
  const g = new Chess(r.startFen || START)
  r.sans.forEach((san, i) => {
    const fen = g.fen()
    const e = r.log[i]
    let mv
    try {
      mv = g.move(san)
    } catch {
      return
    }
    if (!e || e.side !== 'player' || !['mistake', 'blunder'].includes(e.quality) || !e.bestSan || e.bestSan === e.san) return
    try {
      const b = new Chess(fen).move(e.bestSan)
      out.push({
        key: `${r.id}:${i}`,
        gameId: r.id,
        botId: r.botId,
        date: r.date,
        ply: i,
        no: Math.floor(i / 2) + 1,
        fen,
        color: mv.color,
        san: e.san,
        played: { from: mv.from, to: mv.to },
        best: e.bestSan,
        bestUci: b.from + b.to + (b.promotion || ''),
        quality: e.quality,
        wpLoss: e.wpLoss ?? null,
      })
    } catch {
      /* непознат ход в анализа – пропускаме */
    }
  })
  return out
}

/** Събира пъзелите от последните записани битки (най-новите първо) */
export async function collectMistakes(history, replays, { maxGames = 60, max = 40 } = {}) {
  const out = []
  for (const g of history) {
    if (out.length >= max) break
    if (!replays.has(g.id)) continue
    if (--maxGames < 0) break
    const r = await replays.load(g.id)
    if (r) out.push(...mistakesOfReplay(r).reverse())
  }
  return out.slice(0, max)
}

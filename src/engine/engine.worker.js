/* Web Worker: тежките изчисления (бот + анализ) не блокират анимациите и UI-то */
import { Chess } from './lib/chess-legacy.js'
import { findBotMove } from './bot.js'
import { analyzeMove } from './analyze.js'

self.onmessage = (e) => {
  const { id, type, payload } = e.data
  try {
    let result
    if (type === 'bestmove') result = findBotMove(Chess, payload)
    else if (type === 'analyze') result = analyzeMove(Chess, payload)
    else throw new Error('Unknown job ' + type)
    self.postMessage({ id, result })
  } catch (err) {
    self.postMessage({ id, error: String(err?.message || err) })
  }
}

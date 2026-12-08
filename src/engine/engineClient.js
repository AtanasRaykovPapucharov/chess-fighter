/**
 * Клиент към engine.worker.js с Promise API.
 * Ако Web Worker не е наличен, изчислява в главната нишка (fallback).
 */
let worker = null
let seq = 0
const pending = new Map()
let fallback = null

function getWorker() {
  if (worker || fallback) return worker
  try {
    worker = new Worker(new URL('./engine.worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = (e) => {
      const { id, result, error } = e.data
      const p = pending.get(id)
      if (!p) return
      pending.delete(id)
      error ? p.reject(new Error(error)) : p.resolve(result)
    }
    worker.onerror = (e) => {
      console.warn('[engine] worker error, switching to main thread', e)
      worker = null
      fallback = true
      for (const [, p] of pending) p.reject(new Error('worker crashed'))
      pending.clear()
    }
  } catch (e) {
    console.warn('[engine] no worker support', e)
    fallback = true
  }
  return worker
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

function call(type, payload) {
  const w = getWorker()
  if (!w) return runLocal(type, payload)
  const id = ++seq
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    w.postMessage({ id, type, payload })
  }).catch(() => runLocal(type, payload))
}

export const engine = {
  bestMove: (payload) => call('bestmove', payload),
  analyze: (payload) => call('analyze', payload),
}

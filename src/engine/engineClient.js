/**
 * Клиент към engine.worker.js с Promise API.
 * Два отделни worker-а работят паралелно:
 *   - "search"   – ходовете на бота и подсказките
 *   - "analysis" – оценката на всеки изигран ход (за бойната система)
 * Така ботът мисли, докато предишната размяна още се анализира/анимира.
 * Ако Web Worker не е наличен, изчислява в главната нишка (fallback).
 */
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

export const engine = {
  bestMove: (payload) => search('bestmove', payload),
  analyze: (payload) => analysis('analyze', payload),
}

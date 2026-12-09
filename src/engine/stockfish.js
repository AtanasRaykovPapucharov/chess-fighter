/**
 * Клиент към Stockfish.js 19 (lite, single-threaded) – GPL-3.0, виж public/engine/NOTICE.md.
 *
 * Двигателят е ОТДЕЛНА програма: зарежда се в собствен Web Worker от /engine/ и
 * приложението общува с него само с текстови UCI съобщения. Нищо от кода на
 * Stockfish не е вградено в бандъла на приложението.
 *
 * Разлики спрямо прост "useStockfish":
 *  - заявките се изпълняват ПОСЛЕДОВАТЕЛНО (опашка) – всяка чака своя bestmove,
 *    затова "bestmove" от предишно търсене никога не отговаря на следващо;
 *  - първо се чака uciok -> isready/readyok;
 *  - чете "info ... score cp|mate ... pv" -> оценка, дълбочина и вариант;
 *  - сила на игра чрез UCI_LimitStrength + UCI_Elo (за ботовете);
 *  - таймаути: ако двигателят не отговори, се изпраща "stop", а при нужда worker-ът
 *    се рестартира; при неуспех при зареждане -> state = 'failed' и играта ползва
 *    вградения двигател.
 */
import { MATE } from './evaluate.js'

export const STOCKFISH_INFO = {
  name: 'Stockfish.js',
  version: '19.0.1',
  flavor: 'lite, single-threaded',
  license: 'GPL-3.0',
  url: 'https://github.com/nmrugg/stockfish.js',
  upstream: 'https://github.com/official-stockfish/Stockfish',
}

const base = (import.meta.env?.BASE_URL || '/').replace(/\/?$/, '/')
const ENGINE_URL = base + 'engine/stockfish-19-lite-single.js'
const MIN_ELO = 1320
const MAX_ELO = 3190

/** UCI оценка -> скала на вградения двигател (сантипешки, мат = MATE − ходове) */
export function toInternal(score) {
  if (!score) return 0
  if (score.mate != null) {
    const n = score.mate
    if (n > 0) return MATE - (2 * n - 1)
    return -(MATE - 2 * Math.abs(n))
  }
  return score.cp || 0
}

class StockfishClient {
  constructor() {
    this.state = 'idle' // idle | loading | ready | failed
    this.worker = null
    this.queue = Promise.resolve()
    this.listeners = new Set()
    this.ready = null
    this.limit = null // последно изпратената сила (за да не се праща излишно setoption)
  }

  _send(cmd) {
    this.worker?.postMessage(cmd)
  }

  _waitFor(pred, ms) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.listeners.delete(fn)
        reject(new Error('stockfish timeout'))
      }, ms)
      const fn = (line) => {
        if (pred(line)) {
          clearTimeout(timer)
          this.listeners.delete(fn)
          resolve(line)
        }
      }
      this.listeners.add(fn)
    })
  }

  /** Зарежда двигателя (веднъж). Връща true/false. */
  ensure() {
    if (this.state === 'ready') return Promise.resolve(true)
    if (this.state === 'failed') return Promise.resolve(false)
    if (this.ready) return this.ready
    this.state = 'loading'
    this.ready = (async () => {
      try {
        if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') throw new Error('no wasm/worker')
        this.worker = new Worker(ENGINE_URL)
        this.worker.onmessage = (e) => {
          const line = typeof e.data === 'string' ? e.data : e.data?.data || ''
          for (const fn of [...this.listeners]) fn(line)
        }
        this.worker.onerror = (e) => {
          console.warn('[stockfish] worker error', e?.message || e)
          this._fail()
        }
        const ok = this._waitFor((l) => l === 'uciok', 15000)
        this._send('uci')
        await ok
        this._send('setoption name Hash value 16')
        await this.isReady()
        this.state = 'ready'
        return true
      } catch (e) {
        console.warn('[stockfish] unavailable – using the built-in engine', e?.message || e)
        this._fail()
        return false
      }
    })()
    return this.ready
  }

  async isReady() {
    const p = this._waitFor((l) => l === 'readyok', 8000)
    this._send('isready')
    await p
  }

  _fail() {
    this.state = 'failed'
    try {
      this.worker?.terminate()
    } catch {
      /* */
    }
    this.worker = null
    this.listeners.clear()
  }

  /** Нулира двигателя след "залепнало" търсене */
  _restart() {
    try {
      this.worker?.terminate()
    } catch {
      /* */
    }
    this.worker = null
    this.listeners.clear()
    this.state = 'idle'
    this.ready = null
    this.limit = null
  }

  /**
   * Търсене. Връща { bestmove, ponder, score: {cp|mate}, internal, depth, pv }
   * opts: { fen, movetime, depth, elo }  (elo -> UCI_LimitStrength)
   */
  go(opts) {
    const job = this.queue.then(() => this._exec(opts))
    this.queue = job.catch(() => {})
    return job
  }

  async _exec({ fen, movetime = 300, depth = null, elo = null }) {
    if (!(await this.ensure())) throw new Error('stockfish unavailable')
    // сила на игра
    const limit = elo ? Math.max(MIN_ELO, Math.min(MAX_ELO, Math.round(elo))) : 0
    if (limit !== this.limit) {
      this._send(`setoption name UCI_LimitStrength value ${limit ? 'true' : 'false'}`)
      if (limit) this._send(`setoption name UCI_Elo value ${limit}`)
      this.limit = limit
      await this.isReady()
    }
    let last = { score: null, depth: 0, pv: [] }
    const onInfo = (line) => {
      if (!line.startsWith('info ') || line.includes(' bound') || !line.includes(' score ')) return
      if (/ multipv (?!1 )\d+/.test(line)) return
      const m = line.match(/ depth (\d+).* score (cp|mate) (-?\d+).*? pv (.+)$/)
      if (m) last = { depth: +m[1], score: m[2] === 'cp' ? { cp: +m[3] } : { mate: +m[3] }, pv: m[4].trim().split(/\s+/) }
    }
    this.listeners.add(onInfo)
    const budget = (movetime || 1000) + 6000
    const done = this._waitFor((l) => l.startsWith('bestmove'), budget)
    this._send(`position fen ${fen}`)
    this._send(depth ? `go depth ${depth}` : `go movetime ${movetime}`)
    let line
    try {
      line = await done
    } catch {
      // не отговори навреме -> stop и още малко изчакване, иначе рестарт
      this._send('stop')
      try {
        line = await this._waitFor((l) => l.startsWith('bestmove'), 2500)
      } catch (e) {
        this.listeners.delete(onInfo)
        this._restart()
        throw e
      }
    }
    this.listeners.delete(onInfo)
    const parts = line.split(/\s+/)
    const bestmove = parts[1] && parts[1] !== '(none)' ? parts[1] : null
    return { bestmove, ponder: parts[3] || null, score: last.score, internal: toInternal(last.score), depth: last.depth, pv: last.pv }
  }
}

export const stockfish = new StockfishClient()
export const uciToMove = (u) => (u ? { from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined } : null)

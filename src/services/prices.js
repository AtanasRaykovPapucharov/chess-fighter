/**
 * Цени на криптовалутите в реално време (безплатни публични API без ключ).
 *
 * Верига с резервни варианти:
 *   1. Binance WebSocket (miniTicker)   – тикове в реално време
 *   2. Binance REST (/ticker/24hr)      – на всеки 5 сек, ако WebSocket не върви
 *   3. CoinGecko REST                   – на всеки 30 сек, ако Binance е недостъпен (напр. гео-блок)
 *   4. Симулация                        – ако няма интернет
 * Графиките се зареждат с 1-минутни свещи (klines) от последния час.
 *
 * Курс EUR/USD: Binance (EURUSDT) -> CoinGecko (usd/eur) -> Frankfurter (ЕЦБ, api.frankfurter.dev, с CORS)
 *               -> open.er-api.com (безплатно, без ключ). Старият домейн api.frankfurter.app пренасочва
 *               (301) без CORS заглавки, затова не се използва.
 */
import { reactive } from 'vue'

export const COINS_META = {
  BTC: { pair: 'BTCUSDT', gecko: 'bitcoin', fallback: 97000 },
  ETH: { pair: 'ETHUSDT', gecko: 'ethereum', fallback: 3600 },
  SOL: { pair: 'SOLUSDT', gecko: 'solana', fallback: 210 },
  USDT: { pair: null, gecko: 'tether', fallback: 1 },
}
const KEYS = Object.keys(COINS_META)
/** Допълнителни активи само за конвертора (Binance XXXUSDT; CoinGecko id; резервна цена) */
export const EXTRA_META = {
  USDC: { pair: 'USDCUSDT', gecko: 'usd-coin', fallback: 1 },
  BNB: { pair: 'BNBUSDT', gecko: 'binancecoin', fallback: 650 },
  XRP: { pair: 'XRPUSDT', gecko: 'ripple', fallback: 2.2 },
  ADA: { pair: 'ADAUSDT', gecko: 'cardano', fallback: 0.7 },
  DOGE: { pair: 'DOGEUSDT', gecko: 'dogecoin', fallback: 0.2 },
}
const EXTRA_KEYS = Object.keys(EXTRA_META)
const REST_HOSTS = ['https://data-api.binance.vision', 'https://api.binance.com', 'https://api1.binance.com']
const WS_HOSTS = ['wss://data-stream.binance.vision/stream', 'wss://stream.binance.com:9443/stream']
const HISTORY = 60

export const market = reactive({
  prices: Object.fromEntries(KEYS.map((k) => [k, COINS_META[k].fallback])),
  change24: Object.fromEntries(KEYS.map((k) => [k, 0])),
  history: Object.fromEntries(KEYS.map((k) => [k, []])),
  source: 'connecting', // binance | binanceRest | coingecko | sim | connecting
  updatedAt: 0,
  extra: Object.fromEntries(EXTRA_KEYS.map((k) => [k, EXTRA_META[k].fallback])), // цени в USD за конвертора
  eurUsd: 1.16, // колко USD е 1 EUR (резервна стойност до първите данни)
  eurSource: 'fallback', // binance | coingecko | ecb | fallback
})

function setExtra(sym, usdtPrice) {
  const k = EXTRA_KEYS.find((x) => EXTRA_META[x].pair === sym)
  if (k && usdtPrice > 0) market.extra[k] = usdtPrice * (market.prices.USDT || 1)
}

function setEur(usdPerEur, source) {
  if (!(usdPerEur > 0.5 && usdPerEur < 2)) return
  market.eurUsd = usdPerEur
  market.eurSource = source
}

let started = false
let ws = null
let wsHost = 0
let wsFails = 0
let pollTimer = null
let simTimer = null
let restHost = 0
const histMin = {}

const timeout = (ms) => {
  const c = new AbortController()
  setTimeout(() => c.abort(), ms)
  return c.signal
}

async function fetchJson(url, ms = 6000) {
  const r = await fetch(url, { signal: timeout(ms), cache: 'no-store' })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
}

/** REST заявка към Binance с ротация на хостовете */
async function binance(path) {
  let err
  for (let i = 0; i < REST_HOSTS.length; i++) {
    const host = REST_HOSTS[(restHost + i) % REST_HOSTS.length]
    try {
      const data = await fetchJson(host + path)
      restHost = (restHost + i) % REST_HOSTS.length
      return data
    } catch (e) {
      err = e
    }
  }
  throw err
}

function setPrice(coin, price, change) {
  if (!(price > 0)) return
  market.prices[coin] = price
  if (change != null && Number.isFinite(change)) market.change24[coin] = change
  const h = market.history[coin]
  const minute = Math.floor(Date.now() / 60000)
  if (!h.length || minute !== histMin[coin]) {
    h.push(price)
    if (h.length > HISTORY) h.shift()
    histMin[coin] = minute
  } else h[h.length - 1] = price
  market.updatedAt = Date.now()
}


// ---------------------------------------------------------------- история (свещи)
async function loadHistory() {
  await Promise.all(
    KEYS.filter((k) => COINS_META[k].pair).map(async (k) => {
      const kl = await binance(`/api/v3/klines?symbol=${COINS_META[k].pair}&interval=1m&limit=${HISTORY}`)
      market.history[k] = kl.map((c) => +c[4])
      market.prices[k] = market.history[k].at(-1)
    }),
  )
  market.history.USDT = Array(HISTORY).fill(market.prices.USDT)
  const m = Math.floor(Date.now() / 60000)
  for (const k of KEYS) histMin[k] = m
}

// ---------------------------------------------------------------- 1) WebSocket
function connectWs() {
  const streams = [...KEYS.filter((k) => COINS_META[k].pair).map((k) => COINS_META[k].pair.toLowerCase() + '@miniTicker'), 'usdcusdt@miniTicker', 'eurusdt@miniTicker', ...EXTRA_KEYS.filter((k) => k !== 'USDC').map((k) => EXTRA_META[k].pair.toLowerCase() + '@miniTicker')]
  const url = `${WS_HOSTS[wsHost % WS_HOSTS.length]}?streams=${streams.join('/')}`
  let opened = false
  try {
    ws = new WebSocket(url)
  } catch {
    return fallbackRest()
  }
  const watchdog = setTimeout(() => !opened && ws?.close(), 7000)
  ws.onopen = () => {
    opened = true
    wsFails = 0
    clearTimeout(watchdog)
    stopPolling()
    market.source = 'binance'
  }
  ws.onmessage = (ev) => {
    try {
      const d = JSON.parse(ev.data).data
      if (!d?.s) return
      const c = +d.c
      const o = +d.o
      const change = o ? ((c - o) / o) * 100 : 0
      if (d.s === 'USDCUSDT') {
        setPrice('USDT', c ? 1 / c : 1, -change)
        setExtra('USDCUSDT', c)
      } else if (d.s === 'EURUSDT') setEur(c * (market.prices.USDT || 1), 'binance')
      else if (EXTRA_KEYS.some((k) => EXTRA_META[k].pair === d.s)) setExtra(d.s, c)
      else {
        const coin = KEYS.find((k) => COINS_META[k].pair === d.s)
        if (coin) setPrice(coin, c, change)
      }
    } catch {
      /* ignore */
    }
  }
  ws.onclose = () => {
    clearTimeout(watchdog)
    ws = null
    wsFails++
    wsHost++
    if (market.source === 'binance') market.source = 'binanceRest'
    // докато WebSocket се възстановява – REST
    fallbackRest()
    setTimeout(connectWs, Math.min(30000, 2000 * wsFails))
  }
  ws.onerror = () => ws?.close()
}

// ---------------------------------------------------------------- 2) Binance REST
async function pollBinance() {
  const symbols = encodeURIComponent(JSON.stringify(['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'USDCUSDT', 'EURUSDT', 'BNBUSDT', 'XRPUSDT', 'ADAUSDT', 'DOGEUSDT']))
  const list = await binance(`/api/v3/ticker/24hr?symbols=${symbols}`)
  for (const t of list) {
    const price = +t.lastPrice
    const ch = +t.priceChangePercent
    if (t.symbol === 'USDCUSDT') {
      setPrice('USDT', price ? 1 / price : 1, -ch)
      setExtra('USDCUSDT', price)
    } else if (t.symbol === 'EURUSDT') setEur(price * (market.prices.USDT || 1), 'binance')
    else if (EXTRA_KEYS.some((k) => EXTRA_META[k].pair === t.symbol)) setExtra(t.symbol, price)
    else {
      const coin = KEYS.find((k) => COINS_META[k].pair === t.symbol)
      if (coin) setPrice(coin, price, ch)
    }
  }
}

// ---------------------------------------------------------------- 3) CoinGecko
async function pollGecko() {
  const ids = [...KEYS.map((k) => COINS_META[k].gecko), ...EXTRA_KEYS.map((k) => EXTRA_META[k].gecko)].join(',')
  const d = await fetchJson(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd,eur&include_24hr_change=true`)
  for (const k of KEYS) {
    const x = d[COINS_META[k].gecko]
    if (x) setPrice(k, x.usd, x.usd_24h_change)
  }
  for (const k of EXTRA_KEYS) if (d[EXTRA_META[k].gecko]?.usd) market.extra[k] = d[EXTRA_META[k].gecko].usd
  const btc = d.bitcoin
  if (btc?.usd && btc?.eur) setEur(btc.usd / btc.eur, 'coingecko')
}

function stopPolling() {
  clearInterval(pollTimer)
  pollTimer = null
  clearInterval(simTimer)
  simTimer = null
}

async function fallbackRest() {
  if (pollTimer || market.source === 'binance') return
  try {
    await pollBinance()
    market.source = 'binanceRest'
    pollTimer = setInterval(() => pollBinance().catch(() => {}), 5000)
    return
  } catch {
    /* следващ вариант */
  }
  try {
    await pollGecko()
    market.source = 'coingecko'
    pollTimer = setInterval(() => pollGecko().catch(() => {}), 30000)
    return
  } catch {
    /* следващ вариант */
  }
  startSim()
}

// ---------------------------------------------------------------- 4) симулация (офлайн)
function startSim() {
  market.source = 'sim'
  if (simTimer) return
  for (const k of KEYS) if (!market.history[k].length) market.history[k] = Array(HISTORY).fill(market.prices[k])
  simTimer = setInterval(() => {
    if (market.source !== 'sim') return
    for (const k of KEYS) {
      const vol = k === 'USDT' ? 0.0002 : 0.004
      setPrice(k, market.prices[k] * (1 + (Math.random() - 0.5) * 2 * vol), null)
    }
  }, 4000)
}

// ---------------------------------------------------------------- EUR от ЕЦБ (Frankfurter)
async function pollEcb() {
  // Binance / CoinGecko вече дават курса -> не правим излишни заявки
  if (market.eurSource === 'binance' || market.eurSource === 'coingecko') return
  const sources = [
    async () => (await fetchJson('https://api.frankfurter.dev/v2/rate/eur/usd'))?.rate,
    async () => (await fetchJson('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD'))?.rates?.USD,
    async () => (await fetchJson('https://open.er-api.com/v6/latest/EUR'))?.rates?.USD,
  ]
  for (const get of sources) {
    try {
      const v = +(await get())
      if (v > 0) return setEur(v, 'ecb')
    } catch {
      /* следващ източник */
    }
  }
}

export async function startPriceFeed() {
  if (started || typeof window === 'undefined') return
  started = true
  // курсът на ЕЦБ се пита само ако след няколко секунди Binance/CoinGecko още не са го дали
  setTimeout(() => pollEcb().catch(() => {}), 8000)
  setInterval(() => pollEcb().catch(() => {}), 10 * 60 * 1000)
  try {
    await loadHistory()
    market.source = 'binanceRest'
  } catch {
    // няма Binance – опитваме останалите източници
  }
  if ('WebSocket' in window) connectWs()
  else fallbackRest()
}

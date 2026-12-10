/**
 * Портфейл с ВИРТУАЛНО крипто. Цените са симулирани (случайно блуждаене).
 */
import { defineStore, acceptHMRUpdate } from 'pinia'
import { ref, computed } from 'vue'
import { perUserState } from './perUser'
import { uid } from '@/utils/format'
import { t } from '@/i18n'
import { market, startPriceFeed } from '@/services/prices'
import { watch } from 'vue'
import { moneyMode, isCrypto } from '@/utils/moneyMode'

export const COINS = {
  BTC: { name: 'Bitcoin', symbol: '₿', color: '#f7a440', decimals: 6, start: 0.01, faucet: 0.0004, vol: 0.004, price: 97250 },
  ETH: { name: 'Ethereum', symbol: 'Ξ', color: '#8fa2ff', decimals: 4, start: 0.25, faucet: 0.01, vol: 0.005, price: 3640 },
  SOL: { name: 'Solana', symbol: '◎', color: '#4fe3c1', decimals: 3, start: 4, faucet: 0.15, vol: 0.007, price: 212 },
  USDT: { name: 'Tether', symbol: '₮', color: '#5fd39a', decimals: 2, start: 250, faucet: 30, vol: 0.0002, price: 1 },
  // измислените монети на играта (когато крипто е скрито) – 1 ◈ = 1 USDT
  FC: { name: 'Fight Coins', symbol: '◈', color: '#ffc94d', decimals: 0, start: 1000, faucet: 100, vol: 0, price: 1 },
}
/** криптовалутите (режим "crypto") */
export const COIN_KEYS = ['BTC', 'ETH', 'SOL', 'USDT']
/** валутите, които се виждат и се ползват в текущия режим: крипто или само ◈ */
export const activeCoins = () => (isCrypto() ? COIN_KEYS : ['FC'])
const FAUCET_COOLDOWN = 12 * 60 * 60 * 1000

const defaults = () => ({
  // всички баланси се пазят (и скритите крипто), видими са само COIN_KEYS
  balances: Object.fromEntries(Object.keys(COINS).map((k) => [k, COINS[k].start])),
  transactions: [{ id: uid(), type: 'bonus', coin: 'FC', amount: 0, noteKey: 'tx.welcome', ts: Date.now() }],
  lastFaucet: 0,
  escrow: null,
  totals: null, // { won: {coin: печалба}, lost: {coin: загубен залог} } – общо от всички битки
})

// ---- цени в реално време (Binance -> CoinGecko -> симулация), виж services/prices.js

export const useWalletStore = defineStore('wallet', () => {
  const state = perUserState('wallet', defaults)
  // цените на живо (Binance, CoinGecko, курс EUR) – само в режим "crypto"
  watch(moneyMode, (m) => m === 'crypto' && startPriceFeed(), { immediate: true })
  const prices = computed(() => market.prices)
  const history = computed(() => market.history)
  const change24 = computed(() => market.change24)
  const priceSource = computed(() => market.source)
  const pricesUpdatedAt = computed(() => market.updatedAt)

  const usd = (coin, amount) => (amount || 0) * (coin === 'FC' ? 1 : prices.value[coin] || 0)
  // EUR: курсът идва от Binance (EURUSDT), CoinGecko или ЕЦБ (services/prices.js)
  const eurUsd = computed(() => market.eurUsd || 1.16)
  const toEur = (usdValue) => (usdValue || 0) / eurUsd.value
  const eur = (coin, amount) => toEur(usd(coin, amount))
  const balances = computed(() => state.value.balances)
  const transactions = computed(() => state.value.transactions)
  const totalUsd = computed(() => activeCoins().reduce((s, k) => s + usd(k, state.value.balances[k] || 0), 0))
  const faucetReadyIn = computed(() => Math.max(0, state.value.lastFaucet + FAUCET_COOLDOWN - Date.now()))

  const round = (coin, v) => {
    const f = 10 ** COINS[coin].decimals
    return Math.round(v * f) / f
  }
  function addTx(tx) {
    state.value.transactions.unshift({ id: uid(), ts: Date.now(), ...tx })
    if (state.value.transactions.length > 200) state.value.transactions.length = 200
  }

  /** Залог – сумата се "заключва" до края на битката */
  function placeBet(coin, amount, battleId, noteKey, noteParams) {
    amount = round(coin, amount)
    if (!(amount > 0)) throw new Error(t('err.amount'))
    if (amount > state.value.balances[coin] + 1e-12) throw new Error(t('err.funds'))
    state.value.balances[coin] = round(coin, state.value.balances[coin] - amount)
    addTx({ type: 'bet', coin, amount: -amount, battleId, noteKey, noteParams })
    return amount
  }

  /** Разплащане: result = 'win' | 'loss' | 'draw' */
  function settle({ coin, stake, multiplier, result, battleId, noteKey, noteParams }) {
    let payout = 0
    if (result === 'win') payout = round(coin, stake * multiplier)
    else if (result === 'draw') payout = stake
    if (payout > 0) state.value.balances[coin] = round(coin, state.value.balances[coin] + payout)
    const tot = ensureTotals()
    if (result === 'win') tot.won[coin] = (tot.won[coin] || 0) + Math.max(0, payout - stake)
    else if (result === 'loss') tot.lost[coin] = (tot.lost[coin] || 0) + stake
    addTx({ type: result === 'win' ? 'win' : result === 'draw' ? 'refund' : 'loss', coin, amount: payout, battleId, noteKey, noteParams })
    return payout
  }

  // ---- общо спечелени / загубени (по монети; USD и EUR – по текущия курс)
  function ensureTotals() {
    const st = state.value
    if (st.totals && st.totals.won) return st.totals
    const zero = () => Object.fromEntries(Object.keys(COINS).map((k) => [k, 0]))
    const totals = { won: zero(), lost: zero() }
    // миграция от транзакциите: залогът и резултатът се свързват по battleId
    const bets = {}
    for (const tx of st.transactions) if (tx.type === 'bet' && tx.battleId) bets[tx.battleId] = -tx.amount
    for (const tx of st.transactions) {
      if (!tx.battleId || !COINS[tx.coin]) continue
      const stake = bets[tx.battleId] || 0
      if (tx.type === 'win') totals.won[tx.coin] += Math.max(0, tx.amount - stake)
      else if (tx.type === 'loss') totals.lost[tx.coin] += stake
    }
    st.totals = totals
    return totals
  }
  const totals = computed(() => ensureTotals())
  /** unit: BTC | ETH | SOL | USDT | USD | EUR */
  function totalIn(kind, unit) {
    const t = ensureTotals()[kind]
    if (COINS[unit]) return t[unit] || 0
    const usdSum = activeCoins().reduce((s, k) => s + usd(k, t[k] || 0), 0)
    return unit === 'EUR' ? toEur(usdSum) : usdSum
  }

  /** Награда (напр. за ежедневното предизвикателство) */
  function grant(coin, amount, noteKey) {
    // без крипто наградите (зададени в USDT) идват като монети ◈ по курс 1:1
    if (!isCrypto() && coin !== 'FC') {
      amount = Math.round(usd(coin, amount) || amount)
      coin = 'FC'
    }
    state.value.balances[coin] = round(coin, (state.value.balances[coin] || 0) + amount)
    addTx({ type: 'bonus', coin, amount, noteKey })
  }

  function claimFaucet() {
    if (faucetReadyIn.value > 0) throw new Error(t('err.faucet'))
    for (const k of activeCoins()) state.value.balances[k] = round(k, (state.value.balances[k] || 0) + COINS[k].faucet)
    state.value.lastFaucet = Date.now()
    addTx({ type: 'faucet', coin: 'ALL', amount: 0, noteKey: 'tx.faucet' })
  }

  return { state, grant, totals, totalIn, eurUsd, toEur, eur, prices, history, change24, priceSource, pricesUpdatedAt, balances, transactions, totalUsd, faucetReadyIn, usd, round, placeBet, settle, claimFaucet }
})

if (import.meta.hot) import.meta.hot.accept(acceptHMRUpdate(useWalletStore, import.meta.hot))

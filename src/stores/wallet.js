/**
 * Портфейл с ВИРТУАЛНО крипто. Цените са симулирани (случайно блуждаене).
 */
import { defineStore, acceptHMRUpdate } from 'pinia'
import { ref, computed } from 'vue'
import { perUserState } from './perUser'
import { uid } from '@/utils/format'
import { t } from '@/i18n'

export const COINS = {
  BTC: { name: 'Bitcoin', symbol: '₿', color: '#f7a440', decimals: 6, start: 0.01, faucet: 0.0004, vol: 0.004, price: 97250 },
  ETH: { name: 'Ethereum', symbol: 'Ξ', color: '#8fa2ff', decimals: 4, start: 0.25, faucet: 0.01, vol: 0.005, price: 3640 },
  SOL: { name: 'Solana', symbol: '◎', color: '#4fe3c1', decimals: 3, start: 4, faucet: 0.15, vol: 0.007, price: 212 },
  USDT: { name: 'Tether', symbol: '₮', color: '#5fd39a', decimals: 2, start: 250, faucet: 30, vol: 0.0002, price: 1 },
}
export const COIN_KEYS = Object.keys(COINS)
const FAUCET_COOLDOWN = 12 * 60 * 60 * 1000

const defaults = () => ({
  balances: Object.fromEntries(COIN_KEYS.map((k) => [k, COINS[k].start])),
  transactions: [{ id: uid(), type: 'bonus', coin: 'USDT', amount: 0, noteKey: 'tx.welcome', ts: Date.now() }],
  lastFaucet: 0,
  escrow: null,
})

// ---- симулирани цени (общи за всички)
const prices = ref(Object.fromEntries(COIN_KEYS.map((k) => [k, COINS[k].price])))
const history = ref(Object.fromEntries(COIN_KEYS.map((k) => [k, Array.from({ length: 40 }, () => COINS[k].price)])))
let ticker = null
function tick() {
  for (const k of COIN_KEYS) {
    const c = COINS[k]
    const drift = (c.price - prices.value[k]) / c.price / 50 // леко връщане към средното
    const r = (Math.random() - 0.5) * 2 * c.vol + drift
    prices.value[k] = Math.max(0.0001, prices.value[k] * (1 + r))
    const h = history.value[k]
    h.push(prices.value[k])
    if (h.length > 60) h.shift()
  }
}
// "загряваме" графиките
for (let i = 0; i < 40; i++) tick()

export const useWalletStore = defineStore('wallet', () => {
  const state = perUserState('wallet', defaults)
  if (!ticker && typeof window !== 'undefined') ticker = setInterval(tick, 4000)

  const usd = (coin, amount) => (amount || 0) * (prices.value[coin] || 0)
  const balances = computed(() => state.value.balances)
  const transactions = computed(() => state.value.transactions)
  const totalUsd = computed(() => COIN_KEYS.reduce((s, k) => s + usd(k, state.value.balances[k]), 0))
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
    addTx({ type: result === 'win' ? 'win' : result === 'draw' ? 'refund' : 'loss', coin, amount: payout, battleId, noteKey, noteParams })
    return payout
  }

  function claimFaucet() {
    if (faucetReadyIn.value > 0) throw new Error(t('err.faucet'))
    for (const k of COIN_KEYS) state.value.balances[k] = round(k, state.value.balances[k] + COINS[k].faucet)
    state.value.lastFaucet = Date.now()
    addTx({ type: 'faucet', coin: 'ALL', amount: 0, noteKey: 'tx.faucet' })
  }

  return { state, prices, history, balances, transactions, totalUsd, faucetReadyIn, usd, round, placeBet, settle, claimFaucet }
})

if (import.meta.hot) import.meta.hot.accept(acceptHMRUpdate(useWalletStore, import.meta.hot))

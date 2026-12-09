<script setup>
/**
 * Крипто конвертор (по CryptoConverter.vue на автора, пренаписан за CHESS FIGHTER).
 *  - цени: Binance (WebSocket/REST) -> CoinGecko -> симулация  (services/prices.js)
 *  - USD:  USDT/USDC ≈ USD по курса USDCUSDT от Binance
 *  - EUR:  Binance EURUSDT -> CoinGecko -> ЕЦБ (Frankfurter, безплатно, без ключ)
 *  - и двете полета се редактират (A -> B и B -> A), бутон за размяна
 */
import { ref, computed, watch } from 'vue'
import { market } from '@/services/prices'
import { COINS } from '@/stores/wallet'
import CoinIcon from './CoinIcon.vue'
import { fmtNum } from '@/utils/format'
import { t } from '@/i18n'
import { sfx } from '@/fighter/sfx'

const props = defineProps({
  from: { type: String, default: 'BTC' },
  to: { type: String, default: 'EUR' },
  amount: { type: Number, default: 1 },
})
const emit = defineEmits(['update:amount', 'swap'])

const ASSETS = {
  BTC: { name: 'Bitcoin' },
  ETH: { name: 'Ethereum' },
  SOL: { name: 'Solana' },
  USDT: { name: 'Tether' },
  USDC: { name: 'USD Coin', symbol: '$', color: '#2775ca' },
  BNB: { name: 'BNB', symbol: 'B', color: '#f3ba2f' },
  XRP: { name: 'XRP', symbol: 'X', color: '#9aa6c6' },
  ADA: { name: 'Cardano', symbol: '₳', color: '#3c7dff' },
  DOGE: { name: 'Dogecoin', symbol: 'Ð', color: '#c2a633' },
  USD: { name: 'US Dollar', symbol: '$', color: '#4fe3a0', fiat: true },
  EUR: { name: 'Euro', symbol: '€', color: '#7ab8ff', fiat: true },
}
const options = Object.keys(ASSETS).map((k) => ({ value: k, label: k }))

const fromA = ref(props.from)
const toA = ref(props.to)
const amountValue = ref(Number(props.amount) || 0)
const amountInput = ref(String(amountValue.value))
const result = ref(null)
const resultInput = ref('')
const active = ref(null)

const decimalInput = /^(?:\d+)?(?:[.,]\d*)?$/

function toNumber(v) {
  const s = String(v ?? '').trim().replace(',', '.')
  if (s === '' || s === '.') return null
  const n = Number(s)
  return Number.isFinite(n) && n >= 0 ? n : null
}
/** кратък запис: повече знаци за малки стойности */
function show(v, asset) {
  if (v == null) return ''
  const d = ASSETS[asset]?.fiat ? 2 : v >= 1000 ? 2 : v >= 1 ? 4 : 8
  return String(+v.toFixed(d))
}

/** цена в USD на 1 единица от актива */
function usdPrice(a) {
  if (a === 'USD') return 1
  if (a === 'EUR') return market.eurUsd || null
  const p = market.prices[a] ?? market.extra?.[a]
  return Number.isFinite(p) && p > 0 ? p : null
}
const rate = computed(() => {
  const f = usdPrice(fromA.value)
  const tt = usdPrice(toA.value)
  return f && tt ? f / tt : null
})

function calcTo() {
  if (rate.value == null) {
    result.value = null
    resultInput.value = ''
    return
  }
  result.value = (amountValue.value || 0) * rate.value
  if (active.value !== 'result') resultInput.value = show(result.value, toA.value)
}
function calcFrom() {
  if (rate.value == null) return
  const n = (result.value || 0) / rate.value
  amountValue.value = Number.isFinite(n) ? n : 0
  if (active.value !== 'amount') amountInput.value = show(amountValue.value, fromA.value)
  emit('update:amount', amountValue.value)
}

function onAmount(v) {
  const s = String(v ?? '')
  if (!decimalInput.test(s)) return
  amountInput.value = s
  const n = toNumber(s)
  if (n == null) return
  amountValue.value = n
  emit('update:amount', n)
  calcTo()
}
function onResult(v) {
  const s = String(v ?? '')
  if (!decimalInput.test(s)) return
  resultInput.value = s
  const n = toNumber(s)
  if (n == null) return
  result.value = n
  calcFrom()
}
function commit(which) {
  active.value = null
  if (which === 'amount') amountInput.value = show(toNumber(amountInput.value) ?? amountValue.value, fromA.value)
  else resultInput.value = show(toNumber(resultInput.value) ?? result.value, toA.value)
}

function swap() {
  ;[fromA.value, toA.value] = [toA.value, fromA.value]
  sfx.ui()
  emit('swap', { from: fromA.value, to: toA.value })
  calcTo()
}

// преизчисляване при нови цени / смяна на активите
watch(() => [market.prices, market.extra, market.eurUsd], calcTo, { deep: true })
watch([fromA, toA], calcTo)
watch(
  () => props.amount,
  (n) => {
    amountValue.value = Number(n) || 0
    if (active.value !== 'amount') amountInput.value = show(amountValue.value, fromA.value)
    calcTo()
  },
  { immediate: true },
)

const sourceLabel = computed(() => {
  const s = { binance: 'Binance', binanceRest: 'Binance', coingecko: 'CoinGecko', sim: t('conv.sim'), connecting: '…' }[market.source] || market.source
  const e = { binance: 'Binance', coingecko: 'CoinGecko', ecb: t('conv.ecb'), fallback: t('conv.fallback') }[market.eurSource]
  return `${s} · EUR: ${e}`
})
const iconMeta = (a) => COINS[a] || ASSETS[a]
</script>

<template>
  <div class="conv" data-converter>
    <div class="rate row items-center no-wrap">
      <q-icon name="currency_exchange" size="18px" class="q-mr-xs" />
      <span v-if="rate != null" data-rate>1 {{ fromA }} = {{ fmtNum(rate, rate >= 1 ? 4 : 8) }} {{ toA }}</span>
      <span v-else class="text-negative">{{ $t('conv.noPrice', { a: fromA, b: toA }) }}</span>
      <q-space />
      <span class="src">{{ sourceLabel }}</span>
    </div>

    <div class="field">
      <q-input
        :model-value="amountInput"
        borderless
        dense
        inputmode="decimal"
        input-class="num"
        class="col"
        :disable="rate == null"
        data-conv-from
        @focus="active = 'amount'"
        @blur="commit('amount')"
        @update:model-value="onAmount"
      />
      <q-select v-model="fromA" :options="options" emit-value map-options dense borderless options-dense class="asset" popup-content-class="conv-pop" data-conv-from-asset>
        <template #prepend>
          <span class="badge" :style="{ '--c': iconMeta(fromA).color }">
            <CoinIcon v-if="COINS[fromA]" :coin="fromA" :size="26" />
            <template v-else>{{ iconMeta(fromA).symbol }}</template>
          </span>
        </template>
      </q-select>
    </div>

    <div class="swap-row">
      <q-btn round unelevated icon="swap_vert" class="swap" data-conv-swap @click="swap">
        <q-tooltip>{{ $t('conv.swap') }}</q-tooltip>
      </q-btn>
    </div>

    <div class="field">
      <q-input
        :model-value="resultInput"
        borderless
        dense
        inputmode="decimal"
        input-class="num"
        class="col"
        :disable="rate == null"
        data-conv-to
        @focus="active = 'result'"
        @blur="commit('result')"
        @update:model-value="onResult"
      />
      <q-select v-model="toA" :options="options" emit-value map-options dense borderless options-dense class="asset" popup-content-class="conv-pop" data-conv-to-asset>
        <template #prepend>
          <span class="badge" :style="{ '--c': iconMeta(toA).color }">
            <CoinIcon v-if="COINS[toA]" :coin="toA" :size="26" />
            <template v-else>{{ iconMeta(toA).symbol }}</template>
          </span>
        </template>
      </q-select>
    </div>
  </div>
</template>

<style scoped lang="scss">
.conv {
  position: relative;
}
.rate {
  font-size: 0.85rem;
  font-weight: 700;
  margin-bottom: 10px;
  color: #8fe9d4;
}
.src {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--cf-muted);
  margin-left: 8px;
  white-space: nowrap;
}
.field {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px 6px 16px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition: border-color 0.2s;
  &:focus-within {
    border-color: rgba(79, 227, 193, 0.55);
  }
  :deep(.num) {
    font-family: 'Unbounded', sans-serif;
    font-size: 1.15rem;
    font-weight: 700;
  }
}
.asset {
  width: 130px;
  flex-shrink: 0;
  :deep(.q-field__native) {
    font-weight: 800;
  }
}
.badge {
  display: inline-grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  font-weight: 800;
  font-size: 0.85rem;
  color: #12132b;
  background: radial-gradient(circle at 30% 25%, #fff 0%, var(--c) 45%, color-mix(in srgb, var(--c), #000 25%) 100%);
}
.swap-row {
  display: flex;
  justify-content: center;
  margin: -8px 0;
  position: relative;
  z-index: 1;
}
.swap {
  background: linear-gradient(135deg, #8b7cff, #4fe3c1);
  color: #10112a;
  box-shadow: 0 6px 18px -6px rgba(79, 227, 193, 0.8);
  transition: transform 0.25s;
  &:hover {
    transform: rotate(180deg);
  }
}
</style>

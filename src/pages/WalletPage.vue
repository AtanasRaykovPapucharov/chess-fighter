<template>
  <q-page class="page q-pa-md q-pa-md-lg">
    <div class="row items-end q-col-gutter-lg q-mb-lg">
      <div class="col-12 col-md">
        <div class="text-muted text-weight-bold">{{ $t('wallet.virtual') }}</div>
        <h2 class="font-display title">{{ fmtUsd(wallet.totalUsd) }}</h2>
        <div v-if="$econ.crypto" class="font-display eur-total q-mb-sm">≈ {{ fmtEur(wallet.toEur(wallet.totalUsd)) }}</div>
        <div v-else class="text-muted q-mb-sm" data-coins-note>{{ $t('coins.note') }}</div>
        <div v-if="$econ.crypto" class="row items-center q-gutter-sm">
          <span class="live chip-soft" :class="wallet.priceSource">
            <span class="dot" />
            {{ $t('live.' + wallet.priceSource) }}
          </span>
          <span v-if="wallet.pricesUpdatedAt" class="text-caption text-muted">{{ $t('live.updated', { t: updatedText }) }}</span>
          <span class="chip-soft eur-rate" data-eur-rate>1 EUR = {{ fmtUsd(wallet.eurUsd, 4) }}</span>
        </div>
        <div v-if="$econ.crypto" class="text-muted text-caption q-mt-xs">{{ $t('live.disclaimer') }}</div>
      </div>
      <div class="col-12 col-md-auto">
        <div class="faucet glass q-pa-md row items-center no-wrap">
          <div class="drop">💧</div>
          <div class="q-mx-md">
            <div class="text-weight-bold">{{ $t('wallet.faucet') }}</div>
            <div class="text-caption text-muted">
              {{ wallet.faucetReadyIn > 0 ? cooldown : $t('wallet.faucetFree') }}
            </div>
          </div>
          <q-btn class="soft-btn" unelevated color="secondary" text-color="dark" no-caps :label="$t('wallet.claim')" :disable="wallet.faucetReadyIn > 0" @click="claim" />
        </div>
      </div>
    </div>

    <section class="coins q-mb-xl">
      <div v-for="k in activeCoins()" :key="k" class="coin-card glass q-pa-lg" :style="{ '--c': COINS[k].color }">
        <div class="row items-center no-wrap">
          <CoinIcon :coin="k" :size="40" />
          <div class="q-ml-md col">
            <div class="text-weight-bold">{{ COINS[k].name }}</div>
            <div v-if="$econ.crypto" class="text-caption text-muted" data-price>{{ fmtUsd(wallet.prices[k], k === 'USDT' ? 4 : 2) }} · {{ fmtEur(wallet.toEur(wallet.prices[k]), k === 'USDT' ? 4 : 2) }}</div>
          </div>
          <div v-if="$econ.crypto" class="change" :class="change(k) >= 0 ? 'up' : 'down'">
            {{ change(k) >= 0 ? '▲' : '▼' }} {{ Math.abs(change(k)).toFixed(2) }}%
            <span class="per">{{ $t('live.change24') }}</span>
          </div>
        </div>
        <SparkLine v-if="$econ.crypto" class="q-my-md" :data="wallet.history[k]" :color="COINS[k].color" />
        <div class="font-display amount" :class="{ 'q-mt-md': !$econ.crypto }">{{ fmtNum(wallet.balances[k], COINS[k].decimals) }} <span class="sym">{{ $coin(k) }}</span></div>
        <div v-if="$econ.crypto" class="text-muted">≈ {{ fmtUsd(wallet.usd(k, wallet.balances[k])) }} · {{ fmtEur(wallet.eur(k, wallet.balances[k])) }}</div>
        <div class="share q-mt-sm">
          <div class="share-fill" :style="{ width: share(k) + '%' }" />
        </div>
      </div>
    </section>

    <!-- общо спечелено / загубено + конвертор -->
    <section class="q-mb-xl" :class="$econ.crypto ? 'two-col' : 'one-col'">
      <div class="glass q-pa-md q-pa-md-lg" data-totals>
        <div class="row items-center q-mb-md">
          <div class="section-title">{{ $t('wallet.totals') }}</div>
          <q-space />
        </div>
        <q-btn-toggle v-if="$econ.crypto" v-model="unit" dense no-caps unelevated rounded spread toggle-color="primary" class="unit-toggle q-mb-md" :options="unitOpts" data-unit-toggle />
        <div class="tot-grid">
          <div class="tot won">
            <div class="text-caption">{{ $t('wallet.won') }}</div>
            <div class="font-display val" data-won>+{{ fmtUnit(wallet.totalIn('won', unitNow)) }}</div>
          </div>
          <div class="tot lost">
            <div class="text-caption">{{ $t('wallet.lost') }}</div>
            <div class="font-display val" data-lost>−{{ fmtUnit(wallet.totalIn('lost', unitNow)) }}</div>
          </div>
          <div class="tot net" :class="netVal >= 0 ? 'pos' : 'neg'">
            <div class="text-caption">{{ $t('wallet.net') }}</div>
            <div class="font-display val">{{ netVal >= 0 ? '+' : '−' }}{{ fmtUnit(Math.abs(netVal)) }}</div>
          </div>
        </div>
        <div v-if="$econ.crypto" class="text-caption text-muted q-mt-sm">{{ ['USD', 'EUR'].includes(unit) ? $t('wallet.totalsFiat') : $t('wallet.totalsCoin') }}</div>
      </div>
      <div v-if="$econ.crypto" class="glass q-pa-md q-pa-md-lg">
        <div class="section-title q-mb-md">{{ $t('conv.title') }}</div>
        <CryptoConverter from="BTC" to="EUR" :amount="1" />
      </div>
    </section>

    <section class="glass q-pa-md q-pa-md-lg">
      <div class="row items-center q-mb-md">
        <div class="section-title">{{ $t('wallet.txs') }}</div>
        <q-space />
        <q-btn-toggle
          v-model="filter"
          dense
          no-caps
          unelevated
          rounded
          toggle-color="primary"
          class="filter"
          :options="[
            { label: $t('wallet.all'), value: 'all' },
            { label: $t('wallet.bets'), value: 'bet' },
            { label: $t('wallet.wins'), value: 'win' },
          ]"
        />
      </div>
      <q-list separator class="tx-list">
        <q-item v-for="t in txs" :key="t.id" class="tx">
          <q-item-section avatar>
            <div class="tx-icon" :class="t.type"><q-icon :name="TX[t.type]?.icon || 'paid'" /></div>
          </q-item-section>
          <q-item-section>
            <q-item-label class="text-weight-bold">{{ $t('wallet.types.' + t.type) }}</q-item-label>
            <q-item-label caption>{{ t.noteKey ? $t(t.noteKey, { ...t.noteParams, bot: t.noteParams?.botId ? $t('botNames.' + t.noteParams.botId) : t.noteParams?.bot }) : t.note }} · {{ fmtDate(t.ts) }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <div v-if="t.coin !== 'ALL'" class="tx-amount" :class="t.amount > 0 ? 'pos' : t.amount < 0 ? 'neg' : ''">
              {{ t.amount > 0 ? '+' : '' }}{{ fmtNum(t.amount, COINS[t.coin]?.decimals ?? 4) }} {{ $coin(t.coin) }}
            </div>
          </q-item-section>
        </q-item>
        <div v-if="!txs.length" class="text-muted q-pa-lg text-center">{{ $t('wallet.none') }}</div>
      </q-list>
    </section>
  </q-page>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useQuasar } from 'quasar'
import CoinIcon from '@/components/CoinIcon.vue'
import SparkLine from '@/components/SparkLine.vue'
import { useWalletStore, COINS, COIN_KEYS, activeCoins } from '@/stores/wallet'
import { isCrypto } from '@/utils/moneyMode'
import { fmtUsd, fmtEur, fmtNum, fmtDate } from '@/utils/format'
import CryptoConverter from '@/components/CryptoConverter.vue'
import { sfx } from '@/fighter/sfx'
import { t } from '@/i18n'
import { coinSym } from '@/utils/money'

defineOptions({ name: 'WalletPage' })

const $q = useQuasar()
const wallet = useWalletStore()
const filter = ref('all')
const now = ref(Date.now())
let timer
onMounted(() => (timer = setInterval(() => (now.value = Date.now()), 1000)))
onBeforeUnmount(() => clearInterval(timer))

const TX = {
  bet: { icon: 'casino' },
  win: { icon: 'emoji_events' },
  loss: { icon: 'sentiment_dissatisfied' },
  refund: { icon: 'undo' },
  faucet: { icon: 'water_drop' },
  bonus: { icon: 'redeem' },
}

// без крипто: само движенията в монети ◈ (старите крипто записи са скрити, не изтрити)
const txs = computed(() =>
  wallet.transactions.filter((x) => (isCrypto() ? x.coin !== 'FC' : x.coin === 'FC' || x.coin === 'ALL') && filter.value === 'all' || x.type === filter.value || (filter.value === 'win' && x.type === 'refund')),
)
const cooldown = computed(() => {
  void now.value
  const s = Math.ceil(wallet.faucetReadyIn / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return t('wallet.faucetAgain', { h, m })
})
const change = (k) => wallet.change24[k] || 0
const updatedText = computed(() => {
  void now.value
  const s = Math.max(0, Math.round((Date.now() - wallet.pricesUpdatedAt) / 1000))
  return s < 2 ? t('live.justNow') : t('live.secAgo', { n: s })
})
// общо спечелено/загубено – мерна единица (BTC, ETH, SOL, USDT, USD, EUR)
const unit = ref('USD')
// в режим "монети" единицата е ◈
const unitNow = computed(() => (isCrypto() ? unit.value : 'FC'))
const unitOpts = [...COIN_KEYS, 'USD', 'EUR'].map((v) => ({ value: v, label: v }))
const netVal = computed(() => wallet.totalIn('won', unitNow.value) - wallet.totalIn('lost', unitNow.value))
function fmtUnit(v) {
  const u = unitNow.value
  if (u === 'USD') return fmtUsd(v)
  if (u === 'EUR') return fmtEur(v)
  return fmtNum(v, COINS[u].decimals) + ' ' + coinSym(u)
}
const share = (k) => (wallet.totalUsd ? (wallet.usd(k, wallet.balances[k]) / wallet.totalUsd) * 100 : 0)

function claim() {
  try {
    wallet.claimFaucet()
    sfx.coin()
    $q.notify({ type: 'positive', message: t('wallet.claimed'), icon: 'water_drop' })
  } catch (e) {
    $q.notify({ type: 'warning', message: e.message })
  }
}
</script>

<style scoped lang="scss">
.two-col {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 20px;
}
@media (max-width: 900px) {
  .two-col {
    grid-template-columns: minmax(0, 1fr);
  }
}
.unit-toggle {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 14px;
  :deep(.q-btn) {
    font-weight: 800;
    font-size: 0.78rem;
    padding: 4px 6px;
  }
}
.tot-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.tot {
  padding: 12px 14px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.07);
  .text-caption {
    color: var(--cf-muted);
    font-weight: 700;
  }
  .val {
    font-size: clamp(0.85rem, 1.5vw, 1.12rem);
    font-weight: 700;
    word-break: break-word;
  }
  &.won .val,
  &.net.pos .val {
    color: #4fe3a0;
  }
  &.lost .val,
  &.net.neg .val {
    color: #ff8a9b;
  }
}
.eur-total {
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--cf-muted);
  margin-top: -4px;
}
.eur-rate {
  font-size: 0.74rem;
}
.page {
  max-width: 1440px;
  margin: 0 auto;
}
.title {
  font-size: clamp(2rem, 5vw, 3.2rem);
  font-weight: 800;
  margin: 4px 0 6px;
}
.faucet .drop {
  font-size: 1.8rem;
}
.coins {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 18px;
}
.coin-card {
  position: relative;
  overflow: hidden;
  &::before {
    content: '';
    position: absolute;
    inset: -40% -40% auto auto;
    width: 220px;
    height: 220px;
    border-radius: 50%;
    background: radial-gradient(circle, color-mix(in srgb, var(--c), transparent 75%), transparent 70%);
  }
}
.live {
  font-size: 0.75rem;
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #888;
  }
  &.binance .dot {
    background: #4fe3a0;
    box-shadow: 0 0 8px #4fe3a0;
    animation: pulse-soft 1.2s infinite;
  }
  &.binanceRest .dot,
  &.coingecko .dot {
    background: #ffc857;
  }
  &.sim .dot {
    background: #ff6b81;
  }
}
.per {
  opacity: 0.7;
  font-weight: 600;
  margin-left: 2px;
}
.change {
  font-size: 0.78rem;
  font-weight: 800;
  padding: 3px 8px;
  border-radius: 8px;
  &.up {
    color: #4fe3a0;
    background: rgba(79, 227, 160, 0.1);
  }
  &.down {
    color: #ff8a9b;
    background: rgba(255, 107, 129, 0.1);
  }
}
.amount {
  font-size: 1.4rem;
  font-weight: 700;
  .sym {
    font-size: 0.85rem;
    color: var(--cf-muted);
  }
}
.share {
  height: 6px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.07);
  overflow: hidden;
}
.share-fill {
  height: 100%;
  background: var(--c);
  border-radius: 4px;
}
.filter {
  background: rgba(255, 255, 255, 0.05);
  :deep(.q-btn) {
    padding: 4px 14px;
    font-weight: 700;
  }
}
.tx-list {
  max-height: 520px;
  overflow-y: auto;
}
.tx-icon {
  width: 40px;
  height: 40px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  background: rgba(255, 255, 255, 0.06);
  &.win,
  &.refund {
    background: rgba(79, 227, 160, 0.14);
    color: #4fe3a0;
  }
  &.bet {
    background: rgba(255, 200, 87, 0.14);
    color: #ffc857;
  }
  &.loss {
    background: rgba(255, 107, 129, 0.12);
    color: #ff8a9b;
  }
  &.faucet,
  &.bonus {
    background: rgba(122, 184, 255, 0.14);
    color: #7ab8ff;
  }
}
.tx-amount {
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  &.pos {
    color: #4fe3a0;
  }
  &.neg {
    color: #ff8a9b;
  }
}
</style>

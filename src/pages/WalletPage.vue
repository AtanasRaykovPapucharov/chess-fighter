<template>
  <q-page class="page q-pa-md q-pa-md-lg">
    <div class="row items-end q-col-gutter-lg q-mb-lg">
      <div class="col-12 col-md">
        <div class="text-muted text-weight-bold">Виртуален портфейл</div>
        <h2 class="font-display title">{{ fmtUsd(wallet.totalUsd) }}</h2>
        <div class="text-muted text-caption">Цените са симулирани и се обновяват на всеки 4 секунди. Това НЕ са истински пари.</div>
      </div>
      <div class="col-12 col-md-auto">
        <div class="faucet glass q-pa-md row items-center no-wrap">
          <div class="drop">💧</div>
          <div class="q-mx-md">
            <div class="text-weight-bold">Тестово кранче</div>
            <div class="text-caption text-muted">
              {{ wallet.faucetReadyIn > 0 ? `Отново след ${cooldown}` : 'Безплатно крипто за нови битки' }}
            </div>
          </div>
          <q-btn class="soft-btn" unelevated color="secondary" text-color="dark" no-caps label="Вземи" :disable="wallet.faucetReadyIn > 0" @click="claim" />
        </div>
      </div>
    </div>

    <section class="coins q-mb-xl">
      <div v-for="k in COIN_KEYS" :key="k" class="coin-card glass q-pa-lg" :style="{ '--c': COINS[k].color }">
        <div class="row items-center no-wrap">
          <CoinIcon :coin="k" :size="40" />
          <div class="q-ml-md col">
            <div class="text-weight-bold">{{ COINS[k].name }}</div>
            <div class="text-caption text-muted">{{ fmtUsd(wallet.prices[k], k === 'USDT' ? 4 : 2) }}</div>
          </div>
          <div class="change" :class="change(k) >= 0 ? 'up' : 'down'">{{ change(k) >= 0 ? '▲' : '▼' }} {{ Math.abs(change(k)).toFixed(2) }}%</div>
        </div>
        <SparkLine class="q-my-md" :data="wallet.history[k]" :color="COINS[k].color" />
        <div class="font-display amount">{{ fmtNum(wallet.balances[k], COINS[k].decimals) }} <span class="sym">{{ k }}</span></div>
        <div class="text-muted">≈ {{ fmtUsd(wallet.usd(k, wallet.balances[k])) }}</div>
        <div class="share q-mt-sm">
          <div class="share-fill" :style="{ width: share(k) + '%' }" />
        </div>
      </div>
    </section>

    <section class="glass q-pa-md q-pa-md-lg">
      <div class="row items-center q-mb-md">
        <div class="section-title">Транзакции</div>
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
            { label: 'Всички', value: 'all' },
            { label: 'Залози', value: 'bet' },
            { label: 'Печалби', value: 'win' },
          ]"
        />
      </div>
      <q-list separator class="tx-list">
        <q-item v-for="t in txs" :key="t.id" class="tx">
          <q-item-section avatar>
            <div class="tx-icon" :class="t.type"><q-icon :name="TX[t.type]?.icon || 'paid'" /></div>
          </q-item-section>
          <q-item-section>
            <q-item-label class="text-weight-bold">{{ TX[t.type]?.label || t.type }}</q-item-label>
            <q-item-label caption>{{ t.note }} · {{ fmtDate(t.ts) }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <div v-if="t.coin !== 'ALL'" class="tx-amount" :class="t.amount > 0 ? 'pos' : t.amount < 0 ? 'neg' : ''">
              {{ t.amount > 0 ? '+' : '' }}{{ fmtNum(t.amount, COINS[t.coin]?.decimals ?? 4) }} {{ t.coin }}
            </div>
          </q-item-section>
        </q-item>
        <div v-if="!txs.length" class="text-muted q-pa-lg text-center">Няма транзакции</div>
      </q-list>
    </section>
  </q-page>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useQuasar } from 'quasar'
import CoinIcon from '@/components/CoinIcon.vue'
import SparkLine from '@/components/SparkLine.vue'
import { useWalletStore, COINS, COIN_KEYS } from '@/stores/wallet'
import { fmtUsd, fmtNum, fmtDate } from '@/utils/format'
import { sfx } from '@/fighter/sfx'

defineOptions({ name: 'WalletPage' })

const $q = useQuasar()
const wallet = useWalletStore()
const filter = ref('all')
const now = ref(Date.now())
let t
onMounted(() => (t = setInterval(() => (now.value = Date.now()), 1000)))
onBeforeUnmount(() => clearInterval(t))

const TX = {
  bet: { label: 'Залог', icon: 'casino' },
  win: { label: 'Печалба', icon: 'emoji_events' },
  loss: { label: 'Загубена битка', icon: 'sentiment_dissatisfied' },
  refund: { label: 'Върнат залог', icon: 'undo' },
  faucet: { label: 'Кранче', icon: 'water_drop' },
  bonus: { label: 'Бонус', icon: 'redeem' },
}

const txs = computed(() =>
  wallet.transactions.filter((x) => filter.value === 'all' || x.type === filter.value || (filter.value === 'win' && x.type === 'refund')),
)
const cooldown = computed(() => {
  void now.value
  const s = Math.ceil(wallet.faucetReadyIn / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return `${h}ч ${m}м`
})
const change = (k) => {
  const h = wallet.history[k]
  return h.length ? ((h[h.length - 1] - h[0]) / h[0]) * 100 : 0
}
const share = (k) => (wallet.totalUsd ? (wallet.usd(k, wallet.balances[k]) / wallet.totalUsd) * 100 : 0)

function claim() {
  try {
    wallet.claimFaucet()
    sfx.coin()
    $q.notify({ type: 'positive', message: 'Получи безплатно тестово крипто!', icon: 'water_drop' })
  } catch (e) {
    $q.notify({ type: 'warning', message: e.message })
  }
}
</script>

<style scoped lang="scss">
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

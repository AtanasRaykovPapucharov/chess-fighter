<script setup>
/** Диалог за залог преди битка: монета, сума, цвят, потенциална печалба */
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import FighterPreview from './FighterPreview.vue'
import CoinIcon from './CoinIcon.vue'
import { useWalletStore, COINS, COIN_KEYS } from '@/stores/wallet'
import { useBattleStore } from '@/stores/battle'
import { useProfileStore } from '@/stores/profile'
import { fmtUsd, fmtNum } from '@/utils/format'
import { sfx } from '@/fighter/sfx'

const props = defineProps({ modelValue: Boolean, bot: { type: Object, default: null } })
const emit = defineEmits(['update:modelValue'])

const $q = useQuasar()
const router = useRouter()
const wallet = useWalletStore()
const battle = useBattleStore()
const profile = useProfileStore()

const coin = ref('USDT')
const pct = ref(10)
const color = ref('w')
const minutes = ref(3)
const TIME_OPTS = [
  { label: '∞', value: 0 },
  { label: '1 мин', value: 1 },
  { label: '2 мин', value: 2 },
  { label: '3 мин', value: 3 },
  { label: '5 мин', value: 5 },
]

const balance = computed(() => wallet.balances[coin.value] || 0)
const stake = computed(() => wallet.round(coin.value, (balance.value * pct.value) / 100))
const stakeUsd = computed(() => wallet.usd(coin.value, stake.value))
const payout = computed(() => (props.bot ? stake.value * props.bot.multiplier : 0))
const canFight = computed(() => stake.value > 0 && stakeUsd.value >= 0.5 && !battle.isPlaying)

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      // по подразбиране – монетата с най-голяма стойност
      coin.value = COIN_KEYS.reduce((a, b) => (wallet.usd(b, wallet.balances[b]) > wallet.usd(a, wallet.balances[a]) ? b : a), 'USDT')
      pct.value = 10
      minutes.value = profile.state.defaultMinutes ?? 3
    }
  },
)

function fight() {
  try {
    sfx.unlock()
    profile.state.defaultMinutes = minutes.value
    battle.start({ botId: props.bot.id, color: color.value, coin: coin.value, stake: stake.value, minutes: minutes.value })
    sfx.coin()
    emit('update:modelValue', false)
    router.push('/battle')
  } catch (e) {
    $q.notify({ type: 'negative', message: e.message })
  }
}
</script>

<template>
  <q-dialog :model-value="modelValue" :maximized="$q.screen.xs" transition-show="jump-up" @update:model-value="emit('update:modelValue', $event)">
    <q-card v-if="bot" class="bet-card">
      <div class="row no-wrap bet-grid">
        <div class="preview-col col-12 col-sm-5" :style="{ '--c': bot.colors.band }">
          <FighterPreview :colors="bot.colors" />
          <div class="bot-info">
            <div class="font-display text-h6 text-weight-bold">{{ bot.name }}</div>
            <div class="text-muted">{{ bot.title }} · ELO {{ bot.elo }}</div>
            <div class="quote q-mt-sm">„{{ bot.quote }}“</div>
          </div>
        </div>

        <div class="col q-pa-lg column q-gutter-y-md form-col">
          <div class="row items-center justify-between">
            <div class="section-title">Залагане</div>
            <q-btn flat round dense icon="close" @click="emit('update:modelValue', false)" />
          </div>

          <div>
            <div class="label">Монета</div>
            <div class="row q-gutter-sm">
              <button
                v-for="k in COIN_KEYS"
                :key="k"
                type="button"
                class="coin-opt"
                :class="{ active: coin === k }"
                @click="coin = k"
              >
                <CoinIcon :coin="k" :size="26" />
                <div class="text-left">
                  <div class="text-weight-bold">{{ k }}</div>
                  <div class="text-caption text-muted">{{ fmtNum(wallet.balances[k], COINS[k].decimals) }}</div>
                </div>
              </button>
            </div>
          </div>

          <div>
            <div class="row justify-between label">
              <span>Сума</span>
              <span>{{ pct }}% от наличността</span>
            </div>
            <q-slider v-model="pct" :min="1" :max="100" color="secondary" track-size="8px" thumb-size="22px" />
            <div class="row q-gutter-xs">
              <q-btn v-for="p in [5, 10, 25, 50, 100]" :key="p" dense unelevated no-caps class="pct-btn" :class="{ on: pct === p }" :label="p === 100 ? 'ВСИЧКО' : p + '%'" @click="pct = p" />
            </div>
            <div class="stake-box q-mt-md row items-center no-wrap">
              <CoinIcon :coin="coin" :size="34" />
              <div class="q-ml-md">
                <div class="font-display text-h6">{{ fmtNum(stake, COINS[coin].decimals) }} {{ coin }}</div>
                <div class="text-muted text-caption">≈ {{ fmtUsd(stakeUsd) }}</div>
              </div>
            </div>
          </div>

          <div>
            <div class="label">Твоят цвят</div>
            <q-btn-toggle
              v-model="color"
              spread
              no-caps
              unelevated
              rounded
              toggle-color="primary"
              class="color-toggle"
              :options="[
                { label: '♔ Бели', value: 'w' },
                { label: '♚ Черни', value: 'b' },
                { label: '🎲 Случаен', value: 'random' },
              ]"
            />
          </div>

          <div>
            <div class="row justify-between label">
              <span>Часовник (за всеки играч)</span>
              <span>{{ minutes ? minutes + ' мин' : 'без ограничение' }}</span>
            </div>
            <q-btn-toggle v-model="minutes" spread no-caps unelevated rounded toggle-color="secondary" toggle-text-color="dark" class="color-toggle" :options="TIME_OPTS" />
          </div>

          <div class="payout row items-center justify-between">
            <div>
              <div class="text-caption text-muted">При победа (×{{ bot.multiplier }})</div>
              <div class="font-display text-h6 text-positive">+{{ fmtNum(payout, COINS[coin].decimals) }} {{ coin }}</div>
            </div>
            <div class="text-right text-caption text-muted">
              Реми = връщане на залога<br />
              Загуба = губиш залога
            </div>
          </div>

          <div v-if="battle.isPlaying" class="text-warning text-caption">
            Първо довърши активната си битка.
          </div>
          <q-btn class="soft-btn btn-glow" size="lg" unelevated :disable="!canFight" @click="fight">
            <q-icon name="sports_kabaddi" class="q-mr-sm" /> FIGHT!
          </q-btn>
        </div>
      </div>
    </q-card>
  </q-dialog>
</template>

<style scoped lang="scss">
.bet-card {
  width: 860px;
  max-width: 96vw;
  overflow: hidden;
}
.preview-col {
  position: relative;
  min-height: 420px;
  background:
    radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--c), transparent 70%), transparent 65%),
    linear-gradient(180deg, #262463, #18173e);
  display: flex;
  flex-direction: column;
}
.preview-col > :first-child {
  flex: 1;
}
.bot-info {
  padding: 0 20px 20px;
}
.quote {
  font-style: italic;
  color: #d8d4ff;
  font-size: 0.9rem;
}
.label {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--cf-muted);
  margin-bottom: 8px;
}
.coin-opt {
  all: unset;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid transparent;
  transition: all 0.15s;
  &.active {
    border-color: var(--cf-secondary);
    background: rgba(79, 227, 193, 0.1);
  }
  &:hover {
    background: rgba(255, 255, 255, 0.09);
  }
}
.pct-btn {
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.06);
  font-weight: 700;
  font-size: 0.75rem;
  padding: 2px 10px;
  &.on {
    background: rgba(79, 227, 193, 0.25);
  }
}
.stake-box,
.payout {
  padding: 14px 16px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.045);
}
.payout {
  background: rgba(79, 227, 160, 0.08);
  border: 1px solid rgba(79, 227, 160, 0.18);
}
.color-toggle {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 14px;
  :deep(.q-btn) {
    font-weight: 700;
  }
}
@media (max-width: 599px) {
  .bet-grid {
    flex-wrap: wrap;
  }
  .preview-col {
    min-height: 300px;
  }
}
</style>

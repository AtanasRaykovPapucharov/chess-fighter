<script setup>
/** Диалог за залог преди битка: монета, сума, цвят, часовник, арена, дизайн на дъската */
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import FighterPreview from './FighterPreview.vue'
import CoinIcon from './CoinIcon.vue'
import BoardSettings from './BoardSettings.vue'
import ModePicker from './ModePicker.vue'
import { STYLES } from '@/fighter/styles'
import { ARENAS } from '@/fighter/environments'
import { locationOf } from '@/engine/locations'
import { useWalletStore, COINS, COIN_KEYS } from '@/stores/wallet'
import { useBattleStore } from '@/stores/battle'
import { useProfileStore } from '@/stores/profile'
import { fmtUsd, fmtNum } from '@/utils/format'
import { t } from '@/i18n'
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
const mode = ref('classic')
const showPreview = ref(false)
const club = computed(() => locationOf(props.bot?.id || 'pawnee'))

const timeOpts = computed(() => [0, 1, 2, 3, 5].map((v) => ({ value: v, label: v ? t('bet.min', { n: v }) : '∞' })))
const colorOpts = computed(() => [
  { label: t('common.white'), value: 'w' },
  { label: t('common.black'), value: 'b' },
  { label: t('common.random'), value: 'random' },
])

const balance = computed(() => wallet.balances[coin.value] || 0)
const stake = computed(() => wallet.round(coin.value, (balance.value * pct.value) / 100))
const stakeUsd = computed(() => wallet.usd(coin.value, stake.value))
const payout = computed(() => (props.bot ? stake.value * props.bot.multiplier : 0))
const canFight = computed(() => stake.value > 0 && stakeUsd.value >= 0.5 && !battle.isPlaying && !!props.bot && profile.isUnlocked(props.bot.id))

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      coin.value = COIN_KEYS.reduce((a, b) => (wallet.usd(b, wallet.balances[b]) > wallet.usd(a, wallet.balances[a]) ? b : a), 'USDT')
      pct.value = 10
      minutes.value = profile.state.defaultMinutes ?? 3
      mode.value = profile.state.fight?.mode || 'classic'
      // 3D прегледът се пуска след анимацията на диалога (без премигване)
      showPreview.value = false
      setTimeout(() => (showPreview.value = true), 280)
    }
  },
)

function fight() {
  try {
    sfx.unlock()
    profile.state.defaultMinutes = minutes.value
    if (profile.state.fight) profile.state.fight.mode = mode.value
    battle.start({ botId: props.bot.id, color: color.value, coin: coin.value, stake: stake.value, minutes: minutes.value, mode: mode.value })
    sfx.coin()
    emit('update:modelValue', false)
    router.push('/battle')
  } catch (e) {
    $q.notify({ type: 'negative', message: e.message })
  }
}
</script>

<template>
  <q-dialog :model-value="modelValue" :maximized="$q.screen.xs" transition-show="jump-up" transition-hide="fade" @update:model-value="emit('update:modelValue', $event)">
    <q-card v-if="bot" class="bet-card cf-dialog" :style="{ '--dlg-accent': bot.colors.band }">
      <div class="bet-grid">
        <!-- противник -->
        <div class="preview-col" :style="{ '--c': bot.colors.band }">
          <div class="preview-box">
            <FighterPreview v-if="showPreview" :colors="bot.colors" :fstyle="bot.style" :look="bot.look" />
          </div>
          <div class="bot-info">
            <div class="font-display text-h6 text-weight-bold">{{ $t('botNames.' + bot.id) }}</div>
            <div class="text-muted">{{ $t('bots.' + bot.id)[0] }} · ELO {{ bot.elo }}</div>
            <div class="chip-soft q-mt-sm"><q-icon :name="STYLES[bot.style].icon" size="16px" /> {{ $t('styles.' + bot.style) }}</div>
            <div class="quote q-mt-sm">„{{ $t('bots.' + bot.id)[1] }}“</div>
            <div class="arena-chip q-mt-sm" :style="{ background: ARENAS[club.arena].css }">
              <q-icon :name="ARENAS[club.arena].icon" size="16px" />
              <span>{{ $t('bet.arena') }}: {{ $t('places.' + club.id + '.name') }} · {{ $t('arenas.' + club.arena) }}</span>
            </div>
          </div>
        </div>

        <!-- форма -->
        <div class="form-col">
          <div class="cf-dialog__head">
            <div class="cf-dialog__icon"><q-icon name="casino" size="24px" /></div>
            <div class="col">
              <div class="cf-dialog__title">{{ $t('bet.title') }}</div>
              <div class="cf-dialog__sub">{{ $t('botNames.' + bot.id) }} · ×{{ bot.multiplier }}</div>
            </div>
            <q-btn flat round dense icon="close" class="cf-dialog__close self-start" @click="emit('update:modelValue', false)" />
          </div>

          <div class="form-scroll">
            <section>
              <div class="label">{{ $t('bet.coin') }}</div>
              <div class="coins">
                <button v-for="k in COIN_KEYS" :key="k" type="button" class="coin-opt" :class="{ active: coin === k }" @click="coin = k">
                  <CoinIcon :coin="k" :size="26" />
                  <div class="text-left">
                    <div class="text-weight-bold">{{ k }}</div>
                    <div class="text-caption text-muted">{{ fmtNum(wallet.balances[k], COINS[k].decimals) }}</div>
                  </div>
                </button>
              </div>
            </section>

            <section>
              <div class="row justify-between label">
                <span>{{ $t('bet.amount') }}</span>
                <span>{{ $t('bet.ofBalance', { n: pct }) }}</span>
              </div>
              <div class="row items-center no-wrap q-gutter-x-md">
                <q-slider v-model="pct" class="col" :min="1" :max="100" color="secondary" track-size="8px" thumb-size="22px" />
                <div class="stake-box row items-center no-wrap">
                  <CoinIcon :coin="coin" :size="26" />
                  <div class="q-ml-sm">
                    <div class="font-display text-weight-bold">{{ fmtNum(stake, COINS[coin].decimals) }}</div>
                    <div class="text-caption text-muted">≈ {{ fmtUsd(stakeUsd) }}</div>
                  </div>
                </div>
              </div>
              <div class="row q-gutter-xs">
                <q-btn v-for="p in [5, 10, 25, 50, 100]" :key="p" dense unelevated no-caps class="pct-btn" :class="{ on: pct === p }" :label="p === 100 ? $t('bet.all') : p + '%'" @click="pct = p" />
              </div>
            </section>

            <section class="two">
              <div>
                <div class="label">{{ $t('bet.color') }}</div>
                <q-btn-toggle v-model="color" spread no-caps unelevated rounded toggle-color="primary" class="toggle" :options="colorOpts" />
              </div>
              <div>
                <div class="row justify-between label">
                  <span>{{ $t('bet.clock') }}</span>
                  <span>{{ minutes ? $t('bet.min', { n: minutes }) : $t('bet.noLimit') }}</span>
                </div>
                <q-btn-toggle v-model="minutes" spread no-caps unelevated rounded toggle-color="secondary" toggle-text-color="dark" class="toggle" :options="timeOpts" />
              </div>
            </section>

            <section>
              <div class="label">{{ $t('bet.mode') }}</div>
              <ModePicker v-model="mode" dense />
            </section>

            <section>
              <div class="label">{{ $t('bet.design') }}</div>
              <div class="design-box">
                <BoardSettings compact />
              </div>
            </section>
          </div>

          <!-- винаги видим долен панел -->
          <div class="form-foot">
            <div class="payout row items-center justify-between no-wrap q-mb-sm">
              <div>
                <div class="text-caption text-muted">{{ $t('bet.onWin', { m: bot.multiplier }) }}</div>
                <div class="font-display text-positive text-weight-bold">+{{ fmtNum(payout, COINS[coin].decimals) }} {{ coin }}</div>
              </div>
              <div class="text-right text-caption text-muted">
                {{ $t('bet.drawRule') }}<br />
                {{ $t('bet.lossRule') }}
              </div>
            </div>
            <div v-if="battle.isPlaying" class="text-warning text-caption q-mb-xs">{{ $t('bet.finishFirst') }}</div>
            <q-btn class="cf-btn btn-glow full-width" size="lg" unelevated no-caps :disable="!canFight" @click="fight">
              <q-icon name="sports_kabaddi" class="q-mr-sm" /> {{ $t('bet.fight') }}
            </q-btn>
          </div>
        </div>
      </div>
    </q-card>
  </q-dialog>
</template>

<style scoped lang="scss">
.arena-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 99px;
  font-size: 0.75rem;
  font-weight: 800;
  color: #fff;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.18);
}
.bet-card {
  --dlg-accent: #8b7cff;
  width: 1040px;
  max-width: 96vw;
  height: min(860px, 92vh);
  max-height: 92vh;
  overflow: hidden;
  display: flex;
}
.bet-grid {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 0;
}
.preview-col {
  flex: 0 0 34%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background:
    radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--c), transparent 70%), transparent 65%),
    linear-gradient(180deg, #262463, #18173e);
}
.preview-box {
  position: relative;
  flex: 1;
  min-height: 0;
}
.bot-info {
  padding: 0 20px 20px;
}
.quote {
  font-style: italic;
  color: #d8d4ff;
  font-size: 0.9rem;
}
.form-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.form-head {
  padding: 16px 20px 8px;
}
.form-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 4px 20px 12px;
  section {
    margin-bottom: 18px;
  }
  .two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
}
.form-foot {
  padding: 14px 22px 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(0, 0, 0, 0.14);
}
.label {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--cf-muted);
  margin-bottom: 8px;
}
.coins {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.coin-opt {
  all: unset;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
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
.stake-box {
  min-width: 150px;
  padding: 8px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.05);
}
.payout {
  padding: 10px 14px;
  border-radius: 16px;
  background: rgba(79, 227, 160, 0.08);
  border: 1px solid rgba(79, 227, 160, 0.18);
}
.toggle {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 14px;
  :deep(.q-btn) {
    font-weight: 700;
    padding: 4px 6px;
    font-size: 0.78rem;
  }
}
.design-box {
  padding: 12px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--cf-border);
}
@media (max-width: 760px) {
  .bet-card {
    height: 100%;
    max-height: none;
  }
  .bet-grid {
    flex-direction: column;
  }
  .preview-col {
    flex: 0 0 auto;
    flex-direction: row;
    align-items: center;
  }
  .preview-box {
    flex: 0 0 130px;
    height: 150px;
  }
  .preview-box :deep(.preview) {
    min-height: 150px;
  }
  .bot-info {
    padding: 12px;
  }
  .quote {
    display: none;
  }
  .coins {
    grid-template-columns: repeat(2, 1fr);
  }
  .form-scroll .two {
    grid-template-columns: 1fr;
  }
}
</style>

<template>
  <div class="weekly glass" data-weekly>
    <div class="row items-center no-wrap q-mb-sm">
      <div class="cf-dialog__icon" style="--dlg-accent: #ffd36e"><q-icon name="event_repeat" size="22px" /></div>
      <div class="q-ml-md col min-w-0">
        <div class="text-weight-bold">{{ $t('weekly.title') }}</div>
        <div class="text-caption text-muted ellipsis">{{ $t('weekly.season', { season: seasonName, week: weekNo }) }} · {{ $t('weekly.ends', { d: daysLeft }) }}</div>
      </div>
      <div class="badges row items-center no-wrap" :title="$t('weekly.badgesTip')">
        <q-icon name="military_tech" color="warning" size="20px" />
        <span class="text-weight-bold q-ml-xs">{{ seasonBadges }}</span>
      </div>
    </div>
    <div v-for="c in prog" :key="c.id" class="ch row items-center no-wrap" :class="{ done: c.done }" :data-weekly-ch="c.id">
      <q-icon :name="c.icon" size="18px" class="q-mr-sm" />
      <div class="col min-w-0">
        <div class="text-caption text-weight-bold ellipsis">{{ $t('weekly.ch.' + c.id, { n: c.target }) }}</div>
        <q-linear-progress :value="c.value / c.target" rounded size="6px" :color="c.done ? 'positive' : 'secondary'" track-color="grey-9" class="q-mt-xs" />
      </div>
      <span class="text-caption q-mx-sm">{{ c.value }}/{{ c.target }}</span>
      <q-btn v-if="c.done && !claimed[c.id]" dense unelevated no-caps class="cf-btn btn-glow" :label="$econ.on ? '+' + WEEKLY_REWARD.amount : $t('weekly.claim')" :icon="$econ.on ? 'redeem' : 'check'" :data-weekly-claim="c.id" @click="claim(c)" />
      <q-icon v-else-if="claimed[c.id]" name="check_circle" color="positive" size="20px" />
      <q-icon v-else name="lock_clock" class="text-muted" size="18px" />
    </div>
    <q-btn
      v-if="allClaimed && !w.bonus"
      unelevated
      no-caps
      class="cf-btn btn-glow full-width q-mt-sm"
      icon="military_tech"
      :label="$econ.on ? $t('weekly.bonus', { n: WEEKLY_BONUS.amount, coin: $coin(WEEKLY_BONUS.coin) }) : $t('weekly.bonusOff')"
      data-weekly-bonus
      @click="claimBonus"
    />
    <div v-else-if="w.bonus" class="text-caption text-positive q-mt-sm text-center">{{ $t('weekly.bonusGot') }}</div>
  </div>
</template>

<script setup>
/** Седмичните предизвикателства: 3 задачи, награда за всяка и значка за цялата седмица */
import { coinSym } from '@/utils/money'
import { economyOn } from '@/utils/moneyMode'
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useQuasar } from 'quasar'
import { useProfileStore } from '@/stores/profile'
import { useWalletStore } from '@/stores/wallet'
import { weeklyProgress, weekKey, weekStart, seasonOf, WEEKLY_REWARD, WEEKLY_BONUS } from '@/engine/weekly'
import { numLocale, t } from '@/i18n'
import { sfx } from '@/fighter/sfx'

const $q = useQuasar()
const profile = useProfileStore()
const wallet = useWalletStore()
const now = ref(Date.now())
let timer
onMounted(() => (timer = setInterval(() => (now.value = Date.now()), 60000)))
onBeforeUnmount(() => clearInterval(timer))

// състоянието на наградите е за текущата седмица; нова седмица -> нулиране
watch(
  () => [weekKey(now.value), profile.state.weekly?.key],
  ([k]) => {
    const st = profile.state.weekly
    if (!st || st.key !== k) profile.state.weekly = { key: k, claimed: {}, bonus: false }
  },
  { immediate: true },
)
const w = computed(() => {
  const k = weekKey(now.value)
  const st = profile.state.weekly
  return st && st.key === k ? st : { key: k, claimed: {}, bonus: false }
})
const claimed = computed(() => w.value.claimed || {})
const prog = computed(() =>
  weeklyProgress(
    { history: profile.state.history, combos: profile.state.combos, mistakes: profile.state.mistakes, gauntlets: profile.state.gauntlets },
    now.value,
  ),
)
const allClaimed = computed(() => prog.value.every((c) => claimed.value[c.id]))
const seasonBadges = computed(() => {
  const s = seasonOf(now.value).key
  return (profile.state.seasonBadges || []).filter((k) => k.startsWith(s)).length
})
const seasonName = computed(() => {
  const s = seasonOf(now.value)
  return new Intl.DateTimeFormat(numLocale.value, { month: 'long', year: 'numeric' }).format(new Date(s.year, s.month, 1))
})
const weekNo = computed(() => Math.floor((new Date(weekStart(now.value)).getDate() - 1) / 7) + 1)
const daysLeft = computed(() => Math.max(1, Math.ceil((weekStart(now.value) + 7 * 86400000 - now.value) / 86400000)))

function claim(c) {
  w.value.claimed = { ...claimed.value, [c.id]: true }
  wallet.grant(WEEKLY_REWARD.coin, WEEKLY_REWARD.amount, 'tx.weekly')
  sfx.coin()
  if (economyOn()) $q.notify({ type: 'positive', icon: 'redeem', message: t('weekly.got', { n: WEEKLY_REWARD.amount, coin: coinSym(WEEKLY_REWARD.coin) }) })
}
function claimBonus() {
  w.value.bonus = true
  wallet.grant(WEEKLY_BONUS.coin, WEEKLY_BONUS.amount, 'tx.weekly')
  profile.state.seasonBadges = [...new Set([...(profile.state.seasonBadges || []), w.value.key])]
  sfx.win?.()
  $q.notify({ type: 'positive', icon: 'military_tech', message: t('weekly.badgeGot') })
}
</script>

<style scoped lang="scss">
.weekly {
  padding: 14px 16px;
  border-radius: 20px;
}
.min-w-0 {
  min-width: 0;
}
.ch {
  padding: 6px 0;
  &.done .text-caption {
    color: #a6f5e0;
  }
}
.badges {
  padding: 4px 10px;
  border-radius: 99px;
  background: rgba(255, 211, 110, 0.1);
}
</style>

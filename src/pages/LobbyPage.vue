<template>
  <q-page class="page q-pa-md q-pa-md-lg" :class="{ phone }">
    <!-- поздрав -->
    <section class="hello sec-hello row items-center q-col-gutter-lg q-mb-lg">
      <div class="col-12 col-md">
        <div class="text-muted text-weight-bold">{{ $t('lobby.hello', { name: profile.state.nickname || auth.displayName }) }}</div>
        <h2 class="font-display title">{{ $t('lobby.title') }}<span class="gradient-text">.</span></h2>
        <div class="row q-gutter-sm">
          <div class="chip-soft"><q-icon name="military_tech" color="warning" /> {{ $t('common.level', { n: profile.level }) }}</div>
          <div class="chip-soft"><q-icon name="emoji_events" color="secondary" /> {{ $t('lobby.wins', { n: profile.state.stats.wins }) }}</div>
          <div class="chip-soft"><q-icon name="percent" color="primary" /> {{ $t('lobby.rate', { n: profile.winRate }) }}</div>
          <div v-if="$econ.on" class="chip-soft"><q-icon name="account_balance_wallet" color="accent" /> {{ fmtUsdEur(wallet.totalUsd) }}</div>
          <div class="chip-soft"><q-icon name="star" color="warning" /> {{ $t('stars.total', { n: profile.totalStars }) }}</div>
        </div>
      </div>
      <!-- ежедневно предизвикателство -->
      <div class="col-12 col-md-auto">
        <router-link to="/daily" class="daily glass row items-center no-wrap" :class="{ done: dailyDone }" data-daily-card>
          <div class="cf-dialog__icon"><q-icon name="today" size="24px" /></div>
          <div class="q-mx-md">
            <div class="text-weight-bold row items-center no-wrap">
              {{ $t('daily.title') }}
              <span v-if="streak" class="streak q-ml-sm" data-lobby-streak><q-icon name="local_fire_department" size="15px" />{{ streak }}</span>
            </div>
            <div class="text-caption text-muted">{{ dailyDone ? $t('daily.claimed') : $t('daily.mateIn', { n: dailyPz.mate }) + ($econ.on ? ' · ' + $t('daily.reward', { n: DAILY_REWARD.amount, coin: $coin(DAILY_REWARD.coin) }) : '') }}</div>
          </div>
          <q-btn round unelevated :icon="dailyDone ? 'check' : 'arrow_forward'" class="go" />
        </router-link>
      </div>
      <!-- школа на комбинациите -->
      <div class="col-12 col-md-auto">
        <router-link to="/school" class="daily school glass row items-center no-wrap" data-school-card>
          <div class="cf-dialog__icon" style="--dlg-accent: #4fe3c1"><q-icon name="school" size="24px" /></div>
          <div class="q-mx-md">
            <div class="text-weight-bold">{{ $t('school.title') }}</div>
            <div class="text-caption text-muted">{{ $t('school.lobby', { n: profile.learnedCombos.length, total: COMBOS.length }) }}</div>
          </div>
          <q-btn round unelevated icon="arrow_forward" class="go" />
        </router-link>
      </div>
    </section>

    <!-- седмични предизвикателства + серии + двама играчи -->
    <section class="extras sec-extras q-mb-lg">
      <WeeklyCard />
      <div class="extra-col">
        <router-link to="/gauntlet" class="daily glass row items-center no-wrap" data-gauntlet-card>
          <div class="cf-dialog__icon" style="--dlg-accent: #ff8a5b"><q-icon name="military_tech" size="24px" /></div>
          <div class="q-mx-md col">
            <div class="text-weight-bold">{{ $t('gauntlet.title') }}</div>
            <div class="text-caption text-muted">{{ $t('gauntlet.card') }}</div>
          </div>
          <q-btn round unelevated icon="arrow_forward" class="go" />
        </router-link>
        <router-link to="/rush" class="daily glass row items-center no-wrap" data-rush-card>
          <div class="cf-dialog__icon" style="--dlg-accent: #ff6b81"><q-icon name="bolt" size="24px" /></div>
          <div class="q-mx-md col">
            <div class="text-weight-bold">{{ $t('rush.title') }}</div>
            <div class="text-caption text-muted">{{ profile.state.rush?.best ? $t('rush.cardBest', { n: profile.state.rush.best }) : $t('rush.card') }}</div>
          </div>
          <q-btn round unelevated icon="arrow_forward" class="go" />
        </router-link>
        <router-link to="/local" class="daily glass row items-center no-wrap" data-local-card>
          <div class="cf-dialog__icon" style="--dlg-accent: #7ab8ff"><q-icon name="people" size="24px" /></div>
          <div class="q-mx-md col">
            <div class="text-weight-bold">{{ $t('local.title') }}</div>
            <div class="text-caption text-muted">{{ $t('local.card') }}</div>
          </div>
          <q-btn round unelevated icon="arrow_forward" class="go" />
        </router-link>
        <router-link to="/forge" class="daily glass row items-center no-wrap" data-forge-card>
          <div class="cf-dialog__icon" style="--dlg-accent: #b98cff"><q-icon name="construction" size="24px" /></div>
          <div class="q-mx-md col">
            <div class="text-weight-bold">{{ $t('forge.title') }}</div>
            <div class="text-caption text-muted">{{ $t('forge.card') }}</div>
          </div>
          <q-btn round unelevated icon="arrow_forward" class="go" />
        </router-link>
      </div>
    </section>

    <!-- активна битка -->
    <transition name="page">
      <section v-if="battle.isPlaying" class="resume sec-resume glass q-pa-lg q-mb-lg row items-center q-col-gutter-md">
        <div class="col-auto">
          <BotAvatar :colors="battle.bot.colors" :fstyle="battle.bot.style" :look="battle.bot.look" :size="64" />
        </div>
        <div class="col">
          <div class="text-caption text-weight-bold text-accent">{{ $t('lobby.waiting') }}</div>
          <div class="font-display text-h6">{{ $t('lobby.vs', { name: $t('botNames.' + battle.bot.id) }) }}</div>
          <div class="text-muted">
            {{
              $t('lobby.resumeInfo', {
                move: Math.ceil((battle.active.sans.length + 1) / 2),
                stake: battle.active.friendly ? '—' : fmtNum(battle.active.stake, 6),
                coin: battle.active.training ? $t('train.title') : battle.active.friendly ? $t('bet.friendlyShort') : $coin(battle.active.coin),
                hp1: battle.active.fighters.player.hp,
                hp2: battle.active.fighters.bot.hp,
              })
            }}
          </div>
        </div>
        <div class="col-12 col-sm-auto">
          <q-btn class="soft-btn btn-glow full-width" size="lg" unelevated icon="play_arrow" :label="$t('lobby.resume')" to="/battle" />
        </div>
      </section>
    </transition>

    <!-- противници (отключват се един по един) -->
    <section class="sec-opp-head row items-center q-mb-sm no-wrap">
      <div v-if="!phone" class="col text-muted text-caption">{{ $t('map.sub') }}</div>
      <q-btn flat dense no-caps icon="map" color="secondary" :label="$t('map.open')" to="/map" data-open-map />
      <q-space v-if="phone" />
      <div class="chip-soft q-ml-sm">
        <q-icon :name="allBeaten ? 'workspace_premium' : 'flag'" color="warning" />
        {{ allBeaten ? $t('map.champion') : $t('map.progress', { n: beatenCount, total: BOTS.length }) }}
      </div>
    </section>
    <section class="bots sec-bots">
      <div
        v-for="b in BOTS"
        :key="b.id"
        class="bot-card glass"
        :class="{ locked: !profile.isUnlocked(b.id) }"
        :style="{ '--c': b.colors.band, '--p': b.colors.primary }"
        :data-bot="b.id"
        tabindex="0"
        @click="open(b)"
        @keyup.enter="open(b)"
      >
        <div class="glow" />
        <div v-if="profile.isBeaten(b.id)" class="beaten-badge"><q-icon name="check_circle" /> {{ $t('map.beaten') }}</div>
        <div v-else-if="profile.isNew(b.id)" class="beaten-badge new-badge" data-new>{{ $t('map.new') }}</div>
        <div class="row items-center no-wrap q-mb-md">
          <BotAvatar :colors="hid(b) ? SHADOW : b.colors" :fstyle="b.style" :look="b.look" :size="62" />
          <div class="q-ml-md">
            <div class="font-display name">{{ hid(b) ? '???' : $t('botNames.' + b.id) }}</div>
            <div class="text-muted">{{ hid(b) ? $t('map.secretBot') : $t('bots.' + b.id)[0] }}</div>
          </div>
        </div>
        <div class="row items-center justify-between q-mb-sm">
          <div class="diff">
            <span v-for="i in 5" :key="i" class="pip" :class="{ on: i <= b.difficulty }" />
          </div>
          <div class="row q-gutter-xs no-wrap">
            <div class="chip-soft style-chip"><q-icon :name="STYLES[b.style].icon" size="15px" /> {{ $t('styles.' + b.style) }}</div>
            <div class="chip-soft">ELO {{ b.elo }}</div>
          </div>
        </div>
        <div class="club-line"><q-icon name="place" size="14px" /> {{ $t('places.' + locKey(locationOf(b.id), profile.isUnlocked) + '.name') }}</div>
        <div v-if="!hid(b)" class="quote">„{{ $t('bots.' + b.id)[1] }}“</div>
        <div class="row items-end justify-between q-mt-md no-wrap card-foot">
          <div>
            <StarRow :n="profile.starsOf(b.id)" />
            <template v-if="$econ.on">
              <div class="text-caption text-muted">{{ $t('lobby.payout') }}</div>
              <div class="font-display mult">×{{ b.multiplier }}</div>
            </template>
          </div>
          <q-btn v-if="profile.isUnlocked(b.id)" round unelevated class="go" icon="arrow_forward" />
          <div v-else class="lock-note"><q-icon name="lock" /> {{ lockHint(b) }}</div>
        </div>
        <div v-if="!profile.isUnlocked(b.id)" class="lock-veil"><q-icon name="lock" size="26px" /></div>
      </div>
    </section>

    <!-- как работи -->
    <section class="how glass q-pa-lg q-mt-xl">
      <div class="section-title q-mb-xs">{{ $t('lobby.howTitle') }}</div>
      <div class="text-muted q-mb-lg">{{ $t('lobby.howText') }}</div>
      <div class="how-grid">
        <div v-for="s in styles" :key="s.piece" class="how-item">
          <div class="piece">{{ s.ch }}</div>
          <div>
            <div class="text-weight-bold">{{ $t('lobby.styles.' + s.piece)[0] }}</div>
            <div class="text-caption text-muted">{{ $t('lobby.styles.' + s.piece)[1] }}</div>
          </div>
        </div>
      </div>
      <div class="row q-gutter-sm q-mt-md">
        <span v-for="(q, k) in QUALITY" :key="k" class="qual-chip" :style="{ background: q.color }">{{ q.short }} {{ $t('quality.' + k) }}</span>
      </div>
    </section>

    <BetDialog v-model="dialog" :bot="selected" />
  </q-page>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useQuasar } from 'quasar'
import BotAvatar from '@/components/BotAvatar.vue'
import { locationOf, locKey } from '@/engine/locations'
import StarRow from '@/components/StarRow.vue'
import { dailyPuzzle, todayKey, DAILY_REWARD, liveStreak } from '@/engine/puzzles'
import { COMBOS } from '@/engine/combos'
import WeeklyCard from '@/components/WeeklyCard.vue'
import { t } from '@/i18n'
import { sfx } from '@/fighter/sfx'
import { STYLES } from '@/fighter/styles'
import BetDialog from '@/components/BetDialog.vue'
import { BOTS } from '@/engine/bots'
import { QUALITY } from '@/engine/combat'
import { useAuthStore } from '@/stores/auth'
import { useProfileStore } from '@/stores/profile'
import { useWalletStore } from '@/stores/wallet'
import { useBattleStore } from '@/stores/battle'
import { fmtNum, fmtUsdEur } from '@/utils/format'
import { isPhone } from '@/utils/touchLock'

defineOptions({ name: 'LobbyPage' })

const auth = useAuthStore()
const profile = useProfileStore()
const wallet = useWalletStore()
const battle = useBattleStore()
const dialog = ref(false)
const selected = ref(null)

const $q = useQuasar()
// телефон: най-отгоре са противниците и картата; приветствието и картите с режими – след тях
const phone = computed(() => $q.screen.lt.sm || (isPhone && $q.screen.lt.md))
const beatenCount = computed(() => BOTS.filter((b) => profile.isBeaten(b.id)).length)
const allBeaten = computed(() => beatenCount.value === BOTS.length)

function lockHint(b) {
  if (b.unlock?.combos) return t('map.comboHint', { n: b.unlock.combos, have: profile.learnedCombos.length })
  const prev = BOTS.slice(0, BOTS.indexOf(b))
    .filter((x) => !x.unlock)
    .pop()
  if (!prev) return ''
  // втори противник в същия клуб (напр. Лейди Хупс след Pawnee Kid)
  if (locationOf(prev.id) === locationOf(b.id)) return t('map.lockedHintSame', { name: t('botNames.' + prev.id), bot: t('botNames.' + b.id) })
  return t('map.lockedHint', { name: t('botNames.' + prev.id), place: t('places.' + locKey(locationOf(b.id), profile.isUnlocked) + '.name') })
}

const dailyPz = dailyPuzzle()
const dailyDone = computed(() => profile.state.dailyDone === todayKey())
const streak = computed(() => liveStreak(profile.state.dailyStreak))
const hid = (b) => !!b.secret && !profile.isUnlocked(b.id)
const SHADOW = { primary: '#2a2748', secondary: '#2a2748', skin: '#3a3660', band: '#3a3660', hair: '#2a2748' }

function open(b) {
  if (profile.isUnlocked(b.id)) profile.markSeen(b.id)
  if (!profile.isUnlocked(b.id)) {
    sfx.ui()
    $q.notify({ icon: 'lock', color: 'grey-9', message: lockHint(b) })
    return
  }
  selected.value = b
  dialog.value = true
}

const styles = [
  { piece: 'p', ch: '♟' },
  { piece: 'n', ch: '♞' },
  { piece: 'b', ch: '♝' },
  { piece: 'r', ch: '♜' },
  { piece: 'q', ch: '♛' },
  { piece: 'k', ch: '♚' },
]
</script>

<style scoped lang="scss">
.extras {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}
.extra-col {
  display: grid;
  gap: 12px;
}
@media (max-width: 900px) {
  .extras {
    grid-template-columns: minmax(0, 1fr);
  }
}
.page {
  max-width: 1440px;
  margin: 0 auto;
}
.title {
  font-size: clamp(1.8rem, 4vw, 2.8rem);
  font-weight: 800;
  margin: 6px 0 14px;
  line-height: 1.1;
}
.resume {
  border-color: rgba(255, 138, 122, 0.35);
  background: linear-gradient(110deg, rgba(255, 138, 122, 0.12), rgba(139, 124, 255, 0.08));
}
.club-line {
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--cf-muted);
  margin-bottom: 6px;
}
.club {
  margin-bottom: 8px;
  border-color: color-mix(in srgb, var(--lc) 30%, rgba(255, 255, 255, 0.08));
}
.club-icon {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 84px;
  height: 76px;
  border-radius: 18px;
  background: radial-gradient(circle at 50% 80%, color-mix(in srgb, var(--lc) 30%, transparent), rgba(255, 255, 255, 0.03));
}
.club-name {
  font-size: 1.25rem;
  font-weight: 800;
}
.daily {
  padding: 12px 14px;
  border-radius: 20px;
  text-decoration: none;
  color: inherit;
  max-width: 460px;
  transition: transform 0.2s;
  &:hover {
    transform: translateY(-2px);
  }
  &.done {
    opacity: 0.8;
  }
  .go {
    --c: #4f8bff;
    --p: #8b7cff;
  }
}
.new-badge {
  background: linear-gradient(110deg, #ffd36e, #ff8a5b);
  animation: pulse-soft 1.6s ease-in-out infinite;
}
.beaten-badge {
  position: absolute;
  top: 14px;
  right: 14px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 9px;
  border-radius: 99px;
  font-size: 0.7rem;
  font-weight: 800;
  color: #10112a;
  background: #4fe3c1;
  z-index: 1;
}
.bot-card.locked {
  cursor: not-allowed;
  filter: grayscale(0.9);
  opacity: 0.7;
  &:hover {
    transform: none;
    box-shadow: none;
  }
}
.lock-veil {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: start end;
  padding: 16px;
  color: rgba(255, 255, 255, 0.55);
  background: rgba(12, 10, 30, 0.35);
  pointer-events: none;
}
.lock-note {
  max-width: 62%;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--cf-muted);
  text-align: right;
}
.streak {
  display: inline-flex;
  align-items: center;
  gap: 1px;
  font-size: 0.78rem;
  font-weight: 800;
  color: #ffb84d;
}
.page.phone {
  display: flex;
  flex-direction: column;
  .sec-resume {
    order: 0;
  }
  .sec-opp-head {
    order: 1;
  }
  .sec-bots {
    order: 2;
    margin-bottom: 24px;
  }
  .sec-hello {
    order: 3;
  }
  .sec-extras {
    order: 4;
  }
  .how {
    order: 5;
  }
  /* по-компактни карти с противници */
  .bots {
    gap: 12px;
  }
  .bot-card {
    padding: 14px 16px;
  }
  .card-foot {
    margin-top: 8px;
  }
}
.bots {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 18px;
}
.bot-card {
  position: relative;
  padding: 22px;
  cursor: pointer;
  overflow: hidden;
  transition:
    transform 0.22s ease,
    border-color 0.22s ease,
    box-shadow 0.22s ease;
  outline: none;
  &:hover,
  &:focus-visible {
    transform: translateY(-4px);
    border-color: color-mix(in srgb, var(--c), transparent 40%);
    box-shadow: 0 24px 50px -24px var(--c);
    .go {
      background: var(--c);
      color: #10112a;
    }
  }
  .glow {
    position: absolute;
    right: -60px;
    top: -60px;
    width: 200px;
    height: 200px;
    border-radius: 50%;
    background: radial-gradient(circle, color-mix(in srgb, var(--c), transparent 65%), transparent 70%);
    pointer-events: none;
  }
}
.name {
  font-size: 1.05rem;
  font-weight: 700;
}
.diff {
  display: flex;
  gap: 5px;
}
.style-chip {
  padding: 3px 8px;
  font-size: 0.72rem;
}
.pip {
  width: 18px;
  height: 7px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  &.on {
    background: var(--c);
    box-shadow: 0 0 8px var(--c);
  }
}
.quote {
  font-style: italic;
  font-size: 0.88rem;
  color: #d4d0fa;
  min-height: 2.6em;
}
.mult {
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--cf-secondary);
}
.go {
  background: rgba(255, 255, 255, 0.08);
  transition: all 0.2s;
}
.how-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}
.how-item {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 12px 14px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.04);
  .piece {
    font-size: 2rem;
    width: 40px;
    text-align: center;
    color: #cfc8ff;
  }
}
.qual-chip {
  padding: 4px 12px;
  border-radius: 999px;
  color: #10112a;
  font-weight: 800;
  font-size: 0.75rem;
}
</style>

<template>
  <q-page class="page q-pa-md q-pa-md-lg">
    <div class="profile-grid">
      <!-- боец -->
      <section class="fighter-card glass">
        <div class="preview-box">
          <FighterPreview ref="preview" :colors="p.colors" :fstyle="p.style || 'mixed'" :look="p.look" />
          <div class="preview-hint text-caption">{{ !isPhone ? $t('profile.rotate') : view3dLock.locked.value ? $t('profile.rotateLocked') : $t('profile.rotateTouch') }}</div>
        </div>
        <div class="q-pa-lg">
          <div class="row items-center q-mb-md">
            <div>
              <div class="font-display text-h6 text-weight-bold">{{ p.nickname || auth.displayName }}</div>
              <div class="text-muted"><template v-if="AUTH_ENABLED && !auth.user?.guest">@{{ auth.username }} · </template>{{ $t('common.level', { n: profile.level }) }}</div>
            </div>
            <q-space />
            <q-btn round unelevated class="act" icon="sports_mma" @click="preview?.play('combo')"><q-tooltip>{{ $t('profile.combo') }}</q-tooltip></q-btn>
          </div>

          <q-input v-model="p.nickname" outlined dense :label="$t('hero.name')" maxlength="20" class="q-mb-sm" data-hero-edit @update:model-value="auth.setHero" />
          <q-input v-model="p.motto" outlined dense :label="$t('profile.motto')" :placeholder="$t('profile.mottoPh')" maxlength="40" class="q-mb-md" />

          <div class="label">{{ $t('styles.title') }}</div>
          <div class="styles q-mb-md">
            <button
              v-for="st in STYLE_IDS"
              :key="st"
              type="button"
              class="style-btn"
              :class="{ on: (p.style || 'mixed') === st }"
              @click="pickStyle(st)"
            >
              <q-icon class="ico" :name="STYLES[st].icon" size="18px" />
              <span>{{ $t('styles.' + st) }}</span>
            </button>
          </div>

          <div class="row items-center q-mb-xs">
            <div class="label q-mb-none">{{ $t('look.title') }}</div>
            <q-space />
            <q-btn dense flat no-caps size="sm" icon="casino" color="secondary" :label="$t('look.random')" @click="randomLook" />
          </div>
          <div v-for="(opts, key) in LOOK_OPTIONS" :key="key" class="look-row">
            <div class="look-label">{{ $t('look.' + key) }}</div>
            <div class="look-opts">
              <button
                v-for="o in opts"
                :key="o"
                type="button"
                class="look-btn"
                :class="{ on: (p.look?.[key] || DEFAULT_LOOK[key]) === o, locked: !profile.isLookUnlocked(key, o) }"
                :data-look="key + ':' + o"
                @click="setLook(key, o)"
              >
                {{ $t('look.' + key + 'Opts.' + o) }}
                <span v-if="!profile.isLookUnlocked(key, o)" class="need"><q-icon name="lock" size="11px" /> {{ $t('stars.needs', { n: profile.lookNeeds(key, o) }) }}</span>
              </button>
            </div>
          </div>

          <!-- победна поза и аура (отключват се със звезди) -->
          <div class="row items-center q-mt-md q-mb-xs">
            <div class="label q-mb-none">{{ $t('cosm.title') }}</div>
          </div>
          <div class="look-row">
            <div class="look-label">{{ $t('cosm.pose') }}</div>
            <div class="look-opts">
              <button
                v-for="o in POSES"
                :key="o"
                type="button"
                class="look-btn"
                :class="{ on: (p.cosmetic?.pose || 'victory') === o, locked: !profile.isLookUnlocked('pose', o) }"
                :data-pose="o"
                @click="setCosm('pose', o)"
              >
                {{ $t('cosm.poses.' + o) }}
                <span v-if="!profile.isLookUnlocked('pose', o)" class="need"><q-icon name="lock" size="11px" /> {{ $t('stars.needs', { n: profile.lookNeeds('pose', o) }) }}</span>
              </button>
            </div>
          </div>
          <div class="look-row">
            <div class="look-label">{{ $t('cosm.aura') }}</div>
            <div class="look-opts">
              <button
                v-for="(c, o) in AURAS"
                :key="o"
                type="button"
                class="look-btn aura-btn"
                :class="{ on: (p.cosmetic?.aura || 'gold') === o, locked: !profile.isLookUnlocked('aura', o) }"
                :style="{ '--au': c === 'rainbow' ? 'conic-gradient(#ff6b8b, #ffd36e, #4fe3c1, #7ab8ff, #b98cff, #ff6b8b)' : c }"
                :data-aura="o"
                @click="setCosm('aura', o)"
              >
                <span class="au-dot" />
                {{ $t('cosm.auras.' + o) }}
                <span v-if="!profile.isLookUnlocked('aura', o)" class="need"><q-icon name="lock" size="11px" /> {{ $t('stars.needs', { n: profile.lookNeeds('aura', o) }) }}</span>
              </button>
            </div>
          </div>

          <div v-for="part in parts" :key="part.key" class="q-mb-sm q-mt-sm">
            <div class="label">{{ $t('profile.parts.' + part.key) }}</div>
            <div class="row q-gutter-xs">
              <button
                v-for="c in FIGHTER_PALETTE[part.key]"
                :key="c"
                type="button"
                class="swatch"
                :class="{ on: p.colors[part.key] === c }"
                :style="{ background: c }"
                :aria-label="c"
                @click="p.colors[part.key] = c"
              />
              <label class="swatch custom" :style="{ background: p.colors[part.key] }">
                <input v-model="p.colors[part.key]" type="color" />
                <q-icon name="colorize" size="14px" />
              </label>
            </div>
          </div>
        </div>
      </section>

      <div class="right-col">
        <!-- статистика -->
        <section class="glass q-pa-lg stats-wrap">
          <div class="section-title q-mb-md">{{ $t('profile.stats') }}</div>
          <div class="stats">
            <div v-for="s in stats" :key="s.label" class="stat" :class="{ wide: s.wide }" :data-stat="s.key">
              <q-icon :name="s.icon" :color="s.color" size="22px" />
              <div class="font-display val">{{ s.value }}</div>
              <div class="text-caption text-muted">{{ s.label }}</div>
            </div>
          </div>
          <div class="wl q-mt-md">
            <div class="wl-w" :style="{ flex: p.stats.wins || 0.0001 }" />
            <div class="wl-d" :style="{ flex: p.stats.draws || 0.0001 }" />
            <div class="wl-l" :style="{ flex: p.stats.losses || 0.0001 }" />
          </div>
          <div class="row justify-between text-caption text-muted q-mt-xs">
            <span>{{ $t('profile.wins', { n: p.stats.wins }) }}</span><span>{{ $t('profile.draws', { n: p.stats.draws }) }}</span><span>{{ $t('profile.losses', { n: p.stats.losses }) }}</span>
          </div>
        </section>

        <!-- постижения -->
        <section class="glass q-pa-lg" data-achievements-grid>
          <div class="row items-center q-mb-md">
            <div class="section-title">{{ $t('ach.title') }}</div>
            <q-space />
            <div class="chip-soft">{{ achCount }} / {{ ACHIEVEMENTS.length }}</div>
            <div class="chip-soft q-ml-xs"><q-icon name="star" color="warning" /> {{ $t('stars.total', { n: profile.totalStars }) }}</div>
          </div>
          <div class="achs">
            <div v-for="a in ACHIEVEMENTS" :key="a.id" class="ach" :class="{ on: !!p.achievements?.[a.id] }" :style="{ '--ac': a.color }">
              <div class="ach-ico"><q-icon :name="p.achievements?.[a.id] ? a.icon : 'lock'" size="22px" /></div>
              <div class="col">
                <div class="text-weight-bold">{{ $t('ach.' + a.id + '.name') }}</div>
                <div class="text-caption text-muted">{{ $t('ach.' + a.id + '.desc') }}</div>
              </div>
            </div>
          </div>
        </section>

        <!-- класиране (всички бойци на това устройство) -->
        <section class="glass q-pa-lg" data-leaderboard>
          <div class="section-title q-mb-xs">{{ $t('lb.title') }}</div>
          <div class="text-caption text-muted q-mb-md">{{ $t('lb.sub') }}</div>
          <div class="lb">
            <div class="lb-row head" :class="{ 'no-money': !$econ.on }">
              <span>#</span><span>{{ $t('lb.fighter') }}</span><span>★</span><span>{{ $t('lb.wins') }}</span><span v-if="$econ.on">{{ $t('lb.profit') }}</span>
            </div>
            <div v-for="(r, i) in leaderboard" :key="r.key" class="lb-row" :class="{ me: r.me, 'no-money': !$econ.on }">
              <span class="pos">{{ i + 1 }}</span>
              <span class="ellipsis">{{ r.name }}</span>
              <span>{{ r.stars }}</span>
              <span>{{ r.wins }}</span>
              <span v-if="$econ.on" :class="r.profit >= 0 ? 'text-positive' : 'text-negative'">{{ r.profit >= 0 ? '+' : '' }}{{ fmtUsd(r.profit, 0) }}</span>
            </div>
          </div>
        </section>

        <!-- история -->
        <section class="glass q-pa-lg">
          <div class="row items-center q-mb-md">
            <div class="section-title">{{ $t('profile.recent') }}</div>
            <q-space />
            <q-btn flat dense no-caps color="secondary" icon-right="arrow_forward" :label="$t('history.all2', { n: p.history.length })" to="/history" data-history-link />
          </div>
          <q-list separator>
            <q-item v-for="g in p.history.slice(0, 6)" :key="g.id" class="q-px-none">
              <q-item-section avatar>
                <BotAvatar :colors="getBot(g.botId).colors" :fstyle="getBot(g.botId).style" :look="getBot(g.botId).look" :size="40" />
              </q-item-section>
              <q-item-section>
                <q-item-label class="text-weight-bold">{{ $t('botNames.' + g.botId) }}</q-item-label>
                <q-item-label caption>{{ fmtDate(g.date) }} · {{ $t('profile.movesN', { n: g.moves }) }} · {{ $t('reasonShort.' + g.reason) }}</q-item-label>
              </q-item-section>
              <q-item-section side class="text-right">
                <span class="res" :class="g.result">{{ $t('profile.res.' + g.result) }}</span>
                <q-btn
                  v-if="replays.has(g.id)"
                  dense
                  flat
                  no-caps
                  size="sm"
                  color="secondary"
                  icon="slow_motion_video"
                  :label="$t('replay.watch')"
                  :to="`/replay/${g.id}`"
                />
                <span v-if="$econ.on" class="text-caption" :class="g.payoutUsd - g.stakeUsd >= 0 ? 'text-positive' : 'text-negative'">
                  {{ g.payoutUsd - g.stakeUsd >= 0 ? '+' : '' }}{{ fmtUsdEur(g.payoutUsd - g.stakeUsd) }}
                </span>
              </q-item-section>
            </q-item>
            <div v-if="!p.history.length" class="text-muted text-center q-pa-md">
              {{ $t('profile.noGames') }} <router-link to="/" class="text-secondary">{{ $t('profile.enter') }}</router-link>
            </div>
          </q-list>
        </section>

        <!-- сигурност -->
        <section class="glass q-pa-lg">
          <div class="section-title q-mb-md">{{ $t('profile.account') }}</div>
          <q-form v-if="AUTH_ENABLED && !auth.user?.guest" class="row q-col-gutter-sm items-start" @submit="changePass">
            <div class="col-12 col-sm-5">
              <q-input v-model="oldPass" outlined dense type="password" :label="$t('profile.curPass')" autocomplete="current-password" />
            </div>
            <div class="col-12 col-sm-5">
              <q-input v-model="newPass" outlined dense type="password" :label="$t('profile.newPass')" autocomplete="new-password" />
            </div>
            <div class="col-12 col-sm-2">
              <q-btn type="submit" unelevated no-caps color="primary" class="soft-btn full-width" :label="$t('profile.change')" :disable="!oldPass || !newPass" />
            </div>
          </q-form>
          <div class="row q-gutter-sm q-mt-md">
            <q-btn v-if="AUTH_ENABLED" outline no-caps class="soft-btn" icon="logout" :label="$t('profile.logout')" @click="logout" />
            <q-btn flat no-caps class="soft-btn" color="negative" icon="delete_forever" :label="$t('profile.delete')" @click="remove" />
          </div>
        </section>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { isPhone, useTouchLock } from '@/utils/touchLock'
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { confirmDialog } from '@/utils/dialogs'
import FighterPreview from '@/components/FighterPreview.vue'
import { POSES, AURAS } from '@/engine/progress'
import BotAvatar from '@/components/BotAvatar.vue'
import { t } from '@/i18n'
import { STYLES, STYLE_IDS } from '@/fighter/styles'
import { useReplaysStore } from '@/stores/replays'
import { LOOK_OPTIONS, DEFAULT_LOOK } from '@/fighter/Fighter'
import { ACHIEVEMENTS } from '@/engine/progress'
import { storage } from '@/utils/storage'
import { AUTH_ENABLED } from '@/config'
import { FIGHTER_PALETTE } from '@/stores/profile'
import { useAuthStore } from '@/stores/auth'
import { useProfileStore } from '@/stores/profile'
import { useBattleStore } from '@/stores/battle'
import { getBot } from '@/engine/bots'
import { fmtDate, fmtUsd, fmtUsdEur } from '@/utils/format'
import { economyOn } from '@/utils/moneyMode'

defineOptions({ name: 'ProfilePage' })

// телефон: подсказката за въртенето зависи от ключалката на 3D изгледа
const view3dLock = useTouchLock('view3d')
const $q = useQuasar()
const router = useRouter()
const auth = useAuthStore()
const profile = useProfileStore()
const battle = useBattleStore()
const replays = useReplaysStore()
const p = computed(() => profile.state)
const achCount = computed(() => ACHIEVEMENTS.filter((a) => p.value.achievements?.[a.id]).length)
// локално класиране: профилите на всички регистрирани на това устройство
const leaderboard = computed(() => {
  void p.value.stats.games
  void profile.totalStars
  const users = storage.get('users', {}) || {}
  return Object.entries(users)
    .map(([key, u]) => {
      const pr = key === auth.username.toLowerCase() ? p.value : storage.get('profile:' + key, null) || {}
      const st = pr.stats || {}
      const stars = Object.values(pr.stars || {}).reduce((n, s) => n + ['win', 'clean', 'ko'].filter((k) => s?.[k]).length, 0)
      return { key, name: pr.nickname || u.hero || u.username, stars, wins: st.wins || 0, profit: st.profitUsd || 0, me: key === auth.username.toLowerCase() }
    })
    .sort((a, b) => b.stars - a.stars || b.wins - a.wins || b.profit - a.profit)
    .slice(0, 10)
})
const preview = ref(null)
const oldPass = ref('')
const newPass = ref('')

const parts = [{ key: 'primary' }, { key: 'band' }, { key: 'secondary' }, { key: 'skin' }, { key: 'hair' }]

const stats = computed(() => {
  const s = p.value.stats
  return [
    { label: t('profile.s.games'), value: s.games, icon: 'sports_kabaddi', color: 'primary' },
    { label: t('profile.s.rate'), value: profile.winRate + '%', icon: 'percent', color: 'secondary' },
    { label: t('profile.s.kos'), value: s.knockouts, icon: 'bolt', color: 'warning' },
    { label: t('profile.s.brilliants'), value: s.brilliants, icon: 'auto_awesome', color: 'info' },
    { label: t('profile.s.streak'), value: s.bestStreak, icon: 'local_fire_department', color: 'accent' },
    { label: t('profile.s.damage'), value: s.damage, icon: 'sports_mma', color: 'negative' },
    ...(economyOn() ? [{ key: 'wagered', wide: true, label: t('profile.s.wagered'), value: fmtUsdEur(s.wageredUsd, 0), icon: 'casino', color: 'warning' },
    { key: 'net', wide: true, label: t('profile.s.net'), value: (s.profitUsd >= 0 ? '+' : '') + fmtUsdEur(s.profitUsd, 0), icon: 'trending_up', color: s.profitUsd >= 0 ? 'positive' : 'negative' }] : []),
  ]
})

/** победна поза/аура: заключените показват колко звезди трябват; позата се показва в прегледа */
function setCosm(kind, v) {
  if (!profile.isLookUnlocked(kind, v)) {
    $q.notify({ icon: 'lock', color: 'grey-9', message: t('look.locked', { n: profile.lookNeeds(kind, v), have: profile.totalStars }) })
    return
  }
  if (!profile.state.cosmetic) profile.state.cosmetic = { pose: 'victory', aura: 'gold' }
  profile.state.cosmetic[kind] = v
  if (kind === 'pose') preview.value?.play(v)
}

function setLook(key, value) {
  if (!profile.isLookUnlocked(key, value)) {
    $q.notify({ icon: 'star', color: 'grey-9', message: t('look.locked', { n: profile.lookNeeds(key, value), have: profile.totalStars }) })
    return
  }
  p.value.look = { ...DEFAULT_LOOK, ...(p.value.look || {}), [key]: value }
}
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
function randomLook() {
  p.value.look = Object.fromEntries(Object.entries(LOOK_OPTIONS).map(([k, opts]) => [k, k === 'headband' ? 'auto' : pick(opts.filter((o) => profile.isLookUnlocked(k, o)))]))
  for (const k of Object.keys(FIGHTER_PALETTE)) p.value.colors[k] = pick(FIGHTER_PALETTE[k])
  setTimeout(() => preview.value?.play('taunt'), 60)
}

function pickStyle(st) {
  p.value.style = st
  setTimeout(() => preview.value?.play('queenStorm'), 80)
}

async function changePass() {
  try {
    await auth.changePassword(oldPass.value, newPass.value)
    oldPass.value = newPass.value = ''
    $q.notify({ type: 'positive', message: t('profile.changed') })
  } catch (e) {
    $q.notify({ type: 'negative', message: e.message })
  }
}
function logout() {
  auth.logout()
  router.replace('/auth')
}
function remove() {
  confirmDialog($q, {
    title: t('profile.deleteTitle'),
    message: t('profile.deleteText'),
    icon: 'delete_forever',
    tone: 'danger',
    prompt: true,
    promptLabel: p.value.nickname || auth.displayName,
    cancelLabel: t('common.cancel'),
    okLabel: t('profile.deleteOk'),
  }).onOk((v) => {
    if ((v || '').trim() !== (p.value.nickname || auth.displayName).trim() && v !== auth.username) return $q.notify({ type: 'warning', message: t('err.nameMismatch') })
    if (battle.isPlaying) battle.state.active = null
    auth.deleteAccount()
    router.replace('/auth')
  })
}
</script>

<style scoped lang="scss">
.page {
  max-width: 1440px;
  margin: 0 auto;
}
.profile-grid {
  display: grid;
  grid-template-columns: minmax(300px, 420px) minmax(0, 1fr);
  gap: 22px;
  align-items: start;
}
.right-col {
  display: flex;
  flex-direction: column;
  gap: 22px;
  min-width: 0;
}
.fighter-card {
  overflow: hidden;
  position: sticky;
  top: 80px;
}
.preview-box {
  position: relative;
  height: 340px;
  background:
    radial-gradient(circle at 50% 40%, rgba(139, 124, 255, 0.35), transparent 65%),
    linear-gradient(180deg, #27256a, #191842);
}
.preview-hint {
  position: absolute;
  bottom: 8px;
  width: 100%;
  text-align: center;
  color: #cbc6ff;
  opacity: 0.6;
  pointer-events: none;
}
.act {
  background: rgba(255, 255, 255, 0.08);
}
.label {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--cf-muted);
  margin-bottom: 6px;
}
.swatch {
  all: unset;
  cursor: pointer;
  width: 28px;
  height: 28px;
  border-radius: 10px;
  border: 2px solid rgba(255, 255, 255, 0.15);
  transition: transform 0.15s;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  &:hover {
    transform: scale(1.1);
  }
  &.on {
    border-color: #fff;
    box-shadow: 0 0 0 3px rgba(139, 124, 255, 0.6);
  }
  &.custom input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }
  &.custom .q-icon {
    color: #fff;
    filter: drop-shadow(0 1px 2px #000);
  }
}
.look-btn.locked {
  opacity: 0.5;
  .need {
    margin-left: 4px;
    font-size: 0.66rem;
    color: #ffd36e;
  }
}
.achs {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 8px;
}
.ach {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  opacity: 0.55;
  &.on {
    opacity: 1;
    background: color-mix(in srgb, var(--ac) 10%, rgba(255, 255, 255, 0.03));
    border-color: color-mix(in srgb, var(--ac) 40%, transparent);
  }
}
.ach-ico {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 12px;
  color: var(--ac);
  background: color-mix(in srgb, var(--ac) 15%, transparent);
  .ach:not(.on) & {
    color: var(--cf-muted);
    background: rgba(255, 255, 255, 0.05);
  }
}
.lb-row {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr) 50px 70px 110px;
  &.no-money {
    grid-template-columns: 34px minmax(0, 1fr) 50px 70px;
  }
  gap: 8px;
  align-items: center;
  padding: 8px 10px;
  border-radius: 12px;
  font-size: 0.86rem;
  &.head {
    font-size: 0.72rem;
    font-weight: 800;
    color: var(--cf-muted);
  }
  &.me {
    background: rgba(139, 124, 255, 0.14);
    border: 1px solid rgba(139, 124, 255, 0.35);
    font-weight: 700;
  }
  .pos {
    font-family: 'Unbounded', sans-serif;
    font-weight: 700;
  }
}
@media (max-width: 480px) {
  .lb-row {
    grid-template-columns: 22px minmax(0, 1fr) 26px 44px 70px;
    gap: 4px;
    padding: 6px;
    font-size: 0.76rem;
  }
}
.look-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 6px;
}
.look-label {
  width: 82px;
  flex-shrink: 0;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--cf-muted);
  padding-top: 5px;
}
.look-opts {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.aura-btn .au-dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-right: 4px;
  background: var(--au);
  box-shadow: 0 0 8px var(--au);
}
.look-btn {
  all: unset;
  cursor: pointer;
  padding: 3px 9px;
  border-radius: 9px;
  font-size: 0.72rem;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.05);
  border: 1.5px solid transparent;
  transition: all 0.15s;
  &:hover {
    background: rgba(255, 255, 255, 0.1);
  }
  &.on {
    border-color: var(--cf-secondary);
    background: rgba(79, 227, 193, 0.12);
  }
}
.styles {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  gap: 6px;
}
.style-btn {
  all: unset;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid transparent;
  transition: all 0.15s;
  .ico {
    font-size: 1.05rem;
  }
  &:hover {
    background: rgba(255, 255, 255, 0.09);
  }
  &.on {
    border-color: var(--cf-secondary);
    background: rgba(79, 227, 193, 0.1);
  }
}
/* 6 колони на широко (заложено и нетно – по 3 кутийки, един ред),
   3 колони на тясно (заложено и нетно – по цял ред) */
.stats-wrap {
  container-type: inline-size;
}
.stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
@container (min-width: 640px) {
  .stats {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
}
.stat.wide {
  grid-column: span 3;
  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: 12px;
  align-items: center;
  .q-icon {
    grid-row: span 2;
  }
  .val {
    margin-top: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
.stat {
  padding: 14px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.04);
  .val {
    font-size: 1.25rem;
    font-weight: 700;
    margin-top: 6px;
  }
}
.wl {
  display: flex;
  height: 10px;
  border-radius: 6px;
  overflow: hidden;
  gap: 2px;
  .wl-w {
    background: #4fe3c1;
  }
  .wl-d {
    background: #7ab8ff;
  }
  .wl-l {
    background: #ff8a9b;
  }
}
.res {
  font-weight: 800;
  font-size: 0.75rem;
  &.win {
    color: #4fe3c1;
  }
  &.loss {
    color: #ff8a9b;
  }
  &.draw {
    color: #7ab8ff;
  }
}
@media (max-width: 1023px) {
  .profile-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .fighter-card {
    position: static;
  }
}
</style>

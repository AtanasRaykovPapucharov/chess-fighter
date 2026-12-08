<template>
  <q-layout view="hHh lpR fFf">
    <q-header class="cf-header">
      <q-toolbar class="toolbar">
        <router-link to="/" class="no-decoration">
          <AppLogo :compact="$q.screen.xs" />
        </router-link>

        <nav v-if="$q.screen.gt.xs" class="nav row no-wrap q-ml-lg">
          <router-link v-for="n in nav" :key="n.to" :to="n.to" class="nav-link" :class="{ active: isActive(n) }">
            <q-icon :name="n.icon" size="18px" />
            <span>{{ n.label }}</span>
            <span v-if="n.to === '/battle' && battle.isPlaying" class="live-dot" />
          </router-link>
        </nav>

        <q-space />

        <router-link to="/wallet" class="balance chip-soft no-decoration">
          <q-icon name="account_balance_wallet" size="16px" color="secondary" />
          <span>{{ fmtUsd(wallet.totalUsd) }}</span>
        </router-link>

        <LangSwitch v-if="$q.screen.gt.xs" class="q-ml-sm" />

        <q-btn flat round dense class="q-ml-sm" :icon="snd.muted ? 'volume_off' : 'volume_up'">
          <q-menu anchor="bottom right" self="top right" :offset="[0, 8]">
            <div class="q-pa-md sound-menu">
              <div class="row items-center q-mb-sm">
                <div class="section-title">{{ $t('sound.title') }}</div>
                <q-space />
                <q-toggle :model-value="!snd.muted" color="secondary" :label="$t('sound.on')" left-label @update:model-value="setSnd('muted', !$event)" />
              </div>
              <div v-for="k in ['master', 'sfx', 'music', 'voice']" :key="k" class="vol-row row items-center no-wrap" :class="{ off: snd.muted }">
                <q-icon :name="VOL_ICON[k]" size="18px" class="q-mr-sm" />
                <div class="vol-label">{{ $t('sound.' + k) }}</div>
                <q-slider
                  class="col q-mx-sm"
                  :model-value="Math.round(snd.vol[k] * 100)"
                  :min="0"
                  :max="100"
                  :step="5"
                  color="secondary"
                  :disable="snd.muted"
                  @update:model-value="setVol(k, $event / 100)"
                  @change="sfx.ui()"
                />
                <q-toggle
                  v-if="k === 'music' || k === 'voice'"
                  dense
                  :model-value="snd[k]"
                  color="secondary"
                  :disable="snd.muted"
                  @update:model-value="setSnd(k, $event)"
                />
                <span v-else class="vol-num">{{ Math.round(snd.vol[k] * 100) }}</span>
              </div>
            </div>
          </q-menu>
        </q-btn>

        <q-btn flat no-caps class="user-btn q-ml-xs" padding="4px 8px">
          <BotAvatar :colors="profile.state.colors" :size="32" />
          <span v-if="$q.screen.gt.sm" class="q-ml-sm text-weight-bold">{{ auth.username }}</span>
          <q-menu anchor="bottom right" self="top right" :offset="[0, 8]">
            <q-list style="min-width: 200px" class="q-py-sm">
              <q-item-label header>{{ $t('menu.levelInfo', { level: profile.level, rate: profile.winRate }) }}</q-item-label>
              <q-item v-close-popup clickable to="/profile">
                <q-item-section avatar><q-icon name="person" /></q-item-section>
                <q-item-section>{{ $t('nav.profile') }}</q-item-section>
              </q-item>
              <q-item v-close-popup clickable to="/wallet">
                <q-item-section avatar><q-icon name="account_balance_wallet" /></q-item-section>
                <q-item-section>{{ $t('nav.wallet') }}</q-item-section>
              </q-item>
              <q-separator spaced />
              <q-item v-close-popup clickable @click="logout">
                <q-item-section avatar><q-icon name="logout" color="negative" /></q-item-section>
                <q-item-section>{{ $t('nav.logout') }}</q-item-section>
              </q-item>
              <q-item v-if="$q.screen.xs">
                <q-item-section avatar><q-icon name="translate" /></q-item-section>
                <q-item-section><LangSwitch /></q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </q-toolbar>
    </q-header>

    <q-footer v-if="$q.screen.xs" class="cf-footer">
      <nav class="row no-wrap justify-around">
        <router-link v-for="n in nav" :key="n.to" :to="n.to" class="foot-link" :class="{ active: isActive(n) }">
          <q-icon :name="n.icon" size="22px" />
          <span>{{ n.label }}</span>
          <span v-if="n.to === '/battle' && battle.isPlaying" class="live-dot" />
        </router-link>
      </nav>
    </q-footer>

    <q-page-container>
      <router-view v-slot="{ Component }">
        <transition name="page" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { computed, reactive } from 'vue'
import LangSwitch from '@/components/LangSwitch.vue'
import { t } from '@/i18n'
import { useRoute, useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import AppLogo from '@/components/AppLogo.vue'
import BotAvatar from '@/components/BotAvatar.vue'
import { useAuthStore } from '@/stores/auth'
import { useWalletStore } from '@/stores/wallet'
import { useProfileStore } from '@/stores/profile'
import { useBattleStore } from '@/stores/battle'
import { fmtUsd } from '@/utils/format'
import { sfx } from '@/fighter/sfx'

defineOptions({ name: 'MainLayout' })

const $q = useQuasar()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const wallet = useWalletStore()
const profile = useProfileStore()
const battle = useBattleStore()
const snd = reactive({ muted: sfx.muted, music: sfx.musicOn, voice: sfx.voiceOn, vol: sfx.volumes })
const VOL_ICON = { master: 'volume_up', sfx: 'sports_mma', music: 'music_note', voice: 'record_voice_over' }
function setVol(k, v) {
  snd.vol[k] = v
  sfx.unlock()
  sfx.setVolume(k, v)
}

const nav = computed(() => [
  { to: '/', label: t('nav.arena'), icon: 'sports_kabaddi', exact: true },
  ...(battle.active ? [{ to: '/battle', label: t('nav.battle'), icon: 'local_fire_department' }] : []),
  { to: '/wallet', label: t('nav.wallet'), icon: 'account_balance_wallet' },
  { to: '/profile', label: t('nav.profile'), icon: 'person' },
])
const isActive = (n) => (n.exact ? route.path === n.to : route.path.startsWith(n.to))

function setSnd(k, v) {
  snd[k] = v
  sfx.unlock()
  if (k === 'muted') sfx.setMuted(v)
  if (k === 'music') {
    sfx.setMusic(v)
    if (v && route.name === 'battle' && battle.isPlaying) sfx.startMusic()
  }
  if (k === 'voice') sfx.setVoice(v)
  if (!snd.muted) sfx.ui()
}

function logout() {
  $q.dialog({
    title: t('menu.logoutTitle'),
    message: battle.isPlaying ? t('menu.logoutBattle') : t('menu.logoutSure'),
    cancel: { flat: true, label: t('common.cancel'), noCaps: true },
    ok: { label: t('nav.logout'), color: 'negative', unelevated: true, noCaps: true },
  }).onOk(() => {
    auth.logout()
    router.replace('/auth')
  })
}
</script>

<style scoped lang="scss">
.sound-menu {
  width: 320px;
  max-width: 92vw;
}
.vol-row {
  min-height: 40px;
  &.off {
    opacity: 0.45;
  }
}
.vol-label {
  width: 78px;
  font-weight: 700;
  font-size: 0.82rem;
}
.vol-num {
  width: 30px;
  text-align: right;
  font-size: 0.75rem;
  color: var(--cf-muted);
  font-variant-numeric: tabular-nums;
}
.cf-header {
  background: rgba(15, 16, 38, 0.72);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--cf-border);
}
.toolbar {
  max-width: 1440px;
  margin: 0 auto;
  width: 100%;
  min-height: 62px;
}
.no-decoration {
  text-decoration: none;
  color: inherit;
}
.nav {
  gap: 4px;
}
.nav-link {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 14px;
  color: var(--cf-muted);
  text-decoration: none;
  font-weight: 700;
  font-size: 0.9rem;
  transition: all 0.2s ease;
  &:hover {
    color: var(--cf-text);
    background: rgba(255, 255, 255, 0.05);
  }
  &.active {
    color: var(--cf-text);
    background: rgba(139, 124, 255, 0.18);
  }
}
.balance {
  color: var(--cf-text);
  font-variant-numeric: tabular-nums;
}
.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ff6b81;
  box-shadow: 0 0 10px #ff6b81;
  animation: pulse-soft 1s infinite;
}
.cf-footer {
  background: rgba(15, 16, 38, 0.88);
  backdrop-filter: blur(16px);
  border-top: 1px solid var(--cf-border);
  padding-bottom: env(safe-area-inset-bottom);
}
.foot-link {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 4px;
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--cf-muted);
  text-decoration: none;
  &.active {
    color: var(--cf-secondary);
  }
  .live-dot {
    position: absolute;
    top: 6px;
    right: calc(50% - 16px);
  }
}
</style>

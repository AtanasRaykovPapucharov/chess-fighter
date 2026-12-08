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

        <q-btn flat round dense class="q-ml-sm" :icon="snd.muted ? 'volume_off' : 'volume_up'">
          <q-menu anchor="bottom right" self="top right" :offset="[0, 8]">
            <q-list style="min-width: 230px" class="q-py-sm">
              <q-item-label header>Звук</q-item-label>
              <q-item tag="label">
                <q-item-section avatar><q-icon name="volume_up" /></q-item-section>
                <q-item-section>Звукови ефекти</q-item-section>
                <q-item-section side><q-toggle :model-value="!snd.muted" color="secondary" @update:model-value="setSnd('muted', !$event)" /></q-item-section>
              </q-item>
              <q-item tag="label" :disable="snd.muted">
                <q-item-section avatar><q-icon name="music_note" /></q-item-section>
                <q-item-section>Музика в битка</q-item-section>
                <q-item-section side><q-toggle :model-value="snd.music" color="secondary" @update:model-value="setSnd('music', $event)" /></q-item-section>
              </q-item>
              <q-item tag="label" :disable="snd.muted">
                <q-item-section avatar><q-icon name="record_voice_over" /></q-item-section>
                <q-item-section>Диктор</q-item-section>
                <q-item-section side><q-toggle :model-value="snd.voice" color="secondary" @update:model-value="setSnd('voice', $event)" /></q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>

        <q-btn flat no-caps class="user-btn q-ml-xs" padding="4px 8px">
          <BotAvatar :colors="profile.state.colors" :size="32" />
          <span v-if="$q.screen.gt.sm" class="q-ml-sm text-weight-bold">{{ auth.username }}</span>
          <q-menu anchor="bottom right" self="top right" :offset="[0, 8]">
            <q-list style="min-width: 200px" class="q-py-sm">
              <q-item-label header>Ниво {{ profile.level }} · {{ profile.winRate }}% победи</q-item-label>
              <q-item v-close-popup clickable to="/profile">
                <q-item-section avatar><q-icon name="person" /></q-item-section>
                <q-item-section>Профил</q-item-section>
              </q-item>
              <q-item v-close-popup clickable to="/wallet">
                <q-item-section avatar><q-icon name="account_balance_wallet" /></q-item-section>
                <q-item-section>Портфейл</q-item-section>
              </q-item>
              <q-separator spaced />
              <q-item v-close-popup clickable @click="logout">
                <q-item-section avatar><q-icon name="logout" color="negative" /></q-item-section>
                <q-item-section>Изход</q-item-section>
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
const snd = reactive({ muted: sfx.muted, music: sfx.musicOn, voice: sfx.voiceOn })

const nav = computed(() => [
  { to: '/', label: 'Арена', icon: 'sports_kabaddi', exact: true },
  ...(battle.active ? [{ to: '/battle', label: 'Битка', icon: 'local_fire_department' }] : []),
  { to: '/wallet', label: 'Портфейл', icon: 'account_balance_wallet' },
  { to: '/profile', label: 'Профил', icon: 'person' },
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
    title: 'Изход',
    message: battle.isPlaying ? 'Активната битка ще те чака, когато се върнеш.' : 'Сигурен ли си?',
    cancel: { flat: true, label: 'Отказ', noCaps: true },
    ok: { label: 'Изход', color: 'negative', unelevated: true, noCaps: true },
  }).onOk(() => {
    auth.logout()
    router.replace('/auth')
  })
}
</script>

<style scoped lang="scss">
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

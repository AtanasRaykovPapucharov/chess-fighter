<template>
  <q-layout view="hHh lpR fFf">
    <q-header class="cf-header">
      <q-toolbar class="toolbar">
        <!-- обратно към Game Book Hub (блокът „Игри“; на телефон – само логото) -->
        <gbh-hub-link to="games" class="q-mr-sm" style="flex: none"></gbh-hub-link>
        <router-link to="/" class="no-decoration">
          <AppLogo :compact="$q.screen.xs" />
        </router-link>

        <nav v-if="$q.screen.gt.xs" class="nav row no-wrap q-ml-lg" :class="{ compact: compactNav }" data-nav>
          <router-link v-for="n in nav" :key="n.to" :to="n.to" class="nav-link" :class="{ active: isActive(n) }">
            <q-icon :name="n.icon" size="18px" />
            <span class="nav-label">{{ n.label }}</span>
            <span v-if="n.to === '/battle' && battle.isPlaying" class="live-dot" />
            <q-tooltip v-if="compactNav && !isActive(n)">{{ n.label }}</q-tooltip>
          </router-link>
        </nav>

        <!-- ако няма място, навигацията става само с икони (етикет остава само на активната) -->
        <div ref="spacer" class="col" />

        <router-link v-if="$econ.on" to="/wallet" class="balance chip-soft no-decoration" data-header-balance>
          <q-icon name="account_balance_wallet" size="16px" color="secondary" />
          <span>{{ fmtUsd(wallet.totalUsd) }}</span><span v-if="$econ.crypto" class="eur-mini">{{ fmtEur(usdToEur(wallet.totalUsd)) }}</span>
        </router-link>

        <LangSwitch v-if="$q.screen.gt.xs" class="q-ml-sm" />

        <q-btn flat round dense class="q-ml-sm" :icon="sndState.muted ? 'volume_off' : 'volume_up'">
          <q-menu anchor="bottom right" self="top right" :offset="[0, 8]">
            <div class="q-pa-md sound-menu"><SoundSettings /></div>
          </q-menu>
        </q-btn>

        <q-btn flat no-caps class="user-btn q-ml-xs" padding="4px 8px">
          <BotAvatar :colors="profile.state.colors" :fstyle="profile.state.style" :look="profile.state.look" :size="32" />
          <span v-if="$q.screen.gt.sm" class="q-ml-sm text-weight-bold user-name">{{ profile.state.nickname || auth.displayName }}</span>
          <q-menu anchor="bottom right" self="top right" :offset="[0, 8]">
            <q-list style="min-width: 200px" class="q-py-sm">
              <q-item-label header>{{ $t('menu.levelInfo', { level: profile.level, rate: profile.winRate }) }}</q-item-label>
              <q-item v-close-popup clickable to="/profile">
                <q-item-section avatar><q-icon name="person" /></q-item-section>
                <q-item-section>{{ $t('nav.profile') }}</q-item-section>
              </q-item>
              <q-item v-close-popup clickable to="/history">
                <q-item-section avatar><q-icon name="history" /></q-item-section>
                <q-item-section>{{ $t('nav.history') }}</q-item-section>
              </q-item>
              <q-item v-close-popup clickable to="/settings">
                <q-item-section avatar><q-icon name="tune" /></q-item-section>
                <q-item-section>{{ $t('nav.settings') }}</q-item-section>
              </q-item>
              <q-item v-if="$econ.on" v-close-popup clickable to="/wallet">
                <q-item-section avatar><q-icon name="account_balance_wallet" /></q-item-section>
                <q-item-section>{{ $t('nav.wallet') }}</q-item-section>
              </q-item>
              <q-separator spaced />
              <q-item v-close-popup clickable to="/licenses">
                <q-item-section avatar><q-icon name="gavel" /></q-item-section>
                <q-item-section>{{ $t('lic.link') }}</q-item-section>
              </q-item>
              <q-item v-if="AUTH_ENABLED" v-close-popup clickable @click="logout">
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
        <router-link v-for="n in footNav" :key="n.to" :to="n.to" class="foot-link" :class="{ active: isActive(n) }">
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
import { computed, ref, watch, nextTick, onMounted } from 'vue'
import LangSwitch from '@/components/LangSwitch.vue'
import { AUTH_ENABLED } from '@/config'
import SoundSettings from '@/components/SoundSettings.vue'
import { soundState } from '@/fighter/soundState'
import { t } from '@/i18n'
import { useRoute, useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { confirmDialog } from '@/utils/dialogs'
import AppLogo from '@/components/AppLogo.vue'
import BotAvatar from '@/components/BotAvatar.vue'
import { useAuthStore } from '@/stores/auth'
import { useWalletStore } from '@/stores/wallet'
import { useProfileStore } from '@/stores/profile'
import { useBattleStore } from '@/stores/battle'
import { fmtEur, fmtUsd, usdToEur } from '@/utils/format'

defineOptions({ name: 'MainLayout' })

const $q = useQuasar()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const wallet = useWalletStore()
const profile = useProfileStore()
const battle = useBattleStore()
const sndState = soundState

// залагания и портфейл – по избор (Настройки → Битка)
const econOn = computed(() => (profile.state.prefs?.money || 'coins') !== 'off')
const nav = computed(() => [
  { to: '/', label: t('nav.arena'), icon: 'sports_kabaddi', exact: true },
  { to: '/map', label: t('nav.map'), icon: 'map' },
  { to: '/school', label: t('nav.school'), icon: 'school' },
  { to: '/history', label: t('nav.history'), icon: 'history' },
  ...(battle.active ? [{ to: '/battle', label: t('nav.battle'), icon: 'local_fire_department' }] : []),
  ...(econOn.value ? [{ to: '/wallet', label: t('nav.wallet'), icon: 'account_balance_wallet' }] : []),
  { to: '/profile', label: t('nav.profile'), icon: 'person' },
  { to: '/settings', label: t('nav.settings'), icon: 'tune' },
])
// на телефона "Настройки" са в менюто на аватара – долната лента остава широка
const footNav = computed(() => nav.value.filter((n) => !['/settings', '/history'].includes(n.to)))
const isActive = (n) => (n.exact ? route.path === n.to : route.path.startsWith(n.to))

// навигацията се свива до икони, когато не се побира (напр. с бутона "Битка" на по-тесен екран)
const spacer = ref(null)
const compactNav = ref(false)
let fitSeq = 0
async function fitNav() {
  const my = ++fitSeq
  compactNav.value = false
  await nextTick()
  await new Promise((r) => requestAnimationFrame(r))
  if (my !== fitSeq) return
  compactNav.value = !!spacer.value && spacer.value.offsetWidth < 16
}
watch(() => [nav.value.length, route.path, $q.screen.width, profile.state.nickname], fitNav)
onMounted(() => {
  fitNav()
  document.fonts?.ready?.then(fitNav)
})

function logout() {
  confirmDialog($q, {
    title: t('menu.logoutTitle'),
    message: battle.isPlaying ? t('menu.logoutBattle') : t('menu.logoutSure'),
    icon: 'logout',
    tone: 'danger',
    cancelLabel: t('common.cancel'),
    okLabel: t('nav.logout'),
  }).onOk(() => {
    auth.logout()
    router.replace('/auth')
  })
}
</script>

<style scoped lang="scss">
.eur-mini {
  margin-left: 6px;
  opacity: 0.65;
  font-weight: 600;
}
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
  background: color-mix(in srgb, var(--cf-bg) 72%, transparent);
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
  flex-shrink: 0;
}
.nav.compact .nav-link:not(.active) {
  padding: 8px 10px;
  .nav-label {
    display: none;
  }
}
.nav-link {
  flex-shrink: 0;
  white-space: nowrap;
}
.user-btn :deep(.q-btn__content) {
  flex-wrap: nowrap;
}
.user-name {
  white-space: nowrap;
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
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
  white-space: nowrap;
  flex-shrink: 0;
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
  background: color-mix(in srgb, var(--cf-bg) 88%, transparent);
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

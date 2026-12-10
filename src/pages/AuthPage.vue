<template>
  <q-page class="auth-page row">
    <!-- Hero -->
    <div class="hero col-12 col-md-7 column justify-center">
      <div class="floating">
        <span v-for="(p, i) in pieces" :key="i" class="fp" :style="p.style">{{ p.ch }}</span>
      </div>
      <div class="hero-inner">
        <AppLogo big />
        <h1 class="font-display headline">
          {{ $t('auth.headline1') }}<br />
          <span class="gradient-text">{{ $t('auth.headline2') }}</span>
        </h1>
        <p class="lead">{{ $t($econ.crypto ? 'auth.lead' : 'auth.leadCoins') }}</p>
        <div class="row q-gutter-sm features">
          <div class="chip-soft"><q-icon name="psychology" color="primary" /> {{ $t('auth.f1') }}</div>
          <div class="chip-soft"><q-icon name="sports_mma" color="accent" /> {{ $t('auth.f2') }}</div>
          <div class="chip-soft"><q-icon :name="$econ.crypto ? 'currency_bitcoin' : 'toll'" color="warning" /> {{ $t($econ.crypto ? 'auth.f3' : 'auth.f3Coins') }}</div>
        </div>
      </div>
    </div>

    <!-- Form -->
    <div class="col-12 col-md-5 flex flex-center q-pa-lg">
      <div class="auth-card glass-strong q-pa-xl">
        <div class="row justify-end q-mb-sm"><LangSwitch /></div>

        <!-- БЪРЗ СТАРТ: само име на героя (входът с парола е временно скрит, виж src/config.js) -->
        <template v-if="!AUTH_ENABLED">
          <div class="font-display hero-title">{{ $t('hero.title') }}</div>
          <div class="text-muted q-mb-lg">{{ $t('hero.sub') }}</div>
          <q-form class="column q-gutter-md" @submit="startHero">
            <q-input
              v-model="heroName"
              outlined
              autofocus
              maxlength="20"
              counter
              :label="$t('hero.name')"
              :rules="[(v) => (v || '').trim().length >= 2 || $t('err.heroName')]"
              lazy-rules="ondemand"
              data-hero-name
            >
              <template #prepend><q-icon name="sports_martial_arts" /></template>
            </q-input>
            <div class="bonus row items-center no-wrap">
              <q-icon name="redeem" size="22px" color="warning" class="q-mr-sm" />
              <div>{{ $t($econ.crypto ? 'auth.bonus' : 'auth.bonusCoins') }}</div>
            </div>
            <q-btn type="submit" class="soft-btn btn-glow full-width" size="lg" unelevated icon="sports_esports" :label="$t('hero.start')" data-hero-start />
          </q-form>
          <div v-if="heroes.length" class="q-mt-lg">
            <div class="cf-label">{{ $t('hero.continue') }}</div>
            <div class="heroes">
              <button v-for="h in heroes" :key="h.key" type="button" class="hero-btn" :data-hero="h.key" @click="continueHero(h.key)">
                <BotAvatar :colors="h.colors" :look="h.look" :size="30" />
                <span class="ellipsis">{{ h.name }}</span>
              </button>
            </div>
          </div>
          <div class="text-caption text-center q-mt-lg">
            <router-link to="/licenses" class="text-muted">{{ $t('lic.link') }} · Stockfish GPL-3.0</router-link>
          </div>
        </template>

        <template v-else>
        <q-tabs v-model="tab" dense no-caps class="tabs q-mb-lg" indicator-color="transparent" active-class="tab-active">
          <q-tab name="login" :label="$t('auth.login')" />
          <q-tab name="register" :label="$t('auth.register')" />
        </q-tabs>

        <q-form class="column q-gutter-md" @submit="submit">
          <q-input
            v-model="username"
            outlined
            :label="$t('auth.username')"
            autocomplete="username"
            :rules="[(v) => !!v || $t('auth.required')]"
            lazy-rules
          >
            <template #prepend><q-icon name="person" /></template>
          </q-input>
          <q-input
            v-model="password"
            outlined
            :type="show ? 'text' : 'password'"
            :label="$t('auth.password')"
            :autocomplete="tab === 'login' ? 'current-password' : 'new-password'"
            :rules="[(v) => !!v || $t('auth.required')]"
            lazy-rules
          >
            <template #prepend><q-icon name="lock" /></template>
            <template #append>
              <q-icon :name="show ? 'visibility_off' : 'visibility'" class="cursor-pointer" @click="show = !show" />
            </template>
          </q-input>
          <q-slide-transition>
            <q-input
              v-if="tab === 'register'"
              v-model="password2"
              outlined
              :type="show ? 'text' : 'password'"
              :label="$t('auth.password2')"
              autocomplete="new-password"
              :rules="[(v) => v === password || $t('auth.mismatch')]"
              lazy-rules
            >
              <template #prepend><q-icon name="lock_reset" /></template>
            </q-input>
          </q-slide-transition>

          <q-slide-transition>
            <div v-if="tab === 'register'" class="bonus row items-center no-wrap">
              <q-icon name="redeem" size="22px" color="warning" class="q-mr-sm" />
              <div>{{ $t($econ.crypto ? 'auth.bonus' : 'auth.bonusCoins') }}</div>
            </div>
          </q-slide-transition>

          <q-btn
            type="submit"
            :loading="loading"
            class="soft-btn btn-glow full-width q-mt-sm"
            size="lg"
            unelevated
            :label="tab === 'login' ? $t('auth.loginBtn') : $t('auth.registerBtn')"
          />
          <div class="text-caption text-muted text-center">
            {{ $t('auth.demo') }}
          </div>
          <div class="text-caption text-center q-mt-sm">
            <router-link to="/licenses" class="text-muted">{{ $t('lic.link') }} · Stockfish GPL-3.0</router-link>
          </div>
        </q-form>
        </template>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useQuasar } from 'quasar'
import AppLogo from '@/components/AppLogo.vue'
import LangSwitch from '@/components/LangSwitch.vue'
import BotAvatar from '@/components/BotAvatar.vue'
import { AUTH_ENABLED } from '@/config'
import { storage } from '@/utils/storage'
import { useProfileStore } from '@/stores/profile'
import { t } from '@/i18n'
import { useAuthStore } from '@/stores/auth'
import { sfx } from '@/fighter/sfx'

defineOptions({ name: 'AuthPage' })

const $q = useQuasar()
const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const tab = ref(Object.keys(auth.users).length ? 'login' : 'register')
const username = ref('')
const password = ref('')
const password2 = ref('')
const show = ref(false)
const loading = ref(false)

const pieces = computed(() =>
  ['♞', '♛', '♜', '♝', '♚', '♟', '♘', '♕'].map((ch, i) => ({
    ch,
    style: {
      left: `${(i * 13 + 6) % 92}%`,
      top: `${(i * 29 + 10) % 85}%`,
      fontSize: `${2.2 + (i % 3) * 1.4}rem`,
      animationDelay: `${i * 0.7}s`,
      animationDuration: `${6 + (i % 4)}s`,
      '--r': `${(i % 2 ? -1 : 1) * (8 + i * 3)}deg`,
      opacity: 0.12 + (i % 3) * 0.06,
    },
  })),
)

// ---- бърз старт с име на героя
const profile = useProfileStore()
const heroName = ref('')
// списъкът се взима веднъж при отваряне – новосъздаденият герой не "проблясва" в него
const heroes = ref([])
onMounted(() => (heroes.value = listHeroes()))
const listHeroes = () =>
  Object.entries(auth.users)
    .map(([key, u]) => {
      const pr = storage.get('profile:' + key, null) || {}
      return { key, name: pr.nickname || u.hero || u.username, colors: { primary: '#4fe3c1', secondary: '#eafff8', skin: '#f0c7a3', band: '#8b7cff', hair: '#2b2040', ...(pr.colors || {}) }, look: pr.look || {}, last: u.lastLogin || u.createdAt || 0 }
    })
    .sort((a, b) => b.last - a.last)
    .slice(0, 8)
async function startHero() {
  if (loading.value) return // без спинър/мигане – просто игнорираме двойно натискане
  loading.value = true
  sfx.unlock()
  try {
    const name = heroName.value.trim()
    auth.quickStart(name)
    await nextTick()
    profile.state.nickname = name
    await router.replace(route.query.next || '/')
    $q.notify({ type: 'positive', message: t('auth.welcome', { name }), icon: 'celebration' })
    sfx.coin()
  } catch (e) {
    $q.notify({ type: 'negative', message: e.message, icon: 'error_outline' })
  } finally {
    loading.value = false
  }
}
function continueHero(key) {
  sfx.unlock()
  auth.continueAs(key)
  $q.notify({ type: 'positive', message: t('auth.welcomeBack', { name: heroes.value.find((h) => h.key === key)?.name || '' }), icon: 'waving_hand' })
  router.replace(route.query.next || '/')
}

async function submit() {
  loading.value = true
  sfx.unlock()
  try {
    if (tab.value === 'register') {
      if (password.value !== password2.value) throw new Error(t('auth.mismatch'))
      await auth.register(username.value, password.value)
      $q.notify({ type: 'positive', message: t('auth.welcome', { name: auth.username }), icon: 'celebration' })
    } else {
      await auth.login(username.value, password.value)
      $q.notify({ type: 'positive', message: t('auth.welcomeBack', { name: auth.username }), icon: 'waving_hand' })
    }
    sfx.coin()
    router.replace(route.query.next || '/')
  } catch (e) {
    $q.notify({ type: 'negative', message: e.message, icon: 'error_outline' })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.hero-title {
  font-size: 1.5rem;
  font-weight: 800;
  margin-bottom: 4px;
}
.heroes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 6px;
}
.hero-btn {
  all: unset;
  box-sizing: border-box;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 14px;
  font-weight: 700;
  font-size: 0.86rem;
  min-width: 0;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition: background 0.2s;
  &:hover {
    background: rgba(255, 255, 255, 0.1);
  }
}
.auth-page {
  min-height: 100vh;
}
.hero {
  position: relative;
  padding: 48px clamp(20px, 6vw, 96px);
  overflow: hidden;
  min-width: 0;
  max-width: 100%;
}
.hero-inner {
  position: relative;
  z-index: 1;
  max-width: 620px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.headline {
  font-size: clamp(2.4rem, 5vw, 4.2rem);
  line-height: 1.05;
  font-weight: 800;
  margin: 36px 0 18px;
}
.lead {
  font-size: 1.08rem;
  line-height: 1.65;
  color: var(--cf-muted);
  max-width: 540px;
}
.features {
  margin-top: 18px;
}
.floating {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.fp {
  position: absolute;
  color: #b9b0ff;
  animation: floaty 7s ease-in-out infinite;
  filter: blur(0.3px);
}
.auth-card {
  width: 100%;
  max-width: 440px;
}
.tabs {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 16px;
  padding: 4px;
  :deep(.q-tab) {
    border-radius: 12px;
    font-weight: 700;
    min-height: 40px;
  }
  :deep(.tab-active) {
    background: rgba(139, 124, 255, 0.25);
  }
}
.bonus {
  padding: 12px 14px;
  border-radius: 16px;
  background: rgba(255, 200, 87, 0.1);
  border: 1px solid rgba(255, 200, 87, 0.25);
  font-size: 0.86rem;
  font-weight: 600;
}
@media (max-width: 599px) {
  .headline {
    font-size: 2.1rem;
  }
  .lead {
    font-size: 0.98rem;
  }
}
@media (max-width: 1023px) {
  .hero {
    padding-top: 32px;
    padding-bottom: 0;
  }
  .headline {
    margin-top: 22px;
  }
}
</style>

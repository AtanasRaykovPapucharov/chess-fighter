<template>
  <q-page class="page q-pa-md q-pa-md-lg">
    <!-- поздрав -->
    <section class="hello row items-center q-col-gutter-lg q-mb-lg">
      <div class="col-12 col-md">
        <div class="text-muted text-weight-bold">Здравей, {{ profile.state.nickname || auth.username }} 👋</div>
        <h2 class="font-display title">Избери противник<span class="gradient-text">.</span></h2>
        <div class="row q-gutter-sm">
          <div class="chip-soft"><q-icon name="military_tech" color="warning" /> Ниво {{ profile.level }}</div>
          <div class="chip-soft"><q-icon name="emoji_events" color="secondary" /> {{ profile.state.stats.wins }} победи</div>
          <div class="chip-soft"><q-icon name="percent" color="primary" /> {{ profile.winRate }}% успеваемост</div>
          <div class="chip-soft"><q-icon name="account_balance_wallet" color="accent" /> {{ fmtUsd(wallet.totalUsd) }}</div>
        </div>
      </div>
    </section>

    <!-- активна битка -->
    <transition name="page">
      <section v-if="battle.isPlaying" class="resume glass q-pa-lg q-mb-lg row items-center q-col-gutter-md">
        <div class="col-auto">
          <BotAvatar :colors="battle.bot.colors" :size="64" />
        </div>
        <div class="col">
          <div class="text-caption text-weight-bold text-accent">БИТКАТА ТЕ ЧАКА</div>
          <div class="font-display text-h6">Срещу {{ battle.bot.name }}</div>
          <div class="text-muted">
            Ход {{ Math.ceil((battle.active.sans.length + 1) / 2) }} · залог {{ fmtNum(battle.active.stake, 6) }} {{ battle.active.coin }} ·
            HP {{ battle.active.fighters.player.hp }} : {{ battle.active.fighters.bot.hp }}
          </div>
        </div>
        <div class="col-12 col-sm-auto">
          <q-btn class="soft-btn btn-glow full-width" size="lg" unelevated icon="play_arrow" label="Продължи" to="/battle" />
        </div>
      </section>
    </transition>

    <!-- ботове -->
    <section class="bots">
      <div
        v-for="b in BOTS"
        :key="b.id"
        class="bot-card glass"
        :style="{ '--c': b.colors.band, '--p': b.colors.primary }"
        tabindex="0"
        @click="open(b)"
        @keyup.enter="open(b)"
      >
        <div class="glow" />
        <div class="row items-center no-wrap q-mb-md">
          <BotAvatar :colors="b.colors" :size="62" />
          <div class="q-ml-md">
            <div class="font-display name">{{ b.name }}</div>
            <div class="text-muted">{{ b.title }}</div>
          </div>
        </div>
        <div class="row items-center justify-between q-mb-sm">
          <div class="diff">
            <span v-for="i in 4" :key="i" class="pip" :class="{ on: i <= b.difficulty }" />
          </div>
          <div class="chip-soft">ELO {{ b.elo }}</div>
        </div>
        <div class="quote">„{{ b.quote }}“</div>
        <div class="row items-center justify-between q-mt-md">
          <div>
            <div class="text-caption text-muted">Изплащане</div>
            <div class="font-display mult">×{{ b.multiplier }}</div>
          </div>
          <q-btn round unelevated class="go" icon="arrow_forward" />
        </div>
      </div>
    </section>

    <!-- как работи -->
    <section class="how glass q-pa-lg q-mt-xl">
      <div class="section-title q-mb-xs">Как шахът става бой?</div>
      <div class="text-muted q-mb-lg">
        След всеки ход двигателят търси най-добрия ход и сравнява. Качеството на хода, взетият материал, шах, вилица и
        промяната в шанса за победа определят удара, реакцията на противника и щетата.
      </div>
      <div class="how-grid">
        <div v-for="s in styles" :key="s.piece" class="how-item">
          <div class="piece">{{ s.ch }}</div>
          <div>
            <div class="text-weight-bold">{{ s.name }}</div>
            <div class="text-caption text-muted">{{ s.desc }}</div>
          </div>
        </div>
      </div>
      <div class="row q-gutter-sm q-mt-md">
        <span v-for="(q, k) in QUALITY" :key="k" class="qual-chip" :style="{ background: q.color }">{{ q.short }} {{ q.label }}</span>
      </div>
    </section>

    <BetDialog v-model="dialog" :bot="selected" />
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import BotAvatar from '@/components/BotAvatar.vue'
import BetDialog from '@/components/BetDialog.vue'
import { BOTS } from '@/engine/bots'
import { QUALITY } from '@/engine/combat'
import { useAuthStore } from '@/stores/auth'
import { useProfileStore } from '@/stores/profile'
import { useWalletStore } from '@/stores/wallet'
import { useBattleStore } from '@/stores/battle'
import { fmtUsd, fmtNum } from '@/utils/format'

defineOptions({ name: 'LobbyPage' })

const auth = useAuthStore()
const profile = useProfileStore()
const wallet = useWalletStore()
const battle = useBattleStore()
const dialog = ref(false)
const selected = ref(null)

function open(b) {
  selected.value = b
  dialog.value = true
}

const styles = [
  { piece: 'p', ch: '♟', name: 'Пешка → Pawn Storm', desc: 'Вихрушка от 5 удара. Промоция = енергиен заряд!' },
  { piece: 'n', ch: '♞', name: 'Кон → L-Leap', desc: 'Салто напред + летящ ритник. Тих ход = Г-скок.' },
  { piece: 'b', ch: '♝', name: 'Офицер → Diagonal Cyclone', desc: 'Пирует с обратен юмрук + кроше.' },
  { piece: 'r', ch: '♜', name: 'Топ → Tower Charge', desc: 'Таран с рамо + отблъскващ ритник.' },
  { piece: 'q', ch: '♛', name: 'Царица → Royal Storm', desc: '5-ударна буря с ритник-пирует.' },
  { piece: 'k', ch: '♚', name: 'Цар → Royal Slam', desc: 'Скок и чук отгоре. Рокада = салто + гарда.' },
]
</script>

<style scoped lang="scss">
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
.pip {
  width: 22px;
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

<template>
  <q-page class="page q-pa-md q-pa-md-lg">
    <h2 class="font-display title">{{ $t('settings.title') }}</h2>

    <div class="settings-grid">
      <section class="glass q-pa-lg design">
        <div class="section-title q-mb-md">{{ $t('settings.design') }}</div>
        <div class="row q-col-gutter-lg">
          <div class="col-12 col-md-7">
            <BoardSettings />
          </div>
          <div class="col-12 col-md-5">
            <div class="preview-board" :class="'pieces-' + board.pieces">
              <ChessBoard
                :fen="PREVIEW_FEN"
                orientation="white"
                :interactive="false"
                :legal-moves="() => []"
                :last-move="{ from: 'g1', to: 'f3' }"
                :badge="{ square: 'f3', text: '★', color: '#7ee08a' }"
                :theme="board.theme"
                :pieces="board.pieces"
                :speed="board.speed"
                :coords="board.coords"
              />
            </div>
          </div>
        </div>
      </section>

      <section class="glass q-pa-lg design fight-section">
        <div class="section-title q-mb-md">{{ $t('settings.fight') }}</div>
        <FightSettings />
      </section>

      <section class="glass q-pa-lg">
        <div class="section-title q-mb-md">{{ $t('settings.arena') }}</div>
        <ArenaPicker v-model="profile.state.arena" />
      </section>

      <section class="glass q-pa-lg">
        <div class="section-title q-mb-md">{{ $t('settings.battle') }}</div>
        <div class="label">{{ $t('settings.clock') }}</div>
        <q-btn-toggle
          v-model="profile.state.defaultMinutes"
          spread
          no-caps
          unelevated
          rounded
          toggle-color="secondary"
          toggle-text-color="dark"
          class="toggle"
          :options="[0, 1, 2, 3, 5].map((v) => ({ value: v, label: v ? $t('bet.min', { n: v }) : '∞' }))"
        />
        <div class="label q-mt-lg">{{ $t('settings.language') }}</div>
        <LangSwitch />
      </section>

      <section class="glass q-pa-lg">
        <SoundSettings />
      </section>
    </div>
  </q-page>
</template>

<script setup>
import { computed } from 'vue'
import BoardSettings from '@/components/BoardSettings.vue'
import ArenaPicker from '@/components/ArenaPicker.vue'
import SoundSettings from '@/components/SoundSettings.vue'
import FightSettings from '@/components/FightSettings.vue'
import LangSwitch from '@/components/LangSwitch.vue'
import ChessBoard from '@/components/ChessBoard.vue'
import { useProfileStore } from '@/stores/profile'

defineOptions({ name: 'SettingsPage' })

const profile = useProfileStore()
const board = computed(() => profile.state.board)
const PREVIEW_FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4'
</script>

<style scoped lang="scss">
.page {
  max-width: 1440px;
  margin: 0 auto;
}
.title {
  font-size: clamp(1.8rem, 4vw, 2.6rem);
  font-weight: 800;
  margin: 4px 0 18px;
}
.settings-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  .design {
    grid-column: 1 / -1;
  }
}
.preview-board {
  max-width: 420px;
  margin: 0 auto;
}
.label {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--cf-muted);
  margin-bottom: 8px;
}
.toggle {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 14px;
  :deep(.q-btn) {
    font-weight: 700;
  }
}
@media (max-width: 900px) {
  .settings-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

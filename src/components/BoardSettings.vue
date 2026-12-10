<script setup>
/** Избор на тема на дъската, комплект фигури и скорост на анимацията */
import { computed } from 'vue'
import { useProfileStore } from '@/stores/profile'
import { BOARD_THEMES, PIECE_SETS, ANIM_SPEEDS, pieceUrl } from '@/utils/themes'
import { sfx } from '@/fighter/sfx'

defineProps({ compact: Boolean })
const profile = useProfileStore()
const b = computed(() => profile.state.board)

const CLASSIC = { wk: '♔', wn: '♘', bq: '♛', bn: '♞' }

function set(k, v) {
  profile.state.board[k] = v
  sfx.ui()
}
</script>

<template>
  <div class="board-settings" :class="{ compact }">
    <div class="label">{{ $t('board.board') }}</div>
    <div class="themes">
      <button
        v-for="(t, key) in BOARD_THEMES"
        :key="key"
        type="button"
        class="theme"
        :class="{ on: b.theme === key }"
        :title="$t('board.themes.' + key)"
        @click="set('theme', key)"
      >
        <div class="mini">
          <span v-for="i in 16" :key="i" :style="{ background: (Math.floor((i - 1) / 4) + i) % 2 ? t.dark : t.light }" />
        </div>
        <div class="tname">{{ $t('board.themes.' + key) }}</div>
      </button>
    </div>

    <div class="label q-mt-md">{{ $t('board.pieces') }}</div>
    <div class="sets">
      <button v-for="(p, key) in PIECE_SETS" :key="key" type="button" class="set" :class="{ on: b.pieces === key }" @click="set('pieces', key)">
        <div class="pv" :style="{ background: BOARD_THEMES[b.theme]?.light }">
          <template v-if="key === 'classic'">
            <span class="uni w">{{ CLASSIC.wk }}</span><span class="uni b">{{ CLASSIC.bn }}</span>
          </template>
          <template v-else>
            <img :src="pieceUrl(key, 'w', 'k')" alt="" /><img :src="pieceUrl(key, 'b', 'n')" alt="" />
          </template>
        </div>
        <div class="tname">{{ $t('board.sets.' + key) }}</div>
      </button>
    </div>

    <div class="row items-center q-mt-md q-gutter-sm">
      <div class="label q-mb-none">{{ $t('board.anim') }}</div>
      <q-btn-toggle
        :model-value="b.speed"
        dense
        no-caps
        unelevated
        rounded
        toggle-color="primary"
        class="speed"
        :options="Object.keys(ANIM_SPEEDS).map((value) => ({ value, label: $t('board.speeds.' + value) }))"
        @update:model-value="set('speed', $event)"
      />
      <q-toggle :model-value="b.coords" dense :label="$t('board.coords')" color="secondary" @update:model-value="set('coords', $event)" />
    </div>
    <!-- помощ при игра -->
    <div class="row items-center q-mt-sm q-gutter-x-md q-gutter-y-xs">
      <q-toggle :model-value="b.legalDots !== false" dense :label="$t('board.legalDots')" color="secondary" data-opt-dots @update:model-value="set('legalDots', $event)" />
      <q-toggle :model-value="b.lastMove !== false" dense :label="$t('board.lastMove')" color="secondary" @update:model-value="set('lastMove', $event)" />
      <q-toggle :model-value="!!b.autoQueen" dense :label="$t('board.autoQueen')" color="secondary" data-opt-autoqueen @update:model-value="set('autoQueen', $event)" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.label {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--cf-muted);
  margin-bottom: 8px;
}
.themes,
.sets {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(78px, 1fr));
  gap: 8px;
}
.theme,
.set {
  all: unset;
  cursor: pointer;
  padding: 6px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 2px solid transparent;
  text-align: center;
  transition: all 0.15s;
  &:hover {
    background: rgba(255, 255, 255, 0.08);
    transform: translateY(-1px);
  }
  &.on {
    border-color: var(--cf-secondary);
    background: rgba(79, 227, 193, 0.08);
  }
}
.mini {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
}
.pv {
  display: flex;
  justify-content: center;
  align-items: center;
  aspect-ratio: 1.6;
  border-radius: 8px;
  img {
    width: 46%;
  }
}
.uni {
  font-size: 1.9rem;
  line-height: 1;
  &.w {
    color: #fff;
    -webkit-text-stroke: 1px #222;
  }
  &.b {
    color: #222;
  }
}
.tname {
  font-size: 0.68rem;
  font-weight: 700;
  margin-top: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.speed {
  background: rgba(255, 255, 255, 0.05);
  :deep(.q-btn) {
    padding: 2px 10px;
    font-weight: 700;
    font-size: 0.75rem;
  }
}
.compact {
  .themes,
  .sets {
    grid-template-columns: repeat(auto-fill, minmax(62px, 1fr));
  }
  .mini {
    max-width: 54px;
    margin: 0 auto;
  }
}
</style>

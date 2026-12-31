<script setup>
/** Лента с ходовете: качество, превърнато в удар, щета и най-добър ход */
import { ref, watch, nextTick } from 'vue'
import { QUALITY } from '@/engine/combat'
import { getCombo } from '@/engine/combos'
import { loc } from '@/i18n'

const props = defineProps({
  showQuality: { type: Boolean, default: true },
  log: { type: Array, default: () => [] },
  playerName: { type: String, default: 'You' },
  botName: { type: String, default: 'Bot' },
  active: { type: Number, default: null }, // за повторение: текущ ход
  opening: { type: Object, default: null }, // { bg, en } – името на дебюта
})
const emit = defineEmits(['select'])
const list = ref(null)
watch(
  () => props.log.length,
  () => props.active === null && nextTick(() => list.value && (list.value.scrollTop = list.value.scrollHeight)),
)
// превъртаме САМО списъка (scrollIntoView мести и страницата/панела -> екранът подскача)
watch(
  () => props.active,
  (i) =>
    nextTick(() => {
      const box = list.value
      const el = box?.querySelector(`[data-i="${i}"]`)
      if (!box || !el) return
      const top = el.offsetTop // .feed е position: relative -> offsetTop е спрямо списъка
      const bottom = top + el.offsetHeight
      if (top < box.scrollTop) box.scrollTo({ top: top - 6, behavior: 'smooth' })
      else if (bottom > box.scrollTop + box.clientHeight) box.scrollTo({ top: bottom - box.clientHeight + 6, behavior: 'smooth' })
    }),
)
const ICON = {
  jab: 'sports_mma',
  cross: 'sports_mma',
  hook: 'sports_mma',
  uppercut: 'north',
  knee: 'directions_run',
  flyingKick: 'flight_takeoff',
  frontKick: 'directions_run',
  roundhouse: 'autorenew',
  combo: 'bolt',
  headbutt: 'face',
  energyBlast: 'flare',
  finisher: 'workspace_premium',
  feint: 'swap_horiz',
  advance: 'east',
  stepBack: 'west',
  guard: 'shield',
  stumble: 'sentiment_dissatisfied',
  whiff: 'air',
  taunt: 'waving_hand',
}
</script>

<template>
  <div v-if="opening" class="opening row items-center no-wrap" data-opening>
    <q-icon name="menu_book" size="16px" class="q-mr-xs" />
    <span class="ellipsis">{{ loc(opening) }}</span>
  </div>
  <div ref="list" class="feed">
    <div v-if="!log.length" class="empty text-muted">
      <q-icon name="sports_kabaddi" size="28px" class="q-mb-sm" />
      <div>{{ $t('battle.feedEmpty') }}</div>
    </div>
    <transition-group name="feed">
      <div
        v-for="(e, i) in log"
        :key="i"
        class="entry"
        :class="[e.side, { active: active === i, clickable: active !== null }]"
        :data-i="i"
        @click="active !== null && emit('select', i)"
      >
        <div class="num">{{ Math.floor(i / 2) + 1 }}{{ e.color === 'w' ? '.' : '…' }}</div>
        <div class="body">
          <div class="row items-center no-wrap q-gutter-x-xs">
            <span class="san font-display">{{ e.san }}</span>
            <span v-if="showQuality" class="q-badge-soft" :style="{ background: QUALITY[e.quality]?.color }">
              {{ QUALITY[e.quality]?.short }} {{ $t('quality.' + e.quality) }}
            </span>
          </div>
          <div class="action row items-center no-wrap">
            <q-icon :name="ICON[e.action] || 'sports_mma'" size="15px" class="q-mr-xs" />
            <span class="ellipsis">{{ e.actionName }}</span>
            <span v-if="e.damage" class="dmg">−{{ e.damage }}</span>
            <span v-if="e.reaction === 'block'" class="tag">{{ $t('battle.tagBlock') }}</span>
            <span v-if="e.reaction === 'dodge'" class="tag">{{ $t('battle.tagDodge') }}</span>
            <span v-if="e.combo" class="tag combo" :style="{ '--cc': (getCombo(e.combo.id) || e.combo).color }" data-feed-combo>{{ (getCombo(e.combo.id) || e.combo).name }} −{{ e.combo.dmg }}</span>
          </div>
          <div class="meta text-muted">
            {{ e.side === 'player' ? playerName : botName }} · {{ $t('piece.' + e.piece) }}
            <template v-if="showQuality && e.bestSan && e.bestSan !== e.san && ['inaccuracy', 'mistake', 'blunder'].includes(e.quality)">
              · {{ $t('battle.better') }} <b>{{ e.bestSan }}</b>
            </template>
          </div>
        </div>
      </div>
    </transition-group>
  </div>
</template>

<style scoped lang="scss">
.opening {
  gap: 2px;
  margin: 0 4px 6px;
  padding: 5px 10px;
  border-radius: 10px;
  font-size: 0.78rem;
  font-weight: 700;
  color: #ffd36e;
  background: rgba(255, 211, 110, 0.09);
  border: 1px solid rgba(255, 211, 110, 0.18);
}
.feed {
  position: relative;
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 6px 4px 6px 0;
}
.empty {
  height: 100%;
  min-height: 140px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}
.entry {
  display: flex;
  gap: 10px;
  padding: 9px 10px;
  margin-bottom: 6px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border-left: 3px solid var(--side);
}
.entry.clickable {
  cursor: pointer;
  &:hover {
    background: rgba(255, 255, 255, 0.07);
  }
}
.entry.active {
  background: rgba(139, 124, 255, 0.2);
  box-shadow: inset 0 0 0 1px rgba(139, 124, 255, 0.5);
}
.entry.player {
  --side: #4fe3c1;
}
.entry.bot {
  --side: #ff8a9b;
}
.num {
  font-size: 0.72rem;
  color: var(--cf-muted);
  width: 26px;
  padding-top: 3px;
  flex-shrink: 0;
}
.body {
  min-width: 0;
  flex: 1;
}
.san {
  font-weight: 700;
  font-size: 0.86rem;
}
.q-badge-soft {
  font-size: 0.66rem;
  font-weight: 800;
  color: #10112a;
  padding: 2px 8px;
  border-radius: 999px;
  white-space: nowrap;
}
.action {
  font-size: 0.78rem;
  margin-top: 3px;
  color: #dcd9ff;
}
.dmg {
  margin-left: 8px;
  font-weight: 800;
  color: #ff8a9b;
}
.tag {
  margin-left: 6px;
  font-size: 0.62rem;
  font-weight: 800;
  padding: 1px 6px;
  border-radius: 6px;
  background: rgba(122, 184, 255, 0.25);
}
.tag.combo {
  flex-shrink: 0;
  color: #10112a;
  background: var(--cc, #ffd36e);
}
.meta {
  font-size: 0.7rem;
  margin-top: 2px;
}
.feed-enter-active {
  transition: all 0.35s cubic-bezier(0.2, 1.3, 0.4, 1);
}
.feed-enter-from {
  opacity: 0;
  transform: translateY(10px) scale(0.97);
}
</style>

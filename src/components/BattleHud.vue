<script setup>
/** HUD в стил "Street Fighter": HP ленти със "сянка" на щетата, супер-метър, гард */
import { ref, watch } from 'vue'
import BotAvatar from './BotAvatar.vue'

const props = defineProps({
  left: { type: Object, required: true }, // { name, sub, colors, hp, meter, guard, thinking }
  right: { type: Object, required: true },
  center: { type: String, default: 'VS' },
  centerSub: { type: String, default: '' },
  mode: { type: Object, default: null }, // { name, icon, color }
})

// "сянката" догонва HP с малко закъснение
const ghost = ref({ l: props.left.hp, r: props.right.hp })
let tl
let tr
watch(
  () => props.left.hp,
  (v, o) => {
    clearTimeout(tl)
    if (v > o) ghost.value.l = v
    else tl = setTimeout(() => (ghost.value.l = v), 550)
  },
)
watch(
  () => props.right.hp,
  (v, o) => {
    clearTimeout(tr)
    if (v > o) ghost.value.r = v
    else tr = setTimeout(() => (ghost.value.r = v), 550)
  },
)
// HP в проценти (режимите имат различно максимално HP)
const pct = (side) => {
  const f = props[side]
  return Math.max(0, Math.min(100, (f.hp / (f.maxHp || 100)) * 100))
}
const ghostPct = (side) => {
  const f = props[side]
  return Math.max(0, Math.min(100, ((side === 'left' ? ghost.value.l : ghost.value.r) / (f.maxHp || 100)) * 100))
}
const hpColor = (hp) => (hp > 50 ? 'linear-gradient(90deg,#4fe3c1,#a6f5c6)' : hp > 22 ? 'linear-gradient(90deg,#ffc857,#ffe39a)' : 'linear-gradient(90deg,#ff6b81,#ffa3a3)')
</script>

<template>
  <div class="hud">
    <div v-for="side in ['left', 'right']" :key="side" class="side" :class="side">
      <div class="who row items-center no-wrap">
        <BotAvatar :colors="props[side].colors" :fstyle="props[side].fstyle" :look="props[side].look" :size="44" show-style />
        <div class="names">
          <div class="name font-display ellipsis">{{ props[side].name }}</div>
          <div class="sub ellipsis">
            <span v-if="props[side].thinking" class="thinking">{{ $t('common.thinking') }}<span>.</span><span>.</span><span>.</span></span>
            <span v-else>{{ props[side].sub }}</span>
          </div>
        </div>
      </div>
      <div class="hp-track" :class="{ danger: pct(side) <= 20 }">
        <div class="hp-ghost" :style="{ width: ghostPct(side) + '%' }" />
        <div class="hp-fill" :style="{ width: pct(side) + '%', background: hpColor(pct(side)) }" />
        <div class="hp-num font-display">{{ Math.round(props[side].hp) }}</div>
      </div>
      <div class="row items-center no-wrap q-gutter-x-sm meter-row">
        <div class="meter-track" :class="{ full: props[side].meter >= 100 }">
          <div class="meter-fill" :style="{ width: props[side].meter + '%' }" />
          <span class="meter-label">{{ props[side].meter >= 100 ? 'SUPER' : 'SP' }}</span>
        </div>
        <div class="guards">
          <q-icon v-for="i in props[side].guard || 0" :key="i" name="shield" size="16px" color="info" />
        </div>
      </div>
    </div>
    <div class="center">
      <div class="vs font-display">{{ center }}</div>
      <div v-if="centerSub" class="vs-sub">{{ centerSub }}</div>
      <div v-if="mode" class="mode-chip" :style="{ '--mc': mode.color }"><q-icon :name="mode.icon" size="12px" /> {{ mode.name }}</div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.mode-chip {
  margin-top: 4px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 8px;
  border-radius: 99px;
  font-size: 0.66rem;
  font-weight: 800;
  letter-spacing: 0.03em;
  white-space: nowrap;
  color: var(--mc);
  background: color-mix(in srgb, var(--mc) 16%, rgba(10, 8, 30, 0.6));
  border: 1px solid color-mix(in srgb, var(--mc) 45%, transparent);
}
.hud {
  position: absolute;
  inset: 12px 14px auto 14px;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  grid-template-areas: 'left center right';
  gap: 14px;
  pointer-events: none;
  z-index: 2;
}
.side.left {
  grid-area: left;
}
.side.right {
  grid-area: right;
  .who {
    flex-direction: row-reverse;
    text-align: right;
  }
  .hp-track {
    transform: scaleX(-1);
    .hp-num {
      transform: translateY(-50%) scaleX(-1);
    }
  }
  .meter-row {
    flex-direction: row-reverse;
  }
  .meter-track {
    transform: scaleX(-1);
    .meter-label {
      transform: scaleX(-1);
    }
  }
}
.center {
  grid-area: center;
  text-align: center;
  padding-top: 6px;
}
.who {
  gap: 10px;
  margin-bottom: 6px;
}
.names {
  min-width: 0;
}
.name {
  font-weight: 800;
  font-size: 0.85rem;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.6);
}
.sub {
  font-size: 0.72rem;
  color: #d8d5ff;
  opacity: 0.85;
}
.thinking span {
  animation: pulse-soft 1s infinite;
  &:nth-child(2) {
    animation-delay: 0.2s;
  }
  &:nth-child(3) {
    animation-delay: 0.4s;
  }
}
.hp-track {
  position: relative;
  height: 18px;
  border-radius: 10px;
  background: rgba(10, 8, 30, 0.65);
  border: 2px solid rgba(255, 255, 255, 0.85);
  overflow: hidden;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
}
.hp-track.danger {
  animation: pulse-soft 0.8s infinite;
}
.hp-ghost,
.hp-fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 8px;
}
.hp-ghost {
  background: #fff;
  opacity: 0.85;
  transition: width 0.6s ease;
}
.hp-fill {
  transition:
    width 0.18s ease-out,
    background 0.3s;
}
.hp-num {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 0.66rem;
  font-weight: 800;
  color: #10112a;
  mix-blend-mode: hard-light;
}
.meter-row {
  margin-top: 6px;
}
.meter-track {
  position: relative;
  flex: 0 0 55%;
  height: 11px;
  border-radius: 6px;
  background: rgba(10, 8, 30, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.4);
  overflow: hidden;
}
.meter-fill {
  height: 100%;
  background: linear-gradient(90deg, #8b7cff, #ffd36e);
  transition: width 0.4s ease;
}
.meter-track.full {
  box-shadow: 0 0 14px #ffd36e;
  animation: pulse-soft 0.7s infinite;
}
.meter-label {
  position: absolute;
  left: 6px;
  top: 0;
  line-height: 9px;
  font-size: 0.5rem;
  font-weight: 800;
  color: #fff;
  letter-spacing: 0.1em;
}
.vs {
  font-size: 1.4rem;
  font-weight: 800;
  color: #fff;
  text-shadow:
    0 0 16px rgba(255, 138, 122, 0.8),
    0 3px 0 rgba(10, 8, 30, 0.8);
}
.vs-sub {
  font-size: 0.68rem;
  font-weight: 700;
  color: #fff;
  opacity: 0.8;
  white-space: nowrap;
}
@media (max-width: 600px) {
  .hud {
    inset: 8px 8px auto 8px;
    gap: 8px;
  }
  .who :deep(.bot-avatar) {
    width: 32px !important;
    height: 32px !important;
  }
  .name {
    font-size: 0.7rem;
  }
  .sub {
    display: none;
  }
  .vs {
    font-size: 1rem;
  }
}
/* ниска арена (изправен телефон): по-тънък HUD, за да се виждат бойците */
@container arena (max-height: 230px) {
  .hud {
    inset: 6px 8px auto 8px;
    gap: 6px;
  }
  .who {
    gap: 6px;
    margin-bottom: 3px;
    > :first-child {
      width: 26px !important;
      height: 26px !important;
    }
  }
  .name {
    font-size: 0.72rem;
  }
  .sub,
  .vs-sub,
  .mode-chip {
    display: none;
  }
  .center {
    padding-top: 0;
  }
  .vs {
    font-size: 1.1rem !important;
  }
  .hp-track {
    height: 13px;
    border-width: 1.5px;
  }
  .hp-num {
    font-size: 0.56rem;
  }
  .meter-row {
    margin-top: 3px;
  }
  .meter-track {
    height: 8px;
  }
  .meter-label {
    line-height: 6px;
    font-size: 0.42rem;
  }
}
@container arena (max-height: 150px) {
  .who > :first-child {
    display: none;
  }
  .guards {
    display: none;
  }
}
</style>

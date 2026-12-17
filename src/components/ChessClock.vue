<script setup>
/** Шахматен часовник за един играч */
import { computed } from 'vue'
import BotAvatar from './BotAvatar.vue'

const props = defineProps({
  ms: { type: Number, default: 0 },
  active: Boolean,
  name: { type: String, default: '' },
  colors: { type: Object, required: true },
  side: { type: String, default: 'w' }, // цвят на фигурите
  thinking: Boolean,
  initial: { type: Number, default: 0 },
  fstyle: { type: String, default: 'mixed' },
  look: { type: Object, default: () => ({}) },
  compact: Boolean, // телефон: тънка лента (повече място за дъската)
})

const text = computed(() => {
  const ms = Math.max(0, props.ms)
  if (ms < 20000) return (ms / 1000).toFixed(1)
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
})
const low = computed(() => props.ms < 15000)
const pct = computed(() => (props.initial ? Math.max(0, Math.min(100, (props.ms / props.initial) * 100)) : 0))
</script>

<template>
  <div class="clock row items-center no-wrap" :class="{ active, low: low && active, compact }">
    <BotAvatar :colors="colors" :fstyle="fstyle" :look="look" :size="compact ? 24 : 30" />
    <div class="q-ml-sm col ellipsis">
      <div class="name ellipsis">{{ name }}</div>
      <div v-if="!compact || thinking" class="sub">
        {{ side === 'w' ? $t('common.white') : $t('common.black') }}
        <span v-if="thinking" class="dots">· {{ $t('common.thinking') }}<span>.</span><span>.</span><span>.</span></span>
      </div>
    </div>
    <div class="time font-display" :class="side">
      <q-icon v-if="active" name="schedule" size="14px" class="q-mr-xs spin" />
      {{ text }}
      <div class="bar" :style="{ width: pct + '%' }" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.clock {
  height: 46px;
  padding: 0 8px;
  overflow: hidden;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid transparent;
  transition: all 0.25s ease;
}
.clock.active {
  border-color: rgba(79, 227, 193, 0.35);
  background: rgba(79, 227, 193, 0.07);
}
.name {
  font-weight: 800;
  font-size: 0.82rem;
}
.sub {
  font-size: 0.68rem;
  color: var(--cf-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dots span {
  animation: pulse-soft 1s infinite;
  &:nth-child(2) {
    animation-delay: 0.2s;
  }
  &:nth-child(3) {
    animation-delay: 0.4s;
  }
}
.time {
  position: relative;
  min-width: 96px;
  text-align: right;
  padding: 6px 12px;
  border-radius: 12px;
  font-size: 1.15rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  background: #2a2756;
  color: #d8d4ff;
  opacity: 0.75;
  transition: all 0.25s;
}
.active .time {
  opacity: 1;
  background: #f4f2ff;
  color: #17163a;
  box-shadow: 0 6px 20px -8px rgba(255, 255, 255, 0.5);
}
.low .time {
  background: #ff6b81;
  color: #fff;
  animation: pulse-soft 0.6s infinite;
}
.bar {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 3px;
  background: currentColor;
  opacity: 0.35;
  transition: width 0.2s linear;
}
.spin {
  animation: pulse-soft 1s infinite;
}
.clock.compact {
  height: 36px;
  padding: 0 4px 0 6px;
  border-radius: 12px;
  .name {
    font-size: 0.78rem;
  }
  .sub {
    font-size: 0.62rem;
    line-height: 1.1;
  }
  .time {
    min-width: 78px;
    padding: 3px 10px;
    border-radius: 9px;
    font-size: 1.02rem;
  }
}
</style>

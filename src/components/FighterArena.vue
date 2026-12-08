<script setup>
/**
 * Vue обвивка на 3D арената + HTML слой за надписи (щета, тагове, анонсер).
 */
import { ref, watch, onMounted, onBeforeUnmount, markRaw } from 'vue'
import { Arena } from '@/fighter/Arena'

defineOptions({ name: 'FighterArena' })

const props = defineProps({
  playerColors: { type: Object, required: true },
  botColors: { type: Object, required: true },
  arenaId: { type: String, default: 'temple' },
  playerStyle: { type: String, default: 'mixed' },
  botStyle: { type: String, default: 'mixed' },
  playerLook: { type: Object, default: () => ({}) },
  botLook: { type: Object, default: () => ({}) },
})

const host = ref(null)
const arena = ref(null)
const floaters = ref([])
const announce = ref(null)
const flash = ref(null)
let fid = 0
let annTimer = null

function float(side, text, { color = '#fff', size = 1, part = 'top', dy = 0, delay = 0 } = {}) {
  const a = arena.value
  if (!a) return
  setTimeout(() => {
    const p = a.screenPos(side, part)
    const id = ++fid
    floaters.value.push({ id, text, color, size, x: p.x + (Math.random() - 0.5) * 30, y: p.y + dy })
    setTimeout(() => (floaters.value = floaters.value.filter((f) => f.id !== id)), 1400)
  }, delay)
}

function shout(text, { sub = '', color = '#fff', duration = 1300, small = false } = {}) {
  clearTimeout(annTimer)
  announce.value = { text, sub, color, small, key: ++fid }
  annTimer = setTimeout(() => (announce.value = null), duration)
}

onMounted(() => {
  const lite = window.matchMedia('(max-width: 700px)').matches
  const a = markRaw(new Arena(host.value, { lite, arena: props.arenaId }))
  a.setStyles({ player: props.playerStyle, bot: props.botStyle })
  a.setLooks({ player: props.playerLook, bot: props.botLook })
  a.setFighters({ player: props.playerColors, bot: props.botColors })
  a.on('flash', ({ color }) => {
    flash.value = { color, key: ++fid }
    setTimeout(() => (flash.value = null), 350)
  })
  arena.value = a
})
watch(
  () => [props.playerStyle, props.botStyle],
  ([p, b]) => arena.value?.setStyles({ player: p, bot: b }),
)
watch(
  () => [props.playerLook, props.botLook],
  ([p, b]) => arena.value?.setLooks({ player: p, bot: b }),
  { deep: true },
)
watch(
  () => props.arenaId,
  (id) => arena.value?.setArena(id),
)
onBeforeUnmount(() => {
  clearTimeout(annTimer)
  arena.value?.dispose()
})

defineExpose({
  get arena() {
    return arena.value
  },
  float,
  shout,
})
</script>

<template>
  <div class="arena-wrap">
    <div ref="host" class="arena-host" />
    <slot />
    <div class="overlay">
      <transition-group name="float">
        <div
          v-for="f in floaters"
          :key="f.id"
          class="floater font-display"
          :style="{ left: f.x + 'px', top: f.y + 'px', color: f.color, fontSize: 1.1 * f.size + 'rem' }"
        >
          {{ f.text }}
        </div>
      </transition-group>
      <transition name="ann">
        <div v-if="announce" :key="announce.key" class="announce">
          <div class="ann-text font-display" :class="{ small: announce.small }" :style="{ '--c': announce.color }">{{ announce.text }}</div>
          <div v-if="announce.sub" class="ann-sub">{{ announce.sub }}</div>
        </div>
      </transition>
      <div v-if="flash" :key="flash.key" class="flash" :style="{ background: flash.color }" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.arena-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 22px;
  overflow: hidden;
  background: #15123a;
  box-shadow:
    0 24px 60px -24px rgba(0, 0, 0, 0.9),
    0 0 0 1px rgba(255, 255, 255, 0.07);
}
.arena-host {
  position: absolute;
  inset: 0;
}
.overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}
.floater {
  position: absolute;
  transform: translate(-50%, -50%);
  font-weight: 800;
  white-space: nowrap;
  text-shadow:
    0 3px 0 rgba(10, 8, 30, 0.75),
    0 0 18px rgba(0, 0, 0, 0.5);
  animation: rise 1.4s cubic-bezier(0.2, 0.9, 0.3, 1) forwards;
}
@keyframes rise {
  0% {
    opacity: 0;
    transform: translate(-50%, -20%) scale(0.4);
  }
  12% {
    opacity: 1;
    transform: translate(-50%, -60%) scale(1.15);
  }
  25% {
    transform: translate(-50%, -70%) scale(1);
  }
  80% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -190%) scale(0.95);
  }
}
.announce {
  position: absolute;
  left: 50%;
  top: 38%;
  transform: translate(-50%, -50%);
  text-align: center;
}
.ann-text {
  font-weight: 800;
  font-size: clamp(2rem, 6vw, 4.2rem);
  letter-spacing: 0.04em;
  color: #fff;
  text-shadow:
    0 0 24px var(--c),
    0 4px 0 rgba(10, 8, 30, 0.8),
    0 0 60px var(--c);
  white-space: nowrap;
}
.ann-text.small {
  font-size: clamp(1.1rem, 3vw, 2rem);
  letter-spacing: 0.08em;
  opacity: 0.95;
}
.ann-sub {
  margin-top: 6px;
  font-weight: 700;
  font-size: clamp(0.85rem, 1.8vw, 1.1rem);
  color: #fff;
  opacity: 0.9;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.8);
}
.ann-enter-active {
  animation: slam 0.45s cubic-bezier(0.2, 1.5, 0.4, 1);
}
.ann-leave-active {
  transition: opacity 0.3s ease;
}
.ann-leave-to {
  opacity: 0;
}
@keyframes slam {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(2.4);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}
.flash {
  position: absolute;
  inset: 0;
  opacity: 0;
  mix-blend-mode: screen;
  animation: fl 0.35s ease-out;
}
@keyframes fl {
  0% {
    opacity: 0.55;
  }
  100% {
    opacity: 0;
  }
}
</style>

<script setup>
/**
 * Картата "Пътят на бойеца".
 *  - всяка сграда е клуб с един или повече противници
 *  - заключените клубове са в сиво; изминатият път свети
 *  - след победа маркерът на играча "пътува" до новия клуб
 */
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useQuasar } from 'quasar'
import BuildingArt from './BuildingArt.vue'
import BotAvatar from './BotAvatar.vue'
import { LOCATIONS, locationOf, locKey } from '@/engine/locations'
import { BOTS } from '@/engine/bots'
import { useProfileStore } from '@/stores/profile'
import { t } from '@/i18n'
import { sfx } from '@/fighter/sfx'

const props = defineProps({ selected: { type: String, default: null } })
const emit = defineEmits(['select'])

const $q = useQuasar()
const profile = useProfileStore()
const W = 1200
const H = 600
const segRefs = ref([])
const ROAD_DY = 22 // пътят минава пред входа на сградите
const PIN_DX = -52 // маркерът стои вляво от входа

const locIndex = (botIdx) => LOCATIONS.indexOf(locationOf(BOTS[Math.max(0, botIdx)].id))
const frontierLoc = computed(() => locIndex(profile.unlockedIndex))
// старите профили пазеха индекс по стария ред на противниците (преди Лейди Хупс и Акеми Рен)
const LEGACY_ORDER = ['pawnee', 'bishop', 'siamtiger', 'knightmare', 'sensei', 'ironqueen', 'whiteninja', 'blackninja', 'grandmaster', 'phantom']
function seenIndex(v) {
  const id = typeof v === 'number' ? LEGACY_ORDER[v] : v
  const i = BOTS.findIndex((b) => b.id === id)
  return i >= 0 ? Math.min(i, profile.unlockedIndex) : profile.unlockedIndex
}

const states = computed(() =>
  LOCATIONS.map((l) => {
    const open = l.bots.some((id) => profile.isUnlocked(id))
    const beaten = l.bots.every((id) => profile.isBeaten(id))
    const next = open && l.bots.some((id) => profile.isUnlocked(id) && !profile.isBeaten(id))
    return { open, beaten, next }
  }),
)

const pts = LOCATIONS.map((l) => ({ x: l.x, y: l.y + ROAD_DY }))
/** Отсечки на пътя (кубични криви между съседните клубове) */
const segments = pts.slice(0, -1).map((p, i) => {
  const q = pts[i + 1]
  const dx = (q.x - p.x) * 0.55
  return `M${p.x} ${p.y} C${p.x + dx} ${p.y} ${q.x - dx} ${q.y} ${q.x} ${q.y}`
})
const segOpen = (i) => states.value[i + 1]?.open

// ---------------- маркер на играча и пътуване
const pin = ref({ x: pts[0].x + PIN_DX, y: pts[0].y })
const traveling = ref(false)
let raf = 0

function placePin(locIdx) {
  const p = pts[locIdx]
  pin.value = { x: p.x + PIN_DX, y: p.y }
}

const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)

function travel(from, to) {
  return new Promise((resolve) => {
    traveling.value = true
    let seg = from
    let t0 = performance.now()
    const dur = 1100
    const step = (now) => {
      const el = segRefs.value[seg]
      if (!el) return resolve()
      const k = Math.min(1, (now - t0) / dur)
      const len = el.getTotalLength()
      const p = el.getPointAtLength(len * ease(k))
      pin.value = { x: p.x + PIN_DX * (1 - Math.sin(k * Math.PI) * 0.6), y: p.y - Math.sin(k * Math.PI) * 26 }
      if (k >= 1) {
        seg++
        t0 = now
        sfx.land?.(0)
        if (seg >= to) {
          traveling.value = false
          placePin(to)
          return resolve()
        }
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
  })
}

onMounted(async () => {
  const target = frontierLoc.value
  const seenBot = seenIndex(profile.state.mapSeen)
  const from = locIndex(seenBot)
  placePin(from)
  if (target > from) {
    await nextTick()
    await new Promise((r) => setTimeout(r, 600))
    sfx.whoosh(0.6)
    await travel(from, target)
    const loc = LOCATIONS[target]
    const nb = BOTS[profile.unlockedIndex]
    sfx.bell()
    $q.notify({ type: 'positive', icon: 'lock_open', message: t('map.unlockedToast', { name: t('botNames.' + nb.id), place: t('places.' + loc.id + '.name') }) })
    emit('select', loc.id)
  }
  profile.state.mapSeen = BOTS[profile.unlockedIndex].id
})
onBeforeUnmount(() => cancelAnimationFrame(raf))

function pick(i) {
  const loc = LOCATIONS[i]
  // и заключените клубове отварят диалога (със заключени противници)
  sfx.ui()
  emit('select', loc.id)
}

const lk = (l) => locKey(l, profile.isUnlocked)
const pct = (v, total) => (v / total) * 100 + '%'

// декор (детерминиран, за да не "скача" между зарежданията)
function rand(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}
const r = rand(7)
const stars = Array.from({ length: 70 }, () => ({ x: r() * W, y: r() * 230, s: 0.6 + r() * 1.6, o: 0.25 + r() * 0.6 }))
const trees = [
  [40, 380], [70, 395], [190, 470], [215, 455], [360, 360], [385, 375], [350, 545], [540, 545], [565, 530], [520, 380],
  [700, 420], [725, 405], [690, 560], [880, 555], [905, 540], [870, 380], [1010, 420], [1040, 440], [1150, 330], [1180, 360],
  [150, 560], [600, 440], [1080, 540], [1120, 520],
].map(([x, y], i) => ({ x, y, s: 0.75 + ((i * 37) % 10) / 20 }))
</script>

<template>
  <div class="map-scroll">
    <div class="map" :style="{ aspectRatio: `${W} / ${H}` }">
      <svg :viewBox="`0 0 ${W} ${H}`" class="map-svg" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="cf-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#16133c" />
            <stop offset="0.5" stop-color="#241e5c" />
            <stop offset="1" stop-color="#2c2468" />
          </linearGradient>
          <radialGradient id="cf-glow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stop-color="#ffffff" stop-opacity="0.5" />
            <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="cf-road" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#4fe3c1" />
            <stop offset="1" stop-color="#8b7cff" />
          </linearGradient>
          <filter id="cf-gray" color-interpolation-filters="sRGB">
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncR type="linear" slope="0.62" />
              <feFuncG type="linear" slope="0.62" />
              <feFuncB type="linear" slope="0.7" />
            </feComponentTransfer>
          </filter>
          <filter id="cf-soft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>

        <!-- небе и звезди -->
        <rect width="100%" height="100%" fill="url(#cf-sky)" />
        <circle v-for="(s, i) in stars" :key="'s' + i" :cx="s.x" :cy="s.y" :r="s.s" fill="#fff" :opacity="s.o" />

        <!-- планини -->
        <path d="M0 300 L120 210 L210 270 L330 170 L460 260 L560 190 L690 270 L800 180 L930 250 L1040 120 L1120 60 L1200 110 L1200 600 L0 600 Z" fill="#2a2462" />
        <path d="M1098 76 L1120 60 L1142 75 L1131 82 L1120 74 L1108 83 Z" fill="#e9e6ff" opacity="0.28" />
        <path d="M0 360 L150 300 L280 350 L420 290 L560 350 L700 300 L850 360 L980 280 L1080 230 L1200 250 L1200 600 L0 600 Z" fill="#30296e" />
        <!-- земя -->
        <path d="M0 410 Q200 370 400 410 T800 400 T1200 380 L1200 600 L0 600 Z" fill="#352d78" />
        <!-- река -->
        <path d="M-10 560 Q160 520 300 560 T620 585 T900 560 T1210 590" stroke="#4fe3c1" stroke-opacity="0.18" stroke-width="16" fill="none" />
        <path d="M-10 560 Q160 520 300 560 T620 585 T900 560 T1210 590" stroke="#a6fff0" stroke-opacity="0.12" stroke-width="3" fill="none" stroke-dasharray="14 18" />
        <!-- облаци около крепостта -->
        <g opacity="0.16" fill="#fff">
          <ellipse cx="1030" cy="215" rx="70" ry="14" />
          <ellipse cx="1150" cy="240" rx="60" ry="12" />
          <ellipse cx="880" cy="160" rx="55" ry="10" />
        </g>

        <!-- дървета -->
        <g v-for="(tr, i) in trees" :key="'t' + i" :transform="`translate(${tr.x} ${tr.y}) scale(${tr.s})`">
          <path d="M0 -26 L10 0 L-10 0 Z" fill="#2f6b5e" />
          <path d="M0 -36 L8 -14 L-8 -14 Z" fill="#3a8572" />
          <rect x="-1.5" y="0" width="3" height="5" fill="#4a3428" />
        </g>

        <!-- пътят -->
        <path v-for="(d, i) in segments" :key="'rb' + i" :d="d" stroke="#1b173f" stroke-width="16" fill="none" stroke-linecap="round" opacity="0.7" />
        <path
          v-for="(d, i) in segments"
          :key="'r' + i"
          :ref="(el) => (segRefs[i] = el)"
          :d="d"
          :stroke="segOpen(i) ? 'url(#cf-road)' : '#5d5885'"
          :stroke-width="segOpen(i) ? 6 : 4"
          :stroke-dasharray="segOpen(i) ? 'none' : '2 12'"
          stroke-linecap="round"
          fill="none"
          :class="{ lit: segOpen(i) }"
        />

        <!-- сградите -->
        <g
          v-for="(l, i) in LOCATIONS"
          :key="l.id"
          class="loc"
          :class="{ locked: !states[i].open, sel: selected === l.id, next: states[i].next }"
          :transform="`translate(${l.x} ${l.y})`"
          :data-loc="l.id"
          @click="pick(i)"
        >
          <ellipse cx="0" cy="8" rx="84" ry="18" :fill="states[i].open ? l.color : '#2a2556'" :opacity="selected === l.id ? 0.42 : states[i].open ? 0.18 : 0.6" :filter="selected === l.id ? 'url(#cf-soft)' : null" />
          <ellipse cx="0" cy="6" rx="78" ry="14" fill="#3e3584" />
          <g :filter="states[i].open ? null : 'url(#cf-gray)'" :opacity="states[i].open ? 1 : 0.75" class="art">
            <BuildingArt :type="lk(l)" />
          </g>
          <ellipse v-if="states[i].next && !traveling" class="ping" cx="0" cy="6" rx="80" ry="15" fill="none" :stroke="l.color" stroke-width="2" />
          <rect x="-90" y="-140" width="180" height="160" fill="transparent" />
        </g>
      </svg>

      <!-- надписи -->
      <div
        v-for="(l, i) in LOCATIONS"
        :key="'lb' + l.id"
        class="label"
        :class="{ locked: !states[i].open, sel: selected === l.id }"
        :style="{ left: pct(l.x, W), top: pct(l.y + 34, H), '--lc': l.color }"
        @click="pick(i)"
      >
        <q-icon v-if="!states[i].open" name="lock" size="13px" />
        <q-icon v-else-if="states[i].beaten" name="check_circle" size="13px" class="ok" />
        <q-icon v-else name="sports_kabaddi" size="13px" class="nx" />
        <span>{{ $t('places.' + lk(l) + '.name') }}</span>
        <span v-if="states[i].next" class="tag">{{ $t('map.next') }}</span>
      </div>

      <!-- маркер на играча -->
      <div class="pin" :class="{ moving: traveling }" :style="{ left: pct(pin.x, W), top: pct(pin.y, H) }">
        <div class="pin-head">
          <BotAvatar :colors="profile.state.colors" :fstyle="profile.state.style" :look="profile.state.look" :size="38" />
        </div>
        <div class="pin-tip" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.map-scroll {
  overflow-x: auto;
  border-radius: 22px;
  scrollbar-width: thin;
}
.map {
  position: relative;
  min-width: 760px;
  width: 100%;
  border-radius: 22px;
  overflow: hidden;
  box-shadow:
    0 24px 60px -28px rgba(0, 0, 0, 0.9),
    0 0 0 1px rgba(255, 255, 255, 0.07);
}
.map-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
.lit {
  filter: drop-shadow(0 0 6px rgba(79, 227, 193, 0.55));
}
.loc {
  cursor: pointer;
  .art {
    transition: transform 0.25s ease;
    transform-origin: 0 0;
  }
  &:hover .art {
    transform: translateY(-4px) scale(1.04);
  }
}
.ping {
  transform-origin: 0 6px;
  animation: ping 1.8s ease-out infinite;
}
@keyframes ping {
  0% {
    transform: scale(0.9);
    opacity: 0.9;
  }
  100% {
    transform: scale(1.35);
    opacity: 0;
  }
}
.label {
  position: absolute;
  transform: translate(-50%, 0);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 99px;
  font-size: clamp(0.62rem, 1vw, 0.78rem);
  font-weight: 800;
  white-space: nowrap;
  cursor: pointer;
  color: #fff;
  background: rgba(16, 14, 40, 0.78);
  border: 1px solid color-mix(in srgb, var(--lc) 55%, transparent);
  backdrop-filter: blur(4px);
  transition: transform 0.2s;
  &:hover {
    transform: translate(-50%, -2px);
  }
  &.sel {
    background: color-mix(in srgb, var(--lc) 30%, rgba(16, 14, 40, 0.85));
    box-shadow: 0 0 18px -4px var(--lc);
  }
  &.locked {
    color: #9c98b8;
    border-color: rgba(255, 255, 255, 0.12);
  }
  .ok {
    color: #4fe3c1;
  }
  .nx {
    color: var(--lc);
  }
  .tag {
    margin-left: 2px;
    padding: 0 6px;
    border-radius: 99px;
    font-size: 0.6rem;
    color: #10112a;
    background: var(--lc);
  }
}
.pin {
  position: absolute;
  transform: translate(-50%, -100%);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.6));
  z-index: 3;
  &:not(.moving) {
    animation: bob 2.2s ease-in-out infinite;
  }
}
.pin-head {
  padding: 3px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4fe3c1, #8b7cff);
}
.pin-tip {
  width: 0;
  height: 0;
  border-left: 7px solid transparent;
  border-right: 7px solid transparent;
  border-top: 10px solid #8b7cff;
  margin-top: -2px;
}
@keyframes bob {
  0%,
  100% {
    transform: translate(-50%, -100%);
  }
  50% {
    transform: translate(-50%, calc(-100% - 5px));
  }
}
</style>

<script setup>
/** Малка 3D сцена с един боец – за профила и лобито. Може да се върти с мишката/пръста. */
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import * as THREE from 'three'
import { Fighter } from '@/fighter/Fighter'
import TouchLockBtn from './TouchLockBtn.vue'
import { useTouchLock } from '@/utils/touchLock'

// телефон: въртенето с пръст е заключено по подразбиране (за да се превърта страницата)
const touchLock = useTouchLock('view3d')

const props = defineProps({
  colors: { type: Object, required: true },
  moves: { type: Boolean, default: true },
  fstyle: { type: String, default: 'mixed' },
  look: { type: Object, default: () => ({}) },
})
const host = ref(null)
let renderer, scene, camera, fighter, raf, ro, io, timer, last
let onScreen = true
let angle = 0.5
let dragging = false
let lastX = 0
const SHOWCASE = ['jab', 'cross', 'hook', 'uppercut', 'frontKick', 'roundhouse', 'pawnStorm', 'bishopCyclone', 'rookCharge', 'queenStorm', 'taunt']

function init() {
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const dpr = window.devicePixelRatio || 1
  renderer = new THREE.WebGLRenderer({ antialias: !(coarse && dpr >= 2), alpha: true })
  renderer.setPixelRatio(Math.min(dpr, coarse ? 1.5 : 2))
  renderer.shadowMap.enabled = true
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  // canvas-ът трябва да следва размера на контейнера (иначе ResizeObserver зацикля и картината мига)
  Object.assign(renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' })
  host.value.appendChild(renderer.domElement)
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30)
  camera.position.set(0, 1.25, 4.4)
  camera.lookAt(0, 0.92, 0)
  scene.add(new THREE.HemisphereLight('#d4ceff', '#221b4d', 1.4))
  const key = new THREE.DirectionalLight('#fff3e6', 2.2)
  key.position.set(-2, 4, 3)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 4
  scene.add(key)
  const rim = new THREE.PointLight(props.colors.band, 18, 8, 2)
  rim.position.set(1.8, 2.2, -1.6)
  scene.add(rim)
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.2, 0.08, 64),
    new THREE.MeshStandardMaterial({ color: '#3b367a', roughness: 0.5 }),
  )
  disc.position.y = -0.04
  disc.receiveShadow = true
  scene.add(disc)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.02, 8, 80), new THREE.MeshBasicMaterial({ color: '#a99cff' }))
  ring.rotation.x = Math.PI / 2
  scene.add(ring)
  fighter = new Fighter({ colors: props.colors, facing: 1, style: props.fstyle, look: props.look })
  scene.add(fighter.root)
  fighter.rim = rim

  const resize = () => {
    const w = host.value.clientWidth || 1
    const h = host.value.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  ro = new ResizeObserver(resize)
  ro.observe(host.value)
  resize()
  // извън екрана – не рисуваме (телефон: батерия)
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((es) => (onScreen = es.some((e) => e.isIntersecting)))
    io.observe(host.value)
  }
  last = performance.now()
  const loop = (now) => {
    raf = requestAnimationFrame(loop)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (!dragging) angle += dt * 0.25
    fighter.root.rotation.y = angle
    if (!onScreen) return
    fighter.update(dt)
    renderer.render(scene, camera)
  }
  raf = requestAnimationFrame(loop)
  if (props.moves) {
    timer = setInterval(() => {
      if (!fighter.clip) fighter.play(SHOWCASE[Math.floor(Math.random() * SHOWCASE.length)])
    }, 2600)
  }
}

function down(e) {
  if (touchLock.locked.value) return
  dragging = true
  lastX = e.clientX ?? e.touches?.[0]?.clientX ?? 0
}
function move(e) {
  if (!dragging) return
  const x = e.clientX ?? e.touches?.[0]?.clientX ?? 0
  angle += (x - lastX) * 0.012
  lastX = x
}
function up() {
  dragging = false
}

watch(
  () => props.colors,
  (c) => {
    if (!fighter) return
    fighter.setColors(c)
    fighter.rim.color.set(c.band)
  },
  { deep: true },
)

watch(
  () => props.fstyle,
  (s) => fighter?.setStyle(s),
)
watch(
  () => props.look,
  (l) => fighter?.setLook(l),
  { deep: true },
)

defineExpose({
  play: (name) => fighter?.play(name),
})

onMounted(init)
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  clearInterval(timer)
  ro?.disconnect()
  io?.disconnect()
  fighter?.dispose()
  scene?.traverse((o) => {
    o.geometry?.dispose?.()
    o.material?.dispose?.()
  })
  renderer?.dispose()
  renderer?.domElement.remove()
})
</script>

<template>
  <div
    ref="host"
    class="preview"
    :class="{ 'touch-locked': touchLock.locked.value }"
    @pointerdown="down"
    @pointermove="move"
    @pointerup="up"
    @pointerleave="up"
  >
    <TouchLockBtn kind="view3d" floating />
  </div>
</template>

<style scoped>
.preview {
  position: relative;
  overflow: hidden;
  width: 100%;
  height: 100%;
  min-height: 260px;
  cursor: grab;
  touch-action: pan-y;
}
.preview.touch-locked {
  cursor: default;
  touch-action: auto;
}
.preview:active {
  cursor: grabbing;
}
</style>

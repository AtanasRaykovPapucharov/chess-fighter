/**
 * 3D арена: сцена, светлини, камера, ефекти и хореография на размените.
 * Получава "план" от combat.js и го изиграва с двамата бойци.
 */
import * as THREE from 'three'
import { Fighter } from './Fighter.js'
import { sfx } from './sfx.js'
import { buildEnvironment, pickArena } from './environments.js'
import { CLIPS } from './poses.js'
import { pickStyle, STYLES, clipHits } from './styles.js'
import { Trail } from './trails.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

const NEUTRAL = 1.25 // половината разстояние между бойците в покой
const RANGE = { close: 0.62, mid: 0.82, leap: 1.15, far: null, none: null }

// ----------------------------------------------------------------- текстури
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const glowTex = () =>
  canvasTex(128, 128, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    grd.addColorStop(0, 'rgba(255,255,255,1)')
    grd.addColorStop(0.25, 'rgba(255,255,255,0.7)')
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, w, w)
  })
const starTex = () =>
  canvasTex(256, 256, (g, w) => {
    g.translate(w / 2, w / 2)
    const grd = g.createRadialGradient(0, 0, 0, 0, 0, w / 2)
    grd.addColorStop(0, 'rgba(255,255,255,1)')
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.beginPath()
    const spikes = 8
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 ? w * 0.09 : w * 0.5
      const a = (i / (spikes * 2)) * Math.PI * 2
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    g.closePath()
    g.fill()
  })
const ringTex = () =>
  canvasTex(256, 256, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, w * 0.3, w / 2, w / 2, w / 2)
    grd.addColorStop(0, 'rgba(255,255,255,0)')
    grd.addColorStop(0.7, 'rgba(255,255,255,0.9)')
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, w, w)
  })

const streakTex = () =>
  canvasTex(256, 32, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0)
    gr.addColorStop(0, 'rgba(255,255,255,0)')
    gr.addColorStop(0.35, 'rgba(255,255,255,0.9)')
    gr.addColorStop(0.5, 'rgba(255,255,255,1)')
    gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr
    g.beginPath()
    g.moveTo(0, h / 2)
    g.lineTo(w * 0.5, h * 0.18)
    g.lineTo(w, h / 2)
    g.lineTo(w * 0.5, h * 0.82)
    g.closePath()
    g.fill()
  })

/** Колко частици според настройката "Визуални ефекти" */
const FX_MUL = { low: 0.45, medium: 0.8, high: 1 }

const checkerTex = (light, dark) =>
  canvasTex(1024, 1024, (g, w) => {
    const n = 8
    const sz = w / n
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        g.fillStyle = (i + j) % 2 ? dark : light
        g.fillRect(i * sz, j * sz, sz, sz)
        g.strokeStyle = 'rgba(255,255,255,0.06)'
        g.lineWidth = 4
        g.strokeRect(i * sz + 2, j * sz + 2, sz - 4, sz - 4)
      }
    const grd = g.createRadialGradient(w / 2, w / 2, w * 0.1, w / 2, w / 2, w * 0.55)
    grd.addColorStop(0, 'rgba(255,255,255,0.10)')
    grd.addColorStop(1, 'rgba(10,8,30,0.55)')
    g.fillStyle = grd
    g.fillRect(0, 0, w, w)
  })

// ----------------------------------------------------------------- арена
export class Arena {
  constructor(container, { lite = false, arena = 'temple' } = {}) {
    this.container = container
    this.lite = lite
    this.timeScale = 1
    this.hitStop = 0
    this.slowMo = 0
    this.effects = []
    this.ambientOn = true
    this.exchanging = false
    this.shakeAmt = 0
    this.zoom = 0
    this.zoomTarget = 0
    this.focus = new THREE.Vector3(0, 0, 0)
    this.focusOverride = null
    // "сцената на боя" – въртим и местим цялата двойка по ринга (движение в пространството)
    this.stage = new THREE.Group()
    this.stageAngle = 0
    this.stageTarget = { angle: 0, x: 0, z: 0 }
    this.camSwing = 0
    this.camSwingTarget = 0
    this.nextDrift = 3
    this.listeners = {}
    this.kick = 0 // кратко "приближаване" на камерата при тежък удар
    // настройки на боя (профил -> Настройки на боя)
    this.opts = { fx: lite ? 'medium' : 'high', shake: true, slowmo: true, camera: 'dynamic', speed: 1 }

    const dpr = window.devicePixelRatio || 1
    // телефон с плътен екран: без MSAA (при 1.5× картината и така е гладка, а GPU-то пести много)
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: !(lite && dpr >= 2), alpha: false, powerPreference: 'high-performance' }))
    this.maxPR = Math.min(dpr, lite ? 1.5 : 2)
    this.minPR = Math.min(this.maxPR, lite ? 0.85 : 1)
    r.setPixelRatio(this.maxPR)
    // адаптивна резолюция: ако кадрите са бавни, намаляваме плътността на пикселите
    this.perf = { ema: 16, slow: 0 }
    this.onScreen = true
    r.shadowMap.enabled = true
    r.shadowMap.type = THREE.PCFShadowMap
    r.toneMapping = THREE.ACESFilmicToneMapping
    r.toneMappingExposure = 1.05
    container.appendChild(r.domElement)
    r.domElement.style.display = 'block'
    r.domElement.style.width = '100%'
    r.domElement.style.height = '100%'

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 60)
    this.tex = { glow: glowTex(), star: starTex(), ring: ringTex(), streak: streakTex() }
    // светлина от удара – една, постоянна (без прекомпилиране на шейдъри)
    this.hitLight = new THREE.PointLight('#ffffff', 0, 4.5, 2)
    this.hitLight.position.set(0, -50, 0)
    this.scene.add(this.hitLight)
    this.hitLightE = 0

    this.setArena(arena)
    this.scene.add(this.stage)

    this.player = new Fighter({ facing: 1 })
    this.bot = new Fighter({ facing: -1 })
    this.player.root.position.x = -NEUTRAL
    this.bot.root.position.x = NEUTRAL
    this.stage.add(this.player.root, this.bot.root)
    this._addBlobShadow(this.player)
    this._addBlobShadow(this.bot)
    // следи от ръцете и краката
    this.trails = []
    for (const f of [this.player, this.bot]) {
      f.trails = ['lGlove', 'rGlove', 'lFoot', 'rFoot'].map((part) => {
        const tr = new Trail('#ffffff', { length: 14, width: part.includes('Foot') ? 0.085 : 0.07 })
        tr.part = part
        tr.last = new THREE.Vector3()
        tr.has = false
        this.scene.add(tr.mesh)
        this.trails.push(tr)
        return tr
      })
      f.rootLast = new THREE.Vector3()
    }
    this._tmpV = new THREE.Vector3()
    this._tmpR = new THREE.Vector3()

    this.clock = new THREE.Timer()
    this._loop = this._loop.bind(this)
    this.running = true
    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(container)
    // арената е извън екрана (превъртяно надолу) – симулацията върви, но не рисуваме
    if ('IntersectionObserver' in window) {
      this.io = new IntersectionObserver((es) => (this.onScreen = es.some((e) => e.isIntersecting)), { threshold: 0 })
      this.io.observe(container)
    }
    this.resize()
    this.raf = requestAnimationFrame(this._loop)
  }

  /** Настройки: { fx: low|medium|high, shake, slowmo, camera: dynamic|cinematic|classic, speed } */
  setOptions(o = {}) {
    Object.assign(this.opts, o)
    if (this.lite && this.opts.fx === 'high') this.opts.fx = 'medium'
    this._setupBloom(this.opts.fx === 'high')
    if (this.opts.camera === 'classic') {
      this.stageTarget.angle = 0
      this.stageTarget.z = 0
      this.camSwingTarget = 0
    }
    for (const tr of this.trails || []) tr.mesh.visible = false
  }

  /** Мек bloom – светят само най-ярките неща (искри, аури, неон) */
  _setupBloom(on) {
    if (!on) {
      this.composer?.dispose?.()
      this.bloom?.dispose?.()
      this.composer = null
      this.bloom = null
      return
    }
    if (this.composer) return
    try {
      const r = this.renderer
      const c = new EffectComposer(r)
      c.setPixelRatio(r.getPixelRatio())
      c.addPass(new RenderPass(this.scene, this.camera))
      const size = r.getSize(new THREE.Vector2())
      this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.32, 0.4, 0.9)
      c.addPass(this.bloom)
      c.addPass(new OutputPass())
      c.setSize(size.x, size.y)
      this.composer = c
    } catch (e) {
      console.warn('bloom disabled', e)
      this.composer = null
    }
  }

  get fxMul() {
    return FX_MUL[this.opts.fx] ?? 1
  }

  /** Забавен каданс (ако е разрешен в настройките) */
  slow(sec) {
    if (this.opts.slowmo) this.slowMo = Math.max(this.slowMo, sec)
  }

  /** Камерата "ритва" напред при тежък удар */
  punch(a = 0.15) {
    const m = this.opts.camera === 'cinematic' ? 1.3 : this.opts.camera === 'classic' ? 0.35 : 1
    this.kick = Math.min(0.6, this.kick + a * m)
  }

  on(ev, fn) {
    ;(this.listeners[ev] ||= []).push(fn)
  }
  emit(ev, data) {
    ;(this.listeners[ev] || []).forEach((f) => f(data))
  }

  /** Смяна на арената (небе, светлини, декор, частици) */
  setArena(id) {
    const arenaId = pickArena(id)
    if (this.env) {
      this.scene.remove(this.env.group)
      this.env.group.traverse((o) => {
        o.geometry?.dispose?.()
        const m = o.material
        for (const x of Array.isArray(m) ? m : m ? [m] : []) {
          for (const k of ['map', 'emissiveMap']) x[k]?.dispose?.()
          x.dispose()
        }
      })
    }
    const env = buildEnvironment(arenaId, this.tex)
    this.env = env
    if (this.lite) {
      // по-малка карта на сенките на телефон
      env.group.traverse((o) => {
        if (o.isDirectionalLight && o.castShadow) o.shadow.mapSize.set(1024, 1024)
      })
    }
    this.arenaId = arenaId
    this.scene.add(env.group)
    this.scene.background = env.background
    this.scene.fog = env.fog
    this.rimL = env.rims.L
    this.rimR = env.rims.R
    this.floorMat = env.floorMat
    if (env.tintable) this.setFloorColors(...(this._floorColors || env.defaultFloor))
    if (this._fighterColors) this.setFighters(this._fighterColors)
    return arenaId
  }

  /** Измества световна точка по оста на боя (локалното X на сцената) */
  _along(p, dx) {
    const l = this.stage.worldToLocal(p)
    l.x += dx
    return this.stage.localToWorld(l)
  }

  /** Стаге-локална точка -> световни координати */
  _w(x, y = 0, z = 0) {
    return this.stage.localToWorld(new THREE.Vector3(x, y, z))
  }

  /** Оцветява пода на ринга като избраната тема на дъската */
  setFloorColors(light, dark) {
    this._floorColors = [light, dark]
    if (!this.floorMat) return
    const old = this.floorMat.map
    // по-тъмни версии на цветовете, за да остане атмосферата
    const tone = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString()
    this.floorMat.map = checkerTex(tone(light, 0.62), tone(dark, 0.55))
    this.floorMat.needsUpdate = true
    old?.dispose()
  }

  _addBlobShadow(f) {
    const blob = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.1),
      new THREE.MeshBasicMaterial({ map: this.tex.glow, color: '#000000', transparent: true, opacity: 0.35, depthWrite: false }),
    )
    blob.rotation.x = -Math.PI / 2
    blob.position.y = 0.01
    this.stage.add(blob)
    f.blob = blob
  }

  setLooks({ player, bot }) {
    if (!this.player) return
    if (player) this.player.setLook(player)
    if (bot) this.bot.setLook(bot)
  }

  setStyles({ player, bot }) {
    this._styles = { player, bot }
    if (!this.player) return
    if (player) this.player.setStyle(player)
    if (bot) this.bot.setStyle(bot)
  }

  setFighters({ player, bot }) {
    this._fighterColors = { player: player || this._fighterColors?.player, bot: bot || this._fighterColors?.bot }
    if (!this.player) return
    if (player) {
      this.player.setColors(player)
      this.rimL.color.set(player.band || player.primary)
    }
    if (bot) {
      this.bot.setColors(bot)
      this.rimR.color.set(bot.band || bot.primary)
    }
    for (const f of [this.player, this.bot]) {
      const c = new THREE.Color(f.accentHex).lerp(new THREE.Color('#ffffff'), 0.35)
      f.trails?.forEach((tr) => tr.setColor(c))
    }
  }

  resetPositions() {
    this.player.reset()
    this.bot.reset()
    this.player.root.position.x = -NEUTRAL
    this.bot.root.position.x = NEUTRAL
    this.zoomTarget = 0
    this.focusOverride = null
    this.ambientOn = true
    this.stageTarget = { angle: 0, x: 0, z: 0 }
    this.camSwingTarget = 0
  }

  /** Нова позиция/ъгъл на двойката по ринга */
  drift(angle = null, { move = true } = {}) {
    if (this.opts.camera === 'classic') {
      // странична камера: само леко местене наляво-надясно
      if (move) this.stageTarget.x = (Math.random() - 0.5) * 0.8
      return
    }
    const a = angle ?? THREE.MathUtils.clamp(this.stageTarget.angle + (Math.random() - 0.5) * 0.9, -0.65, 0.65)
    this.stageTarget.angle = a
    if (move) {
      const r = Math.random() * 1.1
      const th = Math.random() * Math.PI * 2
      this.stageTarget.x = Math.cos(th) * r
      this.stageTarget.z = Math.sin(th) * r * 0.6
    }
  }

  /** Кинематографичен замах на камерата (за специални удари) */
  cinematic(amount = 0.35, dur = 1.2) {
    if (this.opts.camera === 'classic') return
    if (this.opts.camera === 'cinematic') amount *= 1.5
    this.camSwingTarget = amount * (Math.random() < 0.5 ? -1 : 1)
    clearTimeout(this._cineT)
    this._cineT = setTimeout(() => (this.camSwingTarget = 0), dur * 1000)
  }

  // ----------------------------------------------------------------- loop
  resize() {
    const w = this.container.clientWidth || 1
    const h = this.container.clientHeight || 1
    this.renderer.setSize(w, h, false)
    this.composer?.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  _loop() {
    if (!this.running) return
    this.raf = requestAnimationFrame(this._loop)
    this.clock.update()
    let dt = Math.min(0.05, this.clock.getDelta())
    const real = dt
    if (this.hitStop > 0) {
      this.hitStop -= real
      dt = 0
    }
    if (this.slowMo > 0) {
      this.slowMo -= real
      dt *= 0.3
    }
    dt *= this.timeScale * (this.opts.speed || 1)
    this.player.update(dt)
    this.bot.update(dt)
    // плавно движение на двойката по ринга
    const k = Math.min(1, real * 0.9)
    this.stageAngle += (this.stageTarget.angle - this.stageAngle) * k
    this.stage.rotation.y = this.stageAngle
    this.stage.position.x += (this.stageTarget.x - this.stage.position.x) * k
    this.stage.position.z += (this.stageTarget.z - this.stage.position.z) * k
    if (this.ambientOn && !this.exchanging) {
      this.nextDrift -= real
      if (this.nextDrift <= 0) {
        this.nextDrift = 3 + Math.random() * 4
        this.drift()
      }
    }
    for (const f of [this.player, this.bot]) {
      f.blob.position.x = f.root.position.x + f.body.position.z * f.facing
      const lift = Math.max(0, f.body.position.y)
      f.blob.material.opacity = 0.35 / (1 + lift * 3)
    }
    // ефектите могат да добавят нови ефекти по време на update -> строим нов списък
    const list = this.effects
    this.effects = []
    for (const e of list) if (e.update(dt, real) !== false) this.effects.push(e)
    this._ambient(dt)
    this._updateCamera(real)
    this._updateTrails(real)
    // светлината от удара угасва бързо
    if (this.hitLightE > 0) {
      this.hitLightE = Math.max(0, this.hitLightE - real * 5.5)
      this.hitLight.intensity = this.hitLightE * this.hitLightE * this.hitLightPeak
    }
    this.env?.update?.(real, performance.now() / 1000)
    if (!this.onScreen) return
    if (this.composer) this.composer.render(real)
    else this.renderer.render(this.scene, this.camera)
    this._adapt(real)
  }

  /** Бавни кадри (>30 ms средно ~2 s) -> по-ниска резолюция; само надолу, без "пулсиране" */
  _adapt(real) {
    const P = this.perf
    if (real <= 0 || real > 0.25) return
    P.ema += (real * 1000 - P.ema) * 0.05
    const pr = this.renderer.getPixelRatio()
    if (P.ema > 30 && pr > this.minPR + 0.01) {
      if (++P.slow > 120) {
        P.slow = 0
        P.ema = 20
        const next = Math.max(this.minPR, Math.round((pr - 0.25) * 100) / 100)
        this.renderer.setPixelRatio(next)
        this.composer?.setPixelRatio?.(next)
        this.resize()
      }
    } else P.slow = Math.max(0, P.slow - 1)
  }

  _updateTrails(real) {
    const on = this.opts.fx !== 'low'
    for (const f of [this.player, this.bot]) {
      if (!f.trails) continue
      const root = f.body.getWorldPosition(this._tmpR)
      const rootVel = real > 0 ? this._tmpV.subVectors(root, f.rootLast).length() / real : 0
      f.rootLast.copy(root)
      for (const tr of f.trails) {
        if (!on) {
          tr.mesh.visible = false
          continue
        }
        const p = f.point(tr.part, this._tmpV)
        if (!tr.has) {
          tr.last.copy(p)
          tr.has = true
        }
        // скорост на крайника спрямо тялото (м/с)
        const v = real > 0 ? Math.max(0, p.distanceTo(tr.last) / real - rootVel * 0.85) : 0
        tr.last.copy(p)
        if (real === 0 || this.hitStop > 0) {
          tr.build(this.camera.position, 1)
          continue
        }
        const alpha = THREE.MathUtils.clamp((v - 3.2) / 5, 0, 1) * 0.85
        tr.push(p, alpha)
        tr.build(this.camera.position, 1)
      }
    }
  }

  _updateCamera(dt) {
    // фокус: средата между бойците (в световни координати)
    const mid = this.focusOverride != null ? this._w(this.focusOverride, 0, 0) : this._w((this.player.root.position.x + this.bot.root.position.x) / 2)
    this.focus.lerp(mid, Math.min(1, dt * 3))
    this.zoom += (this.zoomTarget - this.zoom) * Math.min(1, dt * 2.5)
    this.camSwing += (this.camSwingTarget - this.camSwing) * Math.min(1, dt * 2)
    const aspect = this.camera.aspect
    // по-тесен екран -> камерата отстъпва назад
    this.kick = Math.max(0, this.kick - dt * 1.6)
    const cam = this.opts.camera
    const kick = this.kick * this.kick
    const dist = 5.0 + Math.max(0, 1.7 - aspect) * 3.4 - this.zoom * 2.2 - kick * 1.4 - (cam === 'cinematic' ? 0.3 : 0)
    const y = 1.3 - this.zoom * 0.3 + Math.abs(this.camSwing) * 0.4 - (cam === 'cinematic' ? 0.12 : 0)
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 2.8)
    const sh = this.shakeAmt * this.shakeAmt
    const t = performance.now() / 1000
    // камерата следва въртенето на двойката частично -> виждаме и дълбочина
    const az = cam === 'classic' ? this.stageAngle + this.camSwing : this.stageAngle * 0.72 + this.camSwing + Math.sin(t * 0.21) * (cam === 'cinematic' ? 0.11 : 0.05)
    this.camera.position.set(
      this.focus.x + Math.sin(az) * dist + (Math.random() - 0.5) * sh * 0.4,
      y + (Math.random() - 0.5) * sh * 0.3,
      this.focus.z + Math.cos(az) * dist,
    )
    this.camera.lookAt(this.focus.x, 0.98 - this.zoom * 0.2, this.focus.z)
  }

  shake(a = 0.5) {
    if (!this.opts.shake) return
    this.shakeAmt = Math.min(1.2, this.shakeAmt + a)
  }

  /** Кратка светлина в точката на удара – осветява бойците */
  flashLight(pos, color = '#ffffff', power = 1) {
    if (this.opts.fx === 'low') return
    this.hitLight.position.copy(pos).lerp(this.camera.position, 0.08)
    this.hitLight.color.set(color)
    this.hitLightPeak = 0.6 + power * 1.4
    this.hitLightE = 1
    this.hitLight.intensity = this.hitLightPeak
  }

  /** "Ударни линии" – кратки ярки щрихи, разлитащи се от точката на удара */
  streaks(pos, color = '#ffffff', power = 1) {
    if (this.opts.fx === 'low') return
    const n = Math.round((4 + power * 4) * this.fxMul)
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0)
    const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1)
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.6
      const s = this._sprite(this.tex.streak, i % 2 ? color : '#ffffff', 1)
      s.material.rotation = ang
      const dir = right.clone().multiplyScalar(Math.cos(ang)).addScaledVector(up, Math.sin(ang))
      const len = 0.35 + Math.random() * 0.35 * (0.6 + power)
      s.position.copy(pos).addScaledVector(dir, 0.12)
      let t = 0
      const life = 0.16 + Math.random() * 0.08
      this.effects.push({
        update: (dt, real) => {
          t += real
          const k = t / life
          s.position.addScaledVector(dir, real * (3.2 + power * 2))
          s.scale.set(len * (1 - k * 0.5), 0.05 * (1 - k), 1)
          s.material.opacity = 1 - k
          if (k >= 1) return this._kill(s), false
        },
      })
    }
  }

  /** Мек пръстен по пода (приземяване, нокдаун) */
  groundRing(x, color = '#d6d2ff', size = 1) {
    if (this.opts.fx === 'low') return
    const geo = new THREE.RingGeometry(0.3, 0.38, 48)
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    const ring = new THREE.Mesh(geo, m)
    ring.rotation.x = -Math.PI / 2
    ring.position.copy(this._w(x, 0.025, 0))
    this.scene.add(ring)
    let t = 0
    this.effects.push({
      update: (dt, real) => {
        t += real
        const k = t / 0.5
        ring.scale.setScalar(1 + k * 4 * size)
        m.opacity = (1 - k) * 0.6
        if (k >= 1) return this._kill(ring), false
      },
    })
  }

  // ----------------------------------------------------------------- ефекти
  _sprite(tex, color, size, additive = true) {
    const m = new THREE.SpriteMaterial({
      map: tex,
      color,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    })
    const s = new THREE.Sprite(m)
    s.scale.setScalar(size)
    this.scene.add(s)
    return s
  }

  _kill(obj) {
    this.scene.remove(obj)
    obj.material?.dispose?.()
    obj.geometry?.dispose?.()
  }

  spark(pos, color = '#ffffff', power = 1) {
    // звезда
    const star = this._sprite(this.tex.star, color, 0.2)
    star.position.copy(pos)
    star.material.rotation = Math.random() * Math.PI
    let t = 0
    const life = 0.28 + power * 0.08
    this.effects.push({
      update: (dt, real) => {
        t += real
        const k = t / life
        star.scale.setScalar(0.25 + k * (0.9 + power * 0.7))
        star.material.opacity = 1 - k
        if (k >= 1) return this._kill(star), false
      },
    })
    // вълна
    const ring = this._sprite(this.tex.ring, color, 0.1)
    ring.position.copy(pos)
    let tr = 0
    this.effects.push({
      update: (dt, real) => {
        tr += real
        const k = tr / 0.4
        ring.scale.setScalar(0.1 + k * (1.4 + power))
        ring.material.opacity = (1 - k) * 0.9
        if (k >= 1) return this._kill(ring), false
      },
    })
    // частици
    const n = Math.round((8 + power * 10) * this.fxMul)
    for (let i = 0; i < n; i++) {
      const p = this._sprite(this.tex.glow, i % 3 ? color : '#ffffff', 0.06 + Math.random() * 0.06)
      p.position.copy(pos)
      const v = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.6, (Math.random() - 0.5) * 2)
        .normalize()
        .multiplyScalar(1.5 + Math.random() * 2.5 * power)
      let tp = 0
      const lp = 0.35 + Math.random() * 0.35
      this.effects.push({
        update: (dt, real) => {
          tp += real
          v.y -= 6 * real
          p.position.addScaledVector(v, real)
          p.material.opacity = 1 - tp / lp
          if (tp >= lp) return this._kill(p), false
        },
      })
    }
  }

  smoke(pos, power = 1) {
    for (let i = 0; i < 16 * power * this.fxMul; i++) {
      const p = this._sprite(this.tex.glow, i % 2 ? '#c9c4dc' : '#8e88a8', 0.4, false)
      p.position.set(pos.x + (Math.random() - 0.5) * 0.5, pos.y + (Math.random() - 0.5) * 1.2, pos.z + (Math.random() - 0.5) * 0.5)
      const v = new THREE.Vector3((Math.random() - 0.5) * 1.6, Math.random() * 1.2, (Math.random() - 0.5) * 1.6)
      let t = 0
      const life = 0.6 + Math.random() * 0.4
      this.effects.push({
        update: (dt, real) => {
          t += real
          p.position.addScaledVector(v, real)
          p.scale.setScalar(0.4 + t * 1.6)
          p.material.opacity = 0.75 * (1 - t / life)
          if (t >= life) return this._kill(p), false
        },
      })
    }
  }

  shuriken(from, to) {
    return new Promise((resolve) => {
      const star = this._sprite(this.tex.star, '#e8ecff', 0.32, false)
      const trail = this._sprite(this.tex.glow, '#9fb4ff', 0.45)
      let t = 0
      const dur = 0.3
      this.effects.push({
        update: (dt, real) => {
          t += real
          const k = Math.min(1, t / dur)
          const p = from.clone().lerp(to, k)
          star.position.copy(p)
          trail.position.copy(p)
          star.material.rotation += real * 30
          if (k >= 1) {
            this._kill(star)
            this._kill(trail)
            resolve()
            return false
          }
        },
      })
    })
  }

  dust(x, amount = 1) {
    const c = this._w(x, 0.08, 0)
    const n = Math.round(14 * amount * this.fxMul)
    for (let i = 0; i < n; i++) {
      const p = this._sprite(this.tex.glow, '#9d92d8', 0.3, false)
      p.material.opacity = 0.5
      p.position.set(c.x + (Math.random() - 0.5) * 0.8, 0.08, c.z + (Math.random() - 0.5) * 0.6)
      const v = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 0.6, (Math.random() - 0.5) * 1)
      let t = 0
      this.effects.push({
        update: (dt, real) => {
          t += real
          p.position.addScaledVector(v, real)
          p.scale.setScalar(0.3 + t * 1.4)
          p.material.opacity = 0.45 * (1 - t / 0.8)
          if (t >= 0.8) return this._kill(p), false
        },
      })
    }
  }

  aura(f, color, duration = 1.2) {
    // "rainbow": цветът се върти по спектъра
    const rainbow = color === 'rainbow'
    if (rainbow) color = '#ff6b8b'
    const group = new THREE.Group()
    this.scene.add(group)
    const glow = this._sprite(this.tex.glow, color, 2.4)
    this.scene.remove(glow)
    group.add(glow)
    let t = 0
    let acc = 0
    this.effects.push({
      update: (dt, real) => {
        t += real
        acc += real
        const p = f.point('hips')
        group.position.copy(p)
        const k = t / duration
        glow.scale.set(1.6 + Math.sin(t * 20) * 0.1, 2.6 + Math.sin(t * 17) * 0.15, 1)
        glow.material.opacity = Math.min(1, t * 6) * (1 - k) * 0.55
        if (rainbow) glow.material.color.setHSL((t * 0.6) % 1, 0.85, 0.6)
        if (acc > 0.03 && k < 0.85) {
          acc = 0
          const s = this._sprite(this.tex.glow, rainbow ? `hsl(${Math.floor(Math.random() * 360)}, 90%, 65%)` : color, 0.12)
          s.position.set(p.x + (Math.random() - 0.5) * 0.7, p.y - 0.8 + Math.random() * 0.3, p.z + (Math.random() - 0.5) * 0.6)
          let ts = 0
          this.effects.push({
            update: (d2, r2) => {
              ts += r2
              s.position.y += r2 * 1.8
              s.material.opacity = 1 - ts / 0.7
              if (ts >= 0.7) return this._kill(s), false
            },
          })
        }
        if (k >= 1) {
          this._kill(glow)
          this.scene.remove(group)
          return false
        }
      },
    })
  }

  shield(f, color = '#7fe7ff') {
    const geo = new THREE.CircleGeometry(0.55, 6)
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    const hex = new THREE.Mesh(geo, m)
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true }))
    hex.add(edge)
    this.scene.add(hex)
    let t = 0
    this.effects.push({
      update: (dt, real) => {
        t += real
        const p = this.stage.worldToLocal(f.point('chest'))
        p.x += f.facing * 0.42
        hex.position.copy(this.stage.localToWorld(p))
        hex.rotation.set(Math.sin(t * 3) * 0.1, Math.PI / 2 + this.stageAngle, 0)
        const k = t / 0.9
        const o = Math.min(1, t * 8) * (1 - k)
        m.opacity = o * 0.35
        edge.material.opacity = o
        hex.scale.setScalar(0.85 + Math.min(1, t * 6) * 0.25)
        if (k >= 1) {
          edge.geometry.dispose()
          edge.material.dispose()
          return this._kill(hex), false
        }
      },
    })
  }

  projectile(from, to, color) {
    return new Promise((resolve) => {
      const core = this._sprite(this.tex.glow, '#ffffff', 0.35)
      const halo = this._sprite(this.tex.glow, color, 0.9)
      const start = from.clone()
      let t = 0
      let acc = 0
      const dur = 0.42
      this.effects.push({
        update: (dt, real) => {
          t += real
          acc += real
          const k = Math.min(1, t / dur)
          const p = start.clone().lerp(to, k)
          p.y += Math.sin(k * Math.PI) * 0.08
          core.position.copy(p)
          halo.position.copy(p)
          halo.scale.setScalar(0.8 + Math.sin(t * 40) * 0.1)
          if (acc > 0.015) {
            acc = 0
            const s = this._sprite(this.tex.glow, color, 0.4)
            s.position.copy(p)
            let ts = 0
            this.effects.push({
              update: (d2, r2) => {
                ts += r2
                s.scale.setScalar(0.4 * (1 - ts / 0.3))
                s.material.opacity = 1 - ts / 0.3
                if (ts >= 0.3) return this._kill(s), false
              },
            })
          }
          if (k >= 1) {
            this._kill(core)
            this._kill(halo)
            resolve()
            return false
          }
        },
      })
    })
  }

  wait(sec) {
    return new Promise((r) => {
      let t = 0
      this.effects.push({
        update: (dt) => {
          t += dt
          if (t >= sec) return r(), false
        },
      })
    })
  }

  /** Екранна позиция (CSS px спрямо canvas) на част от боец – за HTML надписите */
  screenPos(side, part = 'top') {
    const f = side === 'player' ? this.player : this.bot
    const v = f.point(part).project(this.camera)
    const el = this.renderer.domElement
    return { x: (v.x * 0.5 + 0.5) * el.clientWidth, y: (-v.y * 0.5 + 0.5) * el.clientHeight }
  }

  // ----------------------------------------------------------------- "жив" бой между ходовете
  _home(f) {
    return f === this.player ? -NEUTRAL : NEUTRAL
  }
  _pan(f) {
    return Math.max(-1, Math.min(1, f.root.position.x / 2.6))
  }

  _ambient(dt) {
    if (!this.ambientOn || this.exchanging || dt === 0) return
    for (const f of [this.player, this.bot]) {
      if (f.holding || f.busy || f.sparring) continue
      f.nextAmbient = (f.nextAmbient ?? 0.8 + Math.random()) - dt
      if (f.nextAmbient > 0) continue
      f.nextAmbient = 0.6 + Math.random() * 1.4
      const other = f === this.player ? this.bot : this.player
      const home = this._home(f)
      const r = Math.random()
      if (r < 0.3) {
        const off = (Math.random() - 0.35) * 0.4
        f.play('shuffle')
        f.moveTo(home + f.facing * off, 0.35)
      } else if (r < 0.42) f.play('weave')
      else if (r < 0.54) {
        const pool = STYLES[f.style]?.ambient || ['shadowJab']
        const name = pool[Math.floor(Math.random() * pool.length)]
        f.play(name, { onEvent: (ev) => (ev === 'vanish' ? this.smoke(f.point('hips'), 0.6) : sfx.whoosh(0.25, this._pan(f))) })
        if (name === 'backflip') f.moveTo(home - f.facing * 0.25, 0.5)
      }
      else if (r < 0.62 && !other.busy && !other.holding && !other.sparring) {
        // обикаляне един около друг
        this.drift(THREE.MathUtils.clamp(this.stageTarget.angle + (Math.random() < 0.5 ? -0.4 : 0.4), -0.65, 0.65), { move: Math.random() < 0.5 })
        f.play('sidestep')
        other.play('shuffle')
      } else if (r < 0.88 && !other.busy && !other.holding && !other.sparring) this._spar(f, other)
      else f.play(Math.random() < 0.5 ? 'shuffle' : 'dash')
    }
  }

  async _spar(A, D) {
    A.sparring = D.sparring = true
    try {
      const dir = A.facing
      sfx.whoosh(0.35, this._pan(A))
      A.play('dash')
      await A.moveTo(D.root.position.x - dir * 1.3, 0.18, 'out')
      if (this.exchanging) return
      const clip = ['sparJab', 'sparJab', 'sparCross', 'sparKick'][Math.floor(Math.random() * 4)]
      const parry = Math.random() < 0.6
      await A.play(clip, {
        onEvent: (ev) => {
          if ((ev !== 'spar' && ev !== 'impact') || this.exchanging) return
          if (parry) {
            D.play('parry')
            sfx.spar(this._pan(D))
            const p = this._along(D.point('chest'), -dir * 0.25)
            this.spark(p, '#d8dcff', 0.12)
          } else {
            D.play('duck')
            sfx.whoosh(0.3, this._pan(D))
          }
        },
      })
      if (this.exchanging) return
      await A.moveTo(this._home(A) + (Math.random() - 0.5) * 0.15, 0.32)
    } finally {
      A.sparring = D.sparring = false
      A.nextAmbient = 0.5 + Math.random()
      D.nextAmbient = 0.4 + Math.random()
    }
  }

  quake(x) {
    const geo = new THREE.RingGeometry(0.2, 0.32, 48)
    const m = new THREE.MeshBasicMaterial({ color: '#ffe8a8', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    const ring = new THREE.Mesh(geo, m)
    ring.rotation.x = -Math.PI / 2
    ring.position.copy(this._w(x, 0.02, 0))
    this.scene.add(ring)
    let t = 0
    this.effects.push({
      update: (dt, real) => {
        t += real
        const k = t / 0.6
        ring.scale.setScalar(1 + k * 9)
        m.opacity = 1 - k
        if (k >= 1) return this._kill(ring), false
      },
    })
    this.dust(x)
    this.shake(0.8)
  }

  // ----------------------------------------------------------------- хореография
  /**
   * Изиграва един план от combat.js.
   * hooks.onImpact({ index, last, plan }) – вика се при всеки удар (за HUD/HP)
   */
  async exchange(plan, side, hooks = {}) {
    this.exchanging = true
    try {
      await this._exchange(plan, side, hooks)
    } finally {
      this.exchanging = false
      this.player.nextAmbient = 0.5 + Math.random() * 0.6
      this.bot.nextAmbient = 0.7 + Math.random() * 0.6
    }
  }

  async _exchange(plan, side, hooks) {
    const A = side === 'player' ? this.player : this.bot
    const D = side === 'player' ? this.bot : this.player
    const dir = A.facing
    const color = A.accentHex
    const homeA = this._home(A)
    const homeD = this._home(D)
    const onImpact = hooks.onImpact || (() => {})
    let hits = Math.max(1, plan.hits || 1)
    const flights = []
    const special = ['pawnStorm', 'knightLeap', 'bishopCyclone', 'rookCharge', 'queenStorm', 'kingSlam', 'finisher', 'energyBlast'].includes(plan.action)

    // прекъсваме "фитнеса" и връщаме бойците по местата им
    const settle = []
    for (const f of [A, D]) {
      if (f.holding) continue
      if (Math.abs(f.root.position.x - this._home(f)) > 0.05) settle.push(f.moveTo(this._home(f), 0.14))
      if (f.clip && !['hitLight', 'hitHeavy', 'knockdown', 'block', 'dodge'].includes(f.clip.name)) f.play('idle')
    }
    await Promise.all(settle)

    const reactTo = (index, last) => {
      const p = this._along(D.point('chest'), -dir * 0.15)
      let reaction = last ? plan.reaction : 'hitLight'
      if (plan.reaction === 'block') reaction = 'block'
      const pan = this._pan(D)
      if (reaction === 'block') {
        sfx.block(pan)
        this.spark(p, '#9fe8ff', 0.4)
        this.flashLight(p, '#9fe8ff', 0.35)
        this.shield(D, '#9fe8ff')
        D.play('block')
        D.moveTo(D.root.position.x + dir * 0.08, 0.12, 'out')
      } else if (reaction === 'dodge') {
        D.play('dodge')
        sfx.whoosh(0.5, pan)
      } else if (reaction !== 'none') {
        const heavy = reaction === 'hitHeavy' || reaction === 'knockdown' || reaction === 'ko'
        sfx.hit(plan.isSuper || reaction === 'ko' ? 'super' : heavy ? 'heavy' : 'light', pan)
        const hitColor = plan.isSuper ? '#ffe066' : plan.crit ? '#ffd36e' : color
        this.spark(p, hitColor, heavy ? 1.3 : last ? 0.7 : 0.45)
        this.flashLight(p, hitColor, heavy ? 1 : 0.45)
        if (heavy || plan.crit || plan.isSuper) this.streaks(p, hitColor, heavy ? 1 : 0.6)
        D.hitFlash(heavy ? 1.4 : 1)
        this.hitStop = heavy ? 0.12 : last ? 0.06 : 0.035
        this.shake(heavy ? 0.65 : 0.22)
        this.punch(heavy ? 0.28 : last ? 0.1 : 0.05)
        if (last && reaction !== 'ko' && (plan.quality === 'brilliant' || plan.isSuper)) {
          this.slow(0.55)
          if (this.opts.fx !== 'low') this.emit('speedlines', { color: hitColor })
        }
        if (reaction === 'ko') {
          this.slow(1.2)
          if (this.opts.fx !== 'low') this.emit('speedlines', { color: '#ff6b81' })
          this.zoomTarget = 0.4
          this.ambientOn = false
          sfx.ko()
          sfx.crowd(1.4)
          D.play('ko', { onEvent: (ev) => ev === 'land' && (sfx.land(pan), this.dust(D.root.position.x - dir * 0.7), this.groundRing(D.root.position.x - dir * 0.7, '#ffb3c0', 1.3), this.shake(0.7)) })
          D.moveTo(D.root.position.x + dir * 0.6, 0.7, 'out')
        } else if (reaction === 'knockdown') {
          sfx.crowd(0.7)
          D.play('knockdown', { onEvent: (ev) => ev === 'land' && (sfx.land(pan), this.dust(D.root.position.x - dir * 0.7), this.groundRing(D.root.position.x - dir * 0.7), this.shake(0.5)) })
          D.moveTo(D.root.position.x + dir * 0.4, 0.45, 'out')
        } else {
          D.play(reaction === 'hitHeavy' ? 'hitHeavy' : 'hitLight')
          D.moveTo(D.root.position.x + dir * (heavy ? 0.3 : last ? 0.1 : 0.04), 0.16, 'out')
        }
      }
      onImpact({ index, last, plan })
    }

    const approach = async (range) => {
      const gap = RANGE[range]
      if (!gap) return
      const targetX = D.root.position.x - dir * gap * 2
      if (dir * (targetX - A.root.position.x) > 0.05) {
        sfx.whoosh(0.6, this._pan(A))
        A.play('dash')
        if (this.opts.fx === 'high') this.dust(A.root.position.x, 0.35)
        await A.moveTo(targetX, 0.18, 'out')
      }
    }
    const goHome = async (flip = false) => {
      const backD = D.holding ? null : D.moveTo(homeD, 0.45)
      if (flip && !A.holding) {
        sfx.jump()
        await Promise.all([A.play('backflip', { onEvent: (ev) => ev === 'land' && sfx.land(this._pan(A)) }), A.moveTo(homeA, 0.55), backD])
      } else await Promise.all([A.moveTo(homeA, 0.32), backD])
    }
    // общи събития от клиповете на атакуващия
    const common = (ev) => {
      if (ev === 'jump') sfx.jump()
      if (ev === 'land') {
        sfx.land(this._pan(A))
        this.dust(A.root.position.x)
        this.groundRing(A.root.position.x, color, 0.7)
      }
      if (ev === 'quake') {
        sfx.quake()
        this.quake(A.root.position.x + dir * 0.6)
      }
      if (ev === 'aura') this.aura(A, color, 0.9)
      if (ev === 'vanish') {
        sfx.whoosh(0.8, this._pan(A))
        this.smoke(A.point('hips'))
      }
    }
    const done = () => onImpact({ index: 0, last: true, plan })

    switch (plan.action) {
      // ---------------- футуърк (тихи ходове)
      case 'advance':
      case 'march': {
        sfx.move()
        await Promise.all([A.play(plan.action === 'march' ? 'march' : 'advance', { onEvent: common }), A.moveTo(homeA + dir * 0.3, 0.42)])
        await A.moveTo(homeA, 0.3)
        return done()
      }
      case 'stepBack': {
        await Promise.all([A.play('stepBack'), A.moveTo(homeA - dir * 0.25, 0.25)])
        await A.moveTo(homeA, 0.3)
        return done()
      }
      case 'hop': {
        this.drift()
        sfx.jump()
        await A.play('hop', { onEvent: (ev) => ev === 'land' && sfx.land(this._pan(A)) })
        return done()
      }
      case 'sidestep': {
        this.drift(THREE.MathUtils.clamp(this.stageTarget.angle + (Math.random() < 0.5 ? -0.45 : 0.45), -0.65, 0.65), { move: false })
        sfx.whoosh(0.4, this._pan(A))
        await Promise.all([A.play('sidestep', { onEvent: common }), A.moveTo(homeA + dir * 0.2, 0.3)])
        await A.moveTo(homeA, 0.25)
        return done()
      }
      case 'dashIn': {
        sfx.whoosh(0.7, this._pan(A))
        await Promise.all([A.play('dashIn', { onEvent: common }), A.moveTo(homeA + dir * 0.6, 0.16, 'out')])
        await A.moveTo(homeA, 0.35)
        return done()
      }
      case 'powerStance': {
        sfx.power()
        await A.play('powerStance', { onEvent: common })
        return done()
      }
      case 'kingStep': {
        sfx.move()
        await Promise.all([A.play('kingStep'), A.moveTo(homeA + dir * 0.15, 0.35)])
        await A.moveTo(homeA, 0.3)
        return done()
      }
      case 'taunt': {
        await A.play('taunt')
        return done()
      }
      case 'guard':
      case 'fortress': {
        sfx.jump()
        const back = A.moveTo(homeA - dir * 0.12, 0.45)
        await A.play('fortress', {
          onEvent: (ev) => {
            common(ev)
            if (ev === 'shield') {
              sfx.shield()
              this.shield(A, '#7fe7ff')
              this.aura(A, '#7fe7ff', 0.9)
            }
          },
        })
        await back
        await A.moveTo(homeA, 0.3)
        return done()
      }
      case 'stumble': {
        await A.play('stumble', {
          onEvent: () => {
            sfx.whoosh(0.4)
            this.dust(A.root.position.x + dir * 0.3)
          },
        })
        return done()
      }
      case 'whiff': {
        await approach('mid')
        await A.play('whiff', {
          onEvent: (ev) => {
            if (ev === 'impact') {
              sfx.whoosh(0.8, this._pan(A))
              reactTo(0, true)
            }
          },
        })
        await goHome()
        return
      }
      case 'energyBlast': {
        sfx.power()
        this.emit('flash', { color: '#ffe066' })
        await A.play('powerUp', { onEvent: (ev) => ev === 'aura' && this.aura(A, '#ffe066', 1.3) })
        let flight = null
        await A.play('blast', {
          onEvent: (ev) => {
            if (ev === 'charge') this.aura(A, color, 0.8)
            if (ev === 'release') {
              sfx.blast()
              flight = this.projectile(A.point('hands'), D.point('chest'), color).then(() => reactTo(0, true))
            }
          },
        })
        await flight
        await this.wait(0.3)
        await goHome()
        return
      }
      default: {
        // удари и специални движения
        if (plan.isSuper || plan.action === 'finisher') {
          sfx.power()
          this.aura(A, plan.action === 'finisher' ? '#ffe066' : color, 1.0)
          this.emit('flash', { color: '#ffe066' })
          await this.wait(0.3)
        } else if (special) this.aura(A, color, 0.6)
        if (special || plan.isSuper) this.cinematic(plan.action === 'finisher' ? 0.5 : 0.32, plan.action === 'finisher' ? 2.4 : 1.4)
        // стилът на бойеца решава конкретното движение (бокс, муай тай, нинджа...)
        // неизвестен стил: школата за този удар (същата като в името на удара)
        A.mask = plan.styleAs || pickStyle(A.style)
        const clipName = A.clipFor(plan.action)
        const def = CLIPS[clipName] || CLIPS[plan.action]
        hits = clipHits(clipName)
        await approach(def?.range || plan.range)
        await A.play(clipName, {
          speed: plan.action === 'finisher' ? 0.9 : 1,
          onEvent: (ev, i) => {
            if (ev === 'vanish') {
              // нинджа: изчезва в дим и се появява до противника
              sfx.whoosh(1, this._pan(A))
              this.smoke(A.point('hips'))
              A.move?.resolve?.()
              A.move = null
              A.root.position.x = D.root.position.x - dir * 1.3
              this.smoke(A.point('hips'))
              return
            }
            common(ev)
            if (ev === 'jump' && def?.leap) A.moveTo(D.root.position.x - dir * 1.95, 0.45, 'inout')
            if (ev === 'jump' && plan.action === 'finisher') A.moveTo(D.root.position.x - dir * 1.75, 0.4, 'inout')
            if (ev === 'charge') {
              sfx.whoosh(1, this._pan(A))
              A.moveTo(D.root.position.x - dir * (def?.chargeGap || 1.0), 0.13, 'in')
            }
            if (ev === 'impact') {
              sfx.whoosh(0.5, this._pan(A))
              reactTo(i, i >= hits - 1)
            }
            if (ev === 'throw') {
              sfx.whoosh(0.6, this._pan(A))
              flights.push(this.shuriken(A.point('rGlove'), D.point('chest')).then(() => reactTo(i, i >= hits - 1)))
            }
          },
        })
        await Promise.all(flights)
        if (plan.reaction === 'ko') {
          await this.wait(0.6)
          return
        }
        if (plan.reaction === 'knockdown') await this.wait(0.6)
        // след тежка размяна двойката сменя мястото си по ринга
        if (special || plan.reaction === 'knockdown' || plan.reaction === 'hitHeavy') this.drift()
        await goHome(special && Math.random() < 0.55)
      }
    }
  }

  async intro() {
    this.resetPositions()
    sfx.bell()
    sfx.crowd(1)
    this.ambientOn = false
    await Promise.all([this.player.play('taunt'), this.bot.play('powerStance')])
    this.ambientOn = true
  }

  /** Край на битката: winner = 'player' | 'bot' | 'draw' */
  async finale(winner, { resign = false, pose = 'victory', aura = '#ffe066' } = {}) {
    this.ambientOn = false
    await Promise.all([!this.player.holding && this.player.moveTo(-NEUTRAL, 0.3), !this.bot.holding && this.bot.moveTo(NEUTRAL, 0.3)])
    if (winner === 'draw') {
      await Promise.all([this.player.play('bow'), this.bot.play('bow')])
      return
    }
    const W = winner === 'player' ? this.player : this.bot
    const L = winner === 'player' ? this.bot : this.player
    if (resign && !L.holding) {
      await L.play('resign')
      sfx.land()
    }
    this.camSwingTarget = 0
    this.focusOverride = W.root.position.x * 0.55
    this.zoomTarget = 0.05
    // поза и аура: на играча – избраните в Профил, на противника – стандартните
    const mine = W === this.player
    this.aura(W, mine ? aura : '#ffe066', 1.8)
    await W.play(mine && CLIPS[pose] ? pose : 'victory')
  }

  dispose() {
    this.running = false
    this.trails?.forEach((tr) => tr.dispose())
    this._setupBloom(false)
    cancelAnimationFrame(this.raf)
    this.ro.disconnect()
    this.io?.disconnect()
    this.player.dispose()
    this.bot.dispose()
    this.scene.traverse((o) => {
      o.geometry?.dispose?.()
      const m = o.material
      if (Array.isArray(m)) m.forEach((x) => x.dispose())
      else m?.dispose?.()
    })
    Object.values(this.tex).forEach((t) => t.dispose())
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}

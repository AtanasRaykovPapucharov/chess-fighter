/**
 * 3D арена: сцена, светлини, камера, ефекти и хореография на размените.
 * Получава "план" от combat.js и го изиграва с двамата бойци.
 */
import * as THREE from 'three'
import { Fighter } from './Fighter.js'
import { sfx } from './sfx.js'

const NEUTRAL = 1.25 // половината разстояние между бойците в покой
const RANGE = { close: 0.62, mid: 0.82, far: null, none: null }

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

// ----------------------------------------------------------------- арена
export class Arena {
  constructor(container, { lite = false } = {}) {
    this.container = container
    this.lite = lite
    this.timeScale = 1
    this.hitStop = 0
    this.slowMo = 0
    this.effects = []
    this.shakeAmt = 0
    this.zoom = 0
    this.zoomTarget = 0
    this.focusX = 0
    this.focusOverride = null
    this.listeners = {}

    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }))
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2))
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
    this.tex = { glow: glowTex(), star: starTex(), ring: ringTex() }

    this._buildWorld()

    this.player = new Fighter({ facing: 1 })
    this.bot = new Fighter({ facing: -1 })
    this.player.root.position.x = -NEUTRAL
    this.bot.root.position.x = NEUTRAL
    this.scene.add(this.player.root, this.bot.root)
    this._addBlobShadow(this.player)
    this._addBlobShadow(this.bot)

    this.clock = new THREE.Timer()
    this._loop = this._loop.bind(this)
    this.running = true
    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(container)
    this.resize()
    this.raf = requestAnimationFrame(this._loop)
  }

  on(ev, fn) {
    ;(this.listeners[ev] ||= []).push(fn)
  }
  emit(ev, data) {
    ;(this.listeners[ev] || []).forEach((f) => f(data))
  }

  _buildWorld() {
    const s = this.scene
    // фон – мек градиент
    s.background = canvasTex(16, 512, (g, w, h) => {
      const grd = g.createLinearGradient(0, 0, 0, h)
      grd.addColorStop(0, '#0d0e24')
      grd.addColorStop(0.45, '#221a4d')
      grd.addColorStop(0.72, '#3a2a6b')
      grd.addColorStop(1, '#1a1638')
      g.fillStyle = grd
      g.fillRect(0, 0, w, h)
    })
    s.fog = new THREE.Fog('#2a2060', 8, 26)

    // светлини
    s.add(new THREE.HemisphereLight('#c9c2ff', '#1c1640', 1.25))
    const key = new THREE.DirectionalLight('#fff4ea', 2.4)
    key.position.set(-2.5, 6, 5)
    key.castShadow = true
    key.shadow.mapSize.set(this.lite ? 1024 : 2048, this.lite ? 1024 : 2048)
    key.shadow.camera.left = -4
    key.shadow.camera.right = 4
    key.shadow.camera.top = 4
    key.shadow.camera.bottom = -2
    key.shadow.camera.near = 1
    key.shadow.camera.far = 16
    key.shadow.radius = 4
    key.shadow.bias = -0.0008
    s.add(key)
    this.rimL = new THREE.PointLight('#4fe3c1', 22, 9, 2)
    this.rimL.position.set(-3, 2.6, -1.8)
    this.rimR = new THREE.PointLight('#ff6b8b', 22, 9, 2)
    this.rimR.position.set(3, 2.6, -1.8)
    s.add(this.rimL, this.rimR)
    const fill = new THREE.PointLight('#8b7cff', 10, 10, 2)
    fill.position.set(0, 1.5, 4)
    s.add(fill)

    // ринг – кръгла платформа с шахматна повърхност
    const checker = canvasTex(1024, 1024, (g, w) => {
      const n = 8
      const sz = w / n
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          g.fillStyle = (i + j) % 2 ? '#3d3a7a' : '#5b55a6'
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
    const ringR = 4.6
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(ringR, ringR + 0.15, 0.22, 72),
      [
        new THREE.MeshStandardMaterial({ color: '#2a2560', roughness: 0.7 }),
        new THREE.MeshStandardMaterial({ map: checker, roughness: 0.42, metalness: 0.05 }),
        new THREE.MeshStandardMaterial({ color: '#1b1842' }),
      ],
    )
    platform.position.y = -0.11
    platform.receiveShadow = true
    s.add(platform)
    const glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(ringR + 0.02, 0.035, 10, 120),
      new THREE.MeshBasicMaterial({ color: '#a99cff' }),
    )
    glowRing.rotation.x = Math.PI / 2
    glowRing.position.y = 0.005
    s.add(glowRing)
    this.glowRing = glowRing
    const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: '#17133a', roughness: 1 }))
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.22
    ground.receiveShadow = true
    s.add(ground)

    // гигантски шахматни фигури на фона
    const pieceMat = new THREE.MeshStandardMaterial({ color: '#3a3478', roughness: 0.6, emissive: '#1d1846', emissiveIntensity: 0.5 })
    const lathe = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40)
    const profiles = {
      pawn: [[0, 0], [0.62, 0], [0.62, 0.12], [0.5, 0.2], [0.3, 0.32], [0.22, 0.75], [0.34, 0.82], [0.2, 0.9], [0.28, 1.05], [0.3, 1.2], [0.22, 1.36], [0, 1.42]],
      rook: [[0, 0], [0.66, 0], [0.66, 0.14], [0.5, 0.24], [0.36, 0.4], [0.34, 1.1], [0.48, 1.2], [0.48, 1.5], [0, 1.5]],
      king: [[0, 0], [0.7, 0], [0.7, 0.14], [0.52, 0.26], [0.32, 0.45], [0.24, 1.3], [0.42, 1.38], [0.3, 1.5], [0.4, 1.75], [0.12, 1.9], [0, 1.9]],
      queen: [[0, 0], [0.68, 0], [0.68, 0.14], [0.5, 0.26], [0.3, 0.45], [0.22, 1.25], [0.4, 1.32], [0.28, 1.42], [0.44, 1.75], [0.18, 1.82], [0.12, 1.95], [0, 2]],
    }
    const props = [
      ['rook', -8.5, -11, 2.6],
      ['pawn', -4.6, -12.5, 2.3],
      ['king', 0.6, -15, 3.6],
      ['queen', 5.4, -12.8, 2.9],
      ['pawn', 9.4, -11, 2.3],
      ['rook', 13, -15, 3.0],
      ['pawn', -13, -15, 2.8],
    ]
    this.props = []
    for (const [type, x, z, sc] of props) {
      const m = new THREE.Mesh(lathe(profiles[type]), pieceMat)
      m.position.set(x, -0.2, z)
      m.scale.setScalar(sc)
      if (type === 'king') {
        const cross = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), pieceMat)
        cross.position.y = 2.05
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.08), pieceMat)
        bar.position.y = 2.1
        m.add(cross, bar)
      }
      s.add(m)
      this.props.push(m)
    }

    // плаващи светлинки (боке)
    const n = this.lite ? 60 : 140
    const pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 22
      pos[i * 3 + 1] = Math.random() * 7
      pos[i * 3 + 2] = -2 - Math.random() * 10
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    this.motes = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.12,
        map: this.tex.glow,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: '#b8adff',
        opacity: 0.7,
      }),
    )
    s.add(this.motes)
  }

  _addBlobShadow(f) {
    const blob = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.1),
      new THREE.MeshBasicMaterial({ map: this.tex.glow, color: '#000000', transparent: true, opacity: 0.35, depthWrite: false }),
    )
    blob.rotation.x = -Math.PI / 2
    blob.position.y = 0.01
    this.scene.add(blob)
    f.blob = blob
  }

  setFighters({ player, bot }) {
    if (player) {
      this.player.setColors(player)
      this.rimL.color.set(player.band || player.primary)
    }
    if (bot) {
      this.bot.setColors(bot)
      this.rimR.color.set(bot.band || bot.primary)
    }
  }

  resetPositions() {
    this.player.reset()
    this.bot.reset()
    this.player.root.position.x = -NEUTRAL
    this.bot.root.position.x = NEUTRAL
    this.zoomTarget = 0
    this.focusOverride = null
  }

  // ----------------------------------------------------------------- loop
  resize() {
    const w = this.container.clientWidth || 1
    const h = this.container.clientHeight || 1
    this.renderer.setSize(w, h, false)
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
    dt *= this.timeScale
    this.player.update(dt)
    this.bot.update(dt)
    for (const f of [this.player, this.bot]) {
      f.blob.position.x = f.root.position.x + f.body.position.z * f.facing
      const lift = Math.max(0, f.body.position.y)
      f.blob.material.opacity = 0.35 / (1 + lift * 3)
    }
    // ефектите могат да добавят нови ефекти по време на update -> строим нов списък
    const list = this.effects
    this.effects = []
    for (const e of list) if (e.update(dt, real) !== false) this.effects.push(e)
    this._updateCamera(real)
    const t = performance.now() / 1000
    this.motes.position.y = Math.sin(t * 0.2) * 0.3
    this.motes.rotation.y = Math.sin(t * 0.05) * 0.1
    this.glowRing.material.color.setHSL(0.7 + Math.sin(t * 0.5) * 0.05, 0.9, 0.72)
    this.renderer.render(this.scene, this.camera)
  }

  _updateCamera(dt) {
    const mid = this.focusOverride ?? (this.player.root.position.x + this.bot.root.position.x) / 2
    this.focusX += (mid - this.focusX) * Math.min(1, dt * 3)
    this.zoom += (this.zoomTarget - this.zoom) * Math.min(1, dt * 2.5)
    const aspect = this.camera.aspect
    // по-тесен екран -> камерата отстъпва назад
    const baseZ = 5.0 + Math.max(0, 1.7 - aspect) * 3.4
    const z = baseZ - this.zoom * 2.2
    const y = 1.3 - this.zoom * 0.3
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 2.8)
    const sh = this.shakeAmt * this.shakeAmt
    const t = performance.now() / 1000
    this.camera.position.set(
      this.focusX + Math.sin(t * 0.3) * 0.08 + (Math.random() - 0.5) * sh * 0.4,
      y + (Math.random() - 0.5) * sh * 0.3,
      z,
    )
    this.camera.lookAt(this.focusX, 0.98 - this.zoom * 0.2, 0)
  }

  shake(a = 0.5) {
    this.shakeAmt = Math.min(1.2, this.shakeAmt + a)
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
    const n = Math.round(8 + power * 10)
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

  dust(x) {
    for (let i = 0; i < 14; i++) {
      const p = this._sprite(this.tex.glow, '#9d92d8', 0.3, false)
      p.material.opacity = 0.5
      p.position.set(x + (Math.random() - 0.5) * 0.8, 0.08, (Math.random() - 0.5) * 0.6)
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
        if (acc > 0.03 && k < 0.85) {
          acc = 0
          const s = this._sprite(this.tex.glow, color, 0.12)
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
    hex.rotation.y = Math.PI / 2
    this.scene.add(hex)
    let t = 0
    this.effects.push({
      update: (dt, real) => {
        t += real
        const p = f.point('chest')
        hex.position.set(p.x + f.facing * 0.42, p.y, p.z)
        hex.rotation.x = Math.sin(t * 3) * 0.1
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

  // ----------------------------------------------------------------- хореография
  /**
   * Изиграва един план от combat.js.
   * hooks.onImpact({ index, last, plan }) – вика се при всеки удар (за HUD/HP)
   */
  async exchange(plan, side, hooks = {}) {
    const A = side === 'player' ? this.player : this.bot
    const D = side === 'player' ? this.bot : this.player
    const dir = A.facing
    const color = '#' + A.mats.band.color.getHexString()
    const defColor = '#' + D.mats.band.color.getHexString()
    const homeA = -NEUTRAL * dir
    const homeD = NEUTRAL * dir
    const onImpact = hooks.onImpact || (() => {})

    const reactTo = (index, last) => {
      const p = D.point('chest')
      p.x -= dir * 0.15
      let reaction = last ? plan.reaction : 'hitLight'
      if (plan.reaction === 'block') reaction = 'block'
      if (reaction === 'block') {
        sfx.block()
        this.spark(p, '#9fe8ff', 0.4)
        this.shield(D, '#9fe8ff')
        D.play('block')
        D.moveTo(D.root.position.x + dir * 0.08, 0.12, 'out')
      } else if (reaction === 'dodge') {
        D.play('dodge')
      } else if (reaction !== 'none') {
        const heavy = reaction === 'hitHeavy' || reaction === 'knockdown' || reaction === 'ko'
        sfx.hit(heavy)
        this.spark(p, plan.isSuper ? '#ffe066' : color, heavy ? 1.3 : 0.6)
        D.hitFlash(heavy ? 1.4 : 1)
        this.hitStop = heavy ? 0.11 : 0.05
        this.shake(heavy ? 0.6 : 0.25)
        if (reaction === 'ko') {
          this.slowMo = 1.1
          this.zoomTarget = 0.4
          sfx.ko()
          D.play('ko', { onEvent: (ev) => ev === 'land' && (this.dust(D.root.position.x - dir * 0.7), this.shake(0.7)) })
          D.moveTo(D.root.position.x + dir * 0.5, 0.6, 'out')
        } else if (reaction === 'knockdown') {
          D.play('knockdown', { onEvent: (ev) => ev === 'land' && (sfx.land(), this.dust(D.root.position.x - dir * 0.7), this.shake(0.5)) })
          D.moveTo(D.root.position.x + dir * 0.35, 0.45, 'out')
        } else {
          D.play(reaction === 'hitHeavy' ? 'hitHeavy' : 'hitLight')
          D.moveTo(D.root.position.x + dir * (heavy ? 0.28 : 0.1), 0.18, 'out')
        }
      }
      onImpact({ index, last, plan })
    }

    const approach = async (range) => {
      const gap = RANGE[range]
      if (!gap) return
      const targetX = D.root.position.x - dir * gap * 2
      if (dir * (targetX - A.root.position.x) > 0.05) {
        sfx.whoosh()
        A.play('dash')
        await A.moveTo(targetX, 0.22, 'out')
      }
    }
    const goHome = async () => {
      await Promise.all([A.moveTo(homeA, 0.35), D.root.position.x !== homeD ? D.moveTo(homeD, 0.45) : null])
    }

    switch (plan.action) {
      case 'advance': {
        sfx.move()
        await Promise.all([A.play('advance'), A.moveTo(homeA + dir * 0.18, 0.3)])
        await A.moveTo(homeA, 0.35)
        onImpact({ index: 0, last: true, plan })
        return
      }
      case 'stepBack': {
        sfx.move()
        await Promise.all([A.play('stepBack'), A.moveTo(homeA - dir * 0.2, 0.25)])
        await A.moveTo(homeA, 0.3)
        onImpact({ index: 0, last: true, plan })
        return
      }
      case 'taunt': {
        await A.play('taunt')
        onImpact({ index: 0, last: true, plan })
        return
      }
      case 'guard': {
        await A.play('guardUp', {
          onEvent: (ev) => {
            if (ev === 'shield') {
              sfx.shield()
              this.shield(A, '#7fe7ff')
              this.aura(A, '#7fe7ff', 0.9)
            }
          },
        })
        onImpact({ index: 0, last: true, plan })
        return
      }
      case 'stumble': {
        await A.play('stumble', {
          onEvent: () => {
            sfx.whoosh()
            this.dust(A.root.position.x + dir * 0.3)
          },
        })
        onImpact({ index: 0, last: true, plan })
        return
      }
      case 'whiff': {
        await approach('mid')
        await A.play('whiff', {
          onEvent: (ev) => {
            if (ev === 'impact') {
              sfx.whoosh()
              reactTo(0, true)
            }
          },
        })
        await goHome()
        return
      }
      case 'energyBlast': {
        sfx.power()
        await A.play('powerUp', { onEvent: (ev) => ev === 'aura' && this.aura(A, '#ffe066', 1.3) })
        let flight = null
        await A.play('blast', {
          onEvent: (ev) => {
            if (ev === 'charge') this.aura(A, color, 0.8)
            if (ev === 'release') {
              sfx.blast()
              const from = A.point('hands')
              const to = D.point('chest')
              flight = this.projectile(from, to, color).then(() => reactTo(0, true))
            }
          },
        })
        await flight
        await this.wait(0.35)
        await goHome()
        return
      }
      default: {
        // всички удари
        if (plan.isSuper || plan.action === 'finisher') {
          sfx.power()
          this.aura(A, plan.action === 'finisher' ? '#ffe066' : color, 1.0)
          this.emit('flash', { color: '#ffe066' })
          await this.wait(0.35)
        }
        await approach(plan.range)
        const hits = Math.max(1, plan.hits || 1)
        await A.play(plan.action, {
          speed: plan.action === 'finisher' ? 0.85 : 1,
          onEvent: (ev, i) => {
            if (ev === 'impact') {
              sfx.whoosh()
              reactTo(i, i >= hits - 1)
            }
          },
        })
        if (plan.reaction === 'ko') {
          await this.wait(0.6)
          return
        }
        if (plan.reaction === 'knockdown') await this.wait(0.7)
        await goHome()
      }
    }
  }

  async intro() {
    this.resetPositions()
    sfx.bell()
    await Promise.all([this.player.play('taunt'), this.bot.play('taunt')])
  }

  /** Край на битката: winner = 'player' | 'bot' | 'draw' */
  async finale(winner, { resign = false } = {}) {
    if (winner === 'draw') {
      await Promise.all([this.player.moveTo(-NEUTRAL, 0.3), this.bot.moveTo(NEUTRAL, 0.3)])
      await Promise.all([this.player.play('bow'), this.bot.play('bow')])
      return
    }
    const W = winner === 'player' ? this.player : this.bot
    const L = winner === 'player' ? this.bot : this.player
    if (resign) {
      await L.play('resign')
      sfx.land()
    }
    this.focusOverride = W.root.position.x * 0.55
    this.zoomTarget = 0.05
    this.aura(W, '#ffe066', 1.6)
    await W.play('victory')
  }

  dispose() {
    this.running = false
    cancelAnimationFrame(this.raf)
    this.ro.disconnect()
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

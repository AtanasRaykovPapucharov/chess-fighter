/**
 * Процедурен 3D хуманоиден боец (Three.js) – "мек винилов" стил.
 * Скелет от вложени групи + собствена система за анимация по ключови пози (poses.js).
 */
import * as THREE from 'three'
import { CHANNELS, GUARD, CLIPS } from './poses.js'

const EASE = {
  linear: (t) => t,
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) * (1 - t),
  inout: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  smooth: (t) => t * t * (3 - 2 * t),
}

const TAU = Math.PI * 2
const WRAP = ['fx', 'fy']

export const DEFAULT_COLORS = { primary: '#4fe3c1', secondary: '#eafff8', skin: '#f0c7a3', band: '#8b7cff' }

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.0, ...opts })
}

export class Fighter {
  constructor({ colors = DEFAULT_COLORS, facing = 1 } = {}) {
    this.root = new THREE.Group()
    this.body = new THREE.Group()
    this.root.add(this.body)
    this.facing = facing
    // и двамата бойци гледат един към друг; десният е огледален, за да е "лицето" към камерата
    this.root.rotation.y = Math.PI / 2
    if (facing < 0) this.root.scale.x = -1
    if (facing < 0) this.root.rotation.y = -Math.PI / 2

    this.mats = {
      skin: mat(colors.skin, { roughness: 0.6 }),
      primary: mat(colors.primary, { roughness: 0.5 }),
      primaryDark: mat(new THREE.Color(colors.primary).multiplyScalar(0.72), { roughness: 0.55 }),
      secondary: mat(colors.secondary, { roughness: 0.45 }),
      band: mat(colors.band, { roughness: 0.35, emissive: new THREE.Color(colors.band), emissiveIntensity: 0.12 }),
      dark: mat('#1b1733', { roughness: 0.3 }),
      hair: mat(colors.hair || '#2b2040', { roughness: 0.7 }),
      white: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    }
    this._build()

    this.baseZ = 0
    this.cur = { ...GUARD }
    this.clip = null
    this.time = Math.random() * 10
    this.move = null
    this.flash = 0
    this.idleWeight = 1
    this.holding = false
    this.apply()
  }

  // ------------------------------------------------------------------ rig
  _build() {
    const M = this.mats
    const part = (geo, m, parent, pos = [0, 0, 0], scale) => {
      const mesh = new THREE.Mesh(geo, m)
      mesh.position.set(...pos)
      if (scale) mesh.scale.set(...scale)
      mesh.castShadow = true
      mesh.receiveShadow = true
      parent.add(mesh)
      return mesh
    }
    const cap = (r, h) => new THREE.CapsuleGeometry(r, h, 6, 14)
    const sph = (r) => new THREE.SphereGeometry(r, 22, 16)

    const J = (this.joints = {})
    // "spinner" – въртене около таза (салта, пируети), без да мести стъпалата при падане
    const spinner = (J.spinner = new THREE.Group())
    spinner.position.y = 0.95
    spinner.rotation.order = 'YXZ'
    this.body.add(spinner)
    const hipsBase = (J.hipsBase = new THREE.Group())
    spinner.add(hipsBase)

    const hips = (J.hips = new THREE.Group())
    hipsBase.add(hips)
    part(cap(0.17, 0.06), M.primaryDark, hips, [0, 0.0, 0], [1.15, 1, 0.85])
    const belt = part(new THREE.TorusGeometry(0.185, 0.032, 10, 28), M.band, hips, [0, 0.09, 0], [1.1, 0.85, 1])
    belt.rotation.x = Math.PI / 2
    part(new THREE.BoxGeometry(0.07, 0.16, 0.03), M.band, hips, [0.08, 0.0, 0.17]).rotation.z = 0.25

    const spine = (J.spine = new THREE.Group())
    spine.position.y = 0.08
    hips.add(spine)
    part(cap(0.2, 0.24), M.primary, spine, [0, 0.29, 0], [1.18, 1, 0.82])
    // ревери на кимоното
    part(new THREE.BoxGeometry(0.05, 0.3, 0.02), M.secondary, spine, [0.05, 0.33, 0.16]).rotation.z = -0.45
    part(new THREE.BoxGeometry(0.05, 0.3, 0.02), M.secondary, spine, [-0.05, 0.33, 0.16]).rotation.z = 0.45

    const neck = (J.neck = new THREE.Group())
    neck.position.y = 0.55
    spine.add(neck)
    part(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 12), M.skin, neck, [0, 0.03, 0])
    const head = (J.head = new THREE.Group())
    head.position.y = 0.17
    neck.add(head)
    part(sph(0.165), M.skin, head, [0, 0, 0], [1, 1.08, 1.02])
    // очи
    for (const s of [1, -1]) {
      part(new THREE.CapsuleGeometry(0.018, 0.03, 4, 8), M.dark, head, [0.06 * s, 0.02, 0.152])
      const hl = new THREE.Mesh(sph(0.007), M.white)
      hl.position.set(0.06 * s + 0.006, 0.034, 0.168)
      head.add(hl)
    }
    // лента на главата + опашки
    const band = part(new THREE.TorusGeometry(0.168, 0.026, 10, 32), M.band, head, [0, 0.07, 0], [1, 1, 1.02])
    band.rotation.x = Math.PI / 2 - 0.12
    J.tails = []
    for (const s of [1, -1]) {
      const tail = new THREE.Group()
      tail.position.set(0.04 * s, 0.07, -0.16)
      head.add(tail)
      part(new THREE.BoxGeometry(0.035, 0.012, 0.2), M.band, tail, [0, 0, -0.1])
      J.tails.push(tail)
    }
    // кичур коса
    const hair = part(new THREE.SphereGeometry(0.17, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2.6), M.hair, head, [0, 0.045, -0.02], [1.05, 1.05, 1.07])
    hair.rotation.x = -0.25
    for (let i = 0; i < 5; i++) {
      const spike = part(new THREE.ConeGeometry(0.045, 0.12, 8), M.hair, head, [(i - 2) * 0.055, 0.2 - Math.abs(i - 2) * 0.02, -0.04])
      spike.rotation.set(-0.7, 0, (i - 2) * -0.3)
    }

    // ръце
    const arm = (side) => {
      const s = side === 'l' ? 1 : -1
      const sh = new THREE.Group()
      sh.position.set(0.27 * s, 0.47, 0)
      sh.rotation.order = 'XZY'
      spine.add(sh)
      part(sph(0.095), M.primary, sh, [0, -0.01, 0])
      part(cap(0.068, 0.15), M.skin, sh, [0, -0.15, 0])
      const el = new THREE.Group()
      el.position.y = -0.29
      sh.add(el)
      part(sph(0.066), M.skin, el, [0, 0, 0])
      part(cap(0.06, 0.13), M.skin, el, [0, -0.11, 0])
      part(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 14), M.secondary, el, [0, -0.2, 0])
      const glove = part(sph(0.105), M.band, el, [0, -0.29, 0.01], [1, 1.12, 1.15])
      J[side + 'Sh'] = sh
      J[side + 'El'] = el
      J[side + 'Glove'] = glove
    }
    arm('l')
    arm('r')

    // крака
    const leg = (side) => {
      const s = side === 'l' ? 1 : -1
      const hp = new THREE.Group()
      hp.position.set(0.11 * s, -0.04, 0)
      hp.rotation.order = 'XZY'
      hipsBase.add(hp)
      part(cap(0.092, 0.22), M.primaryDark, hp, [0, -0.21, 0])
      const kn = new THREE.Group()
      kn.position.y = -0.43
      hp.add(kn)
      part(sph(0.088), M.primaryDark, kn, [0, 0, 0])
      part(cap(0.078, 0.22), M.primaryDark, kn, [0, -0.19, 0])
      const ft = new THREE.Group()
      ft.position.y = -0.42
      kn.add(ft)
      const shoe = part(new THREE.CapsuleGeometry(0.06, 0.14, 4, 10), M.secondary, ft, [0, -0.02, 0.05])
      shoe.rotation.x = Math.PI / 2
      shoe.scale.set(1.15, 1, 0.8)
      J[side + 'Hip'] = hp
      J[side + 'Knee'] = kn
      J[side + 'Foot'] = ft
      J[side + 'Shoe'] = shoe
    }
    leg('l')
    leg('r')
  }

  setColors(colors) {
    const M = this.mats
    M.skin.color.set(colors.skin)
    M.primary.color.set(colors.primary)
    M.primaryDark.color.set(colors.primary).multiplyScalar(0.72)
    M.secondary.color.set(colors.secondary)
    M.band.color.set(colors.band)
    M.band.emissive.set(colors.band)
    if (colors.hair) M.hair.color.set(colors.hair)
  }

  // ------------------------------------------------------------------ animation
  /**
   * Пуска клип. Връща Promise, който се изпълнява в края на клипа.
   * onEvent(name, index) се вика при събития (impact, release, aura...)
   */
  play(name, { onEvent, speed = 1 } = {}) {
    const clip = CLIPS[name]
    if (!clip) return Promise.resolve()
    if (this.clip?.resolve) this.clip.resolve()
    this.holding = false
    return new Promise((resolve) => {
      this.clip = { name, def: clip, i: 0, t: 0, from: { ...this.cur }, onEvent, resolve, speed: speed * (clip.speed || 1), evCount: 0 }
    })
  }

  moveTo(x, duration = 0.3, ease = 'inout') {
    if (this.move?.resolve) this.move.resolve()
    return new Promise((resolve) => {
      this.move = { from: this.root.position.x, to: x, t: 0, d: Math.max(0.001, duration), ease, resolve }
    })
  }

  get busy() {
    return !!this.clip || !!this.move
  }

  hitFlash(strength = 1) {
    this.flash = Math.max(this.flash, 0.16 * strength)
  }

  reset() {
    this.clip?.resolve?.()
    this.clip = null
    this.holding = false
    this.cur = { ...GUARD }
  }

  update(dt) {
    this.time += dt
    // ----- клип
    const c = this.clip
    if (c) {
      const key = c.def.keys[c.i]
      c.t += dt * c.speed
      const k = Math.min(1, c.t / key.t)
      const e = (EASE[key.e] || EASE.smooth)(k)
      for (const ch of CHANNELS) {
        const to = key.p[ch] ?? GUARD[ch]
        this.cur[ch] = c.from[ch] + (to - c.from[ch]) * e
      }
      if (k >= 1) {
        if (key.ev && c.onEvent) c.onEvent(key.ev, c.evCount++)
        c.i++
        c.t = 0
        // нормализираме въртенията (салто от 0 до 2π не трябва да се "развива" обратно)
        for (const ch of WRAP) {
          let v = this.cur[ch] % TAU
          if (v > Math.PI) v -= TAU
          if (v < -Math.PI) v += TAU
          this.cur[ch] = v
        }
        c.from = { ...this.cur }
        if (c.i >= c.def.keys.length) {
          this.holding = !!c.def.hold
          this.clip = null
          c.resolve()
        }
      }
    } else if (!this.holding) {
      // плавно връщане към стойката
      for (const ch of CHANNELS) this.cur[ch] += (GUARD[ch] - this.cur[ch]) * Math.min(1, dt * 8)
    }

    // ----- преместване
    const m = this.move
    if (m) {
      m.t += dt
      const k = Math.min(1, m.t / m.d)
      this.root.position.x = m.from + (m.to - m.from) * (EASE[m.ease] || EASE.inout)(k)
      if (k >= 1) {
        this.move = null
        m.resolve()
      }
    }

    // ----- idle "подскачане" като в класическите файтинг игри
    const target = this.clip || this.holding ? (this.holding ? 0 : 0.25) : 1
    this.idleWeight += (target - this.idleWeight) * Math.min(1, dt * 6)
    this.apply()

    // ----- хит флаш
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt)
    const f = this.flash > 0 ? Math.min(1, this.flash / 0.08) : 0
    for (const key of ['skin', 'primary', 'primaryDark', 'secondary']) {
      this.mats[key].emissive.setRGB(f, f * 0.95, f * 0.9)
    }
    this.mats.band.emissiveIntensity = 0.12 + f
  }

  apply() {
    const J = this.joints
    const c = this.cur
    const w = this.idleWeight
    const t = this.time
    const bob = (Math.sin(t * 5.2) * 0.5 + 0.5) * w
    const breathe = Math.sin(t * 2.6) * w

    J.hips.rotation.y = c.hry
    J.spine.rotation.set(c.sx + breathe * 0.02, c.sy, c.sz)
    J.neck.rotation.set(c.nx - breathe * 0.02, c.ny, 0)
    J.lSh.rotation.set(c.lsx + bob * 0.05, c.lsy, c.lsz)
    J.lEl.rotation.x = c.lex - bob * 0.06
    J.rSh.rotation.set(c.rsx + bob * 0.04, c.rsy, c.rsz)
    J.rEl.rotation.x = c.rex - bob * 0.05
    J.lHip.rotation.set(c.lhx - bob * 0.06, 0, c.lhz)
    J.lKnee.rotation.x = c.lkx + bob * 0.12
    J.lFoot.rotation.x = c.lfx - bob * 0.06
    J.rHip.rotation.set(c.rhx - bob * 0.05, 0, c.rhz)
    J.rKnee.rotation.x = c.rkx + bob * 0.1
    J.rFoot.rotation.x = c.rfx - bob * 0.05
    this.body.position.set(c.bx, c.by - bob * 0.035, c.bz)
    this.body.rotation.set(c.brx, c.bry, 0)
    J.spinner.rotation.set(c.fx, c.fy, 0)
    for (let i = 0; i < J.tails.length; i++) {
      J.tails[i].rotation.set(-0.5 + Math.sin(t * 7 + i) * 0.18, Math.sin(t * 5 + i * 2) * 0.25, 0)
    }
  }

  /** Световна позиция на част от тялото */
  point(name = 'chest', target = new THREE.Vector3()) {
    const J = this.joints
    const map = {
      chest: [J.spine, [0, 0.32, 0.1]],
      head: [J.head, [0, 0.02, 0.05]],
      lGlove: [J.lGlove, [0, 0, 0]],
      rGlove: [J.rGlove, [0, 0, 0]],
      hands: [J.spine, [0, 0.3, 0.55]],
      lFoot: [J.lShoe, [0, 0, 0]],
      rFoot: [J.rShoe, [0, 0, 0]],
      hips: [J.hips, [0, 0, 0]],
      top: [J.head, [0, 0.35, 0]],
    }
    const [obj, off] = map[name] || map.chest
    obj.updateWorldMatrix(true, false)
    return target.set(...off).applyMatrix4(obj.matrixWorld)
  }

  dispose() {
    this.root.traverse((o) => {
      if (o.geometry) o.geometry.dispose()
    })
    Object.values(this.mats).forEach((m) => m.dispose())
  }
}

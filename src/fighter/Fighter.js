/**
 * Процедурен 3D хуманоиден боец (Three.js) – "мек винилов" стил.
 * Скелет от вложени групи + собствена система за анимация по ключови пози (poses.js).
 */
import * as THREE from 'three'
import { CHANNELS, GUARD, CLIPS, STANCES } from './poses.js'
import { STYLES, styleClip } from './styles.js'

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

/** Облекло на стиловете: кой слот какъв цвят взима */
const OUTFITS = {
  mixed: { top: 'primary', sleeve: 'skin', bottom: 'primaryDark', shin: 'primaryDark', trim: 'secondary', shoe: 'secondary', glove: 'band', belt: 'band', headband: 'band', gloveScale: 1, lapels: true, headbandOn: true, hairOn: true, cuffs: true },
  boxing: { top: 'skin', sleeve: 'skin', bottom: 'primary', shin: 'skin', trim: 'secondary', shoe: 'secondary', glove: 'band', belt: 'secondary', headband: 'band', gloveScale: 1.32, lapels: false, headbandOn: false, hairOn: true, cuffs: true },
  muaythai: { top: 'skin', sleeve: 'skin', bottom: 'primary', shin: 'skin', trim: 'band', shoe: 'skin', glove: 'band', belt: 'secondary', headband: 'secondary', gloveScale: 1.12, lapels: false, headbandOn: true, hairOn: true, cuffs: true, armbands: true },
  karate: { top: 'primary', sleeve: 'primary', bottom: 'primary', shin: 'primary', trim: 'primaryDark', shoe: 'skin', glove: 'skin', belt: 'band', headband: 'band', gloveScale: 0.62, lapels: true, headbandOn: true, hairOn: true, cuffs: false },
  taekwondo: { top: 'primary', sleeve: 'primary', bottom: 'primary', shin: 'primary', trim: 'band', shoe: 'skin', glove: 'skin', belt: 'band', headband: 'band', gloveScale: 0.62, lapels: true, headbandOn: false, hairOn: true, cuffs: false },
  kungfu: { top: 'primary', sleeve: 'primary', bottom: 'primaryDark', shin: 'primaryDark', trim: 'secondary', shoe: 'dark', glove: 'skin', belt: 'band', headband: 'band', gloveScale: 0.66, lapels: false, headbandOn: false, hairOn: true, cuffs: true },
  ninja: { top: 'primary', sleeve: 'primary', bottom: 'primary', shin: 'primary', trim: 'primaryDark', shoe: 'primaryDark', glove: 'primaryDark', belt: 'band', headband: 'band', gloveScale: 0.66, lapels: false, headbandOn: true, hairOn: false, hood: true, cuffs: false },
}
const SLOTS = ['top', 'sleeve', 'bottom', 'shin', 'trim', 'shoe', 'glove', 'belt', 'headband', 'hood']

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.0, ...opts })
}

export class Fighter {
  constructor({ colors = DEFAULT_COLORS, facing = 1, style = 'mixed' } = {}) {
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
      dark: mat('#1b1733', { roughness: 0.3 }),
      hair: mat(colors.hair || '#2b2040', { roughness: 0.7 }),
      white: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    }
    for (const k of SLOTS) this.mats[k] = mat('#ffffff', { roughness: 0.5 })
    this.mats.glove.roughness = 0.35
    this.mats.belt.emissiveIntensity = 0.12
    this.parts = { lapels: [], cuffs: [], hair: [], headband: [], hood: [], armbands: [], gloves: [] }
    this.colors = { ...DEFAULT_COLORS, ...colors }
    this._build()
    this.setStyle(style)

    this.baseZ = 0
    this.cur = { ...this.guardPose }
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
    part(cap(0.17, 0.06), M.bottom, hips, [0, 0.0, 0], [1.15, 1, 0.85])
    const belt = part(new THREE.TorusGeometry(0.185, 0.032, 10, 28), M.belt, hips, [0, 0.09, 0], [1.1, 0.85, 1])
    belt.rotation.x = Math.PI / 2
    part(new THREE.BoxGeometry(0.07, 0.16, 0.03), M.belt, hips, [0.08, 0.0, 0.17]).rotation.z = 0.25

    const spine = (J.spine = new THREE.Group())
    spine.position.y = 0.08
    hips.add(spine)
    part(cap(0.2, 0.24), M.top, spine, [0, 0.29, 0], [1.18, 1, 0.82])
    // ревери на кимоното
    this.parts.lapels.push(part(new THREE.BoxGeometry(0.05, 0.3, 0.02), M.trim, spine, [0.05, 0.33, 0.16]))
    this.parts.lapels[0].rotation.z = -0.45
    this.parts.lapels.push(part(new THREE.BoxGeometry(0.05, 0.3, 0.02), M.trim, spine, [-0.05, 0.33, 0.16]))
    this.parts.lapels[1].rotation.z = 0.45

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
    const band = part(new THREE.TorusGeometry(0.168, 0.026, 10, 32), M.headband, head, [0, 0.07, 0], [1, 1, 1.02])
    band.rotation.x = Math.PI / 2 - 0.12
    this.parts.headband.push(band)
    J.tails = []
    for (const s of [1, -1]) {
      const tail = new THREE.Group()
      tail.position.set(0.04 * s, 0.07, -0.16)
      head.add(tail)
      part(new THREE.BoxGeometry(0.035, 0.012, 0.2), M.headband, tail, [0, 0, -0.1])
      J.tails.push(tail)
      this.parts.headband.push(tail)
    }
    // кичур коса
    const hair = part(new THREE.SphereGeometry(0.17, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2.6), M.hair, head, [0, 0.045, -0.02], [1.05, 1.05, 1.07])
    hair.rotation.x = -0.25
    this.parts.hair.push(hair)
    for (let i = 0; i < 5; i++) {
      const spike = part(new THREE.ConeGeometry(0.045, 0.12, 8), M.hair, head, [(i - 2) * 0.055, 0.2 - Math.abs(i - 2) * 0.02, -0.04])
      spike.rotation.set(-0.7, 0, (i - 2) * -0.3)
      this.parts.hair.push(spike)
    }
    // нинджа качулка + маска (очите остават открити)
    const hoodTop = part(new THREE.SphereGeometry(0.178, 22, 12, 0, Math.PI * 2, 0, 1.3), M.hood, head, [0, 0.004, -0.004], [1.03, 1.09, 1.05])
    const mask = part(new THREE.SphereGeometry(0.176, 22, 12, 0, Math.PI * 2, 1.68, Math.PI - 1.68), M.hood, head, [0, 0, 0.004], [1.03, 1.09, 1.05])
    const knot = part(new THREE.SphereGeometry(0.05, 10, 8), M.hood, head, [0, 0.02, -0.18])
    this.parts.hood.push(hoodTop, mask, knot)

    // ръце
    const arm = (side) => {
      const s = side === 'l' ? 1 : -1
      const sh = new THREE.Group()
      sh.position.set(0.27 * s, 0.47, 0)
      sh.rotation.order = 'XZY'
      spine.add(sh)
      part(sph(0.095), M.top, sh, [0, -0.01, 0])
      part(cap(0.068, 0.15), M.sleeve, sh, [0, -0.15, 0])
      this.parts.armbands.push(part(new THREE.TorusGeometry(0.075, 0.018, 8, 20), M.trim, sh, [0, -0.11, 0]))
      this.parts.armbands.at(-1).rotation.x = Math.PI / 2
      const el = new THREE.Group()
      el.position.y = -0.29
      sh.add(el)
      part(sph(0.066), M.sleeve, el, [0, 0, 0])
      part(cap(0.06, 0.13), M.sleeve, el, [0, -0.11, 0])
      this.parts.cuffs.push(part(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 14), M.trim, el, [0, -0.2, 0]))
      const glove = part(sph(0.105), M.glove, el, [0, -0.29, 0.01], [1, 1.12, 1.15])
      this.parts.gloves.push(glove)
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
      part(cap(0.092, 0.22), M.bottom, hp, [0, -0.21, 0])
      const kn = new THREE.Group()
      kn.position.y = -0.43
      hp.add(kn)
      part(sph(0.088), M.shin, kn, [0, 0, 0])
      part(cap(0.078, 0.22), M.shin, kn, [0, -0.19, 0])
      const ft = new THREE.Group()
      ft.position.y = -0.42
      kn.add(ft)
      const shoe = part(new THREE.CapsuleGeometry(0.06, 0.14, 4, 10), M.shoe, ft, [0, -0.02, 0.05])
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
    this.colors = { ...this.colors, ...colors }
    this._applyOutfit()
  }

  /** Боен стил: облекло, стойка и коронни движения */
  setStyle(style = 'mixed') {
    this.style = STYLES[style] ? style : 'mixed'
    this.outfit = OUTFITS[STYLES[this.style].outfit] || OUTFITS.mixed
    this.guardPose = STANCES[this.style] || GUARD
    this._applyOutfit()
  }

  clipFor(action) {
    return styleClip(this.style, action)
  }

  get accentHex() {
    return '#' + this.mats.glove.color.getHexString()
  }

  _applyOutfit() {
    const c = this.colors
    const O = this.outfit || OUTFITS.mixed
    const src = {
      primary: new THREE.Color(c.primary),
      primaryDark: new THREE.Color(c.primary).multiplyScalar(0.72),
      secondary: new THREE.Color(c.secondary),
      skin: new THREE.Color(c.skin),
      band: new THREE.Color(c.band),
      dark: new THREE.Color('#1b1733'),
    }
    const M = this.mats
    M.skin.color.copy(src.skin)
    for (const slot of SLOTS) M[slot].color.copy(src[O[slot] || 'primary'] || src.primary)
    // акцентът свети леко
    for (const k of ['belt', 'headband']) M[k].emissive.copy(M[k].color)
    M.glove.emissive.copy(O.glove === 'band' ? M.glove.color : new THREE.Color('#000'))
    M.glove.emissiveIntensity = O.glove === 'band' ? 0.12 : 0
    if (c.hair) M.hair.color.set(c.hair)
    const show = (list, v) => list.forEach((m) => (m.visible = !!v))
    show(this.parts.lapels, O.lapels)
    show(this.parts.cuffs, O.cuffs)
    show(this.parts.hair, O.hairOn)
    show(this.parts.headband, O.headbandOn)
    show(this.parts.hood, O.hood)
    show(this.parts.armbands, O.armbands)
    const g = O.gloveScale || 1
    for (const gl of this.parts.gloves) gl.scale.set(g, 1.12 * g, 1.15 * g)
  }

  // ------------------------------------------------------------------ animation
  /**
   * Пуска клип. Връща Promise, който се изпълнява в края на клипа.
   * onEvent(name, index) се вика при събития (impact, release, aura...)
   */
  play(name, { onEvent, speed = 1 } = {}) {
    const clip = CLIPS[this.clipFor(name)] || CLIPS[name]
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
    this.cur = { ...this.guardPose }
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
      const pose = key.p === GUARD ? this.guardPose : key.p
      for (const ch of CHANNELS) {
        const to = pose[ch] ?? this.guardPose[ch]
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
      for (const ch of CHANNELS) this.cur[ch] += (this.guardPose[ch] - this.cur[ch]) * Math.min(1, dt * 8)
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
    for (const key of ['skin', 'top', 'sleeve', 'bottom', 'shin', 'hood']) {
      this.mats[key].emissive.setRGB(f, f * 0.95, f * 0.9)
    }
    this.mats.belt.emissiveIntensity = 0.12 + f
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

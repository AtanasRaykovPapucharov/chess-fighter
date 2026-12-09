/**
 * Следи от движение (motion trails) за ръцете и краката на бойците.
 * Лента от триъгълници, която следва точка и избледнява назад във времето.
 * Яркостта зависи от скоростта на крайника СПРЯМО тялото –
 * виждат се само при бързи удари и ритници, не при обикновено ходене.
 */
import * as THREE from 'three'

const _dir = new THREE.Vector3()
const _toCam = new THREE.Vector3()
const _side = new THREE.Vector3()

export class Trail {
  constructor(color = '#ffffff', { length = 14, width = 0.075 } = {}) {
    this.n = length
    this.width = width
    this.color = new THREE.Color(color)
    this.pts = Array.from({ length }, () => ({ p: new THREE.Vector3(), a: 0 }))
    this.count = 0
    const verts = length * 2
    this.pos = new Float32Array(verts * 3)
    this.col = new Float32Array(verts * 3)
    const idx = []
    for (let i = 0; i < length - 1; i++) {
      const a = i * 2
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage))
    g.setIndex(idx)
    this.mesh = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
        toneMapped: false,
      }),
    )
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 5
  }

  setColor(c) {
    this.color.set(c)
  }

  /** Добавя нова точка отпред (най-старата отпада) */
  push(p, alpha) {
    const last = this.pts.pop()
    last.p.copy(p)
    last.a = alpha
    this.pts.unshift(last)
    this.count = Math.min(this.n, this.count + 1)
  }

  reset() {
    this.count = 0
    for (const q of this.pts) q.a = 0
  }

  /** Пресмята върховете – лентата винаги е обърната към камерата */
  build(camPos, strength = 1) {
    const { pts, n, pos, col, color } = this
    let visible = false
    for (let i = 0; i < n; i++) {
      const q = pts[Math.min(i, Math.max(0, this.count - 1))]
      const prev = pts[Math.max(0, i - 1)]
      const next = pts[Math.min(n - 1, i + 1)]
      _dir.subVectors(prev.p, next.p)
      if (_dir.lengthSq() < 1e-8) _dir.set(1, 0, 0)
      _toCam.subVectors(camPos, q.p)
      _side.crossVectors(_dir, _toCam).normalize()
      const taper = 1 - i / (n - 1)
      _side.multiplyScalar(this.width * (0.25 + 0.75 * taper))
      const o = i * 6
      pos[o] = q.p.x + _side.x
      pos[o + 1] = q.p.y + _side.y
      pos[o + 2] = q.p.z + _side.z
      pos[o + 3] = q.p.x - _side.x
      pos[o + 4] = q.p.y - _side.y
      pos[o + 5] = q.p.z - _side.z
      const f = i < this.count ? taper * taper * q.a * strength : 0
      if (f > 0.01) visible = true
      for (let k = 0; k < 2; k++) {
        col[o + k * 3] = color.r * f
        col[o + k * 3 + 1] = color.g * f
        col[o + k * 3 + 2] = color.b * f
      }
    }
    this.mesh.visible = visible
    if (visible) {
      this.mesh.geometry.attributes.position.needsUpdate = true
      this.mesh.geometry.attributes.color.needsUpdate = true
    }
  }

  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}

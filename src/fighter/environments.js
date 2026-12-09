/**
 * Арени: всяка има свое небе, мъгла, светлини, под, декор и частици.
 * buildEnvironment(id) връща { group, background, fog, rimL, rimR, floorMat, tintable, update(dt, t) }
 */
import * as THREE from 'three'

export const ARENAS = {
  temple: { icon: 'castle', css: 'linear-gradient(160deg,#221a4d,#3a2a6b 55%,#5b55a6)' },
  neon: { icon: 'location_city', css: 'linear-gradient(160deg,#050816,#3b0f5e 55%,#00c8e6)' },
  dojo: { icon: 'temple_buddhist', css: 'linear-gradient(175deg,#3d2466,#c4506e 55%,#ffb36b)' },
  ice: { icon: 'ac_unit', css: 'linear-gradient(175deg,#0a1a36,#2a6aa0 55%,#bff4ff)' },
  volcano: { icon: 'volcano', css: 'linear-gradient(175deg,#120404,#5a1208 55%,#ff5a1f)' },
  gym: { icon: 'sports_mma', css: 'linear-gradient(175deg,#05060f,#141a3a 55%,#2f4fff)' },
  jungle: { icon: 'forest', css: 'linear-gradient(175deg,#0f2a2a,#2f7a5a 50%,#ffb04a)' },
}
export const ARENA_IDS = Object.keys(ARENAS)
export const pickArena = (id) => (ARENAS[id] ? id : ARENA_IDS[Math.floor(Math.random() * ARENA_IDS.length)])

// ----------------------------------------------------------------- помощни
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const gradientSky = (stops) =>
  canvasTex(16, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h)
    stops.forEach(([o, c]) => grd.addColorStop(o, c))
    g.fillStyle = grd
    g.fillRect(0, 0, w, h)
  })
const rand = (a, b) => a + Math.random() * (b - a)
const std = (o) => new THREE.MeshStandardMaterial(o)

function platform(group, topMat, sideColor, ringColor) {
  const R = 4.6
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.15, 0.22, 72), [std({ color: sideColor, roughness: 0.7 }), topMat, std({ color: '#111' })])
  mesh.position.y = -0.11
  mesh.receiveShadow = true
  group.add(mesh)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.02, 0.035, 10, 120), new THREE.MeshBasicMaterial({ color: ringColor }))
  ring.rotation.x = Math.PI / 2
  ring.position.y = 0.005
  group.add(ring)
  return ring
}

function ground(group, color) {
  const g = new THREE.Mesh(new THREE.CircleGeometry(60, 48), std({ color, roughness: 1 }))
  g.rotation.x = -Math.PI / 2
  g.position.y = -0.22
  g.receiveShadow = true
  group.add(g)
}

function lights(group, { sky, gnd, hemi = 1.1, key = '#fff4ea', keyI = 2.3, rimL, rimR, rimI = 24 }) {
  group.add(new THREE.HemisphereLight(sky, gnd, hemi))
  const k = new THREE.DirectionalLight(key, keyI)
  k.position.set(-2.5, 6, 5)
  k.castShadow = true
  k.shadow.mapSize.set(2048, 2048)
  Object.assign(k.shadow.camera, { left: -6, right: 6, top: 5, bottom: -3, near: 1, far: 20 })
  k.shadow.radius = 4
  k.shadow.bias = -0.0008
  group.add(k)
  const L = new THREE.PointLight(rimL, rimI, 10, 2)
  L.position.set(-3, 2.6, -1.8)
  const R = new THREE.PointLight(rimR, rimI, 10, 2)
  R.position.set(3, 2.6, -1.8)
  const fill = new THREE.PointLight('#a49cff', 8, 10, 2)
  fill.position.set(0, 1.5, 4)
  group.add(L, R, fill)
  return { L, R }
}

/** Частици: кутия на появяване + скорост; рециклират се, когато излязат от зоната */
function particles(group, { n, x = [-14, 14], y = [0, 8], z = [-12, 3], color, size, vel, additive = true, tex, opacity = 0.8, sway = 0 }) {
  const pos = new Float32Array(n * 3)
  const v = []
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rand(...x)
    pos[i * 3 + 1] = rand(...y)
    pos[i * 3 + 2] = rand(...z)
    v.push(vel())
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({ size, map: tex, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, color, opacity }),
  )
  group.add(pts)
  return (dt, t) => {
    const a = geo.attributes.position.array
    for (let i = 0; i < n; i++) {
      const j = i * 3
      a[j] += (v[i][0] + (sway ? Math.sin(t * 1.3 + i) * sway : 0)) * dt
      a[j + 1] += v[i][1] * dt
      a[j + 2] += v[i][2] * dt
      if (a[j + 1] < y[0] - 0.3 || a[j + 1] > y[1] + 0.5 || a[j] < x[0] - 2 || a[j] > x[1] + 2) {
        a[j] = rand(...x)
        a[j + 1] = v[i][1] < 0 ? y[1] : y[0]
        a[j + 2] = rand(...z)
      }
    }
    geo.attributes.position.needsUpdate = true
  }
}

// ----------------------------------------------------------------- арени
function temple(G, tex) {
  const rims = lights(G, { sky: '#c9c2ff', gnd: '#1c1640', hemi: 1.25, rimL: '#4fe3c1', rimR: '#ff6b8b' })
  const floorMat = std({ roughness: 0.42, metalness: 0.05 })
  const ring = platform(G, floorMat, '#2a2560', '#a99cff')
  ground(G, '#17133a')
  const pieceMat = std({ color: '#3a3478', roughness: 0.6, emissive: '#1d1846', emissiveIntensity: 0.5 })
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40)
  const P = {
    pawn: [[0, 0], [0.62, 0], [0.62, 0.12], [0.5, 0.2], [0.3, 0.32], [0.22, 0.75], [0.34, 0.82], [0.2, 0.9], [0.28, 1.05], [0.3, 1.2], [0.22, 1.36], [0, 1.42]],
    rook: [[0, 0], [0.66, 0], [0.66, 0.14], [0.5, 0.24], [0.36, 0.4], [0.34, 1.1], [0.48, 1.2], [0.48, 1.5], [0, 1.5]],
    king: [[0, 0], [0.7, 0], [0.7, 0.14], [0.52, 0.26], [0.32, 0.45], [0.24, 1.3], [0.42, 1.38], [0.3, 1.5], [0.4, 1.75], [0.12, 1.9], [0, 1.9]],
    queen: [[0, 0], [0.68, 0], [0.68, 0.14], [0.5, 0.26], [0.3, 0.45], [0.22, 1.25], [0.4, 1.32], [0.28, 1.42], [0.44, 1.75], [0.18, 1.82], [0.12, 1.95], [0, 2]],
  }
  const props = [['rook', -8.5, -11, 2.6], ['pawn', -4.6, -12.5, 2.3], ['king', 0.6, -15, 3.6], ['queen', 5.4, -12.8, 2.9], ['pawn', 9.4, -11, 2.3], ['rook', 13, -15, 3], ['pawn', -13, -15, 2.8], ['king', -16, -8, 2.4], ['queen', 16, -7, 2.4]]
  for (const [type, x, z, sc] of props) {
    const m = new THREE.Mesh(lathe(P[type]), pieceMat)
    m.position.set(x, -0.2, z)
    m.scale.setScalar(sc)
    G.add(m)
  }
  const upd = particles(G, { n: 140, color: '#b8adff', size: 0.12, tex: tex.glow, vel: () => [rand(-0.05, 0.05), rand(0.05, 0.2), 0], opacity: 0.7 })
  return {
    background: gradientSky([[0, '#0d0e24'], [0.45, '#221a4d'], [0.72, '#3a2a6b'], [1, '#1a1638']]),
    fog: new THREE.Fog('#2a2060', 8, 26),
    rims,
    floorMat,
    tintable: true,
    defaultFloor: ['#5b55a6', '#3d3a7a'],
    update: (dt, t) => {
      upd(dt, t)
      ring.material.color.setHSL(0.7 + Math.sin(t * 0.5) * 0.05, 0.9, 0.72)
    },
  }
}

function neon(G, tex) {
  const rims = lights(G, { sky: '#6a7bff', gnd: '#0a0420', hemi: 0.95, key: '#b8d4ff', keyI: 1.8, rimL: '#00e5ff', rimR: '#ff2bd6', rimI: 32 })
  const grid = (lines) =>
    canvasTex(1024, 1024, (g, w) => {
      g.fillStyle = lines ? '#000' : '#100d2a'
      g.fillRect(0, 0, w, w)
      g.strokeStyle = lines ? '#3ff0ff' : 'rgba(63,240,255,0.35)'
      g.lineWidth = lines ? 3 : 2
      for (let i = 0; i <= 16; i++) {
        const p = (i / 16) * w
        g.beginPath()
        g.moveTo(p, 0)
        g.lineTo(p, w)
        g.moveTo(0, p)
        g.lineTo(w, p)
        g.stroke()
      }
      if (lines) {
        g.strokeStyle = '#ff2bd6'
        g.lineWidth = 5
        g.beginPath()
        g.arc(w / 2, w / 2, w * 0.18, 0, Math.PI * 2)
        g.stroke()
      }
    })
  const floorMat = std({ map: grid(false), emissive: '#ffffff', emissiveMap: grid(true), emissiveIntensity: 0.55, roughness: 0.28, metalness: 0.5 })
  const ring = platform(G, floorMat, '#14112e', '#00e5ff')
  ground(G, '#07061a')
  // небостъргачи със светещи прозорци
  const win = canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, w, h)
    for (let y = 4; y < h; y += 8)
      for (let x = 4; x < w; x += 8) {
        if (Math.random() < 0.45) {
          g.fillStyle = ['#ffd27a', '#7ff3ff', '#ff8ef0', '#fff3c4'][Math.floor(Math.random() * 4)]
          g.fillRect(x, y, 4, 5)
        }
      }
  })
  win.wrapS = win.wrapT = THREE.RepeatWrapping
  for (let i = 0; i < 46; i++) {
    const w = rand(1.4, 3.4)
    const h = rand(4, 16)
    const d = rand(1.4, 3)
    const tx = win.clone()
    tx.repeat.set(w / 2, h / 4)
    tx.needsUpdate = true
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std({ color: '#0b0a1e', emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.6, roughness: 0.8 }))
    const ang = rand(-1.25, 1.25)
    const r = rand(17, 30)
    b.position.set(Math.sin(ang) * r, h / 2 - 0.25, -Math.cos(ang) * r)
    b.rotation.y = -ang
    G.add(b)
    if (Math.random() < 0.35) {
      const sign = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: Math.random() < 0.5 ? '#ff2bd6' : '#00e5ff' }))
      sign.position.set(b.position.x, h - 0.6, b.position.z + d / 2)
      sign.rotation.y = -ang
      G.add(sign)
    }
  }
  // неонов надпис
  const label = canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = 'rgba(0,0,0,0)'
    g.clearRect(0, 0, w, h)
    g.font = '900 150px Unbounded, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.shadowColor = '#ff2bd6'
    g.shadowBlur = 40
    g.fillStyle = '#ffd6f6'
    g.fillText('FIGHT', w / 2, h / 2)
  })
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: label, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  sign.position.set(0, 6.2, -12)
  G.add(sign)
  const rain = new Float32Array(400 * 6)
  for (let i = 0; i < 400; i++) {
    const x = rand(-12, 12)
    const y = rand(0, 9)
    const z = rand(-8, 4)
    rain.set([x, y, z, x - 0.03, y - 0.35, z], i * 6)
  }
  const rg = new THREE.BufferGeometry()
  rg.setAttribute('position', new THREE.BufferAttribute(rain, 3))
  const lines = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.35 }))
  G.add(lines)
  return {
    background: gradientSky([[0, '#03040c'], [0.4, '#140a33'], [0.66, '#3b0f5e'], [0.74, '#5a1a7a'], [1, '#08071a']]),
    fog: new THREE.Fog('#160b38', 9, 32),
    rims,
    floorMat: null,
    tintable: false,
    update: (dt, t) => {
      const a = rg.attributes.position.array
      for (let i = 0; i < 400; i++) {
        const j = i * 6
        a[j + 1] -= 14 * dt
        a[j + 4] -= 14 * dt
        if (a[j + 4] < -0.2) {
          a[j + 1] += 9
          a[j + 4] += 9
        }
      }
      rg.attributes.position.needsUpdate = true
      sign.material.opacity = 0.85 + Math.sin(t * 9) * 0.08 * (Math.sin(t * 1.7) > 0.8 ? 3 : 1)
      ring.material.color.setHSL(0.52 + Math.sin(t * 0.8) * 0.4 * 0.25, 1, 0.6)
    },
  }
}

function dojo(G, tex) {
  const rims = lights(G, { sky: '#ffd6b0', gnd: '#4a2140', hemi: 1.15, key: '#ffc48a', keyI: 2.5, rimL: '#ff9a5a', rimR: '#ffcf6e', rimI: 26 })
  const sun = new THREE.PointLight('#ff8a4a', 50, 30, 2)
  sun.position.set(0, 3, -10)
  G.add(sun)
  const planks = canvasTex(1024, 1024, (g, w) => {
    const n = 12
    for (let i = 0; i < n; i++) {
      const y = (i / n) * w
      g.fillStyle = ['#a86a45', '#9a5e3c', '#b4764f', '#a26442'][i % 4]
      g.fillRect(0, y, w, w / n)
      g.fillStyle = 'rgba(60,30,15,0.6)'
      g.fillRect(0, y, w, 3)
      for (let k = 0; k < 40; k++) {
        g.fillStyle = `rgba(80,40,20,${rand(0.05, 0.15)})`
        g.fillRect(rand(0, w), y + rand(4, w / n - 4), rand(30, 160), 2)
      }
      g.fillStyle = 'rgba(60,30,15,0.5)'
      g.fillRect((i * 337) % w, y, 3, w / n)
    }
  })
  const floorMat = std({ map: planks, roughness: 0.55 })
  platform(G, floorMat, '#5a3424', '#ffd08a')
  ground(G, '#4a2a3a')
  const red = std({ color: '#d8402e', roughness: 0.5 })
  const dark = std({ color: '#2a1410', roughness: 0.6 })
  // тории
  const torii = new THREE.Group()
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 5, 16), red)
    post.position.set(s * 2.6, 2.3, 0)
    torii.add(post)
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(7, 0.35, 0.5), dark)
  top.position.y = 4.9
  const beam = new THREE.Mesh(new THREE.BoxGeometry(6, 0.28, 0.35), red)
  beam.position.y = 4.1
  torii.add(top, beam)
  torii.position.set(0, -0.2, -8)
  G.add(torii)
  // планини
  const mtn = std({ color: '#3d2a5c', roughness: 1 })
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(rand(5, 10), rand(6, 13), 6), mtn)
    m.position.set(rand(-34, 34), 2, rand(-34, -24))
    G.add(m)
  }
  // фенери и сакури
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffb35a' })
  const stone = std({ color: '#8a8094', roughness: 0.9 })
  for (const x of [-4.4, 4.4]) {
    const l = new THREE.Group()
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 0.4), stone)
    base.position.y = 0.4
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), glowMat)
    lamp.position.y = 1.15
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.35, 4), stone)
    roof.position.y = 1.5
    roof.rotation.y = Math.PI / 4
    l.add(base, lamp, roof)
    l.position.set(x, 0, -4.8)
    G.add(l)
    const pl = new THREE.PointLight('#ffb35a', 6, 5, 2)
    pl.position.set(x, 1.2, -4.6)
    G.add(pl)
  }
  const bark = std({ color: '#4a2a1e' })
  const bloom = std({ color: '#ffb3c8', emissive: '#ff7aa0', emissiveIntensity: 0.25, roughness: 0.8, flatShading: true })
  for (const [x, z] of [[-9, -7], [9.5, -8], [-13, -12], [13, -13]]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 3, 8), bark)
    tr.position.set(x, 1.3, z)
    G.add(tr)
    for (let k = 0; k < 6; k++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.9, 1.5), 0), bloom)
      b.position.set(x + rand(-1.2, 1.2), 3 + rand(0, 1.3), z + rand(-1, 1))
      G.add(b)
    }
  }
  const upd = particles(G, { n: 160, y: [0, 8], color: '#ffc4d6', size: 0.13, tex: tex.glow, additive: false, opacity: 0.95, sway: 0.6, vel: () => [rand(0.1, 0.5), rand(-0.7, -0.35), rand(-0.1, 0.1)] })
  return {
    background: gradientSky([[0, '#2c1a52'], [0.35, '#7a3470'], [0.6, '#e0607e'], [0.72, '#ffb36b'], [1, '#5a2c3c']]),
    fog: new THREE.Fog('#c25f78', 11, 38),
    rims,
    floorMat: null,
    tintable: false,
    update: (dt, t) => upd(dt, t),
  }
}

function ice(G, tex) {
  const rims = lights(G, { sky: '#e6f8ff', gnd: '#2a4a7a', hemi: 1.35, key: '#ffffff', keyI: 2.1, rimL: '#7ff0ff', rimR: '#b6a8ff', rimI: 24 })
  const iceTex = canvasTex(1024, 1024, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 50, w / 2, w / 2, w * 0.7)
    grd.addColorStop(0, '#d8f6ff')
    grd.addColorStop(1, '#6fb6e0')
    g.fillStyle = grd
    g.fillRect(0, 0, w, w)
    g.strokeStyle = 'rgba(255,255,255,0.7)'
    for (let i = 0; i < 26; i++) {
      g.lineWidth = rand(1, 3)
      g.beginPath()
      let x = rand(0, w)
      let y = rand(0, w)
      g.moveTo(x, y)
      for (let k = 0; k < 6; k++) {
        x += rand(-90, 90)
        y += rand(-90, 90)
        g.lineTo(x, y)
      }
      g.stroke()
    }
  })
  const floorMat = std({ map: iceTex, roughness: 0.12, metalness: 0.25 })
  platform(G, floorMat, '#7fb3d8', '#e6fbff')
  ground(G, '#cfe8f7')
  const crystal = std({ color: '#bff4ff', emissive: '#3aa0ff', emissiveIntensity: 0.3, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85, flatShading: true })
  for (let i = 0; i < 26; i++) {
    const ang = rand(-1.3, 1.3)
    const r = rand(7, 16)
    const h = rand(1.2, 5)
    const c = new THREE.Mesh(new THREE.ConeGeometry(rand(0.3, 0.8), h, 5), crystal)
    c.position.set(Math.sin(ang) * r, h / 2 - 0.3, -Math.cos(ang) * r)
    c.rotation.set(rand(-0.3, 0.3), rand(0, 3), rand(-0.3, 0.3))
    G.add(c)
  }
  const snowM = std({ color: '#eef8ff', roughness: 0.9, flatShading: true })
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(rand(5, 11), rand(8, 15), 7), snowM)
    m.position.set(rand(-36, 36), 3, rand(-36, -24))
    G.add(m)
  }
  pagoda(G, -10, -17, 1.25)
  const upd = particles(G, { n: 260, color: '#ffffff', size: 0.09, tex: tex.glow, additive: false, opacity: 0.9, sway: 0.4, vel: () => [rand(-0.1, 0.1), rand(-0.6, -0.25), 0] })
  return {
    background: gradientSky([[0, '#0a1a36'], [0.4, '#1f4f82'], [0.66, '#5fa8d8'], [0.74, '#bff0ff'], [1, '#dff4ff']]),
    fog: new THREE.Fog('#9ccbe8', 10, 34),
    rims,
    floorMat: null,
    tintable: false,
    update: (dt, t) => upd(dt, t),
  }
}

function volcano(G, tex) {
  const rims = lights(G, { sky: '#ff9a6a', gnd: '#1a0404', hemi: 0.95, key: '#ffb070', keyI: 2.0, rimL: '#ff5a1f', rimR: '#ffb020', rimI: 34 })
  const lavaCracks = (emissive) =>
    canvasTex(1024, 1024, (g, w) => {
      g.fillStyle = emissive ? '#000' : '#2a1a18'
      g.fillRect(0, 0, w, w)
      if (!emissive)
        for (let i = 0; i < 400; i++) {
          g.fillStyle = `rgba(${rand(20, 70)},${rand(15, 30)},${rand(10, 25)},0.6)`
          g.beginPath()
          g.arc(rand(0, w), rand(0, w), rand(10, 50), 0, Math.PI * 2)
          g.fill()
        }
      g.strokeStyle = emissive ? '#ff6a1a' : '#5a2010'
      for (let i = 0; i < 18; i++) {
        g.lineWidth = rand(3, 7)
        g.beginPath()
        let x = rand(0, w)
        let y = rand(0, w)
        g.moveTo(x, y)
        for (let k = 0; k < 7; k++) {
          x += rand(-110, 110)
          y += rand(-110, 110)
          g.lineTo(x, y)
        }
        g.stroke()
      }
    })
  const floorMat = std({ map: lavaCracks(false), emissive: '#ffffff', emissiveMap: lavaCracks(true), emissiveIntensity: 1.2, roughness: 0.85 })
  platform(G, floorMat, '#1e0f0c', '#ff7a2f')
  ground(G, '#1a0705')
  const rock = std({ color: '#2a1612', roughness: 1, flatShading: true })
  for (let i = 0; i < 22; i++) {
    const ang = rand(-1.35, 1.35)
    const r = rand(8, 18)
    const h = rand(2, 7)
    const s = new THREE.Mesh(new THREE.ConeGeometry(rand(0.6, 1.6), h, 6), rock)
    s.position.set(Math.sin(ang) * r, h / 2 - 0.3, -Math.cos(ang) * r)
    s.rotation.set(rand(-0.15, 0.15), rand(0, 3), rand(-0.15, 0.15))
    G.add(s)
  }
  const lava = new THREE.MeshBasicMaterial({ color: '#ff5a14' })
  for (let i = 0; i < 7; i++) {
    const pool = new THREE.Mesh(new THREE.CircleGeometry(rand(0.8, 2), 24), lava)
    pool.rotation.x = -Math.PI / 2
    const ang = rand(-1.4, 1.4)
    pool.position.set(Math.sin(ang) * rand(6, 10), -0.19, -Math.cos(ang) * rand(6, 10))
    G.add(pool)
  }
  const cone = new THREE.Mesh(new THREE.ConeGeometry(14, 16, 9, 1, true), rock)
  cone.position.set(0, 6, -38)
  G.add(cone)
  const crater = new THREE.PointLight('#ff4a10', 80, 40, 2)
  crater.position.set(0, 15, -36)
  G.add(crater)
  const under = new THREE.PointLight('#ff6a1a', 10, 6, 2)
  under.position.set(0, 0.3, 0)
  G.add(under)
  castle(G, 10, -16, 1.4)
  const upd = particles(G, { n: 180, y: [-0.2, 9], color: '#ff8a3a', size: 0.1, tex: tex.glow, opacity: 0.95, sway: 0.3, vel: () => [rand(-0.15, 0.15), rand(0.4, 1.2), 0] })
  return {
    background: gradientSky([[0, '#0c0202'], [0.4, '#2a0806'], [0.66, '#7a1a08'], [0.74, '#d8450f'], [1, '#200604']]),
    fog: new THREE.Fog('#3a0e08', 8, 30),
    rims,
    floorMat: null,
    tintable: false,
    update: (dt, t) => {
      upd(dt, t)
      under.intensity = 9 + Math.sin(t * 6) * 2 + Math.sin(t * 13) * 1
      floorMat.emissiveIntensity = 1.05 + Math.sin(t * 2) * 0.2
    },
  }
}


// ---------------- Боксова зала: ринг, прожектори, публика и светкавици
function gym(G, tex) {
  const rims = lights(G, { sky: '#9fb4ff', gnd: '#05060f', hemi: 0.55, key: '#ffffff', keyI: 2.6, rimL: '#2f7dff', rimR: '#ff2d55', rimI: 30 })
  const mat = canvasTex(1024, 1024, (g, w) => {
    g.fillStyle = '#1e3fae'
    g.fillRect(0, 0, w, w)
    const grd = g.createRadialGradient(w / 2, w / 2, 40, w / 2, w / 2, w * 0.6)
    grd.addColorStop(0, 'rgba(255,255,255,0.12)')
    grd.addColorStop(1, 'rgba(0,0,0,0.25)')
    g.fillStyle = grd
    g.fillRect(0, 0, w, w)
    g.strokeStyle = 'rgba(255,255,255,0.85)'
    g.lineWidth = 10
    g.beginPath()
    g.arc(w / 2, w / 2, w * 0.16, 0, Math.PI * 2)
    g.stroke()
    g.fillStyle = 'rgba(255,255,255,0.9)'
    g.font = '900 120px sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('CF', w / 2, w / 2 + 6)
    g.strokeStyle = 'rgba(255,255,255,0.25)'
    g.lineWidth = 6
    g.strokeRect(30, 30, w - 60, w - 60)
  })
  const floorMat = std({ map: mat, roughness: 0.75 })
  // квадратен ринг
  const apron = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.5, 9.2), [std({ color: '#0d1235' }), std({ color: '#0d1235' }), floorMat, std({ color: '#111' }), std({ color: '#0d1235' }), std({ color: '#0d1235' })])
  apron.position.y = -0.25
  apron.receiveShadow = true
  G.add(apron)
  ground(G, '#07080f')
  // ъгли и въжета (само отзад и отстрани – не пречат на камерата)
  const postM = std({ color: '#d8dbe8', metalness: 0.6, roughness: 0.3 })
  const padR = std({ color: '#e8344a' })
  const padB = std({ color: '#2f6bff' })
  const H = 4.4
  for (const [x, z, pad] of [[-H, -H, padR], [H, -H, padB], [-H, H, padB], [H, H, padR]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.7, 12), postM)
    post.position.set(x, 0.85, z)
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.1, 0.32), pad)
    cushion.position.set(x, 0.85, z)
    G.add(post, cushion)
  }
  const ropeM = [std({ color: '#ff3b55', roughness: 0.4 }), std({ color: '#ffffff', roughness: 0.4 }), std({ color: '#3a6bff', roughness: 0.4 })]
  const rope = (a, b, y, m) => {
    const len = a.distanceTo(b)
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 8), m)
    r.position.copy(a).add(b).multiplyScalar(0.5)
    r.position.y = y
    r.lookAt(new THREE.Vector3(b.x, y, b.z))
    r.rotateX(Math.PI / 2)
    G.add(r)
  }
  ;[0.55, 0.95, 1.35].forEach((y, i) => {
    rope(new THREE.Vector3(-H, 0, -H), new THREE.Vector3(H, 0, -H), y, ropeM[i])
    rope(new THREE.Vector3(-H, 0, -H), new THREE.Vector3(-H, 0, 0.6), y, ropeM[i])
    rope(new THREE.Vector3(H, 0, -H), new THREE.Vector3(H, 0, 0.6), y, ropeM[i])
  })
  // прожектори – видими светлинни конуси
  const beamM = new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.028, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  for (const [x, z] of [[-2.4, -3], [2.4, -3]]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 9, 32, 1, true), beamM)
    cone.position.set(x, 4.5, z)
    G.add(cone)
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.25, 0.4, 16), new THREE.MeshBasicMaterial({ color: '#ffffff' }))
    lamp.position.set(x, 9, z)
    G.add(lamp)
  }
  const spot = new THREE.SpotLight('#ffffff', 60, 18, 0.6, 0.5, 1.6)
  spot.position.set(0, 9, 0)
  spot.target.position.set(0, 0, 0)
  G.add(spot, spot.target)
  // публика – тъмни силуети на редове
  const crowdMats = ['#1a1c33', '#22243f', '#2a2648', '#161729'].map((c) => std({ color: c, roughness: 1 }))
  const body = new THREE.CapsuleGeometry(0.28, 0.5, 3, 8)
  for (let row = 0; row < 4; row++) {
    const r = 8 + row * 1.4
    for (let k = 0; k < 34; k++) {
      const a = -1.45 + (k / 33) * 2.9 + rand(-0.03, 0.03)
      const m = new THREE.Mesh(body, crowdMats[(k + row) % 4])
      m.position.set(Math.sin(a) * r, 0.3 + row * 0.55 + rand(-0.05, 0.05), -Math.cos(a) * r)
      G.add(m)
    }
  }
  // светкавици на фотоапарати
  const flashes = []
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }))
    sp.scale.setScalar(0.7)
    G.add(sp)
    flashes.push({ sp, t: rand(0, 3) })
  }
  const placeFlash = (f) => {
    const a = rand(-1.4, 1.4)
    const r = rand(8, 13)
    f.sp.position.set(Math.sin(a) * r, rand(0.6, 2.6), -Math.cos(a) * r)
  }
  flashes.forEach(placeFlash)
  const upd = particles(G, { n: 120, x: [-5, 5], y: [0, 8], z: [-5, 2], color: '#dfe7ff', size: 0.05, tex: tex.glow, opacity: 0.5, vel: () => [rand(-0.05, 0.05), rand(-0.05, 0.08), 0] })
  return {
    background: gradientSky([[0, '#020309'], [0.5, '#0a0d22'], [0.8, '#141a3a'], [1, '#05060f']]),
    fog: new THREE.Fog('#070a1c', 9, 24),
    rims,
    floorMat: null,
    tintable: false,
    update: (dt, t) => {
      upd(dt, t)
      for (const f of flashes) {
        f.t -= dt
        if (f.t <= 0) {
          f.t = rand(0.6, 3.5)
          placeFlash(f)
          f.sp.material.opacity = 1
        }
        f.sp.material.opacity = Math.max(0, f.sp.material.opacity - dt * 7)
      }
    },
  }
}

// ---------------- Муай тай лагер: джунгла по залез, колиби на колове, фенери и светулки
function jungle(G, tex) {
  const rims = lights(G, { sky: '#ffd9a0', gnd: '#12302a', hemi: 1.05, key: '#ffc27a', keyI: 2.3, rimL: '#ffb04a', rimR: '#4fe3a0', rimI: 26 })
  const bamboo = canvasTex(1024, 1024, (g, w) => {
    const n = 14
    for (let i = 0; i < n; i++) {
      const x = (i / n) * w
      g.fillStyle = ['#c79a5a', '#b88a4c', '#d2a764'][i % 3]
      g.fillRect(x, 0, w / n, w)
      g.fillStyle = 'rgba(90,60,25,0.55)'
      g.fillRect(x, 0, 3, w)
      for (let k = 0; k < 6; k++) {
        g.fillStyle = 'rgba(110,75,30,0.6)'
        g.fillRect(x, ((k + (i % 2) * 0.5) / 6) * w, w / n, 4)
      }
    }
  })
  const floorMat = std({ map: bamboo, roughness: 0.65 })
  platform(G, floorMat, '#5a3a22', '#ffcf4a')
  ground(G, '#1d3b2c')
  // палми
  const trunkM = std({ color: '#6b4a2c', roughness: 0.9 })
  const leafM = std({ color: '#2f8a55', roughness: 0.8, side: THREE.DoubleSide, flatShading: true })
  const palm = (x, z, h, lean) => {
    const grp = new THREE.Group()
    let y = 0
    let px = 0
    for (let i = 0; i < 7; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.16 - i * 0.01, 0.2 - i * 0.01, h / 7, 7), trunkM)
      px += lean * i * 0.03
      seg.position.set(px, y + h / 14, 0)
      seg.rotation.z = -lean * 0.12
      grp.add(seg)
      y += h / 7
    }
    for (let k = 0; k < 7; k++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.6, 3, 1), leafM)
      leaf.scale.set(1, 1, 0.12)
      leaf.position.set(px, y, 0)
      leaf.rotation.set(0, (k / 7) * Math.PI * 2, 1.15 + rand(-0.15, 0.15))
      leaf.translateY(1.1)
      grp.add(leaf)
    }
    grp.position.set(x, -0.2, z)
    G.add(grp)
  }
  for (const [x, z, h, l] of [[-7, -6, 5.5, 1], [7.5, -7, 6, -1], [-11, -10, 6.5, 0.6], [12, -11, 6.2, -0.7], [-15, -5, 5, 1.2], [16, -4, 5.4, -1], [3, -13, 6.8, 0.4], [-4, -14, 7, -0.3]]) palm(x, z, h, l)
  // колиби на колове с тайландски покриви
  const wood = std({ color: '#8a5a34', roughness: 0.85 })
  const roofR = std({ color: '#c2412d', roughness: 0.7 })
  const gold = std({ color: '#e8b23a', metalness: 0.4, roughness: 0.4 })
  const hut = (x, z, s) => {
    const h = new THREE.Group()
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 6), wood)
      st.position.set(sx * 1.1, 0.7, sz * 0.8)
      h.add(st)
    }
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 2), wood)
    box.position.y = 2
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.8, 4), roofR)
    roof.position.y = 3.5
    roof.rotation.y = Math.PI / 4
    roof.scale.set(1.25, 1, 0.95)
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.3, 4), gold)
    roof2.position.y = 4.4
    roof2.rotation.y = Math.PI / 4
    h.add(box, roof, roof2)
    h.position.set(x, -0.2, z)
    h.scale.setScalar(s)
    G.add(h)
  }
  hut(-8.5, -11, 1.3)
  hut(9, -12.5, 1.15)
  hut(0.5, -16, 1.5)
  // гирлянд от фенери
  const lampM = new THREE.MeshBasicMaterial({ color: '#ffb35a' })
  for (let i = 0; i <= 16; i++) {
    const k = i / 16
    const x = -7 + k * 14
    const y = 4.2 - Math.sin(k * Math.PI) * 0.9
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), lampM)
    lamp.position.set(x, y, -6)
    G.add(lamp)
  }
  for (const x of [-4, 4]) {
    const pl = new THREE.PointLight('#ffa040', 7, 7, 2)
    pl.position.set(x, 3.6, -5.6)
    G.add(pl)
  }
  // далечни хълмове
  const hill = std({ color: '#1f4a3a', roughness: 1 })
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(rand(6, 11), 12, 8), hill)
    m.scale.y = rand(0.4, 0.7)
    m.position.set(rand(-36, 36), -1, rand(-36, -24))
    G.add(m)
  }
  const upd = particles(G, { n: 90, x: [-12, 12], y: [0.3, 5], z: [-10, 2], color: '#d8ff7a', size: 0.11, tex: tex.glow, opacity: 0.9, sway: 0.5, vel: () => [rand(-0.2, 0.2), rand(-0.12, 0.12), rand(-0.1, 0.1)] })
  return {
    background: gradientSky([[0, '#10283a'], [0.4, '#2f6a6a'], [0.62, '#e08a4a'], [0.72, '#ffc06a'], [1, '#2a3a2a']]),
    fog: new THREE.Fog('#6a7a54', 11, 36),
    rims,
    floorMat: null,
    tintable: false,
    update: (dt, t) => upd(dt, t),
  }
}

/** Пагода в далечината (Шаолинският храм над снеговете) */
function pagoda(G, x, z, s) {
  const red = std({ color: '#b83a2e', roughness: 0.7 })
  const gold = std({ color: '#f0b934', roughness: 0.5, metalness: 0.3 })
  const p = new THREE.Group()
  let y = 0
  for (let i = 0; i < 4; i++) {
    const w = 3 - i * 0.6
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, w), red)
    body.position.y = y + 0.6
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.95, 0.8, 4), gold)
    roof.position.y = y + 1.55
    roof.rotation.y = Math.PI / 4
    roof.scale.set(1.15, 1, 1.15)
    p.add(body, roof)
    y += 1.6
  }
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 6), gold)
  spire.position.y = y + 0.5
  p.add(spire)
  p.position.set(x, -0.2, z)
  p.scale.setScalar(s)
  G.add(p)
}

/** Нинджа замък върху скала (за финалната арена) */
function castle(G, x, z, s) {
  const wall = std({ color: '#2a2630', roughness: 0.9 })
  const white = std({ color: '#cfc8d8', roughness: 0.8, emissive: '#3a2030', emissiveIntensity: 0.6 })
  const roof = std({ color: '#2a1c24', roughness: 0.6, emissive: '#3a0c10', emissiveIntensity: 0.5 })
  const c = new THREE.Group()
  const rock = new THREE.Mesh(new THREE.ConeGeometry(4, 5, 7), wall)
  rock.position.y = 2
  c.add(rock)
  let y = 4.2
  for (let i = 0; i < 3; i++) {
    const w = 3.2 - i * 0.8
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, w * 0.8), white)
    body.position.y = y + 0.55
    const r = new THREE.Mesh(new THREE.ConeGeometry(w * 0.95, 0.8, 4), roof)
    r.position.y = y + 1.45
    r.rotation.y = Math.PI / 4
    r.scale.set(1.2, 1, 1)
    c.add(body, r)
    y += 1.5
  }
  const win = new THREE.MeshBasicMaterial({ color: '#ffb35a' })
  for (const wx of [-0.6, 0.6]) {
    const wnd = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), win)
    wnd.position.set(wx, 4.8, 1.29)
    c.add(wnd)
  }
  c.position.set(x, -3.4 * s, z)
  c.scale.setScalar(s)
  G.add(c)
}

const BUILDERS = { temple, neon, dojo, ice, volcano, gym, jungle }

export function buildEnvironment(id, tex) {
  const group = new THREE.Group()
  const env = (BUILDERS[id] || temple)(group, tex)
  return { group, ...env }
}

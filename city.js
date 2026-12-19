import * as T from 'three'
import { BLOCK } from './sim.js'

function texture(width, height, paint) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  paint(c.getContext('2d'), width, height)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}
let seed = 123
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
function grain(g, w, h, strength) {
  const img = g.getImageData(0, 0, w, h),
    d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const a = (rand() - 0.5) * strength
    d[i] += a
    d[i + 1] += a
    d[i + 2] += a
  }
  g.putImageData(img, 0, 0)
}
function road(g, w, h) {
  const half = w / 2
  g.translate(half, half)
  g.scale(w / 36, w / 36)
  function rect(c, x, y, a, b) {
    g.fillStyle = c
    g.fillRect(x, y, a, b)
  }
  rect('#49515b', -18, -18, 36, 36)
  for (let i = 0; i < 2500; i++) {
    const x = rand() * 36 - 18,
      y = rand() * 36 - 18
    rect(rand() > 0.5 ? '#a7bfcd0b' : '#0c18230f', x, y, rand() * 2, 0.05 + rand() * 0.6)
  }
  for (let s = 0; s < 4; s++) {
    g.rotate(Math.PI / 2)
    for (let a of [-1, 1]) {
      rect('#eda148', a * 0.16 - 0.053, 9, 0.106, 9.1)
      for (let i = 0; i < 3; i++) rect('#c1c5bc', a * 3.52, 10 + i * 3, 0.105, 1.15)
      for (let i = 0; i < 8; i++) rect('#b5b9ad', a > 0 ? 0.22 + i * 0.89 : -0.77 - i * 0.89, 6.4, 0.53, 2)
      for (let x of [1, 2.45, 4.22, 5.7]) rect('#10182326', a * x, 4, 0.34, 14)
    }
    rect('#dad2bc', 0.4, 9.1, 6.67, 0.2)
    rect('#e3a752', 7.14, 8, 0.12, 10)
    rect('#151d28', 7.25, 8, 1, 10)
    for (let i = 0; i < 9; i++) rect('#7f868a', 7.38, 12 + i * 0.13, 0.36, 0.038)
    rect('#9babb0', 7.86, 7.86, 10.14, 10.14)
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 7; j++)
        rect(rand() < 0.5 ? '#727d86' : '#7b858c', 7.94 + i * 1.45, 7.94 + j * 1.45, 1.42, 1.42)
    for (let i = 0; i < 10; i++) rect(i % 2 ? '#d9ad57' : '#37393b', 7.72, 7.78 + i * 1.03, 0.23, 1.01)
    rect('#22293455', 8.75, 8.75, 9.3, 9.3)
    rect('#1b222c77', 9.38, 9.38, 9, 9)
    // Arrow stencil
    g.fillStyle = '#b2b9ae'
    g.beginPath()
    for (const [x, y] of [
      [1.85, 12],
      [2.6, 13.4],
      [2, 13.12],
      [2, 15],
      [1.7, 15],
      [1.7, 13.12],
      [1.1, 13.4],
    ])
      g.lineTo(x, y)
    g.fill()
    g.beginPath()
    g.arc(-4.5, 4.3, 0.55, 0, Math.PI * 2)
    g.fillStyle = '#262d35'
    g.fill()
    g.strokeStyle = '#899294'
    g.lineWidth = 0.04
    g.stroke()
    for (let i = 0; i < 7; i++) rect('#5c6367', -4.8, 3.99 + i * 0.1, 0.6, 0.046)
    for (let i = 0; i < 14; i++) {
      let x = rand() * 9,
        y = rand() * 18
      g.beginPath()
      g.moveTo(x, y)
      for (let j = 0; j < 9; j++) g.lineTo((x += rand() * 0.6 - 0.23), (y += rand() * 0.4))
      g.lineWidth = 0.01 + rand() * 0.03
      g.strokeStyle = '#212934aa'
      g.stroke()
    }
    g.save()
    g.translate(6.1, 17)
    g.rotate(-Math.PI / 2)
    g.font = 'bold 1.1px monospace'
    g.fillStyle = '#d1c59e'
    g.fillText('S - 07', 0, 0)
    g.restore()
  }
  for (let i = 0; i < 24000; i++)
    rect('#434d57a6', rand() * 36 - 18, rand() * 36 - 18, rand() * 0.12, rand() * 0.06)
  for (let i = 0; i < 2200; i++) {
    let x = rand() * 36 - 18,
      y = rand() * 36 - 18
    if (Math.min(Math.abs(x), Math.abs(y)) < 5 && rand() < 0.84) continue
    rect(rand() < 0.8 ? '#16212d' : '#dfccb2', x, y, rand() * 0.14, rand() * 0.085)
  }
  grain(g, w, h, 29)
}
function facade(g, w, h) {
  g.fillStyle = '#333e4a'
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 8; i++) {
    const x = i * 128
    g.fillStyle = '#485866'
    g.fillRect(x, 0, 124, h)
    for (let j = 0; j < 7; j++) {
      const y = 12 + j * 122
      g.fillStyle = '#192433'
      g.fillRect(x + 9, y, 109, 94)
      for (let k = 0; k < 3; k++) {
        g.fillStyle =
          rand() < 0.11 ? (rand() < 0.47 ? '#ff9851' : '#8fe7ed') : rand() > 0.6 ? '#425567' : '#293745'
        g.fillRect(x + 13 + k * 34, y + 9, 31, 68)
      }
      g.fillStyle = '#74818a'
      g.fillRect(x + 7, y + 93, 113, 6)
      g.fillStyle = '#222a34'
      g.fillRect(x + 7, y + 99, 113, 12)
    }
    g.fillStyle = '#14202d'
    g.fillRect(x + 6, 868, 116, 156)
    for (let j = 0; j < 18; j++) {
      g.fillStyle = '#323d46'
      g.fillRect(x + 7, 874 + j * 8, 114, 6)
    }
  }
  grain(g, w, h, 16)
}
function sign(label, bg) {
  return texture(512, 128, (g) => {
    g.fillStyle = bg
    g.fillRect(0, 0, 512, 128)
    g.fillStyle = '#fffbeb'
    g.font = '900 83px sans-serif'
    g.textAlign = 'center'
    g.fillText(label, 256, 94, 465)
    grain(g, 512, 128, 20)
  })
}
const geo = new T.BoxGeometry()
const wallMaps = [texture(1024, 1024, facade), texture(1024, 1024, facade)]
const signs = [
  sign('/// METRO', '#087b92'),
  sign('K-TECH', '#dd441f'),
  sign('SECTOR 07', '#252b35'),
  sign('NOVA +', '#a8212d'),
]
function building(index) {
  const b = new T.Group()
  const paint = [0xbac3c7, 0x8fa3b7, 0xb8aaa1, 0x899198][index % 4]
  function part(x, y, z, w, h, d, c, lit = false, tex = null) {
    const material = lit
      ? new T.MeshBasicMaterial({ color: c, map: tex })
      : new T.MeshLambertMaterial({ color: c, map: tex })
    const mesh = new T.Mesh(geo, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    b.add(mesh)
    return mesh
  }
  const height = [10, 14, 8, 11][index % 4]
  part(0, height / 2, 0, 16, height, 16, paint, false, wallMaps[index % 2])
  part(0, height, 0, 16.16, 0.38, 16.16, 0x65727e)
  part(0, height + 0.2, 0, 15.58, 0.18, 15.58, 0x344250)
  part(0, 2.98, 0, 16.32, 0.23, 16.32, 0x192431)
  for (let s of [-1, 1]) {
    for (let t of [-1, 1]) {
      part(s * 7.8, height / 2, t * 7.8, 0.61, height + 0.43, 0.61, 0x273342)
      part(s * 7.82, 2, t * 7.82, 0.66, 0.16, 0.66, 0xff713c, true)
      part(s * 4, height + 0.68, t * 4, 3, 1.23, 2.5, 0x56626a)
      part(s * 4, height + 1.3, t * 4, 2.35, 0.05, 1.95, 0x202c34)
    }
  }
  for (let k = 0; k < 4; k++) {
    const angle = (Math.PI / 2) * k,
      x = Math.sin(angle),
      z = Math.cos(angle)
    const board = part(8.14 * x, 4.02, 8.14 * z, 6, 1.5, 0.24, 0xffffff, true, signs[(index + k) % 4])
    board.rotation.y = angle
    part(8.09 * x, 2.67, 8.09 * z, 10, 0.08, 0.11, index % 2 ? 0xff6623 : 0x58dbeb, true).rotation.y = angle
    for (let s of [-1, 1]) {
      part(8.06 * x + 5 * s * z, height / 2, 8.06 * z - 5 * s * x, 0.46, height, 0.33, 0x263443).rotation.y =
        angle
    }
  }
  return b
}
export function makeCity(scene) {
  const ground = new T.Mesh(
    new T.PlaneGeometry(36 * 15, 36 * 15),
    new T.MeshBasicMaterial({ map: texture(1536, 1536, road) }),
  )
  ground.material.map.repeat.set(15, 15)
  ground.rotation.x = -Math.PI / 2
  scene.add(ground)
  const blocks = Array.from({ length: 16 }, (_, i) => {
    const b = building(i)
    scene.add(b)
    return b
  })
  return (p, dt) => {
    const cx = Math.floor(p.x / BLOCK),
      cz = Math.floor(p.z / BLOCK)
    ground.position.set(Math.round(p.x / 36) * 36, 0, Math.round(p.z / 36) * 36)
    for (let j = cz - 2; j <= cz + 1; j++)
      for (let i = cx - 2; i <= cx + 1; i++) {
        const b = blocks[(i & 3) + (j & 3) * 4],
          x = i * BLOCK + 18,
          z = j * BLOCK + 18
        b.position.set(x, 0, z)
        const inFront = z > p.z && z - p.z < 25 && Math.abs(x - p.x) < 17
        const scale = inFront ? 0.065 : 1
        b.scale.y += (scale - b.scale.y) * Math.min(1, dt * 12)
        b.visible = Math.abs(x - p.x) < 50 && z - p.z < 26 && z - p.z > -54
      }
  }
}

import * as T from 'three'
import { makeCity } from './city.js'
import { models } from './models.js'
import { TAU } from './sim.js'
const { sin, cos, atan2, hypot, random } = Math
function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d'),
    r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'white')
  r.addColorStop(0.22, '#ffffff95')
  r.addColorStop(0.55, '#ffffff30')
  r.addColorStop(1, '#fff0')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return new T.CanvasTexture(c)
}
export class View {
  constructor(canvas) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    })
    const scene = (this.scene = new T.Scene())
    this.camera = new T.PerspectiveCamera(47, 1, 0.22, 95)
    scene.background = new T.Color(0x98a9bb)
    scene.fog = new T.Fog(0x90a8bc, 27, 55)
    scene.add(new T.HemisphereLight(0xfff3e1, 0xabcafa, 1.82))
    const key = new T.DirectionalLight(0xffe2bd, 2.32)
    key.position.set(-8, 16, -9)
    scene.add(key)
    this.city = makeCity(scene)
    const glow = glowTexture(),
      lit = new T.MeshLambertMaterial({ vertexColors: true })
    const basic = new T.MeshBasicMaterial(),
      flat = new T.PlaneGeometry().rotateX(-Math.PI / 2)
    this.pool = {}
    const batch = (name, geometry, count, material = basic) => {
      const mesh = new T.InstancedMesh(geometry, material, count)
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      scene.add(mesh)
      this.pool[name] = mesh
    }
    for (const [name, g] of Object.entries(models()))
      batch(name, g, name === 'claw' ? 2600 : name === 'leg' ? 1650 : 410, lit)
    this.pool.claw.material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    batch('box', new T.BoxGeometry(), 3600)
    batch('gem', new T.OctahedronGeometry(0.5), 1800)
    batch('ring', new T.RingGeometry(0.91, 1, 32).rotateX(-Math.PI / 2), 1600)
    batch(
      'shade',
      flat,
      960,
      new T.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, opacity: 0.96 }),
    )
    batch(
      'aura',
      new T.PlaneGeometry(),
      2700,
      new T.MeshBasicMaterial({
        map: glow,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    batch(
      'spot',
      flat,
      1300,
      new T.MeshBasicMaterial({
        map: glow,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    const obj = new T.Object3D(),
      color = new T.Color()
    this.put = (kind, x, y, z, angle = 0, w = 1, h = w, d = w, c = 0xffffff, roll = 0, pitch = 0) => {
      const m = this.pool[kind],
        i = m.count
      if (i >= m.instanceMatrix.count) return
      obj.position.set(x, y, z)
      obj.rotation.set(pitch, -angle, roll, 'YZX')
      obj.scale.set(w, h, d)
      obj.updateMatrix()
      m.setMatrixAt(i, obj.matrix)
      m.setColorAt(i, color.set(c))
      m.count++
    }
    this.ray = new T.Raycaster()
    this.plane = new T.Plane(new T.Vector3(0, 1, 0), -1)
    this.quality = 1
    this.resize()
  }
  resize() {
    this.renderer.setPixelRatio(Math.min(1.6, devicePixelRatio, 1920 / innerWidth) * this.quality)
    this.renderer.setSize(innerWidth, innerHeight)
    this.camera.aspect = innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
  }
  aim(p, mx, my) {
    this.ray.setFromCamera({ x: (mx / innerWidth) * 2 - 1, y: 1 - (my / innerHeight) * 2 }, this.camera)
    const v = this.ray.ray.intersectPlane(this.plane, new T.Vector3())
    this.range = v ? hypot(v.z - p.z, v.x - p.x) : 10
    return v ? atan2(v.z - p.z, v.x - p.x) : null
  }
  draw(run, dt) {
    const { p, time: t, shake } = run,
      put = this.put
    // Reduce additive glare when many effects overlap in the same street.
    this.pool.aura.material.opacity = Math.max(0.27, 1 - run.fx.length / 550)
    this.pool.spot.material.opacity = Math.max(0.42, 0.92 - run.chips.length / 400)
    for (const m of Object.values(this.pool)) m.count = 0
    const zoom = Math.max(1, Math.min(1.5, 1.23 / this.camera.aspect))
    const cx = p.x + (random() - 0.5) * shake,
      cz = p.z + (random() - 0.5) * shake
    this.camera.position.set(cx, 17.6 * zoom, cz + 12 * zoom)
    this.camera.lookAt(cx, 0, cz - 1)
    this.city(p, dt)
    const shadow = (x, z, r) => put('shade', x + 0.13, 0.029, z + 0.18, 0, r * 1.35, 1, r, 0x000000)
    const aura = (x, y, z, d, c) => put('aura', x, y, z, 0, d, d, d, c, 0, -0.92)
    const ring = (x, z, r, c, y = 0.085) => put('ring', x, y, z, 0, r, 1, r, c)
    function line(x, z, X, Z, y, w, c) {
      put('box', (x + X) / 2, y, (z + Z) / 2, atan2(Z - z, X - x), hypot(X - x, Z - z), w, w, c)
    }
    function legs(x, z, a, step, scale, color, offset = 0) {
      for (let k of [-1, 1]) {
        const stride = step * k
        put(
          'leg',
          x + (cos(a) * offset - sin(a) * k * 0.24) * scale,
          0.82 * scale,
          z + (sin(a) * offset + cos(a) * k * 0.24) * scale,
          a,
          scale,
          scale,
          scale,
          color,
          stride * 0.66,
        )
      }
    }
    function hero(x, z, a, echo = false) {
      const walk = echo ? 0 : sin(run.stride) * Math.min(1, hypot(p.vx, p.vz) / 5),
        tint = echo ? 0x4fffee : p.hurt > 0.21 ? 0xff6060 : 0xffffff
      shadow(x, z, 3.25)
      put('player', x, 0.05 * Math.abs(walk), z, a, 1, 1, 1, tint)
      legs(x, z, echo ? a : atan2(p.vz, p.vx), walk, 1, tint)
      ring(x, z, 1.15, echo ? 0x54eaff : p.boost ? 0xff7722 : 0xffdda1)
      if (!echo && run.shot > 0) {
        const X = x + cos(a) * 2.12 - sin(a) * 0.23,
          Z = z + sin(a) * 2.12 + cos(a) * 0.23
        aura(X, 1.4, Z, 2.1, 0xff8c25)
        put('gem', X, 1.4, Z, a, 0.76, 0.39, 0.38, 0xfff5bd)
      }
    }
    hero(p.x, p.z, p.angle)
    for (const e of run.bots) {
      if (e.hp <= 0) continue
      const { x, z, type, angle: a, step } = e
      if (z - p.z > 14 * zoom || Math.abs(x - p.x) > 31 * zoom) continue
      const c = e.flash > 0 ? 0xff5544 : 0xffffff,
        walk = sin(step)
      const drone = type === 'drone',
        car = type === 'ram',
        spider = type === 'spider'
      const y = drone ? 2.6 + sin(t * 4 + e.id) * 0.23 : car ? 0 : Math.abs(walk) * 0.07
      shadow(x, z, car ? 4.6 : 3)
      put(type, x, y, z, a, 1, 1, 1, c)
      if (spider)
        for (let s of [-1, 1])
          for (let i = -1; i <= 1; i++) {
            const f = i * 0.42
            put(
              'claw',
              x + cos(a) * f - sin(a) * 0.27 * s,
              0.66 + sin(step + i * 3.14) * s * 0.14,
              z + sin(a) * f + cos(a) * 0.27 * s,
              a - i * s * 0.52,
              1,
              1,
              s,
              c,
              0,
              walk * 0.13,
            )
          }
      if (type === 'walker') legs(x, z, a, walk, 1.1, c)
      if (type === 'hound') for (let i of [-1, 1]) legs(x, z, a, i * walk, 0.93, c, i * 0.54)
      if (e.marked > t) ring(x, z, e.r + 0.18, 0xf6db49)
      if (type === 'warden') {
        ring(x, z, 1.9, 0xffb32d)
        ring(x, z, 0.76, 0xff6435, 2.42)
      }
      const eye = car ? 1.82 : drone ? 0.92 : spider ? 0.78 : type === 'hound' ? 1.35 : 0.44
      aura(
        x + cos(a) * eye,
        y + (drone ? 0 : car ? 0.78 : spider ? 0.73 : type === 'hound' ? 1.18 : 2.1),
        z + sin(a) * eye,
        e.phase > 0 ? 2.5 : 1.15,
        0xff1611,
      )
      if (e.phase > 0) {
        if (type === 'warden') {
          for (let i = 0; i < 10; i++) {
            const dir = a + (i * TAU) / 10
            line(x, z, x + cos(dir) * 11, z + sin(dir) * 11, 0.115, 0.065, 0xff4b31)
          }
          continue
        }
        const length = car ? 14 : type === 'mortarBot' ? 18 : 11
        line(x, z, x + cos(a) * length, z + sin(a) * length, 0.13, car ? 0.17 : 0.067, 0xff3835)
        if (car) ring(x, z, 2.1, 0xff3322)
      }
    }
    for (const b of run.bullets) {
      put('gem', b.x, 1, b.z, 0, 0.58, 0.58, 0.58, 0xffebe1)
      aura(b.x, 1, b.z, 2.4, 0xff1212)
      ring(b.x, b.z, 0.52, 0xff3524)
    }
    for (const a of run.centres) {
      const { x, z, s, angle } = a,
        m = s.active
      if (s.lure) {
        hero(x, z, angle, true)
        ring(x, z, 1.8 * s.area, 0x4deeee)
      }
      if (s.turret) {
        const dir = a.bearing ?? angle,
          y = s.id === 'wing' ? 1.94 : 1.35
        if (s.id !== 'wing') {
          shadow(x, z, 2.6)
          put('tower', x, 0, z, dir)
        }
        if (s.id === 'coil') {
          for (let i = 0; i < 3; i++) ring(x, z, 0.62 - i * 0.07, 0x57fcff, y + i * 0.25)
          put('gem', x, 1.83, z, t * 4, 0.56, 1.3, 0.56, 0xbcffff)
          aura(x, 2, z, 2, 0x29efff)
        } else {
          put('box', x, y, z, dir, 1.04, 0.62, 0.95, 0x223545)
          put('box', x, y + 0.32, z, dir, 0.67, 0.11, 0.84, 0xff7821)
          put('box', x + cos(dir) * 0.75, y, z + sin(dir) * 0.75, dir, 1, 0.18, 0.3, 0xffdc75)
          if (s.id === 'wing') ring(x, z, 0.81, 0x71fcff, y)
        }
      }
      if (s.slow) ring(x, z, s.slow * s.area, 0x6dcfff)
      if (s.pathing === 'lob' || s.pathing === 'target') {
        const u = a.age / s.life
        const d = s.pathing === 'lob' ? a.reach * (1 - u) : 0
        const X = x + cos(angle) * d,
          Z = z + sin(angle) * d
        ring(X, Z, 0.86, 0xffdf6c)
        ring(X, Z, s.radius * s.area * (1 - u), 0xffcb61)
        const y = s.pathing === 'lob' ? 1 - u + 11 * u * (1 - u) : 9 * (1 - u)
        put('gem', x, y, z, t * 5, 0.78, 0.9, 0.78, 0xff952a)
        aura(x, y, z, 1.6, 0xffb546)
      }
      if (s.pathing === 'sweep') {
        const X = x + cos(a.bearing) * s.reach,
          Z = z + sin(a.bearing) * s.reach
        line(x, z, X, Z, 1.16, 0.24, 0x53ecff)
        line(x, z, X, Z, 1.27, 0.1, 0xe0ffff)
        aura(X, 1.16, Z, 2.1, 0x58ecff)
      }
      if (s.detonate) {
        put('gem', x, 1.2, z, angle, 1.65, 0.53, 0.53, 0xffec8a)
        aura(x - cos(angle) * 0.62, 1.2, z - sin(angle) * 0.62, 1.8, 0xff650c)
      }
      if (s.pathing === 'shot' && s.contact && s.id !== 'cutter') {
        const c =
          s.id === 'torch' ? 0xff6d1f : s.id === 'rail' ? 0x6cfff6 : m.has('pierce') ? 0xff7744 : 0xffd553
        put(
          'box',
          x,
          1.18,
          z,
          angle,
          s.id === 'rail' ? 3.5 : m.has('pierce') ? 2.7 : 1.15,
          0.14,
          s.id === 'torch' ? 0.8 : 0.14,
          c,
        )
        aura(x, 1.2, z, 1.27, c)
      }
      if (s.id === 'saw' || s.pathing === 'return' || s.id === 'cutter') {
        const c = s.pathing === 'orbit' ? 0x82daff : 0xff9944
        ring(x, z, 0.58, c, 0.9)
        for (let i = 0; i < 4; i++) put('box', x, 0.9, z, t * 11 + i * 0.785, 1.34, 0.12, 0.22, c)
        aura(x, 0.9, z, 2, c)
      }
      if (s.trigger) {
        ring(x, z, 0.88, 0xffbb3c)
        put('box', x, 0.19, z, t, 0.63, 0.38, 0.63, 0xff7722)
      }
      if (s.guard) ring(x, z, 1.38, 0x6affff, 1)
      if (s.pathing === 'self') ring(x, z, ((s.radius || s.pulse) * s.area * a.age) / s.life, 0x82daff)
      if (s.pull || m.has('gravity')) {
        const r = (s.pull || 4) * s.area
        put('spot', x, 0.07, z, 0, r * 1.8, 1, r * 1.8, 0x582baa)
        put('gem', x, 0.7, z, t * 4, 0.95, 0.95, 0.95, 0xbfaaff)
        ring(x, z, (1 - ((a.age * 1.7) % 1)) * r, 0xad84ff)
      }
      if (m.has('halo') || m.has('mirror'))
        ring(x, z, s.area * (m.has('halo') ? 2.5 : 2.6), m.has('halo') ? 0xff9045 : 0x77e4ff)
    }
    for (const a of run.chips) {
      const y = 0.47 + sin(t * 4 + a.x) * 0.13,
        c = a.heal ? 0x7bff74 : 0x35eaff
      put('gem', a.x, y, a.z, t * 3, 0.46, 0.8, 0.46, c)
      put('spot', a.x, 0.065, a.z, 0, 1.65, 1, 1.65, c)
      aura(a.x, y, a.z, 1.22, c)
      if (a.heal) {
        ring(a.x, a.z, 0.72, c)
        put('box', a.x, 0.99, a.z, 0, 0.72, 0.17, 0.16, c)
        put('box', a.x, 0.99, a.z, 0, 0.16, 0.76, 0.16, c)
      }
    }
    for (const a of run.zones) {
      const { x, z, kind } = a
      if (kind === 'strike') {
        ring(x, z, 3.4, 0xff2926)
        ring(x, z, 3.4 * (1 - a.life / a.max), 0xff7555)
        put('spot', x, 0.08, z, 0, 7, 1, 7, 0xff1a16)
        for (const angle of [0.785, -0.785]) put('box', x, 0.1, z, angle, 1.3, 0.065, 0.15, 0xff3b21)
      }
      if (kind === 'fuse') ring(x, z, 0.6, 0xffb831, 1.55)
      if (kind === 'fire') {
        put('spot', x, 0.07, z, 0, 3.6, 1, 3.6, 0xff4400)
        for (let i = -1; i < 2; i++)
          put('gem', x + i * 0.34, 0.4, z + sin(i), t, 0.46, 0.7 + random(), 0.45, 0xff9922)
      }
      if (kind === 'bomb') {
        ring(x, z, 0.88, 0xffbb3c)
        put('box', x, 0.19, z, t, 0.63, 0.38, 0.63, 0xff7722)
      }
    }
    for (const f of run.fx) {
      const { kind, x, z, color: c } = f,
        r = f.life / f.max,
        u = f.max - f.life
      if (kind === 'spark') {
        const X = x + f.vx * u,
          Z = z + f.vz * u,
          y = 0.67 + f.vy * u - 7 * u * u
        put('box', X, y, Z, atan2(f.vz, f.vx), r * 0.52, 0.095, 0.088, c, 0.53)
      }
      if (kind === 'pulse') ring(x, z, (1 - r * r) * f.r, c, 0.18)
      if (kind === 'ring') {
        ring(x, z, (1 - r * r) * f.r, c, 0.22)
        aura(x, 0.98, z, Math.min(f.r, 2.3) * r * 1.65, c)
      }
      if (kind === 'ghost') aura(x, 0.87, z, 2.9 * r, c)
      if (kind === 'tracer') line(x, z, f.tx, f.tz, 1.35, 0.075, c)
      if (kind === 'arc') {
        const X = (x + f.tx) / 2 + random() - 0.5,
          Z = (z + f.tz) / 2 + random() - 0.5
        line(x, z, X, Z, 1, 0.098, c)
        line(X, Z, f.tx, f.tz, 1, 0.098, c)
      }
    }
    for (const mesh of Object.values(this.pool)) {
      if (!mesh.count) continue
      for (const [buf, n] of [
        [mesh.instanceMatrix, 16],
        [mesh.instanceColor, 3],
      ]) {
        buf.clearUpdateRanges()
        buf.addUpdateRange(0, mesh.count * n)
        buf.needsUpdate = true
      }
    }
    this.renderer.render(this.scene, this.camera)
  }
}

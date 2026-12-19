// World units are metres. X/Z are shared by physics and rendering.
export const TAU = Math.PI * 2,
  BLOCK = 36,
  HALF = 8
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const { cos, sin, hypot, atan2, abs, round, floor } = Math
import { Loadout } from './gear.js'
export const bots = {
  warden: [730, 3.85, 0.99, 24],
  mortarBot: [73, 2.9, 0.82, 14],
  spider: [21, 3.15, 0.59, 11],
  drone: [32, 3.6, 0.72, 10],
  walker: [60, 2.5, 0.72, 15],
  ram: [86, 3.6, 0.96, 22],
  hound: [30, 5.6, 0.56, 13],
}
const delta = (v) => v - (floor(v / BLOCK) + 0.5) * BLOCK
export function wall(x, z, r = 0) {
  return abs(delta(x)) < HALF + r && abs(delta(z)) < HALF + r
}
function resolve(a, r) {
  const dx = delta(a.x),
    dz = delta(a.z),
    h = HALF + r
  if (abs(dx) < h && abs(dz) < h) {
    if (abs(dx) > abs(dz)) a.x += (dx > 0 ? h : -h) - dx
    else a.z += (dz > 0 ? h : -h) - dz
  }
}
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
function sight(a, b, margin = 0.1) {
  const n = Math.ceil(Math.max(abs(a.x - b.x), abs(a.z - b.z)) * 0.75)
  for (let i = 1; i < n; i++)
    if (wall(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, margin)) return false
  return true
}
function compact(list, keep) {
  let j = 0
  for (let i = 0; i < list.length; i++) if (keep(list[i])) list[j++] = list[i]
  list.length = j
}
const cell = (x, z) => floor(x / 3) + 4096 * floor(z / 3)
// A shared breadth-first route map. Two-metre cells align with all facades.
// A one-cell border keeps neighbour reads in bounds.
class Routes {
  constructor() {
    this.parent = new Int16Array(49 * 49)
    this.queue = new Int16Array(49 * 49)
  }
  update(p) {
    const x = floor(p.x / 2) * 2 + 1,
      z = floor(p.z / 2) * 2 + 1
    if (x === this.x && z === this.z) return
    this.x = x
    this.z = z
    const { parent, queue } = this,
      center = 24 * 49 + 24
    parent.fill(-1)
    for (let j = 1; j < 48; j++)
      for (let i = 1; i < 48; i++) {
        if (!wall(x + 2 * (i - 24), z + 2 * (j - 24), 0.99)) parent[i + j * 49] = 0
      }
    parent[center] = center
    queue[0] = center
    let end = 1
    const offsets = [1, -1, 49, -49]
    for (let i = 0; i < end; i++)
      for (const offset of offsets) {
        const k = queue[i] + offset
        if (parent[k] === 0) {
          parent[k] = queue[i]
          queue[end++] = k
        }
      }
  }
  heading(e, angle) {
    const k = round((e.x - this.x) / 2) + 24 + (round((e.z - this.z) / 2) + 24) * 49
    const n = this.parent[k]
    if (!(n > 0)) return angle
    return atan2(this.z + 2 * (floor(n / 49) - 24) - e.z, this.x + 2 * ((n % 49) - 24) - e.x)
  }
}
export class Run {
  constructor(sound = () => {}, stats = null, random = Math.random) {
    this.random = random
    this.nextBoss = 60
    this.recovered = new Map()
    this.range = 10
    this.sprint = 0
    this.stats = stats
    this.sound = sound
    this.time = this.kills = this.spawnDebt = this.id = this.shake = this.shot = this.stride = 0
    this.p = {
      x: 0,
      z: 0,
      vx: 0,
      vz: 0,
      angle: -Math.PI / 2,
      hp: 100,
      max: 100,
      ifr: 0,
      hurt: 0,
      xp: 0,
      level: 1,
      need: 5,
    }
    this.bots = []
    this.bullets = []
    this.chips = []
    this.fx = []
    this.zones = []
    this.grid = new Map()
    this.nextPack = 6
    this.nextStrike = 30

    this.routes = new Routes()
    this.loadout = new Loadout(random)
    this.centres = []
    this.choices = []
    this.wave = 1

    for (let i = 0; i < 13; i++)
      this.spawn(i === 3 ? 'drone' : i === 7 ? 'walker' : 'spider', 7 + this.random() * 8)
  }
  spawn(type, r, a = this.random() * TAU) {
    const [hp, speed, size, damage] = bots[type],
      scale = 1 + this.time / 190 + Math.pow(this.time / 245, 2)
    const e = {
      type,
      id: ++this.id,
      x: this.p.x + r * cos(a),
      z: this.p.z + r * sin(a),
      hp: hp * scale,
      max: hp * scale,
      slow: 0,
      marked: 0,
      r: size,
      speed: speed * (0.88 + this.random() * 0.24) * (1 + this.time / 490),
      damage: damage * (1 + this.time / 260),
      angle: a + Math.PI,
      cd: 1 + this.random() * 1.8,
      phase: 0,
      flash: 0,
      step: this.random() * 6,
      stun: 0,
    }
    resolve(e, e.r)
    this.stats?.spawn(e, this.time)
    this.bots.push(e)
    return e
  }
  populate(dt) {
    this.wave = 1 + floor(this.time / 30)
    this.stats?.begin(this, dt)
    const t = this.time
    if (t >= this.nextBoss && this.bots.length < 400) {
      if (!this.bots.some((e) => e.type === 'warden')) {
        this.spawn('warden', 16)
        this.sound('warn')
      }
      this.nextBoss = t + 60
    }
    // A volley leads the player's movement, leaving a window to change direction or dash.
    if (t >= this.nextStrike) {
      const p = this.p,
        dx = p.vx * 0.85,
        dz = p.vz * 0.85
      this.zone('strike', p, 1.08, { x: p.x + dx, z: p.z + dz })
      for (let i = 0; i < Math.min(6, this.wave - 1); i++) {
        const a = this.random() * TAU,
          r = 3 + this.random() * 5
        this.zone('strike', p, 1.1 + i * 0.14, { x: p.x + dx + cos(a) * r, z: p.z + dz + sin(a) * r })
      }
      this.sound('warn')
      this.nextStrike += Math.max(3, 10 - this.wave)
    }
    this.spawnDebt += dt * (1.6 + t * 0.024 + t * t * 0.000026) * (t % 30 > 23 ? 1.9 : 1)
    // Concentrated packs break up the steady trickle. Some approach from ahead.
    if (t >= this.nextPack) {
      if (this.stats) this.stats.current.packs++
      const a = this.random() < 0.5 ? this.random() * TAU : atan2(this.p.vz, this.p.vx)
      const type = t > 36 && this.random() < 0.28 ? 'hound' : 'spider'
      const n = Math.min(400 - this.bots.length, 10 + floor(t / 9))
      for (let i = 0; i < n; i++) this.spawn(type, 18 + this.random() * 6, a + (this.random() - 0.5) * 0.85)
      this.nextPack += Math.max(6, 13 - t / 42)
    }
    while (this.spawnDebt >= 1) {
      this.spawnDebt--
      if (this.bots.length >= 400) {
        if (this.stats) this.stats.current.spawnCap++
        continue
      }
      const v = this.random()
      this.spawn(
        t > 48 && v > 0.78 && v <= 0.84
          ? 'mortarBot'
          : t > 40 && v < 0.1
            ? 'ram'
            : t > 20 && v < 0.26
              ? 'hound'
              : t > 10 && v < 0.4
                ? 'walker'
                : v > 0.84
                  ? 'drone'
                  : 'spider',
        21 + this.random() * 7,
      )
    }
  }
  // Intrusive grid lists keep moving-unit queries local without bucket allocations.
  reindex() {
    this.grid.clear()
    for (const e of this.bots) {
      const k = cell(e.x, e.z)
      e.next = this.grid.get(k)
      this.grid.set(k, e)
    }
  }
  near(x, z, r, fn) {
    for (let j = floor((z - r) / 3); j <= floor((z + r) / 3); j++)
      for (let i = floor((x - r) / 3); i <= floor((x + r) / 3); i++)
        for (let e = this.grid.get(i + j * 4096); e; e = e.next)
          if (e.hp > 0 && (x - e.x) ** 2 + (z - e.z) ** 2 < r * r) fn(e)
  }
  zone(kind, a, life, extra = {}) {
    this.zones.push({ x: a.x, z: a.z, kind, life, max: life, cd: 0, ...extra })
  }
  effect(kind, a, life, color, extra = {}) {
    if (this.fx.length < 950) this.fx.push({ kind, x: a.x, z: a.z, life, max: life, color, ...extra })
  }
  burst(a, n, color) {
    for (let i = 0; i < n; i++) {
      const v = this.random() * TAU,
        s = this.random() * 7 + 2
      this.effect('spark', a, 0.18 + this.random() * 0.31, color, {
        vx: s * cos(v),
        vz: s * sin(v),
        vy: this.random() * 5,
      })
    }
  }
  damage(e, n) {
    if (e.hp <= 0) return
    e.hp -= n
    e.flash = 0.074
    if (e.hp > 0) return
    this.kills++
    this.sound('kill')
    this.burst(e, 6, 0xff872b)
    this.effect('ring', e, 0.17, 0xffdb90, { r: 1.25 })
    if (this.stats) this.stats.current.chipDrops++
    this.chips.push({
      x: e.x,
      z: e.z,
      life: 30,
      value:
        e.type === 'warden'
          ? 24
          : e.type === 'mortarBot'
            ? 3
            : e.type === 'ram'
              ? 4
              : e.type === 'walker'
                ? 2
                : 1,
      heal: e.type === 'warden' || this.kills % 40 === 0,
    })
  }
  hurt(n, source = 'unknown') {
    this.stats?.wound(this, source, n)
    const p = this.p
    if (p.ifr > 0) return
    p.hp = Math.max(0, p.hp - Math.ceil(n))
    p.hurt = 0.35
    p.ifr = 0.64
    this.shake = 0.32
    this.sound('hurt')
    this.burst(p, 10, 0xff3820)
  }
  // All effects retain the resolved spec from their activation. Editing a
  // loadout never rewrites an in-flight shot or a field already on the map.
  deal(s, e, power, source = 'contact', credit) {
    if (e.hp <= 0) return
    const m = s.active
    // Damage propagated by arcs and novas uses the original hit, so situational
    // multipliers are applied once per recipient and never compound down a chain.
    const raw = power
    if (e.marked > this.time) power *= 1.25
    if (m.has('mark')) e.marked = this.time + 2
    if (m.has('giant') && ['walker', 'ram', 'warden'].includes(e.type)) power *= 1.8
    if (m.has('opener') && e.hp === e.max) power *= 1.7
    if (m.has('rescue') && this.p.hp <= this.p.max / 2) power *= 1.7
    if (m.has('point') && dist(e, this.p) <= 5) power *= 1.65
    if (m.has('sniper') && dist(e, this.p) > 8) power *= 1.85
    if (m.has('ambush') && (e.phase > 0 || e.charge > 0)) {
      power *= 3
      if (e.hp > power) {
        e.phase = e.charge = 0
        e.cd = 1.5
        if (this.stats) this.stats.enemy(e.type).interrupted++
      }
    }
    if (m.has('execute') && e.hp - power < e.max * (e.type === 'warden' ? 0.08 : 0.22))
      power = Math.max(e.hp, power)
    this.stats?.hit(this, e, power, source, credit)
    this.damage(e, power)
    if (e.hp <= 0) {
      if (m.has('harvest')) {
        this.chips.at(-1).pull = true
        if (credit) {
          credit.row.magnetized++
          credit.row.harvestChips++
        }
      }
      if (m.has('leech')) {
        const n = (this.recovered.get(s.id) || 0) + 1
        this.recovered.set(s.id, n % 12)
        if (n === 12) this.repair(4, 'leech')
      }
      const item = this.loadout.items.get(s.id)
      if (m.has('shunt') && item?.spec === s && item.refunds > 0) {
        item.refunds--
        item.cd = Math.max(0, item.cd - s.cycle * 0.12)
      }
    } else if (source === 'contact' && m.has('static')) {
      this.zone('fuse', e, 0.4, { target: e, s, power: raw * 0.55, credit })
    }
    if (e.hp <= 0 && m.has('nova') && raw > 1)
      this.zone('bomb', e, 0.115, { s, power: raw * 0.8, source: 'nova', credit })
    if (e.hp > 0) {
      if (m.has('frost')) {
        const prior = e.stun
        e.stun = Math.max(e.stun, 0.06 + 0.21 * Math.sqrt(s.cd))
        if (credit) credit.row.stunAdded += e.stun - Math.max(0, prior)
      }
      if (m.has('bounce')) {
        const x = e.x,
          z = e.z
        const n = Math.min(e.type === 'warden' ? 0.3 : 2, power * 0.02) / (dist(e, this.p) || 1)
        e.x += (e.x - this.p.x) * n
        e.z += (e.z - this.p.z) * n
        resolve(e, e.r)
        if (credit) credit.row.pushMetres += hypot(x - e.x, z - e.z)
      }
    }
    if (source !== 'arc' && m.has('arc')) {
      let left = 2
      this.near(e.x, e.z, 6, (f) => {
        if (!left || e === f) return
        left--
        this.effect('arc', e, 0.13, 0x58faff, { tx: f.x, tz: f.z })
        this.deal(s, f, raw * 0.55, 'arc', credit)
      })
    }
  }
  blast(s, a, r, power, source, credit) {
    const radius = r * s.area
    this.effect('ring', a, 0.28, 0xff9b39, { r: radius })
    this.sound('boom')
    this.shake = Math.max(this.shake, Math.min(0.12, power * 0.001))
    let targets = 0
    this.near(a.x, a.z, radius, (e) => {
      targets++
      this.deal(s, e, power, source, credit)
    })
    if (credit) {
      const b = (credit.row.blasts[source] ??= { count: 0, empty: 0, targets: 0, maxTargets: 0 })
      b.count++
      if (!targets) b.empty++
      b.targets += targets
      b.maxTargets = Math.max(b.maxTargets, targets)
    }
  }
  impact(a, point) {
    const { s, power } = a
    if (s.radius) this.blast(s, point, s.radius, power, 'nativeBlast', a.credit)
    if (s.active.has('burst')) this.blast(s, point, 3, power * 0.75, 'burst', a.credit)
    if (s.active.has('delay'))
      this.zone('bomb', point, 0.45, { s, power: power * 0.65, source: 'delay', credit: a.credit })
  }
  repair(n, source) {
    this.stats?.heal(source, this.p, n)
    this.p.hp = Math.min(this.p.max, this.p.hp + n)
  }
  activate(s, angle, direction, scale = 1, row, charge = 1, range = this.range) {
    const p = this.p
    if (s.active.has('echo') && scale === 1)
      this.zone('repeat', p, 0.3, { s, angle, direction, row, charge, range })
    if (row) {
      if (scale === 1) row.uses++
      else row.echoes++
      if (s.guard) row.guardAdded += Math.max(0, s.guard * scale - p.ifr)
    }
    if (s.guard) p.ifr = Math.max(p.ifr, s.guard * scale)
    if (s.heal) this.repair(Math.round(s.heal * scale), s.id)
    if (s.active.has('sprint')) this.sprint = Math.max(this.sprint, s.cd * 0.5 * scale)
    if (s.active.has('vac')) {
      const r = (8 + Math.min(5, s.cd)) * s.area
      for (const c of this.chips)
        if (!c.pull && dist(p, c) < r) {
          c.pull = true
          if (row) {
            row.magnetized++
            row.vacChips++
          }
        }
    }
    if (s.active.has('backblast'))
      this.blast(
        s,
        p,
        3.5,
        s.power * charge * scale * 0.6,
        'backblast',
        row ? { row, echo: scale !== 1 } : null,
      )
    if (s.pathing === 'shot' || s.pathing === 'return') {
      this.shot = 0.065
      this.sound('shot')
    } else this.sound('dash')
    const count = s.count || 1,
      fan = s.active.has('fan')
    for (const rear of s.active.has('rear') ? [false, true] : [false])
      for (let i = 0; i < count; i++)
        for (const off of fan ? [-1, 0, 1] : [0]) {
          const dir =
            angle +
            (rear ? Math.PI : 0) +
            ((i - (s.radial ? 0 : (count - 1) / 2)) * (s.spread || 0)) / Math.max(count - 1, 1) +
            off * (s.pathing === 'orbit' ? TAU / 3 : 0.38)
          let x = p.x,
            z = p.z
          const reach = clamp(range, 0, s.reach || 0)
          if (s.pathing === 'target') {
            let best = 0
            x += cos(dir) * reach
            z += sin(dir) * reach
            this.near(p.x, p.z, s.reach, (e) => {
              if (e.max > best) {
                best = e.max
                x = e.x
                z = e.z
              }
            })
          }
          const basePower = s.power * scale * charge * (rear ? 0.7 : 1)
          if (row) row.centres++
          this.centres.push({
            credit: row ? { row, echo: scale !== 1, side: off !== 0, pierced: false } : null,
            s,
            x,
            z,
            reach,
            banks: s.banks,
            fire: 0,
            basePower,
            angle: dir,
            direction,
            power: basePower,
            scale,
            age: 0,
            field: 0,
            trail: 0,
            hits: s.contact ? new Map() : null,
            remaining: (s.hits || 1) + (s.active.has('pierce') ? 5 : 0),
          })
        }
  }
  move(dt, input) {
    const p = this.p
    for (const k of ['ifr', 'hurt']) p[k] = Math.max(0, p[k] - dt)
    this.shot = Math.max(0, this.shot - dt)
    const len = hypot(input.x, input.z),
      x = input.x / (len || 1),
      z = input.z / (len || 1)
    this.sprint = Math.max(0, this.sprint - dt)
    if (Number.isFinite(input.range)) this.range = input.range
    if (input.aim != null) p.angle = input.aim
    for (const [i, slot] of this.loadout.slots.entries()) {
      const item = this.loadout.items.get(slot.id)
      if (!item) continue
      // Carry only the fraction of this tick spent ready. This keeps sustained
      // fire at the displayed rate even when heat adds a fraction of a frame.
      const remaining = item.cd > 0 ? item.cd - dt : 0
      item.cd = Math.max(0, remaining)
      const row = this.stats?.row(item, item.auto)
      if (row) row.seconds += dt
      if (item.cd > 1e-6) continue
      if (item.spec.travel && !len) {
        if (row) row.readyIdle += dt
        continue
      }
      if (
        item.auto ||
        input.held?.has(slot.key) ||
        input.pressed?.has(slot.key) ||
        input.held?.has('Touch' + i) ||
        input.pressed?.has('Touch' + i)
      ) {
        item.cd = item.spec.cycle + remaining
        item.refunds = 4
        item.charge = item.spec.active.has('capacitor') ? ((item.charge || 0) + 1) % 4 : null
        this.activate(item.spec, p.angle, atan2(z, x), 1, row, item.charge === 0 ? 3 : 1)
      } else if (row) row.readyIdle += dt
    }
    const speed = this.sprint > 0 ? 8 : 6.4,
      blend = 1 - Math.exp(-24 * dt)
    p.vx += (x * speed - p.vx) * blend
    p.vz += (z * speed - p.vz) * blend
    const ox = p.x,
      oz = p.z
    p.x += p.vx * dt
    p.z += p.vz * dt
    p.boost = false
    for (const a of this.centres) {
      if (!a.s.travel) continue
      const thrust = a.s.pathing === 'thrust'
      if (!thrust && !len) continue
      const dir = thrust ? a.direction : atan2(z, x)
      const d = (a.s.travel * a.scale * Math.min(dt, a.s.life - a.age)) / (thrust ? a.s.life : 1)
      if (a.credit) a.credit.row.travelRequested += Math.abs(d)
      p.x += cos(dir) * d
      p.z += sin(dir) * d
      p.boost = true
      if (thrust) this.effect('ghost', p, 0.19, 0xff7c22)
    }
    resolve(p, 0.52)
    const distance = hypot(p.x - ox, p.z - oz)
    this.stride += distance * 2.5
    if (this.stats) {
      this.stats.current.distance += distance
      if (distance > 0.01) this.stats.current.moving += dt
    }
  }
  // Turrets and homing rounds require a clear line to their target.
  nearest(a, r, exclude) {
    let best = null
    this.near(a.x, a.z, r, (e) => {
      if (exclude?.has(e)) return
      const d = dist(a, e)
      if (d < r && sight(a, e)) {
        best = e
        r = d
      }
    })
    return best
  }
  field(a, dt) {
    const { s, x, z, power } = a,
      m = s.active
    if (s.slow)
      this.near(x, z, s.slow * s.area, (e) => {
        e.slow = Math.max(e.slow, s.id === 'ice' ? 0.5 : 0.35)
      })
    if (s.interval && (a.fire -= dt) <= 1e-6) {
      a.fire = s.interval
      if (s.pulse) this.blast(s, a, s.pulse, power, 'nativeBlast', a.credit)
      if (s.turret) {
        const hit = new Set()
        for (let i = 0; i < (s.targets || 1); i++) {
          const e = this.nearest(a, s.turret * s.area, hit)
          if (!e) break
          hit.add(e)
          a.bearing = atan2(e.z - z, e.x - x)
          this.effect(s.id === 'coil' ? 'arc' : 'tracer', a, 0.1, s.id === 'coil' ? 0x55eeff : 0xffdc72, {
            tx: e.x,
            tz: e.z,
          })
          this.deal(s, e, power, 'turret', a.credit)
          this.impact(a, e)
        }
      }
    }
    const pull = Math.max(s.pull || 0, m.has('gravity') ? 4 : 0) * s.area
    if (pull)
      this.near(x, z, pull, (e) => {
        const oldX = e.x,
          oldZ = e.z
        e.x += (x - e.x) * dt * 3.4
        e.z += (z - e.z) * dt * 3.4
        resolve(e, e.r)
        if (a.credit) a.credit.row.pullMetres += hypot(e.x - oldX, e.z - oldZ)
      })
    if (m.has('mirror') || s.lure)
      for (const b of this.bullets)
        if (b.enemy && b.life > 0 && dist(a, b) < (m.has('mirror') ? 2.6 : 1.8) * s.area) {
          b.life = 0
          b.erased = true
          if (a.credit) a.credit.row.erased++
          if (this.stats) this.stats.attack(b.source || 'drone.bolt').erased++
        }
    a.field -= dt
    a.trail -= dt
    if (a.field <= 0) {
      a.field = 0.2 - 1e-6
      if (m.has('halo')) this.near(x, z, 2.5 * s.area, (e) => this.deal(s, e, power * 0.25, 'halo', a.credit))
    }
    if (m.has('trail') && a.trail <= 0 && (!a.last || dist(a, a.last) > 1)) {
      a.last = { x, z }
      a.trail = 0.07
      this.zone('fire', a, 1.5, { s, power: power * 0.18, credit: a.credit })
    }
  }
  advance(dt) {
    const p = this.p
    compact(this.centres, (a) => {
      const { s, angle } = a,
        kind = s.pathing
      a.age += dt
      let done = a.age >= s.life - 1e-6
      if (kind === 'shot' || kind === 'return') {
        if (kind === 'return' && !a.back && a.age >= 0.52) {
          a.back = true
          a.hits.clear()
        }
        if (a.back) {
          a.angle = atan2(p.z - a.z, p.x - a.x)
          if (dist(a, p) < 0.85) done = true
        }
        if (s.seek) {
          const target = this.nearest(a, 10)
          if (target) {
            const turn = atan2(target.z - a.z, target.x - a.x) - a.angle
            a.angle += clamp(atan2(sin(turn), cos(turn)), -s.seek * dt, s.seek * dt)
          }
        }
        const oldX = a.x,
          oldZ = a.z
        a.x += cos(a.angle) * s.speed * dt
        a.z += sin(a.angle) * s.speed * dt
        if (wall(a.x, a.z)) {
          if (a.credit) a.credit.row.wallHits++
          if (kind === 'return' && !a.back) {
            a.back = true
            a.hits.clear()
          } else if (a.banks > 0) {
            a.banks--
            if (s.active.has('bank')) a.power += a.basePower * 0.35
            a.angle = wall(a.x, oldZ) ? Math.PI - a.angle : -a.angle
            a.x = oldX
            a.z = oldZ
          } else if (kind === 'shot') {
            done = true
            if (s.contact) {
              this.impact(a, a)
              a.remaining = 0
            }
          }
        }
      } else if (kind === 'orbit') {
        a.angle += s.speed * dt
        a.x = p.x + cos(a.angle) * 2.85
        a.z = p.z + sin(a.angle) * 2.85
      } else if (kind === 'lob') {
        a.x += (cos(angle) * a.reach * dt) / s.life
        a.z += (sin(angle) * a.reach * dt) / s.life
      } else if (kind !== 'fixed' && kind !== 'target') {
        a.x = p.x
        a.z = p.z
      }
      this.field(a, dt)
      if (s.detonate)
        this.near(a.x, a.z, 1.4, (e) => {
          if (dist(a, e) < e.r + 0.4) done = true
        })
      if (s.trigger && a.age > 0.16) this.near(a.x, a.z, s.trigger, () => (done = true))
      if (s.contact) {
        const radius = (s.size || (kind === 'thrust' ? 0.98 : 0.32)) + (s.active.has('slug') ? 0.65 : 0)
        const sweep = kind === 'sweep'
        if (sweep) a.bearing = angle + (a.age / s.life - 0.5) * 2.6
        this.near(a.x, a.z, sweep ? s.reach + 1 : 1 + radius, (e) => {
          if (a.remaining <= 0 || a.hits.get(e.id) > a.age) return
          if (sweep) {
            const dx = e.x - a.x,
              dz = e.z - a.z
            const along = dx * cos(a.bearing) + dz * sin(a.bearing)
            if (
              along < 0 ||
              along > s.reach ||
              abs(dx * sin(a.bearing) - dz * cos(a.bearing)) > e.r + radius ||
              !sight(a, e)
            )
              return
          } else if (dist(a, e) > e.r + radius) return
          a.hits.set(e.id, a.age + (s.repeat || Infinity))
          if (a.credit) {
            if (!a.touched) {
              a.credit.row.contactCentres++
              a.touched = true
            }
            if (kind === 'shot' && a.hits.size > (s.hits || 1) && !a.credit.pierced)
              a.credit = { ...a.credit, pierced: true }
          }
          this.deal(s, e, a.power * (s.active.has('slug') ? 1.25 : 1), 'contact', a.credit)
          if (!s.finish) this.impact(a, sweep ? e : a)
          if (kind === 'thrust') e.stun = Math.max(e.stun, 0.32)
          if (kind === 'shot' && --a.remaining === 0) done = true
        })
      }
      if (done && s.finish) this.impact(a, a)
      return !done
    })
  }
  enemies(dt) {
    const p = this.p,
      decoys = this.centres.filter((a) => a.s.lure)
    this.routes.update(p)
    compact(this.bots, (e) => {
      if (e.hp <= 0) return false
      const distance = dist(e, p)
      if (distance > 39) {
        if (this.stats) {
          const row = this.stats.enemy(e.type)
          row.despawned++
          row.lifetimeDespawned += this.time - e.born
        }
        return false
      }
      if (this.stats?.sample) this.stats.observe(e, distance, this.time)
      e.flash -= dt

      const pace = 1 - e.slow
      e.slow = 0
      e.stun -= dt

      e.cd -= dt
      if (e.stun > 0) return true
      let t = p,
        d = distance
      for (const a of decoys)
        if (dist(e, a) < d + 5 && sight(e, a, e.r)) {
          t = a
          d = dist(e, a)
        }
      if (t !== p && this.stats?.sample) {
        this.stats.enemy(e.type).decoy++
        if (t.credit) t.credit.row.decoySamples++
      }
      const dx = t.x - e.x,
        dz = t.z - e.z
      let angle = atan2(dz, dx),
        speed = e.speed
      const drone = e.type === 'drone',
        car = e.type === 'ram',
        boss = e.type === 'warden',
        artillery = e.type === 'mortarBot'
      if (e.phase > 0) {
        e.phase -= dt
        angle = e.angle
        speed = 0
        if (e.phase <= 0) {
          if (artillery || boss) {
            const n = boss ? 10 : 1,
              source = e.type + '.bolt'
            if (this.stats) {
              this.stats.enemy(e.type).shots += n
              this.stats.attack(source).attempts += n
            }
            for (let i = 0; i < n; i++) {
              const dir = angle + (TAU * i) / n
              this.bullets.push({
                x: e.x,
                z: e.z,
                vx: cos(dir) * (boss ? 7 : 14),
                vz: sin(dir) * (boss ? 7 : 14),
                life: 2,
                enemy: true,
                power: e.damage * 0.78,
                source,
              })
            }
            e.cd = boss ? 2.2 : 3.2
          } else if (car) {
            if (this.stats) {
              this.stats.enemy(e.type).charges++
              this.stats.attack('ram.charge').attempts++
            }
            e.charge = 0.68
            e.cd = 3.4
          } else {
            if (this.stats) {
              this.stats.enemy(e.type).shots++
              this.stats.attack('drone.bolt').attempts++
            }
            this.bullets.push({
              x: e.x,
              z: e.z,
              vx: cos(angle) * 10,
              vz: sin(angle) * 10,
              life: 2,
              enemy: true,
              power: e.damage,
            })
            e.cd = 2.6 + this.random()
          }
        }
      } else if (e.charge > 0) {
        e.charge -= dt
        angle = e.angle
        speed = 20
      } else if (
        (car || drone || boss || artillery) &&
        d < (car ? 13 : artillery ? 18 : 14) &&
        e.cd <= 0 &&
        sight(e, t)
      ) {
        e.phase = car ? 0.8 : boss || artillery ? 0.95 : 0.48
        speed = 0
      } else if (artillery && d < 12 && sight(e, t)) {
        speed = 0
      } else if (drone && d < 9 && sight(e, t)) {
        angle += (e.id % 2 ? 1 : -1) * (d < 5 ? 2.35 : 1.45)
      } else if (t === p && !sight(e, p, e.r)) {
        if (this.stats?.sample) this.stats.enemy(e.type).detours++
        angle = this.routes.heading(e, angle)
      }
      speed *= pace
      e.angle = angle
      e.step += speed * dt * 3
      e.x += cos(angle) * speed * dt
      e.z += sin(angle) * speed * dt
      if (!(e.charge > 0))
        this.near(e.x, e.z, 2, (other) => {
          if (other === e || drone !== (other.type === 'drone')) return
          const x = e.x - other.x,
            z = e.z - other.z,
            r = e.r + other.r
          const l = Math.sqrt(x * x + z * z) || 0.01
          if (l < r) {
            const f = ((r - l) / l) * 0.32
            e.x += x * f
            e.z += z * f
          }
        })
      resolve(e, e.r)
      // Close to a lure, distracted machines stop dealing incidental contact damage.
      if ((t === p || d > 4 || e.charge > 0) && dist(e, p) < e.r + 0.49) {
        const source = car && e.charge > 0 ? 'ram.charge' : e.type + '.contact'
        if (this.stats && !source.endsWith('charge')) this.stats.attack(source).attempts++
        this.hurt(e.damage, source)
      }
      return true
    })
  }
  projectiles(dt) {
    compact(this.bullets, (b) => {
      b.life -= dt
      if (b.life <= 0) {
        if (this.stats && !b.erased) this.stats.attack(b.source || 'drone.bolt').missed++
        return false
      }
      b.x += b.vx * dt
      b.z += b.vz * dt
      if (wall(b.x, b.z)) {
        if (this.stats) this.stats.attack(b.source || 'drone.bolt').wall++
        return false
      }
      if (dist(b, this.p) < 0.76) {
        this.hurt(b.power, b.source || 'drone.bolt')
        return false
      }
      return true
    })
  }
  fields(dt) {
    compact(this.zones, (a) => {
      a.life -= dt
      a.cd -= dt
      if (a.kind === 'fuse') {
        if (a.target.hp <= 0 || !this.bots.includes(a.target)) return false
        a.x = a.target.x
        a.z = a.target.z
        if (a.life <= 0) this.deal(a.s, a.target, a.power, 'static', a.credit)
      } else if (a.kind === 'strike' && a.life <= 0) {
        this.effect('ring', a, 0.34, 0xff2511, { r: 3.4 })
        this.burst(a, 15, 0xff3922)
        this.shake = Math.max(this.shake, 0.13)
        this.sound('boom')
        if (this.stats) this.stats.attack('strike').attempts++
        if (dist(a, this.p) < 3.4) this.hurt(22 + this.time * 0.075, 'strike')
        else if (this.stats) this.stats.attack('strike').missed++
      } else if (a.kind === 'repeat' && a.life <= 0)
        this.activate(a.s, a.angle, a.direction, 0.6, a.row, a.charge, a.range)
      else if (a.kind === 'bomb' && a.life <= 0) this.blast(a.s, a, 3, a.power, a.source, a.credit)
      else if (a.kind === 'fire' && a.cd <= 0) {
        a.cd = 0.24
        // Dense fans can overlap dozens of patches at the muzzle. Limit burns
        // per machine, preserving the extra coverage away from the origin.
        this.near(a.x, a.z, 1.3 * a.s.area, (e) => {
          if (!(e.burnUntil > this.time)) {
            e.burnUntil = this.time + 0.24
            e.burns = 0
          }
          if (e.burns++ < 3) this.deal(a.s, e, a.power, 'trail', a.credit)
        })
      }
      return a.life > 0
    })
  }
  pickups(dt) {
    const p = this.p
    compact(this.chips, (c) => {
      const d = dist(c, p)
      c.life -= dt
      if (d < 5.1) c.pull = true
      if (d < 0.74) {
        if (this.stats) {
          this.stats.current.chipsCollected++
          this.stats.current.xpCollected += c.value
        }
        if (c.heal) this.stats?.heal('chip', p, 18)
        p.xp += c.value
        this.sound('chip')
        if (c.heal) p.hp = Math.min(p.max, p.hp + 18)
        return false
      }
      if (c.pull) {
        c.x += ((p.x - c.x) * dt * 21) / d
        c.z += ((p.z - c.z) * dt * 21) / d
      }
      if (this.stats && (c.life <= 0 || d >= 50)) this.stats.current.chipLosses++
      return c.life > 0 && d < 50
    })
    if (p.xp >= p.need) {
      p.xp -= p.need
      p.level++
      p.need = 5 + (p.level - 1) * 3 + floor(Math.max(0, p.level - 8) ** 2 * 0.22)
      this.stats?.heal('level', p, 10)
      p.hp = Math.min(p.max, p.hp + 10)
      this.choices = this.loadout.draft(p.level)
      if (this.choices.length) {
        this.stats?.offer(this)
        this.sound('level')
      } else {
        this.stats?.heal('exhausted', p, 20)
        p.hp = Math.min(p.max, p.hp + 20)
      }
    }
  }
  pick(i, target) {
    const k = this.choices[i]
    const slot = this.loadout.slots[target]
    if (!k || !slot) return false
    const old = slot.id
    const placed = k.type === 'Mod' ? this.loadout.install(k.id, slot.id) : this.loadout.add(k.id, target)
    if (!placed) return false
    this.stats?.choice(this, k.id, target, k.type === 'Mod' ? null : old)
    this.finishDraft()
    return true
  }
  get skipRepair() {
    return this.choices.length ? Math.min(20, this.p.max - this.p.hp) : 0
  }
  skip() {
    if (!this.choices.length) return
    this.stats?.choice(this, 'skip')
    this.stats?.heal('skip', this.p, 20)
    this.p.hp += this.skipRepair
    this.finishDraft()
  }
  finishDraft() {
    this.choices = []
    this.p.ifr = Math.max(0.7, this.p.ifr)
  }
  step(dt, input) {
    if (this.choices.length || this.p.hp <= 0) return
    this.time += dt
    this.shake *= Math.exp(-dt * 13)
    compact(this.fx, (f) => (f.life -= dt) > 0)
    this.populate(dt)
    this.reindex()
    this.move(dt, input)
    this.advance(dt)
    this.enemies(dt)
    this.projectiles(dt)
    this.fields(dt)
    this.pickups(dt)
    this.stats?.finishTick(this, dt)
  }
}

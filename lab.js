// Offline only. Use the same 60 Hz combat, collisions, drafts and telemetry as play.
import { Run } from './sim.js'
import { equipment, compile } from './gear.js'
import { RunStats } from './telemetry.js'
import { pathToFileURL } from 'node:url'

export function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function drive(g, frame, route) {
  const { p, bots } = g
  let aim = p.angle,
    best = Infinity
  for (const e of bots) {
    const x = e.x - p.x,
      z = e.z - p.z,
      d = x * x + z * z
    if (e.hp > 0 && d < best) {
      aim = Math.atan2(z, x)
      best = d
    }
  }
  const a = frame / 62
  return {
    aim,
    x: route === 'hold' ? 0 : Math.cos(a),
    z: route === 'hold' ? 0 : Math.sin(a),
    range: Math.sqrt(best),
  }
}
function summary(g) {
  const total = (k) => g.stats.data.waves.reduce((sum, w) => sum + w[k], 0)
  return {
    seconds: Math.round(g.time),
    level: g.p.level,
    kills: g.kills,
    xp: total('xpCollected'),
    incoming: total('taken'),
    dps: Math.round(total('damage') / g.time),
  }
}
export function range(id, mods, seed, route = 'circle') {
  const g = new Run(undefined, new RunStats(), seeded(seed))
  g.bots.length = 0
  const l = g.loadout
  if (id !== 'rifle' && id !== 'dash') l.add(id, 0)
  for (const key of l.items.keys()) l.setAuto(key, key === id)
  for (const m of mods) if (!l.install(m, id)) throw Error('Unknown mod ' + m)
  if (l.items.get(id).spec.active.size !== mods.length)
    throw Error('Duplicate or dormant mods on ' + id + ': ' + mods.join(', '))
  g.p.need = 1e9
  g.time = 90
  if (route === 'heavy') {
    const dummy = g.spawn('warden', 6, 0)
    dummy.hp = dummy.max = 1e8
    dummy.cd = 1e8
    dummy.speed = 0
  }
  // Simultaneous rushes at identical bearings, independent of previous kills.
  const pattern = seeded(seed + 127)
  g.populate = (dt) => {
    g.stats.begin(g, dt)
  }
  for (let i = 0; i < 1200; i++) {
    if (route !== 'heavy' && i % 120 === 0) {
      const a = pattern() * Math.PI * 2
      for (let j = 0; j < 10; j++)
        g.spawn(['ram', 'drone', 'walker', 'hound', 'spider'][j % 5], 7 + pattern() * 5, a + pattern() * 1.8)
    }
    g.p.hp = 100
    g.step(1 / 60, drive(g, i, route === 'heavy' ? 'hold' : route))
  }
  const s = summary(g)
  return { dps: Math.round(g.stats.current.damage / 20), kills: s.kills, xp: s.xp, incoming: s.incoming }
}
export function survival(seed, seconds = 300) {
  const g = new Run(undefined, new RunStats(), seeded(seed)),
    l = g.loadout,
    pick = seeded(seed + 73)
  let input
  for (let i = 0; i < seconds * 60 && g.p.hp > 0; i++) {
    if (i % 8 === 0) {
      input = drive(g, i, 'circle')
      if (input.range < 2.1) input.held = new Set(['ShiftLeft'])
    }
    g.step(1 / 60, input)
    if (!g.choices.length) continue
    const open = l.slots.findIndex((s) => !s.id)
    let options = []
    g.choices.forEach((k, j) => {
      if (open >= 0) {
        if (k.type === 'Equipment') options.push([j, open])
        return
      }
      if (k.type !== 'Mod') return
      l.slots.forEach(({ id }, slot) => {
        const item = l.items.get(id)
        if (compile(id, [...item.mods, k.id]).active.has(k.id)) options.push([j, slot, item.mods.length])
      })
    })
    if (open < 0) {
      const min = Math.min(...options.map((a) => a[2]))
      options = options.filter((a) => a[2] <= min + 1)
    }
    if (options.length) {
      const [j, target] = options[Math.floor(pick() * options.length)]
      if (!g.pick(j, target)) throw Error('Invalid draft')
    } else g.skip()
  }
  return { seed, ...summary(g), slots: l.items.size, ended: g.p.hp <= 0 ? 'death' : 'limit' }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [n = '3', ...cases] = process.argv.slice(2)
  if (!Number.isSafeInteger(+n) || +n < 1) throw Error('Expected a positive seed count')
  const start = performance.now()
  const sample = (fn) => Array.from({ length: +n }, (_, i) => fn(451 + i * 65537))
  const mean = (rows) =>
    Object.fromEntries(
      Object.keys(rows[0]).map((k) => [k, Math.round(rows.reduce((v, r) => v + r[k], 0) / rows.length)]),
    )
  const results = {}
  for (const name of cases.length ? cases : equipment.map((k) => k.id)) {
    if (name === 'survival') continue
    const [id, ...mods] = name.split('+')
    if (!equipment.some((k) => k.id === id)) throw Error('Unknown gear ' + id)
    const circle = mean(sample((seed) => range(id, mods, seed)))
    results[name] = {
      ...circle,
      heavyDps: mean(sample((seed) => range(id, mods, seed, 'heavy'))).dps,
      holdDps: mean(sample((seed) => range(id, mods, seed, 'hold'))).dps,
    }
  }
  if (Object.keys(results).length) console.table(results)
  if (!cases.length || cases.includes('survival')) console.table(sample((seed) => survival(seed)))
  console.log('Wall time (s)', ((performance.now() - start) / 1000).toFixed(2))
}

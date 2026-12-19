import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Run } from './sim.js'
import { RunStats } from './telemetry.js'
import { report } from './report.mjs'
import { serve } from './server.mjs'

const dt = 1 / 60
const sum = (arr, key) => arr.reduce((n, r) => n + r[key], 0)
function close(x, y) {
  assert.ok(Math.abs(x - y) < 1e-6, x + ' vs ' + y)
}
test('a chain splits direct damage and overkill, and a delayed blast keeps the original build', () => {
  const stats = new RunStats(),
    g = new Run(undefined, stats)
  g.bots.length = 0
  const spider = g.spawn('spider', 2, 0)
  const walker = g.spawn('walker', 3, 0)
  g.reindex()
  g.loadout.install('arc', 'rifle')
  g.loadout.install('delay', 'rifle')
  const item = g.loadout.items.get('rifle'),
    s = item.spec,
    row = stats.row(item, false),
    credit = { row }
  g.deal(s, spider, s.power, 'contact', credit)
  assert.deepEqual(row.components.contact, { hits: 1, damage: 21, overkill: 8, kills: 1 })
  close(row.components.arc.damage, 29 * 0.55)
  g.impact({ s, power: s.power, credit }, spider)
  g.loadout.install('delay', 'dash')
  g.wave = 2
  stats.begin(g, dt)
  const next = stats.row(item, false)
  for (let i = 0; i < 30; i++) g.fields(dt)
  close(row.components.delay.damage, 29 * 0.65)
  assert.equal(next.damage, 0)
  close(stats.current.damage, 29 * 0.65)
  close(60 - walker.hp, row.against.walker.damage)
  close(row.damage, sum(Object.values(row.components), 'damage'))
  assert.equal(row.kills, 1)
})
test('enemy observations distinguish a charge, distraction, interruption, blocked hit and fatal blow', () => {
  const stats = new RunStats(),
    g = new Run(undefined, stats)
  g.bots.length = 0
  const car = g.spawn('ram', 6, 0)
  car.phase = 0.001
  const drone = g.spawn('drone', 1.65, 0)
  drone.phase = 0.5
  g.reindex()
  stats.begin(g, dt)
  g.enemies(dt)
  assert.equal(stats.current.attacks['ram.charge'].attempts, 1)
  assert.equal(stats.enemy('drone').firstClose, 1)
  g.deal(g.loadout.items.get('rifle').spec, drone, 100)
  assert.equal(stats.enemy('drone').interrupted, 1)
  const dummy = g.spawn('spider', 5, 0)
  g.centres.push({ s: { lure: true }, x: 5, z: 1 })
  g.enemies(dt)
  assert.equal(stats.enemy(dummy.type).decoy, 1)
  g.hurt(11.2, 'spider.contact')
  g.hurt(50, 'drone.bolt')
  assert.equal(stats.current.attacks['drone.bolt'].blocked, 1)
  assert.equal(stats.current.taken, 12)
  g.p.ifr = 0
  g.hurt(120, 'strike')
  assert.equal(stats.current.taken, 100)
  assert.equal(stats.data.wounds.length, 2)
  assert.equal(stats.data.fatal.source, 'strike')
  assert.equal(stats.data.fatal.amount, 88)
})
test('instrumentation preserves seeded gameplay across waves and balances every damage ledger', async () => {
  const random = Math.random
  async function replay(stats) {
    let seed = 128
    Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const { Run } = await import('./sim.js?replay=' + !!stats)
    const g = new Run(undefined, stats),
      l = g.loadout
    l.unlock(68)
    for (const gear of ['relay', 'saw', 'disc', 'well', 'mine', 'pulse']) l.add(gear)
    for (const [id, mods] of Object.entries({
      rifle: ['echo', 'arc', 'pierce', 'fan', 'nova'],
      dash: ['trail', 'delay'],
      relay: ['halo', 'mirror'],
      disc: ['burst', 'gravity', 'vac'],
      saw: ['frost', 'bounce'],
    })) {
      for (const m of mods) l.install(m, id)
    }
    for (const id of l.items.keys()) l.setAuto(id, true)
    g.p.ifr = 200
    g.p.need = 1e8
    for (let i = 0; i < 3960; i++) g.step(dt, { x: Math.sin(i / 210), z: Math.cos(i / 210), aim: i / 20 })
    return { p: g.p, seed, kills: g.kills, wave: g.wave, bots: g.bots.map((e) => [e.type, e.hp, e.x, e.z]) }
  }
  try {
    const stats = new RunStats()
    const control = await replay(null)
    assert.deepEqual(await replay(stats), control)
    assert.ok(control.kills > 0)
    const { waves, builds } = stats.data
    assert.equal(waves.length, 3)
    close(sum(waves, 'damage'), sum(builds, 'damage'))
    assert.equal(sum(builds, 'kills'), control.kills)
    for (const row of builds) {
      close(sum(Object.values(row.components), 'damage'), row.damage)
      close(sum(Object.values(row.against), 'damage'), row.damage)
    }
  } finally {
    Math.random = random
  }
})
function record(i) {
  const stats = new RunStats('0.5.0', 'play')
  const g = new Run(undefined, stats)
  const row = stats.row(g.loadout.items.get('rifle'), false)
  row.seconds = 10
  row.damage = i === 11 ? 100000 : 100
  g.time = i === 11 ? 600 : 20
  stats.current.seconds = 20
  stats.data.decisions.push({ offered: ['arc', 'burst'], chosen: 'skip' })
  return { ...stats.snapshot(g, 'death'), id: i.toString(16).padStart(32, '0'), revision: 2 }
}
test('only independent completed runs count, versions and usage modes stay separate', () => {
  const runs = Array.from({ length: 12 }, (_, i) => record(i))
  const mixed = [
    ...runs.slice(0, 11),
    ...runs.slice(0, 11),
    { ...runs[11], revision: 1, outcome: 'interrupted' },
    { ...runs[11], version: '0.6.0' },
    { ...record(22), kind: 'automated' },
    { ...record(23), outcome: 'abandoned' },
  ]
  const before = report(mixed)
  assert.equal(before.excluded, 1)
  assert.equal(before.versions['0.5.0'].completed, 11)
  assert.deepEqual(before.versions['0.5.0'].groups, {})
  const v = report([...runs, ...mixed]).versions['0.5.0']
  assert.equal(v.completed, 12)
  assert.equal(v.abandoned, 1)
  assert.deepEqual(v.groups['wave 1 / rifle manual'].damagePerSecond, {
    n: 12,
    median: 10,
    q25: 10,
    q75: 10,
    withoutLongest: 10,
  })
  assert.equal(v.groups['choice only / arc'].pickPercent.median, 0)
  runs[11].builds[0].auto = true
  assert.equal(report(runs).versions['0.5.0'].groups['wave 1 / rifle manual'], undefined)
  runs[11].builds[0].auto = false
  runs[11].builds[0].seconds = 7.99
  assert.equal(report(runs).versions['0.5.0'].groups['wave 1 / rifle manual'], undefined)
})
test('local recorder saves a single final file and rejects stale writes and foreign origins', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dead-circuit-test-'))
  const server = serve(() => '<head></head>', dir, 0)
  t.after(() => {
    server.close()
    fs.rmSync(dir, { recursive: true, force: true })
  })
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  const html = await (await fetch(origin)).text()
  const endpoint = origin + html.match(/content="([^"]+)"/)[1]
  const row = record(1)
  async function post(data, from = origin) {
    return (
      await fetch(endpoint, {
        method: 'POST',
        headers: { origin: from, 'content-type': 'application/json' },
        body: JSON.stringify(data),
      })
    ).status
  }
  assert.equal(await post(row, 'null'), 403)
  assert.equal(await post({ ...row, kind: 'automated' }), 400)
  assert.equal(await post({ ...row, outcome: 'interrupted', revision: 1 }), 204)
  assert.equal(await post(row), 204)
  assert.equal(await post({ ...row, outcome: 'interrupted', revision: 3 }), 204)
  assert.deepEqual(fs.readdirSync(dir), [row.id + '.json'])
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, row.id + '.json'))), row)
  assert.equal((await fetch(origin + '/runs/' + row.id + '.json')).status, 403)
})

test('zero damage, misses and harmless enemy exposure count in the report', () => {
  const runs = Array.from({ length: 12 }, (_, i) => record(i))
  for (const [i, r] of runs.entries()) {
    const row = r.builds[0]
    row.active = ['burst']
    if (i === 0) row.components.burst = { damage: 500 }
    row.blasts.burst = { count: 2, targets: 0, empty: 2 }
  }
  const groups = report(runs).versions['0.5.0'].groups
  const part = groups['wave 1 / rifle manual / burst']
  assert.equal(part.damagePerSecond.n, 12)
  assert.equal(part.damagePerSecond.median, 0)
  assert.equal(part.emptyBlastPercent.median, 100)
  assert.equal(groups['wave 1 / attack drone.bolt'].landedPerMinute.median, 0)
  assert.equal(groups['wave 1 / rifle manual / build burst'].damagePerSecond.median, 10)
})

test('deployables, delayed charges and pickup effects retain distinct credit', () => {
  const stats = new RunStats()
  const g = new Run(undefined, stats)
  g.bots.length = 0
  const l = g.loadout
  l.unlock(5)
  l.add('coil')
  l.install('harvest', 'coil')
  for (const key of ['static', 'backblast', 'vac']) l.install(key, 'rifle')
  g.chips.push({ x: -7, z: 0, value: 1, life: 10 })
  g.spawn('spider', 5, Math.PI)
  g.spawn('warden', 3, 0)
  for (let i = 0; i < 40; i++) g.step(dt, { x: 0, z: 0, aim: 0 })
  const rows = stats.data.builds
  const coil = rows.find((b) => b.gear === 'coil'),
    gun = rows.find((b) => b.gear === 'rifle')
  assert.ok(coil.components.turret.damage > 0)
  assert.equal(coil.harvestChips, 1)
  assert.equal(gun.vacChips, 1)
  assert.ok(gun.components.static.damage > 0 && gun.components.backblast.damage > 0)
  close(sum(rows, 'damage'), stats.current.damage)
  for (const r of rows) close(sum(Object.values(r.components), 'damage'), r.damage)
})

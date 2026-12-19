import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, wall } from './sim.js'
import { mods, equipment, compile, unlocks, Loadout } from './gear.js'
const idle = { x: 0, z: 0 },
  dt = 1 / 60
function empty() {
  const g = new Run()
  g.bots.length = 0
  return g
}
test('manual, held and automatic modes all track cursor, and only held and automatic repeat', () => {
  const count = (mode) => {
    let n = 0
    const g = empty()
    g.sound = (k) => {
      if (k === 'shot') n++
    }
    g.loadout.setAuto('rifle', mode === 'auto')
    for (let i = 0; i < 60; i++)
      g.move(dt, {
        ...idle,
        aim: i / 60,
        held: new Set(mode === 'hold' || (mode === 'tap' && !i) ? ['Mouse0'] : []),
      })
    assert.equal(g.p.angle, 59 / 60)
    return n
  }
  assert.equal(count('idle'), 0)
  assert.equal(count('tap'), 1)
  assert.ok(count('hold') >= 6)
  assert.equal(count('hold'), count('auto'))
})
test('dormant mods activate in dependency order, even after transferring between items', () => {
  const l = new Loadout()
  l.add('relay', 0)
  for (const key of ['wide', 'nova', 'arc']) l.install(key, 'relay')
  const item = l.items.get('relay')
  assert.equal(item.spec.active.size, 0)
  l.install('halo', 'relay')
  assert.equal(item.spec.active.size, 4)
  l.install('halo', 'dash')
  assert.equal(item.spec.active.size, 0)
  assert.equal(l.items.get('dash').spec.active.size, 1)
  assert.equal(compile('relay', ['amp', 'jet']).active.size, 2)
})
test('in-flight rounds keep their mods, swaps preserve cooldown and slot controls', () => {
  const g = empty(),
    l = g.loadout
  l.install('heavy', 'rifle')
  l.setAuto('rifle', true)
  g.step(dt, { ...idle, aim: 0 })
  l.install('heavy', 'dash')
  assert.equal(g.centres[0].power, 58)
  assert.equal(l.items.get('rifle').spec.power, 29)
  assert.equal(l.items.get('dash').spec.power, 164)
  l.equip(1, 'rifle')
  assert.equal(l.slots[1].key, 'ShiftLeft')
  assert.equal(l.items.get(l.slots[0].id).auto, false)
  assert.equal(l.items.get(l.slots[1].id).auto, true)
  assert.equal(l.slots[0].id, 'dash')
  assert.ok(l.items.get('rifle').cd > 0)
  assert.equal(l.equip(0, null), false)
  assert.deepEqual(l.items.get('dash').mods, ['heavy'])
})
test('burst impacts happen on the street at a hit and a dash landing, never at the muzzle', () => {
  const g = empty()
  g.spawn('walker', 6, 0)
  g.reindex()
  g.activate(compile('rifle', ['burst']), 0, 0)
  g.advance(dt)
  assert.equal(g.fx.length, 0)
  for (let i = 0; i < 14; i++) g.advance(dt)
  assert.ok(g.fx.some((f) => f.r === 3 && f.x >= 4.9))
  const h = empty()
  h.activate(compile('dash', ['burst']), 0, 0)
  for (let i = 0; i < 13; i++) {
    h.move(dt, idle)
    h.advance(dt)
  }
  assert.ok(h.fx.some((f) => f.r === 3 && f.x > 5))
})
test('aura damage follows projectile and a non-damaging decoy can drive lightning', () => {
  const g = empty()
  const e = g.spawn('walker', 8, 0)
  e.z = 1.6
  g.reindex()
  g.activate(compile('rifle', ['halo']), 0, 0)
  for (let i = 0; i < 14; i++) g.advance(dt)
  assert.ok(e.hp < 60)
  const h = empty(),
    a = h.spawn('walker', 1, 0),
    b = h.spawn('walker', 5, 0)
  h.reindex()
  h.activate(compile('relay', ['arc', 'halo']), 0, 0)
  h.advance(dt)
  assert.ok(a.hp < 60 && b.hp < 60)
})
test('drafts progressively unlock slots, pause time and exclude owned rewards', () => {
  const g = empty()
  for (let i = 0; i < 70; i++) {
    g.p.xp = g.p.need
    g.step(dt, idle)
    assert.equal(g.loadout.slots.length, unlocks.filter((n) => n <= g.p.level).length)
    assert.ok(g.choices.length > 0)
    const before = g.time
    g.step(dt, idle)
    assert.equal(g.time, before)
    const l = g.loadout
    for (const k of g.choices) assert.ok(!l.items.has(k.id) && !l.owners.has(k.id))
    const emptySlot = l.slots.findIndex((s) => !s.id)
    const pick = emptySlot < 0 ? 0 : g.choices.findIndex((k) => k.type === 'Equipment')
    assert.ok(g.pick(pick, emptySlot < 0 ? 0 : emptySlot))
    assert.equal(l.items.size, l.slots.length)
    for (const owner of l.owners.values()) assert.ok(l.items.has(owner))
    if (g.p.level === 7) assert.equal(l.slots.length, 2)
    if (g.p.level === 15) assert.equal(l.slots.length, 3)
  }
})
test('new slots offer equipment and two mods, invalid drops do nothing and skipping repairs once', () => {
  const g = empty(),
    l = g.loadout
  g.choices = l.draft(8)
  const offered = g.choices.slice()
  assert.equal(offered.filter((k) => k.type === 'Mod').length, 2)
  assert.equal(new Set(offered.map((k) => k.id)).size, 3)
  assert.equal(
    g.pick(
      offered.findIndex((k) => k.type === 'Mod'),
      2,
    ),
    false,
  )
  assert.deepEqual(g.choices, offered)
  assert.equal(l.owners.size, 0)
  g.p.hp = 60
  g.skip()
  g.skip()
  assert.equal(g.p.hp, 80)
  assert.equal(g.choices.length, 0)
  assert.equal(l.items.size, 2)
  assert.equal(l.owners.size, 0)
})
test('reward placement uses exactly the chosen column after other moves', () => {
  const g = empty(),
    l = g.loadout
  g.choices = l.draft(8)
  l.equip(2, 'rifle')
  l.install('arc', 'dash')
  l.items.get('dash').cd = l.items.get('dash').spec.cycle / 2
  const i = g.choices.findIndex((k) => k.type === 'Equipment'),
    id = g.choices[i].id
  assert.equal(g.pick(i, 1), true)
  assert.deepEqual(
    l.slots.map((s) => s.id),
    [null, id, 'rifle'],
  )
  assert.ok(!l.items.has('dash'))
  assert.equal(l.items.size, 2)
  assert.equal(l.owners.get('arc'), id)
  assert.deepEqual(l.items.get(id).mods, ['arc'])
  assert.equal(l.items.get(id).cd, l.items.get(id).spec.cycle / 2)
  assert.equal(g.pick(i, 0), false)
})
test('all item and mod combinations resolve and simulate without invalid coordinates', () => {
  for (const gear of equipment)
    for (const mod of mods) {
      const g = empty()
      g.loadout.setAuto('rifle', false)
      g.spawn('ram', 4, 0)
      g.reindex()
      g.activate(compile(gear.id, [mod.id]), 0, 0)
      for (let i = 0; i < 380; i++) {
        g.move(dt, idle)
        g.advance(dt)
        g.fields(dt)
      }
      assert.ok(Number.isFinite(g.p.x + g.p.z))
      assert.equal(g.centres.length, 0)
    }
})
test('block collision and escalating pressure', () => {
  const g = empty()
  for (let i = 0; i < 300; i++) {
    g.step(dt, { x: 1, z: 1, pressed: new Set(i === 100 ? ['ShiftLeft'] : []) })
    assert.ok(!wall(g.p.x, g.p.z, 0.5))
  }
  const late = empty()
  late.time = 300
  assert.ok(late.spawn('walker', 10).hp > g.spawn('walker', 10).hp * 3)
  late.step(dt, idle)
  assert.equal(late.wave, 11)
  assert.ok(late.zones.some((a) => a.kind === 'strike'))
})
test('hunters can round both corners of a building to reach a hidden player', () => {
  const g = empty()
  g.p.x = 28
  g.p.z = 18
  const e = g.spawn('spider', 20, Math.PI)
  for (let i = 0; i < 60 * 18; i++) {
    g.reindex()
    g.enemies(dt)
  }
  assert.ok(g.p.hp < 100)
})
test('400 bots, mixed loadout, fixed-step stress', () => {
  const g = empty()
  const l = g.loadout
  l.unlock(68)
  for (const id of ['scatter', 'well', 'pulse', 'mine', 'saw', 'disc']) l.add(id)
  for (const id of l.items.keys()) l.setAuto(id, true)
  mods.forEach((m, i) => {
    l.install(m.id, l.slots[i % 8].id)
  })
  g.p.need = 1e9
  const types = ['spider', 'ram', 'drone', 'hound', 'walker']
  g.time = 360
  const start = performance.now()
  for (let i = 0; i < 600; i++) {
    while (g.bots.length < 400) g.spawn(types[g.id % 5], 8 + Math.random() * 17)
    g.p.hp = 80
    g.step(dt, { x: Math.sin(i / 60), z: Math.cos(i / 60), aim: i / 50 })
    assert.ok(g.bots.length <= 400 && Number.isFinite(g.p.x) && g.fx.length <= 950)
  }
  console.log('400 bots, mean simulation ms/step:', ((performance.now() - start) / 600).toFixed(3))
  assert.ok(g.kills > 0)
})
test('heat adds increasing cycle time without disabling combos and is local to each item', () => {
  const l = new Loadout(),
    a = l.items.get('rifle'),
    b = l.items.get('dash')
  const base = a.spec.cycle
  const keys = ['arc', 'burst', 'mirror', 'vac', 'halo', 'nova', 'frost']
  keys.forEach((k, i) => {
    l.install(k, 'rifle')
    assert.equal(a.spec.heat, [0, 0, 0, 15, 35, 60, 90][i])
    assert.equal(a.spec.active.size, i + 1)
    assert.equal(b.spec.heat, 0)
  })
  assert.equal(a.spec.cycle, base * 1.9)
  a.cd = a.spec.cycle * 0.5
  l.install('nova', 'dash')
  l.install('halo', 'dash')
  l.install('vac', 'dash')
  assert.equal(a.spec.heat, 15)
  assert.ok(l.discard('arc'))
  assert.equal(a.spec.cycle, base)
  assert.ok(Math.abs(a.cd - base / 2) < 1e-9)
  assert.ok(!l.owners.has('arc'))
  assert.ok(!l.add('saw'))
  assert.ok(!l.items.has('saw'))
})
test('sustained rate matches the heat preview at fixed simulation steps', () => {
  const g = empty(),
    l = g.loadout
  for (const key of ['arc', 'mirror', 'nova', 'rapid', 'gravity']) l.install(key, 'rifle')
  l.setAuto('rifle', true)
  let n = 0
  g.sound = (event) => {
    if (event === 'shot') n++
  }
  for (let i = 0; i < 600; i++) g.move(dt, idle)
  assert.ok(Math.abs(n - 10 / l.items.get('rifle').spec.cycle) < 1)
})
test('dormant mods only generate heat when their effects become available', () => {
  const l = new Loadout()
  l.add('relay', 1)
  for (const k of ['arc', 'frost', 'bounce', 'heavy', 'nova']) l.install(k, 'relay')
  const relay = l.items.get('relay')
  assert.equal(relay.spec.heat, 0)
  l.install('halo', 'relay')
  assert.equal(relay.spec.heat, 60)
  l.discard('halo')
  assert.equal(relay.spec.heat, 0)
})
test('pickup defaults reset on replacement and retry, with manual movement gear', () => {
  for (const gear of equipment) {
    const l = new Loadout()
    if (!l.items.has(gear.id)) l.add(gear.id, 0)
    assert.equal(l.items.get(gear.id).auto, !['dash', 'stride'].includes(gear.id))
  }
  const l = new Loadout()
  l.setAuto('rifle', false)
  l.install('arc', 'rifle')
  l.equip(1, 'rifle')
  assert.equal(l.items.get('rifle').auto, false)
  l.add('saw', 1)
  l.add('rifle', 1)
  assert.equal(l.items.get('rifle').auto, true)
})

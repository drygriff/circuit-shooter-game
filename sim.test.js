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
  l.add('stride', 0)
  for (const key of ['wide', 'nova', 'arc']) l.install(key, 'stride')
  const item = l.items.get('stride')
  assert.equal(item.spec.active.size, 0)
  l.install('halo', 'stride')
  assert.equal(item.spec.active.size, 4)
  l.install('halo', 'dash')
  assert.equal(item.spec.active.size, 0)
  assert.equal(l.items.get('dash').spec.active.size, 1)
  assert.equal(compile('relay', ['arc']).active.size, 1)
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
test('aura damage follows projectile and a decoy can drive lightning', () => {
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
    if (g.p.level === 4) assert.equal(l.slots.length, 2)
    if (g.p.level === 9) assert.equal(l.slots.length, 3)
  }
})
test('new slots offer equipment and two mods, invalid drops do nothing and skipping repairs once', () => {
  const g = empty(),
    l = g.loadout
  g.choices = l.draft(8)
  const offered = g.choices.slice()
  assert.equal(offered.filter((k) => k.type === 'Mod').length, 2)
  assert.equal(new Set(offered.map((k) => k.id)).size, 4)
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
  l.add('stride', 1)
  for (const k of ['arc', 'frost', 'bounce', 'heavy', 'nova']) l.install(k, 'stride')
  const stride = l.items.get('stride')
  assert.equal(stride.spec.heat, 0)
  l.install('halo', 'stride')
  assert.equal(stride.spec.heat, 60)
  l.discard('halo')
  assert.equal(stride.spec.heat, 0)
})
test('pickup defaults reset on replacement and retry, with manual Dash', () => {
  for (const gear of equipment) {
    const l = new Loadout()
    if (!l.items.has(gear.id)) l.add(gear.id, 0)
    assert.equal(l.items.get(gear.id).auto, gear.id !== 'dash')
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

test('aim does not move the player and boosts require directional input', () => {
  for (const id of ['rifle', 'scatter', 'disc', 'dash', 'stride']) {
    const g = empty(),
      l = g.loadout
    if (!l.items.has(id)) l.add(id, 0)
    l.setAuto(id, true)
    for (let i = 0; i < 80; i++) {
      g.move(dt, { ...idle, aim: i })
      g.advance(dt)
    }
    assert.equal(g.p.x, 0)
    assert.equal(g.p.z, 0)
    if (l.items.get(id).spec.travel) {
      assert.equal(l.items.get(id).cd, 0)
      g.move(dt, { x: 1, z: 0, aim: Math.PI })
      assert.ok(g.p.x > 0.1)
    }
  }
  const g = empty()
  g.activate(compile('stride', []), 0, 0)
  g.move(dt, idle)
  assert.equal(g.p.x, 0)
})
test('grenades land at cursor range with a hard cap and keep their original heading', () => {
  for (const range of [5, 25]) {
    const g = empty()
    const target = g.spawn('walker', Math.min(14, range), 0)
    g.reindex()
    g.activate(compile('bomb', []), 0, 0, 1, null, 1, range)
    g.p.x = -6
    for (let i = 0; i < 32; i++) g.advance(dt)
    assert.equal(target.hp, 60)
    g.advance(dt)
    assert.ok(target.hp <= 0)
    assert.ok(Math.abs(g.fx.find((f) => f.r === 5).x - Math.min(14, range)) < 1e-6)
  }
})
test('hologram screens close contact and bolts, then explodes; towers never lure', () => {
  const g = empty(),
    e = g.spawn('walker', 0.7, 0)
  g.reindex()
  g.activate(compile('relay', []), 0, 0)
  g.bullets.push({ x: 1, z: 0, life: 1, enemy: true, vx: -10, vz: 0, power: 10 })
  g.advance(dt)
  g.enemies(dt)
  g.projectiles(dt)
  assert.equal(g.bullets.length, 0)
  assert.equal(g.p.hp, 100)
  for (let i = 1; i < 180; i++) g.advance(dt)
  assert.ok(e.hp <= 0)
  const h = empty()
  for (let i = 1; i <= 4; i++) h.spawn('walker', i, 0)
  h.reindex()
  h.activate(compile('coil', []), 0, 0)
  h.advance(dt)
  assert.equal(h.bots.filter((b) => b.hp < 60).length, 3)
  assert.ok(!h.centres[0].s.lure)
})
test('scavenger pulses from player once, harvest pulls only kills from the host', () => {
  const g = empty()
  g.chips.push({ x: 7, z: 0 }, { x: 15, z: 0 })
  g.activate(compile('rifle', ['vac']), 0, 0)
  for (let i = 0; i < 33; i++) g.advance(dt)
  assert.deepEqual(
    g.chips.map((c) => !!c.pull),
    [true, false],
  )
  g.deal(compile('mine', ['harvest']), g.spawn('spider', 18, 0), 42)
  assert.deepEqual(
    g.chips.map((c) => !!c.pull),
    [true, false, true],
  )
})
test('fourth charge, time fuse and mark apply independently of later transfers', () => {
  const g = empty(),
    l = g.loadout
  l.install('capacitor', 'rifle')
  for (let i = 0; i < 4; i++) {
    l.items.get('rifle').cd = 0
    g.move(dt, idle)
  }
  assert.deepEqual(
    g.centres.map((a) => a.power),
    [29, 29, 29, 87],
  )
  const e = g.spawn('warden', 5, 0)
  g.deal(compile('rifle', ['mark', 'static']), e, 100)
  g.deal(compile('saw', []), e, 40)
  assert.equal(e.hp, e.max - 150)
  for (let i = 0; i < 25; i++) g.fields(dt)
  assert.equal(e.hp, e.max - 150 - 55 * 1.25)
})
test('Warden telegraphs a radial volley, drops a repair cache and can be interrupted', () => {
  const g = empty()
  g.time = 60
  g.populate(dt)
  const e = g.bots.find((e) => e.type === 'warden')
  assert.ok(e)
  e.x = 7
  e.z = 0
  e.cd = 0
  g.reindex()
  g.enemies(dt)
  assert.ok(e.phase > 0)
  assert.equal(g.bullets.length, 0)
  g.deal(compile('rifle', ['ambush']), e, 30)
  assert.equal(e.hp, e.max - 90)
  assert.equal(e.phase, 0)
  e.cd = 0
  for (let i = 0; i < 60; i++) g.enemies(dt)
  assert.equal(g.bullets.filter((b) => b.source === 'warden.bolt').length, 10)
  g.damage(e, e.hp)
  assert.equal(g.chips[0].value, 24)
  assert.equal(g.chips[0].heal, true)
})
test('new equipment and mod pools are reachable, with fresh compatible opening offers', () => {
  const l = new Loadout(() => 0)
  const first = l.draft(2),
    next = l.draft(3)
  assert.equal(first.filter((k) => k.type === 'Mod').length, 3)
  assert.ok(next.every((k) => !first.includes(k)))
  assert.equal(new Set([...equipment, ...mods].map((k) => k.id)).size, 64)
  for (const mod of mods)
    assert.ok(
      equipment.some((e) => compile(e.id, [mod.id]).active.has(mod.id)),
      mod.id,
    )
  assert.equal(compile('rifle', ['siphon', 'rapid', 'arc', 'fan', 'echo', 'mark']).heat, 0)
})
test('repeatable balance trials use live combat and never write play history', async () => {
  const { range } = await import('./lab.js')
  const first = range('spokes', [], 121, 'heavy')
  assert.ok(first.dps > 0)
  assert.deepEqual(range('coil', ['arc'], 123), range('coil', ['arc'], 123))
})

test('overlapping trails cannot stack a full radial volley at the muzzle', () => {
  const g = empty()
  const e = g.spawn('warden', 0, 0)
  g.reindex()
  const s = compile('spokes', ['trail', 'fan', 'rear'])
  for (let i = 0; i < 72; i++) g.zone('fire', g.p, 1.5, { s, power: 20 })
  g.fields(dt)
  assert.equal(e.max - e.hp, 60)
  g.time += 0.25
  g.fields(0.25)
  assert.equal(e.max - e.hp, 120)
})

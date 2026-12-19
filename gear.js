// Each activation creates one or more moving effect centres. A centre can
// produce impacts on contact, on expiry, or both. Passive fields follow it.
export const equipment = [
  [
    'rifle',
    'Carbine',
    'Fire a fast round with slight backward recoil.',
    0.14,
    29,
    'M2 9H18V14H9L7 20H3L5 14H2ZM18 11H22M11 14L13 18',
    { pathing: 'shot', speed: 36, life: 0.72, kick: -0.065, contact: true },
  ],
  [
    'dash',
    'Dash',
    'Rush through enemies in your movement direction. Briefly dodge hits. Shock effects land at the end.',
    1.95,
    82,
    'M3 5L10 12L3 19M12 5L19 12L12 19',
    { pathing: 'thrust', travel: 5.7, life: 0.19, contact: true, guard: 0.3, finish: true },
  ],
  [
    'saw',
    'Sawblade',
    'A spinning blade circles you, cutting through each machine several times.',
    2.15,
    52,
    'M12 2L15 6L20 5L19 10L22 14L17 16L16 21L11 19L7 22L5 17L1 14L5 10L4 5L9 6ZM9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12',
    { pathing: 'orbit', speed: 5.4, life: 1.95, contact: true, repeat: 0.32, size: 0.73 },
  ],
  [
    'relay',
    'Hologram',
    'Drop a decoy that draws pursuit for four seconds. Its expiry triggers impact effects.',
    4.6,
    0,
    'M5 21V10A7 7 0 0 1 19 10V21L15 18L12 21L9 18ZM9 10V12M15 10V12',
    { pathing: 'fixed', life: 4, lure: true, finish: true },
  ],
  [
    'disc',
    'Boomerang',
    'Throw a disc that slices through the pack and flies back to you for a second pass.',
    1.25,
    62,
    'M3 5L16 3L21 8L18 21L14 18L15 9L6 9Z',
    { pathing: 'return', speed: 23, life: 1.65, contact: true, kick: -0.18, size: 0.52 },
  ],
  [
    'stride',
    'Overdrive',
    'A steerable burst of extra running speed. Impact effects trigger when the boost ends.',
    1.35,
    0,
    'M3 6H12L17 12L12 18H3M16 6L21 12L16 18M3 12H10',
    { pathing: 'stride', life: 1.18, travel: 6, finish: true },
  ],
  [
    'pulse',
    'Pulse shell',
    'Block hits for a moment, then shock everything around you.',
    3.3,
    108,
    'M12 2L21 6V11Q20 18 12 22Q4 18 3 11V6ZM6 12H10L12 8L14 15L16 12H20',
    { pathing: 'self', life: 0.58, guard: 0.58, finish: true, radius: 4.4 },
  ],
  [
    'mine',
    'Landmine',
    'Arm a charge underfoot. A nearby machine triggers it, or it detonates after six seconds.',
    1.7,
    132,
    'M2 19H22M5 19V15A7 7 0 0 1 19 15V19M12 2V5M3 5L6 8M21 5L18 8',
    { pathing: 'fixed', life: 6, trigger: 2.3, finish: true, radius: 3.8 },
  ],
  [
    'well',
    'Gravity lance',
    'Send a slow core forward. It drags in machines and implodes at the end of its path.',
    3.7,
    118,
    'M12 2V6M2 12H6M22 12H18M12 22V18M5 5L9 9M5 19L9 15M19 5L15 9M19 19L15 15M9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12',
    { pathing: 'shot', life: 1.55, speed: 7, pull: 5.5, finish: true, radius: 4.6 },
  ],
  [
    'scatter',
    'Breach cannon',
    'A short fan of six pellets kicks you backwards. Each pellet carries its own effects.',
    0.88,
    38,
    'M3 12H21M3 12L19 4M3 12L19 20M5 8V16',
    { pathing: 'shot', life: 0.36, speed: 31, kick: -0.62, count: 6, spread: 0.78, contact: true },
  ],
].map(([id, name, desc, cd, damage, path, spec]) => ({
  id,
  name,
  desc,
  cd,
  damage,
  path,
  ...spec,
  type: 'Equipment',
}))

// Requirements are capability checks. Resolve everything a mod provides before
// checking consumers, so installing in a different order cannot change the result.
export const mods = [
  ['rapid', 'Fast cycle', 'Cycle 40% faster.', null, null, 'M4 10A8 8 0 1 1 6 18M4 4V10H10M12 7V12L16 14'],
  [
    'amp',
    'Amplifier',
    'Multiply movement and recoil by 4. Steering boosts and dashes gain 65% distance instead.',
    'motion',
    null,
    'M2 12H22L16 6M22 12L16 18M4 6H10M4 18H10',
  ],
  [
    'reverse',
    'Polarity',
    'Reverse movement and recoil. Double the impulse.',
    'motion',
    null,
    'M21 6H4L9 2M4 6L9 10M3 18H20L15 14M20 18L15 22',
  ],
  [
    'jet',
    'Jump jets',
    'Each use adds a forward kick. Scales with base cooldown.',
    null,
    'motion',
    'M12 3L21 12H16V18H8V12H3ZM9 21H15',
  ],
  [
    'arc',
    'Live wire',
    'Damage arcs to two other machines for 55% of the hit each.',
    'damage',
    null,
    'M13 2L4 14H11L10 22L20 9H13Z',
  ],
  [
    'burst',
    'Blast cap',
    'Explode at each impact for 75% power in a 3 m radius.',
    null,
    'damage area',
    'M12 2L14 8L21 5L17 12L22 18L14 16L12 22L9 16L2 18L7 12L3 5L10 8Z',
  ],
  [
    'halo',
    'Plasma veil',
    'A 2.5 m aura follows each effect centre, dealing 25% power every 0.2 s.',
    null,
    'damage area',
    'M3 12A9 9 0 1 0 12 3L15 6M9 12A3 3 0 1 1 15 12A3 3 0 1 1 9 12M3 5H7V9H3Z',
  ],
  [
    'trail',
    'Cinder trail',
    'Leave fire along the path for 1.5 s. Burns deal 18% power per tick.',
    null,
    'damage area',
    'M4 20Q5 11 15 4L13 11L21 8Q19 21 4 20ZM8 18L14 14',
  ],
  [
    'gravity',
    'Undertow',
    'A moving 4 m field pulls enemies toward the effect centre.',
    null,
    'area',
    'M2 2L9 9M9 4V9H4M22 2L15 9M15 4V9H20M2 22L9 15M4 15H9V20M22 22L15 15M15 20V15H20',
  ],
  [
    'frost',
    'Cold snap',
    'Each hit briefly stalls the target. Longer cycles stall for longer.',
    'damage',
    null,
    'M12 2V22M3 7L21 17M3 17L21 7M8 4L12 7L16 4M8 20L12 17L16 20',
  ],
  [
    'fan',
    'Splitter',
    'Triplicate moving projectiles or blades in a fan, each at 65% power.',
    'flight',
    null,
    'M12 22V4M9 7L12 3L15 7M3 9L9 18M21 9L15 18M3 14V9H8M21 14V9H16',
  ],
  [
    'pierce',
    'Rail core',
    'Pass through five extra targets. Impact effects repeat on each hit.',
    'stops',
    null,
    'M2 12H22L17 7M22 12L17 17M6 4V8M6 16V20M11 4V8M11 16V20',
  ],
  [
    'echo',
    'Double take',
    'Repeat the activation 0.3 s later with 60% power, including its movement.',
    null,
    null,
    'M3 4H15V16H3ZM9 16V21H21V9H15',
  ],
  [
    'vac',
    'Scavenger',
    'Pull chips within 5 m of each effect centre straight to you.',
    null,
    'area',
    'M4 4V13A8 8 0 0 0 20 13V4H15V13A3 3 0 0 1 9 13V4ZM4 9H9M15 9H20',
  ],
  [
    'nova',
    'Scrap bomb',
    'Kills explode for 80% of the killing hit. The blast can chain.',
    'damage',
    'area',
    'M6 17C0 15 1 3 12 3S24 15 18 17V21H6ZM7 11L9 13M17 11L15 13M10 18V21M14 18V21',
  ],
  [
    'wide',
    'Wide field',
    'Increase all area radii by 60%.',
    'area',
    null,
    'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15M8 8L3 3M16 16L21 21',
  ],
  [
    'heavy',
    'Flywheel',
    'Double damage and add 40% to the cycle time.',
    'damage',
    null,
    'M3 21L6 9H18L21 21ZM9 6A3 3 0 1 0 15 6A3 3 0 1 0 9 6',
  ],
  [
    'bounce',
    'Repulsor',
    'Damage pushes machines away from you. Stronger hits throw them farther.',
    'damage',
    null,
    'M2 12H22M7 6L2 12L7 18M17 6L22 12L17 18',
  ],
  [
    'mirror',
    'Mirror field',
    'Erase enemy bolts within 2.6 m of the effect centre.',
    null,
    'area',
    'M12 2L21 6V11Q20 18 12 22Q4 18 3 11V6ZM7 12H17L13 8M17 12L13 16',
  ],
  [
    'delay',
    'Aftershock',
    'Repeat each impact after 0.45 s as a 65% power blast.',
    null,
    'damage area',
    'M9 2H15M12 2V5M12 9V14L16 16M4 14A8 8 0 1 0 20 14A8 8 0 1 0 4 14',
  ],
].map(([id, name, desc, needs, provides, path]) => ({ id, name, desc, needs, provides, path, type: 'Mod' }))
export const gearById = Object.fromEntries(equipment.map((k) => [k.id, k]))
export const modById = Object.fromEntries(mods.map((k) => [k.id, k]))
export const reasons = {
  motion: 'Needs movement or recoil',
  damage: 'Needs a damage source',
  area: 'Needs an area effect',
  flight: 'Needs a projectile or blade',
  stops: 'Needs a shot that stops on hit',
}
export function compile(id, installed) {
  const base = gearById[id],
    caps = new Set()
  if (base.damage) caps.add('damage')
  if (base.travel || base.kick) caps.add('motion')
  if (base.radius || base.pull) caps.add('area')
  if (base.speed) caps.add('flight')
  if (base.pathing === 'shot' && base.contact) caps.add('stops')
  const active = new Set()
  let changed
  do {
    changed = false
    for (const key of installed) {
      const m = modById[key]
      if (active.has(key) || (m.needs && !caps.has(m.needs))) continue
      active.add(key)
      changed = true
      if (m.provides) for (const c of m.provides.split(' ')) caps.add(c)
    }
  } while (changed)
  const has = (k) => active.has(k)
  const factor = (has('heavy') ? 2 : 1) * (has('fan') ? 0.65 : 1)
  // Extra active circuits add 15, 20, 25, ... percentage points locally.
  // Effects retain full strength even in long combinations.
  const extra = Math.max(0, active.size - 3)
  const heat = 15 * extra + (5 * extra * (extra - 1)) / 2
  const cycle = ((base.cd * (has('heavy') ? 1.4 : 1)) / (has('rapid') ? 1.4 : 1)) * (1 + heat / 100)
  const force = has('reverse') ? -2 : 1
  return {
    ...base,
    active,
    heat,
    cycle,
    area: has('wide') ? 1.6 : 1,
    power: (base.damage || Math.round(55 * Math.sqrt(base.cd))) * factor,
    kick: ((base.kick || 0) + (has('jet') ? 1.6 * Math.sqrt(base.cd) : 0)) * force * (has('amp') ? 4 : 1),
    travel: (base.travel || 0) * force * (has('amp') ? 1.65 : 1),
  }
}
export const unlocks = [1, 1, 8, 16, 26, 38, 52, 68]
const bindings = ['Mouse0', 'ShiftLeft', 'Space', 'KeyE', 'KeyQ', 'Digit1', 'Digit2', 'Digit3']
export const keyName = (k) =>
  ({
    Mouse0: 'LMB',
    Mouse1: 'MMB',
    Mouse2: 'RMB',
    ShiftLeft: 'Shift',
    ShiftRight: 'R Shift',
    Space: 'Space',
  })[k] || k.replace(/^(Key|Digit)/, '')
export const cadence = (s) => (s.cycle < 0.5 ? (1 / s.cycle).toFixed(1) + '/s' : +s.cycle.toFixed(2) + 's')
export class Loadout {
  constructor(autoGear = new Set()) {
    this.autoGear = autoGear
    this.slots = []
    this.items = new Map()
    this.owners = new Map()
    this.unlock(1)
    this.add('rifle')
    this.add('dash')
  }
  unlock(level) {
    while (level >= unlocks[this.slots.length])
      this.slots.push({ key: bindings[this.slots.length], id: null })
  }
  setAuto(id, enabled) {
    const item = this.items.get(id)
    if (!item) return
    item.auto = enabled
    if (enabled) this.autoGear.add(id)
    else this.autoGear.delete(id)
  }
  // Replacement keeps the mods and cooldown progress. Auto follows the equipment.
  add(id, target = this.slots.findIndex((s) => !s.id)) {
    const slot = this.slots[target]
    if (!slot || !gearById[id] || this.items.has(id)) return false
    const old = this.items.get(slot.id)
    const keys = old?.mods || []
    const spec = compile(id, keys)
    const cd = old ? (old.cd / old.spec.cycle) * spec.cycle : 0
    if (old) this.items.delete(slot.id)
    for (const key of keys) this.owners.set(key, id)
    this.items.set(id, { spec, mods: keys, cd, auto: this.autoGear.has(id) })
    slot.id = id
    return true
  }
  equip(target, id) {
    const other = this.slots.find((s) => s.id === id)
    if (!id || !other || !this.slots[target]) return false
    other.id = this.slots[target].id
    this.slots[target].id = id
    return true
  }
  rebuild(id) {
    const item = this.items.get(id)
    if (!item) return
    item.mods = [...this.owners].filter(([, owner]) => owner === id).map(([k]) => k)
    const spec = compile(id, item.mods)
    item.cd *= spec.cycle / item.spec.cycle
    item.spec = spec
  }
  install(key, id) {
    if (!modById[key] || !this.items.has(id)) return false
    const before = this.owners.get(key)
    if (before === id) return true
    this.owners.set(key, id)
    this.rebuild(before)
    this.rebuild(id)
    return true
  }
  discard(key) {
    const before = this.owners.get(key)
    if (!before) return false
    this.owners.delete(key)
    this.rebuild(before)
    return true
  }
  draft(level) {
    this.unlock(level)
    const gear = equipment.filter((k) => !this.items.has(k.id)),
      chips = mods.filter((k) => !this.owners.has(k.id))
    const options = []
    function take(pool) {
      if (pool.length) options.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
    }
    // Offer a way to fill open slots. Otherwise a mixed draft is optional.
    // Keep two places for mods as long as there are enough left.
    if (this.slots.some((s) => !s.id) || Math.random() < 0.55) take(gear)
    while (options.length < 3 && (chips.length || gear.length)) take(chips.length ? chips : gear)
    if (options.length > 1) {
      const j = Math.floor(Math.random() * options.length)
      ;[options[0], options[j]] = [options[j], options[0]]
    }
    return options
  }
}

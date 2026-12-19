// Each activation creates one or more moving effect centres. A centre can
// produce impacts on contact, on expiry, or both. Passive fields follow it.
export const equipment = [
  [
    'rifle',
    'Carbine',
    'Fire a fast, steady stream of rounds.',
    0.14,
    29,
    'M2 9H18V14H9L7 20H3L5 14H2ZM18 11H22M11 14L13 18',
    { pathing: 'shot', speed: 36, life: 0.72, contact: true },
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
    1.95,
    61,
    'M12 2L15 6L20 5L19 10L22 14L17 16L16 21L11 19L7 22L5 17L1 14L5 10L4 5L9 6ZM9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12',
    { pathing: 'orbit', speed: 6.6, life: 2.1, contact: true, repeat: 0.32, size: 1.08 },
  ],
  [
    'relay',
    'Hologram',
    'Lure enemies and block bolts for 3 s, then explode within 5 m. Distracted machines within 4 m lose contact damage unless charging.',
    4.3,
    132,
    'M5 21V10A7 7 0 0 1 19 10V21L15 18L12 21L9 18ZM9 10V12M15 10V12',
    { pathing: 'fixed', life: 3, lure: true, radius: 5, finish: true },
  ],
  [
    'disc',
    'Boomerang',
    'Throw a disc that slices through the pack and flies back to you for a second pass.',
    1.25,
    62,
    'M3 5L16 3L21 8L18 21L14 18L15 9L6 9Z',
    { pathing: 'return', speed: 23, life: 1.65, contact: true, size: 0.52 },
  ],
  [
    'stride',
    'Overdrive',
    'Boost running speed. Impact effects trigger when the boost ends.',
    1.35,
    0,
    'M3 6H12L17 12L12 18H3M16 6L21 12L16 18M3 12H10',
    { pathing: 'stride', life: 1.18, travel: 6, finish: true },
  ],
  [
    'pulse',
    'Pulse shell',
    'Block hits for a moment, then shock everything around you.',
    3.05,
    116,
    'M12 2L21 6V11Q20 18 12 22Q4 18 3 11V6ZM6 12H10L12 8L14 15L16 12H20',
    { pathing: 'self', life: 0.58, guard: 0.58, finish: true, radius: 4.4 },
  ],
  [
    'mine',
    'Landmine',
    'Arm a charge underfoot. A nearby machine triggers it, or it detonates after six seconds.',
    1.52,
    132,
    'M2 19H22M5 19V15A7 7 0 0 1 19 15V19M12 2V5M3 5L6 8M21 5L18 8',
    { pathing: 'fixed', life: 6, trigger: 3.25, finish: true, radius: 4.65 },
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
    'A short fan of six pellets. Each pellet carries its own effects.',
    0.8,
    41,
    'M3 12H21M3 12L19 4M3 12L19 20M5 8V16',
    { pathing: 'shot', life: 0.36, speed: 31, count: 6, spread: 0.78, contact: true },
  ],
  [
    'coil',
    'Tesla tower',
    'Plant a coil for 5 s. Every 0.55 s, zap up to three visible targets within 7 m.',
    5.3,
    46,
    'M5 22H19M9 22L12 9L15 22M6 6H18M8 3H16M8 9H16M3 8L1 12H5L3 16M21 8L19 12H23L21 16',
    { pathing: 'fixed', life: 5, turret: 7, interval: 0.55, targets: 3 },
  ],
  [
    'sentry',
    'Gatling nest',
    'Deploy a 5 s gun that hits the nearest visible machine within 13 m every 0.2 s.',
    5.6,
    44,
    'M4 20L10 12H14L20 20M12 12V21M5 6H14V12H5ZM14 7H22V10H14',
    { pathing: 'fixed', life: 5, turret: 13, interval: 0.2 },
  ],
  [
    'bomb',
    'Frag grenade',
    'Lob a bomb to the cursor, up to 14 m away. After 0.55 s it hits a 5 m radius, even over cover.',
    1.64,
    129,
    'M15 6L18 3L21 6L18 9M14 7A8 8 0 1 0 17 10ZM6 13L10 10M19 2H22',
    { pathing: 'lob', life: 0.55, reach: 14, radius: 5, finish: true },
  ],
  [
    'rocket',
    'Bloodhound',
    'Launch a tracking missile. Detonates on first contact or at maximum range.',
    0.98,
    96,
    'M4 15L13 6L22 2L18 11L9 20ZM9 10H4L2 14L5 15M14 15V20L10 22L9 19M2 22L5 19',
    { pathing: 'shot', speed: 17, life: 1.3, seek: 5, detonate: true, finish: true, radius: 3.3 },
  ],
  [
    'rail',
    'Longshot',
    'A high velocity slug pierces up to five machines in a line.',
    0.89,
    123,
    'M2 10H17V7L23 12L17 17V14H2M4 5H12M4 19H12',
    { pathing: 'shot', speed: 54, life: 0.55, contact: true, hits: 5, size: 0.46 },
  ],
  [
    'torch',
    'Firehose',
    'Spray a broad tongue of plasma through the front rank. Short range, hits up to three.',
    0.105,
    15,
    'M13 2C14 9 22 10 20 16A8 8 0 0 1 4 15L7 9L9 13ZM9 20L12 15L15 20',
    { pathing: 'shot', speed: 22, life: 0.3, contact: true, hits: 3, size: 0.85 },
  ],
  [
    'spokes',
    'Pinwheel',
    'Send twelve needles out in all directions. Each cuts through two enemies.',
    1.36,
    48,
    'M12 2V22M2 12H22M5 5L19 19M5 19L19 5M8 12A4 4 0 1 0 16 12A4 4 0 1 0 8 12',
    {
      pathing: 'shot',
      speed: 20,
      life: 0.63,
      contact: true,
      count: 12,
      radial: true,
      spread: (Math.PI * 11) / 6,
      hits: 2,
    },
  ],
  [
    'patch',
    'Pit stop',
    'Repair 10 hull, then discharge a 5 m shockwave after 0.8 s.',
    6,
    148,
    'M9 3H15V9H21V15H15V21H9V15H3V9H9ZM18 4L21 7M3 17L6 20',
    { pathing: 'self', life: 0.8, heal: 10, radius: 5, finish: true },
  ],
  [
    'ice',
    'Cryo trap',
    'Drop a freezing snare for 4 s. Slows enemies within 5 m by half and pulses every 0.6 s.',
    4.3,
    30,
    'M2 12L7 4H17L22 12L17 20H7ZM12 6V18M6 9L18 15M6 15L18 9',
    { pathing: 'fixed', life: 4, pulse: 5, interval: 0.6, slow: 5, finish: true },
  ],
  [
    'cutter',
    'Ricochet',
    'Fire a thick disc that rebounds off walls up to three times and saws through six targets.',
    0.69,
    60,
    'M3 20L10 4L15 16L21 5M14 7L21 5V12M3 2H16',
    { pathing: 'shot', speed: 27, life: 1.45, contact: true, hits: 6, banks: 3, size: 0.68 },
  ],
  [
    'wing',
    'Wingman',
    'A satellite circles you for 4 s, sniping visible targets within 9 m every 0.36 s.',
    4.45,
    72,
    'M8 8H16V16H8ZM8 10L2 6V14L8 16M16 10L22 6V14L16 16M12 8V3M9 3H15',
    { pathing: 'orbit', life: 4, speed: 2.7, turret: 9, interval: 0.36 },
  ],
  [
    'mortar',
    'Siege mortar',
    'Mark the largest nearby machine within 16 m. After 1 s, demolish a 6 m radius.',
    2.45,
    208,
    'M2 19H22M5 19L8 13L15 19M6 11L14 3L19 8L11 16ZM16 3L21 8',
    { pathing: 'target', life: 1, reach: 16, radius: 6, finish: true },
  ],
  [
    'sweep',
    'Arc welder',
    'Sweep the street ahead with an 8 m beam. Hits each machine once per pass.',
    1.26,
    94,
    'M3 21V5Q16 5 21 17ZM3 21L16 9M8 17L9 12L13 13',
    { pathing: 'sweep', life: 0.42, reach: 8, contact: true },
  ],
  [
    'drum',
    'War drum',
    'Three shockwaves follow you in quick succession. Each hits everything within 4 m.',
    2.05,
    56,
    'M3 7Q12 1 21 7V17Q12 23 3 17ZM3 7Q12 13 21 7M7 10V18M17 10V18',
    { pathing: 'self', life: 0.93, pulse: 4, interval: 0.4, finish: true },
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
    'sprint',
    'Slipstream',
    'Run 25% faster for half the base cycle after use. Only affects movement input.',
    null,
    null,
    'M2 8H12L16 12L12 16H2M15 5L22 12L15 19M6 12H11',
  ],
  [
    'guard',
    'Phase mesh',
    'Block hits for 15% of the base cycle on use, up to 0.65 s. Extends built-in shields.',
    null,
    null,
    'M12 2L21 6V13L12 22L3 13V6ZM7 9L12 16L17 9',
  ],
  [
    'harvest',
    'Salvage line',
    'Chips dropped by this item fly straight to you, regardless of range.',
    'damage',
    null,
    'M2 5H22L14 14V20L10 22V14ZM8 2H16',
  ],
  [
    'leech',
    'Reclaimer',
    'Every 12 kills with this item restore 4 hull. Progress carries across activations.',
    'damage',
    null,
    'M12 2Q4 10 4 15A8 7 0 0 0 20 15Q20 10 12 2ZM12 11V19M8 15H16',
  ],
  [
    'rear',
    'Tail gun',
    'Fire a second volley backwards at 70% power.',
    'linear',
    null,
    'M2 12L8 6V10H16V6L22 12L16 18V14H8V18Z',
  ],
  [
    'aim',
    'Guidance',
    'Bend shots toward nearby visible targets. Strengthens native tracking.',
    'linear',
    null,
    'M3 21Q2 6 18 6M13 2L19 6L13 11M15 15H21M18 12V18',
  ],
  [
    'slug',
    'Fat round',
    'Widen contact by 0.65 m and boost contact damage by 25%.',
    'contact',
    null,
    'M3 6H13Q20 6 22 12Q20 18 13 18H3ZM7 6V18',
  ],
  [
    'range',
    'Accelerator',
    'Increase shot speed by 35% without shortening flight.',
    'linear',
    null,
    'M3 7L8 12L3 17M10 7L15 12L10 17M17 7L22 12L17 17',
  ],
  [
    'bank',
    'Bank shot',
    'Bounce off two extra walls. Each bounce adds 35% of starting power.',
    'linear',
    null,
    'M2 19L11 5L21 19M14 18L21 19V12M5 2H17',
  ],
  [
    'mark',
    'Tracer dye',
    'Tag targets for 2 s. Subsequent hits from any equipment deal 25% more damage.',
    'damage',
    null,
    'M3 3H13L22 12L12 22L3 13ZM7 7H10V10H7Z',
  ],
  [
    'giant',
    'Hull breaker',
    'Deal 80% more damage against walkers, rams and Wardens.',
    'damage',
    null,
    'M2 16L8 4H16L22 16L17 21H7ZM12 5L9 12H15L12 20',
  ],
  [
    'point',
    'Point blank',
    'Deal 65% more damage within 5 m of you.',
    'damage',
    null,
    'M2 7L7 12L2 17M22 7L17 12L22 17M10 10H14V14H10Z',
  ],
  [
    'sniper',
    'Deadeye',
    'Deal 85% more damage beyond 8 m from you.',
    'damage',
    null,
    'M4 12A8 8 0 1 0 20 12A8 8 0 1 0 4 12M12 1V8M12 16V23M1 12H8M16 12H23',
  ],
  [
    'opener',
    'First strike',
    'Deal 70% more damage to machines at full hull.',
    'damage',
    null,
    'M5 21H19M12 17V3M4 11L12 3L20 11M5 15L12 8L19 15',
  ],
  [
    'execute',
    'Cutoff',
    'Finish a machine if a hit leaves it below 22% hull. Wardens resist this until 8%.',
    'damage',
    null,
    'M3 3L21 21M21 3L3 21M3 8V3H8M16 3H21V8',
  ],
  [
    'static',
    'Time fuse',
    'Contact hits attach a charge for 55% bonus damage after 0.4 s if the target survives.',
    'contact',
    null,
    'M12 3A9 9 0 1 0 21 12M12 3V12H21M16 2V7H21',
  ],
  [
    'slow',
    'Tar field',
    'Slow enemies within 3.5 m of each effect by 35%. Extends Cryo trap by 1.5 m.',
    null,
    'area',
    'M3 5H21L16 11H8ZM3 13L12 21L21 13M12 11V16',
  ],
  [
    'backblast',
    'Backblast',
    'On use, hit a 3.5 m circle underfoot for 60% power. Once per volley.',
    null,
    'area damage',
    'M2 18H22M12 3V14L6 8M12 14L18 8M2 10L5 14M22 10L19 14',
  ],
  [
    'capacitor',
    'Capacitor',
    'Every fourth activation hits at triple power, including its echo.',
    'damage',
    null,
    'M4 6H19V18H4ZM19 10H22V14H19M8 9V15M12 9V15M16 9V15',
  ],
  [
    'siphon',
    'Heat sink',
    'This mod adds no heat and offsets two other active mods. Cycle 10% faster.',
    null,
    null,
    'M3 3V21M9 3V21M15 3V21M21 3V21M3 8H21M3 16H21',
  ],
  [
    'ambush',
    'Interrupter',
    'Hit winding or charging machines for triple damage and cancel surviving attacks.',
    'damage',
    null,
    'M12 2L22 21H2ZM12 9V14M12 17V18',
  ],
  [
    'rescue',
    'Redline',
    'Deal 70% more damage while your hull is at or below half.',
    'damage',
    null,
    'M2 12H6L9 4L14 20L17 12H22M17 4H22M19 2V7',
  ],
  [
    'shunt',
    'Quick return',
    'Kills shorten the current cooldown by 12% of a cycle each, up to 48% per activation.',
    'damage',
    null,
    'M3 12L9 6V10H19V18H13M6 18H10M16 3L21 7',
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
    'Leave fire along the path for 1.5 s. Burns deal 18% power per tick. Up to three burns stack per target.',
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
    'Pass through up to five extra targets. Impact effects repeat on each hit.',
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
    'On use, collect chips within 8 m of you. Slower gear reaches up to 13 m.',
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
    'Increase area radii by 40%.',
    'area',
    null,
    'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15M8 8L3 3M16 16L21 21',
  ],
  [
    'heavy',
    'Flywheel',
    'Double damage with 20% longer cycles.',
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
  linear: 'Needs a straight-firing projectile',
  contact: 'Needs a contact hit',
  damage: 'Needs a damage source',
  area: 'Needs an area effect',
  flight: 'Needs a projectile or blade',
  stops: 'Needs a shot with limited hits',
}
export function compile(id, installed) {
  const base = gearById[id],
    caps = new Set()
  if (base.damage) caps.add('damage')
  if (base.contact) caps.add('contact')
  if (base.pathing === 'shot') caps.add('linear')
  if (base.radius || base.pull || base.turret || base.pulse || base.lure) caps.add('area')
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
  const extra = Math.max(0, active.size - (has('siphon') ? 6 : 3))
  const heat = 15 * extra + (5 * extra * (extra - 1)) / 2
  const cycle =
    (((base.cd * (has('heavy') ? 1.2 : 1)) / (has('rapid') ? 1.4 : 1)) * (1 + heat / 100)) /
    (has('siphon') ? 1.1 : 1)
  return {
    ...base,
    active,
    heat,
    cycle,
    area: has('wide') ? 1.4 : 1,
    power: (base.damage || Math.round(55 * Math.sqrt(base.cd))) * factor,
    speed: (base.speed || 0) * (has('range') ? 1.35 : 1),
    seek: (base.seek || 0) + (has('aim') ? 3.5 : 0),
    banks: (base.banks || 0) + (has('bank') ? 2 : 0),
    guard: (base.guard || 0) + (has('guard') ? Math.min(0.65, base.cd * 0.15) : 0),
    slow: base.slow ? base.slow + (has('slow') ? 1.5 : 0) : has('slow') ? 3.5 : 0,
  }
}
export const unlocks = [1, 1, 5, 10, 16, 23, 29, 36]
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
  constructor(random = Math.random) {
    this.random = random
    this.recent = new Set()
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
    this.items.set(id, { spec, mods: keys, cd, auto: id !== 'dash' })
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
    if (!spec.active.has('capacitor')) item.charge = null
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
    // Favor fresh offers and chips that work right now. Unusable chips can still
    // surface as a fallback when the player has most of the pool installed.
    const useful = (k) =>
      k.type === 'Equipment' ||
      [...this.items.values()].some((item) => compile(item.spec.id, [...item.mods, k.id]).active.has(k.id))
    const take = (pool) => {
      if (!pool.length) return
      const ready = pool.filter(useful)
      const eligible = ready.length ? ready : pool
      const fresh = eligible.filter((k) => !this.recent.has(k.id))
      const choices = fresh.length ? fresh : eligible
      const k = choices[Math.floor(this.random() * choices.length)]
      options.push(k)
      pool.splice(pool.indexOf(k), 1)
    }
    take(gear)
    if (this.slots.some((s) => !s.id)) take(gear)
    while (options.length < 4 && (chips.length || gear.length)) take(chips.length ? chips : gear)
    this.recent = new Set(options.map((k) => k.id))
    return options
  }
}

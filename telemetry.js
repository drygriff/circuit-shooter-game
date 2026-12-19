// Simulation-side accounting. No I/O, random draws or feedback into the game.
// A build row belongs to a wave of activation. Enemy rows use the wave of impact.
export const schema = 1
const rounded = (n) => Math.round(n * 100) / 100
function totals() {
  return { hits: 0, damage: 0, overkill: 0, kills: 0 }
}
function tally(row, n, hp) {
  row.hits++
  row.damage += Math.min(hp, n)
  row.overkill += Math.max(0, n - hp)
  if (n >= hp) row.kills++
}
function wave(number, hull) {
  return {
    number,
    seconds: 0,
    hullStart: hull,
    hullEnd: hull,
    level: 1,
    damage: 0,
    kills: 0,
    taken: 0,
    samples: 0,
    botSum: 0,
    peakBots: 0,
    closeSum: 0,
    peakClose: 0,
    peakEffects: 0,
    peakCentres: 0,
    moving: 0,
    distance: 0,
    protected: 0,
    lowHull: 0,
    frames: 0,
    frameMs: 0,
    slowFrames: 0,
    peakFrameMs: 0,
    chipDrops: 0,
    chipsCollected: 0,
    xpCollected: 0,
    chipLosses: 0,
    repair: {},
    enemies: {},
    attacks: {},
    packs: 0,
    spawnCap: 0,
  }
}
export function layout(run) {
  return run.loadout.slots.map((slot) => {
    const item = run.loadout.items.get(slot.id)
    return {
      gear: slot.id,
      auto: item?.auto ?? false,
      mods: item?.mods || [],
      active: item ? [...item.spec.active] : [],
    }
  })
}
export class RunStats {
  constructor(version = 'test', kind = 'test') {
    this.current = wave(1, 100)
    this.data = {
      schema,
      version,
      kind,
      waves: [this.current],
      builds: [],
      decisions: [],
      layouts: [],
      wounds: [],
      fatal: null,
    }
    this.rows = new WeakMap()
    this.tick = 0
  }
  begin(g, dt) {
    if (this.current.number !== g.wave) {
      this.current = wave(g.wave, g.p.hp)
      this.data.waves.push(this.current)
      this.rows = new WeakMap()
    }
    this.current.seconds += dt
    this.sample = this.tick++ % 30 === 0
  }
  enemy(type) {
    return (this.current.enemies[type] ??= {
      ...totals(),
      spawned: 0,
      spawnHull: 0,
      despawned: 0,
      lifetimeKilled: 0,
      lifetimeDespawned: 0,
      samples: 0,
      near: 0,
      veryNear: 0,
      distanceSum: 0,
      firstClose: 0,
      approachSeconds: 0,
      stationary: 0,
      stunned: 0,
      decoy: 0,
      detours: 0,
      windups: 0,
      charging: 0,
      charges: 0,
      shots: 0,
      interrupted: 0,
    })
  }
  spawn(e, t) {
    e.born = t
    const row = this.enemy(e.type)
    row.spawned++
    row.spawnHull += e.hp
  }
  observe(e, d, t) {
    const row = this.enemy(e.type)
    row.samples++
    row.distanceSum += d
    if (d < 6) row.near++
    if (d < 2) {
      row.veryNear++
      if (!e.reached) {
        e.reached = true
        row.firstClose++
        row.approachSeconds += t - e.born
      }
    }
    if (e.stun > 0) row.stunned++
    else if (e.phase > 0) row.windups++
    else if (e.charge > 0) row.charging++
    else if (e.lastX != null && (e.x - e.lastX) ** 2 + (e.z - e.lastZ) ** 2 < 0.04) row.stationary++
    e.lastX = e.x
    e.lastZ = e.z
  }
  finishTick(g, dt) {
    const w = this.current,
      p = g.p
    if (p.hp > 0) this.data.fatal = null
    w.hullEnd = p.hp
    w.level = p.level
    if (p.hp <= 25) w.lowHull += dt
    if (p.ifr > 0) w.protected += dt
    w.peakBots = Math.max(w.peakBots, g.bots.length)
    w.peakEffects = Math.max(w.peakEffects, g.fx.length)
    w.peakCentres = Math.max(w.peakCentres, g.centres.length)
    if (!this.sample) return
    let close = 0
    for (const e of g.bots) if (e.hp > 0 && (e.x - p.x) ** 2 + (e.z - p.z) ** 2 < 36) close++
    w.samples++
    w.botSum += g.bots.length
    w.closeSum += close
    w.peakClose = Math.max(w.peakClose, close)
  }
  frame(ms) {
    if (ms <= 0) return
    const w = this.current
    w.frames++
    w.frameMs += ms
    w.peakFrameMs = Math.max(w.peakFrameMs, ms)
    if (ms > 33.4) w.slowFrames++
  }
  configuration(g) {
    const slots = layout(g),
      last = this.data.layouts.at(-1)
    if (!last || JSON.stringify(slots) !== JSON.stringify(last.slots)) {
      if (this.data.layouts.length < 512) this.data.layouts.push({ at: rounded(g.time), slots })
    }
  }
  row(item, auto) {
    const s = item.spec
    let r = this.rows.get(s)
    if (!r || r.auto !== auto) {
      r = {
        gear: s.id,
        wave: this.current.number,
        mods: [...item.mods],
        active: [...s.active],
        auto,
        heat: s.heat,
        power: s.power,
        cycle: s.cycle,
        seconds: 0,
        readyIdle: 0,
        uses: 0,
        echoes: 0,
        centres: 0,
        contactCentres: 0,
        blastCapable: !!(s.radius || s.pulse),
        turretCapable: !!s.turret,
        contactCapable: !!s.contact,
        wallHits: 0,
        decoySamples: 0,
        blasts: {},
        components: {},
        against: {},
        ...totals(),
        echoDamage: 0,
        sideDamage: 0,
        pierceDamage: 0,
        erased: 0,
        magnetized: 0,
        vacChips: 0,
        harvestChips: 0,
        stunAdded: 0,
        pushMetres: 0,
        pullMetres: 0,
        guardAdded: 0,
        travelRequested: 0,
        impulse: 0,
      }
      this.rows.set(s, r)
      this.data.builds.push(r)
    }
    return r
  }
  hit(g, e, n, source, credit) {
    const hp = e.hp,
      actual = Math.min(n, hp),
      enemy = this.enemy(e.type)
    tally(enemy, n, hp)
    this.current.damage += actual
    if (n >= hp) {
      this.current.kills++
      enemy.lifetimeKilled += g.time - e.born
      if (e.phase > 0) enemy.interrupted++
    }
    if (!credit) return
    const r = credit.row
    tally(r, n, hp)
    tally((r.components[source] ??= totals()), n, hp)
    tally((r.against[e.type] ??= totals()), n, hp)
    // Diagnostic subsets overlap, never add these to component totals.
    if (credit.echo) r.echoDamage += actual
    if (credit.side) r.sideDamage += actual
    if (credit.pierced) r.pierceDamage += actual
  }
  attack(kind) {
    return (this.current.attacks[kind] ??= {
      attempts: 0,
      landed: 0,
      damage: 0,
      blocked: 0,
      missed: 0,
      wall: 0,
      erased: 0,
    })
  }
  wound(g, source, raw) {
    const p = g.p,
      r = this.attack(source)
    if (p.ifr > 0) {
      r.blocked++
      return
    }
    const amount = Math.min(p.hp, Math.ceil(raw))
    if (!amount) return
    r.landed++
    r.damage += amount
    this.current.taken += amount
    const hit = {
      at: rounded(g.time),
      wave: g.wave,
      source,
      amount,
      before: p.hp,
      after: p.hp - amount,
      enemies: g.bots.length,
      near: 0,
      level: p.level,
    }
    g.near(p.x, p.z, 6, () => hit.near++)
    this.data.wounds.push(hit)
    if (amount === p.hp) this.data.fatal = hit
  }
  heal(source, p, n) {
    const r = (this.current.repair[source] ??= { count: 0, hull: 0, wasted: 0 })
    const amount = Math.min(n, p.max - p.hp)
    r.count++
    r.hull += amount
    r.wasted += n - amount
  }
  offer(g) {
    this.data.decisions.push({
      at: rounded(g.time),
      level: g.p.level,
      wave: g.wave,
      hull: g.p.hp,
      before: layout(g),
      offered: g.choices.map((k) => k.id),
      chosen: null,
    })
  }
  choice(g, id, slot, old) {
    const d = this.data.decisions.at(-1)
    if (d && !d.chosen) Object.assign(d, { chosen: id, slot, host: g.loadout.slots[slot]?.id, replaced: old })
  }
  snapshot(g, outcome) {
    return {
      ...this.data,
      outcome,
      seconds: rounded(g.time),
      level: g.p.level,
      kills: g.kills,
      hull: g.p.hp,
      final: layout(g),
      remaining: g.bots.reduce((counts, e) => {
        if (e.hp > 0) counts[e.type] = (counts[e.type] || 0) + 1
        return counts
      }, {}),
    }
  }
}

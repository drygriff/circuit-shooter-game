// Offline, descriptive summaries only. This module is never imported by gameplay.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
export const minimum = 12
const minSeconds = 8
function readSources(inputs) {
  const records = []
  for (const input of inputs) {
    if (!fs.existsSync(input)) continue
    if (fs.statSync(input).isDirectory()) {
      const files = fs
        .readdirSync(input, { withFileTypes: true })
        .filter((e) => e.isFile() && e.name.endsWith('.json'))
      records.push(...readSources(files.map((e) => path.join(input, e.name))))
    } else {
      try {
        const value = JSON.parse(fs.readFileSync(input, 'utf8'))
        if (Array.isArray(value)) records.push(...value)
        else records.push(value)
      } catch {
        console.warn('Skipped unreadable log', path.basename(input))
      }
    }
  }
  return records
}
function quantile(values, q) {
  const sorted = values.slice().sort((a, b) => a - b)
  const pos = q * (sorted.length - 1),
    i = Math.floor(pos)
  return sorted[i] + (pos - i) * ((sorted[i + 1] ?? sorted[i]) - sorted[i])
}
const round = (n) => Math.round(n * 100) / 100
function describe(rows, key) {
  const usable = rows.filter((r) => Number.isFinite(r.metrics[key]))
  if (usable.length < minimum) return null
  const values = usable.map((r) => r.metrics[key])
  const longest = usable.reduce((a, b) => (a.duration > b.duration ? a : b))
  const without = usable.filter((r) => r !== longest).map((r) => r.metrics[key])
  return {
    n: values.length,
    median: round(quantile(values, 0.5)),
    q25: round(quantile(values, 0.25)),
    q75: round(quantile(values, 0.75)),
    withoutLongest: round(quantile(without, 0.5)),
  }
}
const direct = ['arc', 'burst', 'delay', 'halo', 'nova', 'trail', 'static', 'backblast']
function summarizeVersion(runs) {
  const completed = runs.filter((r) => r.outcome === 'death')
  const output = {
    completed: completed.length,
    abandoned: runs.filter((r) => r.outcome === 'abandoned').length,
    interrupted: runs.filter((r) => r.outcome === 'interrupted').length,
    groups: {},
  }
  if (completed.length < minimum) return output
  const groups = new Map()
  for (const r of completed) {
    // Combine every segment for the same run first. Even a run that swaps
    // dozens of times gets at most one observation per metric and group.
    const local = new Map()
    function add(key, data) {
      if (!local.has(key)) local.set(key, {})
      const agg = local.get(key)
      for (const [k, v] of Object.entries(data)) if (Number.isFinite(v)) agg[k] = (agg[k] || 0) + v
    }
    add('survival', {
      duration: r.seconds,
      kills: r.kills,
      level: r.level,
      damage: r.waves.reduce((n, w) => n + w.damage, 0),
      skips: r.decisions.filter((d) => d.chosen === 'skip').length,
    })
    if (r.fatal)
      add('fatal / ' + r.fatal.source, {
        duration: r.seconds,
        enemiesNearby: r.fatal.near,
        hullBefore: r.fatal.before,
      })
    for (const w of r.waves) {
      const prefix = 'wave ' + w.number
      add(prefix, {
        seconds: w.seconds,
        damage: w.damage,
        kills: w.kills,
        taken: w.taken,
        samples: w.samples,
        close: w.closeSum,
        population: w.botSum,
        peak: w.peakBots,
        distance: w.distance,
        low: w.lowHull,
        xp: w.xpCollected,
        healing: Object.values(w.repair).reduce((n, h) => n + h.hull, 0),
        frames: w.frames,
        slow: w.slowFrames,
        frameMs: w.frameMs,
      })
      const attacks = { ...w.attacks }
      for (const [type, e] of Object.entries(w.enemies)) {
        // Include exposed waves with no attacks, so harmless encounters count.
        attacks[type + '.contact'] ??= {}
        if (['drone', 'warden', 'mortarBot'].includes(type)) attacks[type + '.bolt'] ??= {}
        if (type === 'ram') attacks['ram.charge'] ??= {}
        add(prefix + ' / enemy ' + type, {
          seconds: w.seconds,
          kills: e.kills,
          spawned: e.spawned,
          despawned: e.despawned,
          killedAge: e.lifetimeKilled,
          interrupts: e.interrupted,
          windup: e.windups,
          charging: e.charging,
          distanceSum: e.distanceSum,
          samples: e.samples,
          near: e.near,
          stalls: e.stationary,
          stunned: e.stunned,
          decoy: e.decoy,
          detours: e.detours,
          firstClose: e.firstClose,
          approach: e.approachSeconds,
          taken:
            (w.attacks[type + '.contact']?.damage || 0) +
            (type === 'ram' ? w.attacks['ram.charge']?.damage || 0 : w.attacks[type + '.bolt']?.damage || 0),
        })
      }
      for (const [type, observed] of Object.entries(attacks)) {
        const a = {
          attempts: 0,
          landed: 0,
          blocked: 0,
          missed: 0,
          erased: 0,
          wall: 0,
          damage: 0,
          ...observed,
        }
        add(prefix + ' / attack ' + type, {
          seconds: w.seconds,
          attempts: a.attempts,
          landed: a.landed,
          blocked: a.blocked,
          missed: a.missed,
          erased: a.erased,
          wall: a.wall,
          taken: a.damage,
        })
      }
    }
    for (const b of r.builds) {
      const base = 'wave ' + b.wave + ' / ' + b.gear + (b.auto ? ' auto' : ' manual')
      const totals = {
        seconds: b.seconds,
        damage: b.damage,
        overkill: b.overkill,
        kills: b.kills,
        hits: b.hits,
        uses: b.uses,
        guard: b.guardAdded,
        decoySamples: b.decoySamples,
        wallHits: b.wallHits,
        pullMetres: b.pullMetres,
        centres: b.contactCapable ? b.centres : undefined,
        contacts: b.contactCapable ? b.contactCentres : undefined,
        idle: b.readyIdle,
        heatSeconds: b.heat * b.seconds,
      }
      add(base, totals)
      // Same observed combination, including effects that change timing or radius.
      add(base + ' / build ' + ([...b.active].sort().join('+') || 'stock'), totals)
      for (const source of ['contact', 'nativeBlast', 'turret']) {
        if (
          source === 'turret' ? b.turretCapable : source === 'nativeBlast' ? b.blastCapable : b.contactCapable
        )
          add(base + ' / ' + source, { seconds: b.seconds, damage: b.components[source]?.damage || 0 })
      }
      for (const [source, blast] of Object.entries(b.blasts)) {
        add(base + ' / ' + source, { blasts: blast.count, empty: blast.empty, targets: blast.targets })
      }
      for (const mod of b.active) {
        const key = base + ' / ' + mod
        // Never allocate the entire host's damage to an attached modifier.
        const part = { seconds: b.seconds }
        if (direct.includes(mod)) part.damage = b.components[mod]?.damage || 0
        if (mod === 'echo') part.branch = b.echoDamage
        if (mod === 'fan') part.branch = b.sideDamage
        if (mod === 'pierce') part.branch = b.pierceDamage
        if (mod === 'mirror') part.erased = b.erased
        if (mod === 'vac') part.magnetized = b.vacChips ?? b.magnetized
        if (mod === 'harvest') part.magnetized = b.harvestChips
        if (mod === 'frost') part.stunAdded = b.stunAdded
        if (mod === 'bounce') part.pushMetres = b.pushMetres
        if (mod === 'gravity') part.pullMetres = b.pullMetres
        if (mod === 'rapid') part.uses = b.uses
        if (['amp', 'reverse', 'jet'].includes(mod)) part.motion = b.impulse + b.travelRequested
        if (Object.keys(part).length > 1) add(key, part)
      }
    }
    const choices = new Map()
    for (const d of r.decisions) {
      if (!d.chosen) continue
      for (const id of d.offered) {
        const count = choices.get(id) || { offers: 0, chosen: 0 }
        count.offers++
        if (id === d.chosen) count.chosen++
        choices.set(id, count)
      }
    }
    for (const [id, c] of choices)
      add('choice only / ' + id, { offers: c.offers, pickPercent: (100 * c.chosen) / c.offers })
    for (const [key, a] of local) {
      if (a.seconds !== undefined && a.seconds < minSeconds) continue
      const t = a.seconds
      const metrics =
        t === undefined
          ? a
          : {
              seconds: t,
              targetsPerBlast: a.targets / a.blasts,
              emptyBlastPercent: (100 * a.empty) / a.blasts,
              damage: a.damage,
              kills: a.kills,
              damagePerSecond: a.damage / t,
              hitsPerUse: a.hits / a.uses,
              overkillPercent: (100 * a.overkill) / (a.damage + a.overkill),
              killsPerMinute: (60 * a.kills) / t,
              damagePerUse: a.damage / a.uses,
              usesPerMinute: (60 * a.uses) / t,
              contactPercent: (100 * a.contacts) / a.centres,
              idlePercent: (100 * a.idle) / t,
              meanHeat: a.heatSeconds / t,
              takenPerMinute: (60 * a.taken) / t,
              healPerMinute: (60 * a.healing) / t,
              xpPerMinute: (60 * a.xp) / t,
              movementPerSecond: a.distance / t,
              lowHullPercent: (100 * a.low) / t,
              closeEnemies: a.close / a.samples,
              meanBots: a.population / a.samples,
              peakBots: a.peak,
              slowFramePercent: (100 * a.slow) / a.frames,
              meanFrameMs: a.frameMs / a.frames,
              spawnsPerMinute: (a.spawned * 60) / t,
              despawnsPerMinute: (a.despawned * 60) / t,
              secondsToKill: a.killedAge / a.kills,
              secondsToFirstClose: a.approach / a.firstClose,
              meanDistance: a.distanceSum / a.samples,
              interruptsPerMinute: (60 * a.interrupts) / t,
              windupPercent: (100 * a.windup) / a.samples,
              chargingPercent: (100 * a.charging) / a.samples,
              nearPercent: (100 * a.near) / a.samples,
              stationaryPercent: (100 * a.stalls) / a.samples,
              stunnedPercent: (100 * a.stunned) / a.samples,
              decoyPercent: (100 * a.decoy) / a.samples,
              detourPercent: (100 * a.detours) / a.samples,
              attemptsPerMinute: (a.attempts * 60) / t,
              landedPerMinute: (60 * a.landed) / t,
              blockedPerMinute: (60 * a.blocked) / t,
              erasedPerMinute: (60 * a.erased) / t,
              wallPerMinute: (60 * a.wall) / t,
              missedPerMinute: (60 * a.missed) / t,
              wallHitsPerMinute: (60 * a.wallHits) / t,
              addedGuardPerMinute: (60 * a.guard) / t,
              meanDecoyTargets: (0.5 * a.decoySamples) / t,
              branchDamagePerSecond: a.branch / t,
              magnetizedPerMinute: (60 * a.magnetized) / t,
              addedStunPerMinute: (60 * a.stunAdded) / t,
              pushMetresPerMinute: (a.pushMetres * 60) / t,
              pullMetresPerMinute: (a.pullMetres * 60) / t,
              requestedMotionPerMinute: (60 * a.motion) / t,
            }
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push({ duration: r.seconds, metrics })
    }
  }
  for (const [key, rows] of groups) {
    if (rows.length < minimum) continue
    const metrics = {}
    for (const k of Object.keys(rows[0].metrics)) {
      const summary = describe(rows, k)
      if (summary) metrics[k] = summary
    }
    output.groups[key] = metrics
  }
  return output
}
export function report(records) {
  const byId = new Map()
  let excluded = 0
  for (const r of records) {
    if (
      !r ||
      r.schema !== 1 ||
      r.kind !== 'play' ||
      !r.id ||
      !/^\d+\.\d+\.\d+$/.test(r.version) ||
      !Number.isFinite(r.seconds) ||
      !Array.isArray(r.builds) ||
      !Array.isArray(r.waves) ||
      !Array.isArray(r.decisions) ||
      !['interrupted', 'death', 'abandoned'].includes(r.outcome)
    ) {
      excluded++
      continue
    }
    const key = r.version + ':' + r.id,
      prior = byId.get(key)
    if (!prior || prior.revision < r.revision) byId.set(key, r)
  }
  const versions = {}
  for (const version of new Set([...byId.values()].map((r) => r.version))) {
    versions[version] = summarizeVersion([...byId.values()].filter((r) => r.version === version))
  }
  return { minimum, minSeconds, excluded, versions }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2),
    files = args.filter((s) => s !== '--json')
  const data = report(readSources(files.length ? files : ['runs']))
  if (args.includes('--json')) console.log(JSON.stringify(data, null, 2))
  else {
    console.log('Dead Circuit | Observations only. Selection and survival are not evidence of item strength.')
    console.log(
      'Minimum ' +
        minimum +
        ' distinct death runs per metric, ' +
        minSeconds +
        ' seconds of exposure per timed group.',
    )
    if (!Object.keys(data.versions).length) console.log('No player records found.')
    for (const [version, v] of Object.entries(data.versions)) {
      console.log(
        '\n' +
          version +
          ' | ' +
          v.completed +
          ' death runs, ' +
          v.abandoned +
          ' abandoned, ' +
          v.interrupted +
          ' interrupted',
      )
      if (v.completed < minimum) {
        console.log('Insufficient runs. No estimates.')
        continue
      }
      for (const [key, metrics] of Object.entries(v.groups)) {
        console.log('\n' + key)
        for (const [metric, m] of Object.entries(metrics))
          console.log(
            '  ' +
              metric +
              '  n=' +
              m.n +
              '  median ' +
              m.median +
              '  middle 50% [' +
              m.q25 +
              ', ' +
              m.q75 +
              ']  without longest ' +
              m.withoutLongest,
          )
      }
    }
  }
}

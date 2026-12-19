# Dead Circuit · Local run history

## Recording

If port 5173 is busy, the launcher automatically chooses a free local port. Use the address printed in the new window. Browser history is separate for different ports, while the launcher continues saving files in the same runs folder.

- On Windows, open **Play and Log.cmd** with a current Node.js installation. Keep its window open while you play. It serves the game at http://127.0.0.1:5173 and writes one JSON file per run to the adjacent `runs` folder. The folder appears on the first save. Disk files stay until you delete them.
- Opening **Dead Circuit.html** directly works offline. It saves the latest 120 runs in this browser's local IndexedDB when available. Press **Shift+F8** to download the history as JSON. This pauses active play. Open the same file in the same browser profile to export later. Browser storage can be cleared or unavailable, particularly with private browsing or local files. In that case, export before closing the page.
- Development sessions started with `npm start` save under the project folder. The packaged launcher saves beside the exported game. Browser storage for the launcher and the standalone file can be separate.
- Runs checkpoint every 15 seconds of simulation and on pause. Death and quitting through the menu finalize the record. Closing the tab early can lose the last few seconds. A checkpoint is an incomplete run and cannot resume gameplay.
- Everything stays local. The optional recorder only listens on this computer and accepts writes from its own page. Logs contain a random run ID, start timestamp, version, gameplay and timing data. There is no persistent player ID, key history, account data or remote analytics.

## Review

Run `node report.mjs` in this folder to summarize local files. To include an exported archive, use `node report.mjs runs "path/to/export.json"`. Add `--json` for machine-readable summaries. Duplicate copies and checkpoints count once by version and run ID. The latest revision wins.

**Use the report to form questions. Never automatically tune for one run, a personal best, a favorite item, a frequent pick or a skip.** The game never reads these estimates.

1. A metric needs at least **12 distinct runs ending in death** in the same version and group. Automated tests, quits and incomplete runs contribute no estimates. Timed groups need at least **8 seconds** per run. Each run has equal weight even after repeated loadout changes. Sparse combinations may take many runs to appear.
2. Inspect the median, middle 50% and median with the longest run removed. The latter is a sensitivity check. Twelve runs is a reporting minimum, not proof of a balance problem. Seek a similar signal in a fresh batch before making changes.
3. Compare the same wave, equipment, activation mode and similar active mod sets. Consider survival bias, enemy density, available targets, aim, missed opportunities, heat, mobility, defensive value and player learning. These are repeated plays and can all come from one player. Neither selection nor correlation establishes a causal effect. Check suspected interactions in controlled paired simulations.
4. A choice group describes how often an item was offered and selected per run. Skips are recorded separately. A fatal group describes deaths from that source. Its sample count covers those deaths only. Attack groups include waves where a present enemy type never attacked. Abandonment can still bias the completed sample.

## What the numbers mean

- **Builds** record equipped seconds, ready but idle time, activations, emitted effects, direct contacts, wall hits, cooldown, heat, installed and active mods. A mod present only in `mods` is dormant. `layouts` contains loadouts used on resume. `decisions` includes offers, hull, choices, skips, destination and replaced equipment.
- **Damage** counts actual enemy HP removed. Overkill is separate. `components` splits it by contact, turret, native blast, arc, burst, delay, halo, trail, time fuse, backblast and nova. `against` groups the same damage by enemy type. Each breakdown totals to the build's damage. A delayed effect retains its original build and activation wave even after a swap. Enemy and wave totals use the time of impact.
- **Branches** such as echo, side shots and piercing overlap those components and each other. Never add them to damage totals. A kill goes to the finishing hit. Timing, area, force and damage multipliers are part of the build. No extra damage is invented for those mods. Blast counts include empty detonations. Requested travel and impulse can differ from actual displacement.
- **Utility** includes added stun and guard time, pushed and pulled distance, attracted chips, erased projectiles and decoy targeting. Shared mechanics such as an innate pull plus Gravity report the combined effect.
- **Enemies** track spawn and despawn pressure, health, lifetime, kills, first approach within 2 m, attacks, interrupted windups and proximity. Behavior is sampled twice per simulation second. Near means within 6 m. Stationary means under 0.2 m of movement between samples outside stun, charge and windup. It can reflect crowding. Approach and kill times include only enemies that reached those events.
- **Incoming damage** records source, hull before and after, nearby threats and fatal hit. Contact attempts count overlapping ticks. Charge and bolt attempts count launches, strikes count detonations. Blocked ticks include invulnerability after a hit. A projectile can cross a wave boundary.
- **Wave context** includes crowd peaks, healing and waste, XP, chip losses, movement, low hull, protection, effects and frame times. Slow frames exceed 33.4 ms. A frame interval can reflect browser scheduling as well as rendering cost.


## 0.6.0 review

The available 0.5.0 folder held four deaths and two checkpoints, plus my-feedback.txt. No later play logs were present. The longest completed example reached level 27 with four slots unlocked. One run reached wave four without Scavenger and lost dozens of chips. Neither example establishes a typical outcome. The written notes on controls, utility, ground effects and targeting guided the changes. The old version also predates the current Auto defaults.

The tests below are synthetic. Starter gear, player speed, draft choices, XP, enemy mix and item combinations can all shift the result. Keep new player logs separate by version. In particular, check whether players have enough time with slots seven and eight, whether the telegraphs are visible through a busy build, and whether manual grenade placement feels responsive.

### Headless combat lab

Run these commands in the source project after installing its dependencies. The standalone export only needs the game and optional local recorder.

```sh
npm run lab
npm run lab -- 12 rifle rifle+vac rifle+heavy relay mine saw coil sentry bomb spokes wing
npm run lab -- 6 rifle+arc+burst+pierce disc+fan+halo+trail spokes+fan+trail+rear
npm run lab -- 12 survival
```

The first argument is the number of seeds, default 3. Use IDs from gear.js joined by plus signs. Unknown, duplicate or dormant mods are rejected. With no cases the lab sweeps the whole equipment list and runs the survival pilot. Each trial uses the real 60 Hz simulation without rendering, wall-clock waits, storage or network access. The in-memory stats are separate from play logs.

- **Moving rushes** use one automatic item against ten packs of ten mixed enemies over 20 seconds, starting at 90 seconds of scaling. The pilot circles and aims at the nearest enemy each tick. It refills hull each tick and disables levels. The first four columns give mean effective damage per second, kills, XP and incoming damage. Healing, low-hull bonuses and utility for other weapons are poorly represented here.
- **holdDps** repeats the rushes standing still. Movement gear waits. **heavyDps** uses one stationary, non-attacking Warden dummy at 6 m with an oversized hull. Close-range equipment may never connect. This separates sustained fire from crowd-clear saturation. Neither drill predicts survival.
- **Survival** runs normal spawns, XP, health and drafts until death or 300 seconds. The pilot circles, updates aim every eight ticks, holds Dash near threats, fills empty slots and randomly distributes compatible mods among less loaded items. It never plans synergies, steers for chips or intentionally dodges warnings. The final column identifies runs stopped at the time limit.
- Seeds begin at 451 and advance by 65,537. Rush bearings and distances use a separate stream. The same seed reproduces a case, though different kills and drafts consume different random draws and later fights can diverge.

### Patch comparison

For the old baseline, a temporary copy of the 0.5.2 simulation and draft code received seeded random draws. These are rounded mean effective DPS from the moving rushes with 12 seeds each.

| Equipment | 0.5.2 | 0.6.0 |
| --- | ---: | ---: |
| Carbine | 176 | 177 |
| Carbine with Flywheel | 242 | 279 |
| Hologram | 0 | 225 |
| Landmine | 224 | 256 |
| Sawblade | 169 | 221 |

Mean carbine XP with and without Scavenger changed from 62 vs 55 to 64 vs 63. The pilot shoots the nearest target, which favors natural collection. Test this again while shooting into distant groups. The new grenade scored 299 moving DPS and 77 against the 6 m dummy. Gatling nest scored 154 and 200 respectively. Both roles have a reason to exist. A Pinwheel with Splitter, Cinder trail and Tail gun cleared all 100 rush targets on average even with the overlap cap. Watch that combination in longer fights.

Across 12 survival seeds per version, median time rose from 107 to 153 seconds and median equipped slots from four to five. The new pilot died between 97 and 179 seconds and reached at most six slots. Actual late runs and real play remain important, especially with more deliberate builds.

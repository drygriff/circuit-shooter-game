# Dead Circuit · 0.6.0

Read the [patch notes](PATCH.md) or open **Controls → Item index** to search all 24 equipment pieces and 40 mods by name or effect.

[Play on GitHub Pages](https://drygriff.github.io/circuit-shooter-game/)

An endless top-down 3D survival game. Open `Dead Circuit.html` from the export folder in a modern WebGL 2 browser. The game runs offline. All art, fonts and code are bundled. Keep LICENSES.txt with the game when distributing it.

## Local balance logs

See [BALANCE.md](BALANCE.md) for recording options, reading the data and safeguards for balance reviews. Use `npm run balance` here to summarize logs from development and the 0.5.0 through 0.6.0 exports. Gameplay never reads the report.

## Play

You start each run with two slots. Your aim always follows the mouse. The carbine fires automatically. Hold left Shift to dash whenever ready. Dash and Overdrive require directional input. Aim controls projectiles and grenade placement. Guns have no movement recoil.

| Action | Input |
| --- | --- |
| Move | WASD or arrows |
| Open the paused loadout | Tab, Esc, P or Loadout |
| Default slot bindings, in order | Left click, left Shift, Space, E, Q, 1, 2, 3 |
| Inspect an icon | Hover or tap |
| Claim salvage | Drag one of the top icons into a slot |
| Pass on salvage | Skip |

On touchscreens, move with the stick, drag on the street to aim, and hold a slot to use it.

Blue chips earn salvage. Green chips also repair hull. Additional slots unlock at levels 5, 10, 16, 23, 29 and 36. Leveling repairs up to 10 hull. Enemy durability, damage, speed and spawn pressure continue to rise.

## Loadout

Each column holds one orange equipment icon and a stack of cyan mods. Hover over an icon for its description and stats. Click the key at the top of any column to rebind it. Multiple slots can share a control. Movement and pause keys are reserved. **Auto** repeats the equipment whenever ready. Each pickup starts on Auto except Dash. Grey keys remain editable. Rebinding a key leaves Auto unchanged.

Leveling opens this board with four salvage choices. With an open slot you get two equipment pieces, otherwise one. The remaining offers favor mods you can use immediately, with more equipment when mods run low. The previous offers are avoided when possible. You can rearrange equipment both before and after picking. Drag a reward to a column or **Skip** to repair up to 20 extra hull. Either choice leaves you paused until you resume.

- Drag equipment you own between columns to swap it along with its mods. Auto moves with the equipment. The key stays with the column.
- Drop **new** equipment onto occupied gear to replace it. You lose the old item. The new one inherits its mods and cooldown progress. No items are stored off the board.
- Drag a mod to another equipped item to transfer it. Drop one on **Discard mod** to lose it. Discarded mods and replaced equipment may appear as future rewards.

### Heat

Stack as many mods as you like. Each piece of equipment has its own heat. The first three active mods add no delay. Mods four, five, six and seven increase total cycle time by 15%, 35%, 60% and 90% respectively. Each further mod adds five percentage points more than the last. Dormant mods generate no heat until activated. Heat sink increases the allowance to six active mods including itself. Damage and effects stay at full strength.

For example, six active mods on the carbine make the time between shots 60% longer. Split three onto the carbine and three onto Dash to remove that delay. Check the projected rate or cooldown shown in each column while dragging.

Mods need an equipped item. Amber highlights mark destinations where the mod would lie dormant. You can still install it there. Hover over an amber icon to see which effect is missing. Adding another mod can activate it. Changing mods preserves cooldown progress and affects future activations. Existing effects finish with their original settings.

Power is the basis for percentage effects. Equipment without a base hit gets a power value derived from its base cooldown. Added damage can activate other effects. Fast items show activations per second, slower ones show seconds per cycle.

## Builds to try

- **Hologram + Undertow + Blast cap** draws a crowd for its finishing detonation. Uncharged enemies focused on the hologram lose contact damage within 4 m of it.
- **Tesla tower + Wide field + Tracer dye** marks groups for your other weapons. Place it near an intersection with good sight lines.
- **Carbine + Hull breaker + Flywheel** brings down Wardens. Step between the red warning lines before their volleys. Collect the green drop for 24 XP and up to 18 hull.
- **Frag grenade + Aftershock + Salvage line** collects distant kills. Switch off Auto to choose the landing position and timing yourself.
- **Dash + Cinder Trail + Aftershock** burns the route and leaves a timed explosion at the landing point.

Open the summary after a run for damage and kills by equipment, including gear you replaced. Runs reset equipment, mods and controls. Best survival time is stored locally when browser storage is available.

## Development

Use a current Node.js release and run `npm ci` in this directory.

- `npm start` serves the development build at http://127.0.0.1:5173. Refresh to rebuild.
- `npm run pages` refreshes `index.html` and `LICENSES.txt` for GitHub Pages. Commit these with the source changes and push to `main` to publish. The hosted game stores history in the browser and supports Shift+F8 exports.
- `npm run build` writes the portable HTML and third-party licenses into `dist/`.
- `npm run lab` runs seeded combat and survival trials without rendering or saving history. See [BALANCE.md](BALANCE.md) for focused comparisons and limitations.
- `npm test` runs the simulation tests, including 600 fixed steps with a replenished 400-bot population.
- `npm run check` uses locally installed Chrome to test the menu, drafting, pause, retry and a synthetic horde. Screenshots and the instrumented test page go in `qa/`. Frame rates are indicative and hardware dependent.

`sim.js` owns fixed-step combat, effect processing, the collision grid and shared route map. `gear.js` defines items, mod capabilities and the loadout. `loadout-ui.js` draws its editor and the active slots. `render.js` batches moving parts and effects with Three.js instancing. `models.js` constructs robot and player meshes. `city.js` creates the looping city blocks and paints the street and window textures. `main.js` handles input, UI, synthesized sound and the game loop.

The title illustration was generated for this project. Gameplay models, street textures and sound effects are procedural. The export includes licenses for Three.js and the bundled fonts.

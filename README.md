# Dead Circuit

[Play on GitHub Pages](https://drygriff.github.io/circuit-shooter-game/)

An endless top-down 3D survival game. Open `Dead Circuit.html` from the export folder in a modern WebGL 2 browser. The game runs offline. All art, fonts and code are bundled. Keep LICENSES.txt with the game when distributing it.

## Local balance logs

See [BALANCE.md](BALANCE.md) for recording options, reading the data and safeguards for balance reviews. Use `npm run balance` here to summarize logs from development and the 0.5.0, 0.5.1 and 0.5.2 exports. Gameplay never reads the report.

## Play

You start each run with two slots. Your aim always follows the mouse. The carbine fires automatically. Hold left Shift to dash whenever ready. Dash follows movement or, when stationary, the cursor.

| Action | Input |
| --- | --- |
| Move | WASD or arrows |
| Open the paused loadout | Tab, Esc, P or Loadout |
| Default slot bindings, in order | Left click, left Shift, Space, E, Q, 1, 2, 3 |
| Inspect an icon | Hover or tap |
| Claim salvage | Drag one of the top icons into a slot |
| Pass on salvage | Skip |

On touchscreens, move with the stick, drag on the street to aim, and hold a slot to use it.

Blue chips earn salvage. Green chips also repair hull. Additional slots unlock at levels 8, 16, 26, 38, 52 and 68. Leveling repairs up to 10 hull. Enemy durability, damage, speed and spawn pressure continue to rise.

## Loadout

Each column holds one orange equipment icon and a stack of cyan mods. Hover over an icon for its description and stats. Click the key at the top of any column to rebind it. Multiple slots can share a control. Movement and pause keys are reserved. **Auto** repeats the equipment whenever ready. Each pickup starts on Auto except Dash and Overdrive. Grey keys remain editable. Rebinding a key leaves Auto unchanged.

Leveling opens this board with three salvage choices. While supplies last, at least two are mods. You can rearrange equipment both before and after picking. Drag a reward to a column or **Skip** to repair up to 20 extra hull. Either choice leaves you paused until you resume.

- Drag equipment you own between columns to swap it along with its mods. Auto moves with the equipment. The key stays with the column.
- Drop **new** equipment onto occupied gear to replace it. You lose the old item. The new one inherits its mods and cooldown progress. No items are stored off the board.
- Drag a mod to another equipped item to transfer it. Drop one on **Discard mod** to lose it. Discarded mods and replaced equipment may appear as future rewards.

### Heat

Stack as many mods as you like. Each piece of equipment has its own heat. The first three active mods add no delay. Mods four, five, six and seven increase total cycle time by 15%, 35%, 60% and 90% respectively. Each further mod adds five percentage points more than the last. Dormant mods generate no heat until activated. Damage and effects stay at full strength.

For example, six active mods on the carbine make the time between shots 60% longer. Split three onto the carbine and three onto Dash to remove that delay. Check the projected rate or cooldown shown in each column while dragging.

Mods need an equipped item. Amber highlights mark destinations where the mod would lie dormant. You can still install it there. Hover over an amber icon to see which effect is missing. Adding another mod can activate it. Changing mods preserves cooldown progress and affects future activations. Existing effects finish with their original settings.

Power is the basis for percentage effects. Equipment without a base hit gets a power value derived from its base cooldown. Added damage can activate other effects. Fast items show activations per second, slower ones show seconds per cycle.

## Builds to try

- **Hologram + Live Wire + Plasma Veil** draws machines into a decoy. Live Wire starts dormant. Plasma Veil makes the decoy deal damage that jumps to other machines.
- **Boomerang + Undertow + Blast Cap** pulls enemies along the outbound and return paths and detonates on contact.
- **Carbine + Amplifier + Polarity** turns the gun's recoil into forward propulsion. Keep firing to chase your aim.
- **Dash + Cinder Trail + Aftershock** burns the route and leaves a timed explosion at the landing point.

Runs reset equipment, mods and controls. Best survival time is stored locally when browser storage is available.

## Development

Use a current Node.js release and run `npm ci` in this directory.

- `npm start` serves the development build at http://127.0.0.1:5173. Refresh to rebuild.
- `npm run pages` refreshes `index.html` and `LICENSES.txt` for GitHub Pages. Commit these with the source changes and push to `main` to publish. The hosted game stores history in the browser and supports Shift+F8 exports.
- `npm run build` writes the portable HTML and third-party licenses into `dist/`.
- `npm test` runs the simulation tests, including 600 fixed steps with a replenished 400-bot population.
- `npm run check` uses locally installed Chrome to test the menu, drafting, pause, retry and a synthetic horde. Screenshots and the instrumented test page go in `qa/`. Frame rates are indicative and hardware dependent.

`sim.js` owns fixed-step combat, effect processing, the collision grid and shared route map. `gear.js` defines items, mod capabilities and the loadout. `loadout-ui.js` draws its editor and the active slots. `render.js` batches moving parts and effects with Three.js instancing. `models.js` constructs robot and player meshes. `city.js` creates the looping city blocks and paints the street and window textures. `main.js` handles input, UI, synthesized sound and the game loop.

The title illustration was generated for this project. Gameplay models, street textures and sound effects are procedural. The export includes licenses for Three.js and the bundled fonts.


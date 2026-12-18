# The library: reusable people, roles and locations

Every video picks from here first and only adds what is missing, so videos get faster and characters can recur.

| What | Built-in (plugin-owned, updated with the plugin) | Yours (never overwritten) | Picture |
|---|---|---|---|
| Base people (body, face, hair, everyday clothes) | `cast/people.js` (#1–#22) | `cast/my_people.js` (#101+) | `catalog/people.png` |
| Role kits (clothes, hat, tool for a job) | `cast/roles.js` (R1–R22) | `cast/my_roles.js` (R101+) | `catalog/roles.png` |
| Location presets (a set + options) | `sets/catalog.js` (#1–#30) | `sets/my_locations.js` (#101+) | `catalog/locations_NN.png` |
| Set code (drawing of a place) | `sets/*.js` | `sets/my/*.js` | — |
| Sounds (effects, music stings, ambience) | `sounds/index.json` (68 built-in, synthesised) + `sounds/pack_index.json` (13 bundled real recordings in `sounds/pack/`) | `sounds/my_index.json` + `sounds/my/` | `sounds/preview/*.mp3` |

Sounds: `python tools/sounds.py --list` / `--find kiss`, and `--add <file> --id <id> --tags ...` to save a new one. Use any id as a shot `sfx` or `amb` name.

## Using it in a project's `scenes/cast.js`
```js
import { person } from '/library/cast/index.js';
export const DOC = person('man_beard', 'doctor');                                   // a person + a role
export const MECHANIC = person('man_big', 'mechanic', { hatColor: '#3a6ea5' });     // + tweaks
export const WIFE = person('woman_young', null, { color: '#f29ac0', name: 'WIFE' }); // just a person, recoloured
export const NURSE = person('woman', 'nurse', { add: ['earrings'], remove: ['nurseCap'] });
```
and a location in a shot: `import { loc } from '/library/sets/catalog.js'; const r = loc('street_night')(g, t, cam);` (or `loc(20)`).

## When nothing fits: make it, then SAVE it
1. **A new person** (a new look that will be useful again): add it to `cast/my_people.js` with the next free number from 101.
   ```js
   export const PEOPLE = {
     man_mohawk: { n: 101, label: 'man with mohawk', skin: 'tan', hair: 'mohawk', hairColor: 'red', top: 'tshirt', color: '#16141a', legs: '#3a6ea5' },
   };
   ```
2. **A new role** (a job or costume): add it to `cast/my_roles.js` (`export const ROLES = { pilot: { n: 101, label: 'pilot', top: 'suit', … , prop: '…' } }`).
   If the role needs a garment, hat or tool the engine can't draw yet, add it to `engine/toon2d.js` too and note it in `my_roles.js`
   (engine changes are overwritten by plugin updates, so also tell the user they were made).
3. **A new location:** write the set in `sets/my/<name>.js` (from `engine/toonkit.js` pieces, following an existing set), then register it in
   `sets/my_locations.js`:
   ```js
   import { airport } from './my/airport.js';
   export const SETS = { airport };
   export const LOCATIONS = [{ n: 101, id: 'airport_gate', set: 'airport', opts: {}, label: 'airport gate' }];
   ```
   A new *variant* of an existing place (night, other colours, other sign) is only a new `LOCATIONS` entry with different `opts`.
4. Run `python tools/catalog.py` to refresh the pictures, and tell the user the new numbers.

Rules: never renumber or delete entries (old projects use them); keep every new piece in the house look (flat colours,
ink outlines, no `Math.random`); one character = one object, identical in every shot of a video.

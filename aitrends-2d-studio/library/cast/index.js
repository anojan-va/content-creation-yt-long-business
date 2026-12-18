// library/cast/index.js — build a character from the library:
//   person('man_beard', 'mechanic', { hairColor: 'grey', name: 'BOB' })
//   person('woman', null, { color: '#3fb950' })          // just a base person, recoloured
//   person('woman_young', 'nurse', { add: ['earrings'], remove: ['nurseCap'] })
// Base people: library/cast/people.js  •  Roles: library/cast/roles.js  •  Picture: library/catalog/people.png, roles.png
import { PEOPLE as BUILTIN_PEOPLE } from './people.js';
import { ROLES as BUILTIN_ROLES } from './roles.js';
// YOUR additions live in my_people.js / my_roles.js (same format, numbers from 101 up). They are never shipped or
// overwritten by plugin updates. Missing files are fine.
const opt = (f, k) => import(f).then(m => m[k] || {}).catch(() => ({}));
const MY_PEOPLE = await opt('./my_people.js', 'PEOPLE'), MY_ROLES = await opt('./my_roles.js', 'ROLES');
export const PEOPLE = { ...BUILTIN_PEOPLE, ...MY_PEOPLE };
export const ROLES = { ...BUILTIN_ROLES, ...MY_ROLES };

const CLOTHES = ['top', 'color', 'color2', 'legs', 'skirt', 'shoes', 'shirtText', 'textColor', 'tieColor', 'apronColor', 'vestColor', 'hatColor', 'prop', 'tail'];
const OUTFIT_ACC = new Set(['cap', 'beanie', 'tie', 'apron', 'hivis', 'chefHat', 'nurseCap', 'hardHat', 'policeCap', 'veil', 'mask', 'hood', 'headband', 'bow', 'fireHelmet', 'headscarf', 'halo', 'wings', 'collar', 'whistle', 'medMask', 'hivis', 'astroHelmet', 'astroPack', 'goldChain', 'glassesChain']);

export function person(base, role = null, tweaks = {}) {
  const b = typeof base === 'string' ? PEOPLE[base] : base;
  if (!b) throw new Error(`person(): no base person '${base}' in library/cast/people.js`);
  const r = role ? (typeof role === 'string' ? ROLES[role] : role) : null;
  if (role && !r) throw new Error(`person(): no role '${role}' in library/cast/roles.js`);
  const ch = { ...b }; delete ch.n; delete ch.label;
  let acc = [...(b.accessory || [])];
  if (r) {
    for (const k of CLOTHES) delete ch[k];
    acc = acc.filter(a => !OUTFIT_ACC.has(a));                      // keep face accessories (glasses, earrings…)
    for (const [k, v] of Object.entries(r)) if (!['n', 'label', 'accessory', 'noHair'].includes(k)) ch[k] = v;
    acc.push(...(r.accessory || []));
    if (r.noHair) ch.hair = 'none';
    if (r.skinOverride) { ch.skin = r.skinOverride; delete ch.skinOverride; }
  }
  const { add = [], remove = [], ...rest } = tweaks;
  Object.assign(ch, rest);
  if (rest.accessory) acc = [...rest.accessory];
  acc = [...new Set([...acc, ...add])].filter(a => !remove.includes(a));
  ch.accessory = acc;
  ch.base = typeof base === 'string' ? base : 'custom'; if (role) ch.role = typeof role === 'string' ? role : 'custom';
  return ch;
}
// list for catalogs and quick lookups: [{id, n, label}]
export const listPeople = () => Object.entries(PEOPLE).map(([id, p]) => ({ id, n: p.n, label: p.label }));
export const listRoles = () => Object.entries(ROLES).map(([id, r]) => ({ id, n: r.n, label: r.label }));

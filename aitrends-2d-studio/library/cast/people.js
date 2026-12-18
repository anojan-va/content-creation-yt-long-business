// library/cast/people.js — BASE PEOPLE: reusable bodies/faces with neutral everyday clothes.
// Use with person('<id>', '<role>', {tweaks}) from library/cast/index.js. Numbers (#) match the catalog sheet.
// ADD NEW PEOPLE AT THE END (keep ids and numbers stable; never renumber) and re-run tools/catalog.py.
export const PEOPLE = {
  // ---- men ----
  man_young:    { n: 1,  label: 'young man',          skin: 'white', hair: 'spiky',  hairColor: 'black', build: 'slim', top: 'hoodie', color: '#2f6fc0', legs: null },
  man:          { n: 2,  label: 'man',                skin: 'white', hair: 'short',  hairColor: 'black', top: 'tshirt', color: '#3a6ea5', legs: '#2a2a33' },
  man_beard:    { n: 3,  label: 'bearded man',        skin: 'white', hair: 'side',   hairColor: 'brown', facial: 'beard', top: 'shirt', color: '#d9e4ef', legs: '#3a4a6a' },
  man_big:      { n: 4,  label: 'big bald man',       skin: 'white', hair: 'buzz',   hairColor: 'black', facial: 'mustache', build: 'big', top: 'tshirt', color: '#e8453c', legs: '#2a3a5a' },
  man_old:      { n: 5,  label: 'old man',            skin: 'white', hair: 'buzz',   hairColor: 'grey', age: 'old', facial: 'mustache', accessory: ['glasses'], top: 'sweater', color: '#8a7a5a', legs: '#5a5a66' },
  man_curly:    { n: 6,  label: 'curly-haired man',   skin: 'tan',   hair: 'curly',  hairColor: 'brown', facial: 'stubble', top: 'tshirt', color: '#3fb950', legs: '#2a3a5a' },
  man_afro:     { n: 7,  label: 'man with afro',      skin: 'brown', hair: 'afro',   hairColor: 'black', top: 'jacket', color: '#d64a33', color2: '#222', legs: '#2a2a33' },
  man_glasses:  { n: 8,  label: 'nerdy man',          skin: 'white', hair: 'side',   hairColor: 'black', accessory: ['glasses'], build: 'slim', top: 'shirt', color: '#f4f4f7', legs: '#5a6a8a' },
  // ---- women ----
  woman_young:  { n: 9,  label: 'young woman',        skin: 'white', hair: 'ponytail', hairColor: 'black', lashes: true, lips: '#e2737a', top: 'tshirt', color: '#e8453c', legs: '#2a2a33' },
  woman:        { n: 10, label: 'woman',              skin: 'white', hair: 'bob',    hairColor: 'black', lashes: true, lips: '#e2737a', top: 'hoodie', color: '#f27a86', legs: null },
  woman_long:   { n: 11, label: 'long-haired woman',  skin: 'white', hair: 'long',   hairColor: 'black', lashes: true, lips: '#d6455a', top: 'dress', color: '#e8453c', legs: null },
  woman_curly:  { n: 12, label: 'curly-haired woman', skin: 'tan',   hair: 'curly',  hairColor: 'brown', lashes: true, lips: '#c9566a', top: 'sweater', color: '#8a5ad6', legs: '#2a3a5a' },
  woman_bun:    { n: 13, label: 'woman with bun',     skin: 'white', hair: 'bun',    hairColor: 'brown', lashes: true, lips: '#e2737a', accessory: ['glasses'], top: 'shirt', color: '#f4f4f7', legs: '#3a3a44' },
  woman_old:    { n: 14, label: 'grandma',            skin: 'white', hair: 'bun',    hairColor: 'grey', age: 'old', lashes: true, accessory: ['glasses'], top: 'sweater', color: '#8a5ad6', skirt: '#5a4a6a' },
  woman_afro:   { n: 15, label: 'woman with afro',    skin: 'dark',  hair: 'afro',   hairColor: 'black', lashes: true, lips: '#a8455a', accessory: ['earrings'], top: 'dress', color: '#ffd23f' },
  woman_blonde: { n: 16, label: 'blonde woman',       skin: 'white', hair: 'long',   hairColor: 'blonde', lashes: true, lips: '#e2737a', top: 'tshirt', color: '#3fb9c9', legs: '#2a2a33' },
  // ---- kids & teens ----
  boy:          { n: 17, label: 'boy',                skin: 'white', hair: 'messy',  hairColor: 'black', kid: true, top: 'tshirt', color: '#3fb950', legs: '#3a6ea5' },
  girl:         { n: 18, label: 'girl',               skin: 'white', hair: 'pigtails', hairColor: 'black', kid: true, lashes: true, accessory: ['bow'], accColor: '#f29ac0', top: 'dress', color: '#f29ac0' },
  teen_boy:     { n: 19, label: 'teen boy',           skin: 'white', hair: 'spiky',  hairColor: 'brown', height: 0.9, build: 'slim', top: 'hoodie', color: '#26252b', legs: '#3a4a6a' },
  teen_girl:    { n: 20, label: 'teen girl',          skin: 'white', hair: 'ponytail', hairColor: 'brown', height: 0.9, lashes: true, top: 'hoodie', color: '#8a5ad6', legs: '#2a2a33' },
  // ---- pure stickmen (minimal look) ----
  stick_man:    { n: 21, label: 'stickman',           skin: 'white', hair: 'none',   top: 'none' },
  stick_woman:  { n: 22, label: 'stick woman',        skin: 'white', hair: 'long',   hairColor: 'black', lashes: true, top: 'none' },
};

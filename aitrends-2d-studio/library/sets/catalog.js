// library/sets/catalog.js — numbered LOCATION PRESETS (a set + options). Pick by number or id:
//   import { loc } from '/library/sets/catalog.js';   const r = loc('street_night')(g, t, cam);   // or loc(20)
// Each entry: n (stable number shown on library/catalog/locations*.png), id, set file, options, label.
// ADD NEW PRESETS AT THE END (never renumber). A new set file also needs an import + entry here, then tools/catalog.py.
import { hospital } from './hospital.js'; import { hospitalWard } from './hospitalWard.js'; import { hospitalCorridor } from './hospitalCorridor.js';
import { clinic } from './clinic.js'; import { morgue } from './morgue.js'; import { bedroom } from './bedroom.js'; import { livingRoom } from './livingRoom.js';
import { kitchen } from './kitchen.js'; import { restaurant } from './restaurant.js'; import { office } from './office.js'; import { classroom } from './classroom.js';
import { hotelRoom } from './hotelRoom.js'; import { reception } from './reception.js'; import { street } from './street.js'; import { highway } from './highway.js';
import { villageRoad } from './villageRoad.js'; import { village } from './village.js'; import { park } from './park.js'; import { carNight } from './carNight.js';
import { garage } from './garage.js'; import { shop } from './shop.js'; import { policeStation } from './policeStation.js';
import { carFront } from './carFront.js'; import { interrogation } from './interrogation.js';
import { houseFire } from './houseFire.js'; import { airportSecurity } from './airportSecurity.js'; import { fortuneTent } from './fortuneTent.js'; import { weddingHall } from './weddingHall.js';
import { poolside } from './poolside.js'; import { dentalClinic } from './dentalClinic.js'; import { heavenGate } from './heavenGate.js'; import { gymFloor } from './gymFloor.js';
import { bank } from './bank.js'; import { libraryHall } from './library.js'; import { petShop } from './petShop.js'; import { safari } from './safari.js'; import { mars } from './mars.js';
import { barberShop } from './barberShop.js'; import { interviewRoom } from './interviewRoom.js'; import { smallClinic } from './smallClinic.js'; import { taxiNight } from './taxiNight.js';
import { gymReception } from './gymReception.js'; import { artGallery } from './artGallery.js'; import { darkRoom } from './darkRoom.js'; import { callCenter } from './callCenter.js'; import { beach } from './beach.js';

const BUILTIN_SETS = { hospital, hospitalWard, hospitalCorridor, clinic, morgue, bedroom, livingRoom, kitchen, restaurant, office, classroom, hotelRoom, reception, street, highway, villageRoad, village, park, carNight, garage, shop, policeStation, carFront, interrogation, gymReception, artGallery, darkRoom, callCenter, beach, houseFire, airportSecurity, fortuneTent, weddingHall, poolside, dentalClinic, heavenGate, gymFloor, bank, libraryHall, petShop, safari, mars, barberShop, interviewRoom, smallClinic, taxiNight };
const BUILTIN_LOCATIONS = [
  { n: 1,  id: 'hospital_room',      set: 'hospital',         opts: {},                                     label: 'hospital private room (day)' },
  { n: 2,  id: 'hospital_room_night',set: 'hospital',         opts: { sky: 'night' },                       label: 'hospital private room (night)' },
  { n: 3,  id: 'hospital_ward',      set: 'hospitalWard',     opts: { beds: 2 },                            label: 'hospital ward, 2 beds' },
  { n: 4,  id: 'hospital_corridor',  set: 'hospitalCorridor', opts: {},                                     label: 'hospital corridor' },
  { n: 5,  id: 'clinic',             set: 'clinic',           opts: {},                                     label: "doctor's office" },
  { n: 6,  id: 'morgue',             set: 'morgue',           opts: {},                                     label: 'morgue' },
  { n: 7,  id: 'bedroom_night',      set: 'bedroom',          opts: { sky: 'night' },                       label: 'bedroom (night, purple)' },
  { n: 8,  id: 'bedroom_day',        set: 'bedroom',          opts: { sky: 'day', wall: '#f6e2b8', blanket: '#7cc0e8' }, label: 'bedroom (day, yellow)' },
  { n: 9,  id: 'living_room',        set: 'livingRoom',       opts: {},                                     label: 'living room (warm)' },
  { n: 10, id: 'living_room_night',  set: 'livingRoom',       opts: { sky: 'night', wall: '#c9d6ec', sofaColor: '#8a5ad6' }, label: 'living room (night, blue)' },
  { n: 11, id: 'kitchen',            set: 'kitchen',          opts: { steam: true },                        label: 'kitchen (yellow)' },
  { n: 12, id: 'kitchen_modern',     set: 'kitchen',          opts: { wall: '#e3e8ee', table: false },      label: 'kitchen (grey, no table)' },
  { n: 13, id: 'restaurant',         set: 'restaurant',       opts: {},                                     label: 'restaurant (night)' },
  { n: 14, id: 'office',             set: 'office',           opts: {},                                     label: 'office' },
  { n: 15, id: 'boss_office',        set: 'office',           opts: { sign: 'BOSS', wall: '#e8dcc8' },      label: "boss's office" },
  { n: 16, id: 'classroom',          set: 'classroom',        opts: { board: ['2 + 2 = ?'] },               label: 'classroom' },
  { n: 17, id: 'hotel_room',         set: 'hotelRoom',        opts: {},                                     label: 'hotel room' },
  { n: 18, id: 'hotel_reception',    set: 'reception',        opts: { sign: 'HOTEL' },                      label: 'hotel reception' },
  { n: 19, id: 'street_day',         set: 'street',           opts: { sky: 'day' },                         label: 'city street (day)' },
  { n: 20, id: 'street_night',       set: 'street',           opts: { sky: 'night' },                       label: 'city street (night)' },
  { n: 21, id: 'street_sunset',      set: 'street',           opts: { sky: 'sunset', car: false },          label: 'city street (sunset)' },
  { n: 22, id: 'highway',            set: 'highway',          opts: { speed: 600 },                         label: 'highway (day)' },
  { n: 23, id: 'highway_night',      set: 'highway',          opts: { sky: 'night', speed: 600 },           label: 'highway (night)' },
  { n: 24, id: 'village_road',       set: 'villageRoad',      opts: {},                                     label: 'village dirt road' },
  { n: 25, id: 'village_house',      set: 'village',          opts: {},                                     label: 'village house yard' },
  { n: 26, id: 'park',               set: 'park',             opts: {},                                     label: 'park' },
  { n: 27, id: 'car_night',          set: 'carNight',         opts: { speed: 260 },                         label: 'car back seat (night)' },
  { n: 28, id: 'garage',             set: 'garage',           opts: {},                                     label: 'car repair garage' },
  { n: 29, id: 'shop',               set: 'shop',             opts: {},                                     label: 'mini mart' },
  { n: 30, id: 'police_station',     set: 'policeStation',    opts: {},                                     label: 'police station' },
  { n: 31, id: 'car_front',          set: 'carFront',         opts: {},                                     label: 'car front seats (day, parked)' },
  { n: 32, id: 'interrogation',      set: 'interrogation',    opts: {},                                     label: 'police interrogation room' },
  { n: 33, id: 'lawyer_office',      set: 'office',           opts: { sign: 'LAW OFFICE', wall: '#e8dcc8', computer: false }, label: "lawyer's office" },
  { n: 34, id: 'meeting_room',       set: 'office',           opts: { sign: 'HR', wall: '#dfe6ee' },        label: 'corporate meeting room' },
  { n: 35, id: 'gym',                set: 'gymReception',     opts: {},                                     label: 'gym reception' },
  { n: 36, id: 'art_gallery',        set: 'artGallery',       opts: {},                                     label: 'modern art gallery' },
  { n: 37, id: 'dark_room',          set: 'darkRoom',         opts: {},                                     label: 'home office in a power cut' },
  { n: 38, id: 'call_center',        set: 'callCenter',       opts: {},                                     label: 'helpline call centre' },
  { n: 39, id: 'beach',              set: 'beach',            opts: {},                                     label: 'sandy beach (day)' },
  { n: 40, id: 'beach_sunset',       set: 'beach',            opts: { sky: 'sunset' },                      label: 'sandy beach (sunset)' },
  { n: 41, id: 'house_fire',         set: 'houseFire',        opts: {},                                     label: 'street at night, house on fire + fire truck' },
  { n: 42, id: 'airport_security',   set: 'airportSecurity',  opts: {},                                     label: 'airport security checkpoint' },
  { n: 43, id: 'fortune_tent',       set: 'fortuneTent',      opts: {},                                     label: 'carnival fortune-teller tent (night)' },
  { n: 44, id: 'wedding_hall',       set: 'weddingHall',      opts: {},                                     label: 'wedding hall with guests' },
  { n: 45, id: 'hotel_pool',         set: 'poolside',         opts: {},                                     label: 'hotel swimming pool' },
  { n: 46, id: 'dental_clinic',      set: 'dentalClinic',     opts: {},                                     label: 'dental clinic' },
  { n: 47, id: 'heaven_gate',        set: 'heavenGate',       opts: {},                                     label: "heaven's gate with two queues" },
  { n: 48, id: 'gym_floor',          set: 'gymFloor',         opts: {},                                     label: 'gym workout floor (treadmill, doors)' },
  { n: 49, id: 'police_station_town',set: 'policeStation',    opts: { fan: true, wall: '#e8d8b8' },         label: 'small-town police station (ceiling fan)' },
  { n: 50, id: 'bank_counter',       set: 'bank',             opts: {},                                     label: 'government bank: counter + token board' },
  { n: 51, id: 'bank_waiting',       set: 'bank',             opts: { view: 'waiting' },                    label: 'government bank: waiting area' },
  { n: 52, id: 'library',            set: 'libraryHall',      opts: {},                                     label: 'public library (SILENCE sign)' },
  { n: 53, id: 'pet_shop',           set: 'petShop',          opts: {},                                     label: 'pet shop with 3 bird cages' },
  { n: 54, id: 'safari',             set: 'safari',           opts: {},                                     label: 'African savanna (day)' },
  { n: 55, id: 'safari_sunset',      set: 'safari',           opts: { sky: 'sunset' },                      label: 'African savanna (sunset)' },
  { n: 56, id: 'mars',               set: 'mars',             opts: { doorOpen: 1 },                        label: 'Mars surface + rocket' },
  { n: 57, id: 'barber_shop',        set: 'barberShop',       opts: {},                                     label: 'barber shop (mirror, chair, bench)' },
  { n: 58, id: 'interview_room',     set: 'interviewRoom',    opts: {},                                     label: 'corporate interview room (glass walls)' },
  { n: 59, id: 'small_clinic',       set: 'smallClinic',      opts: {},                                     label: "small shabby doctor's clinic" },
  { n: 60, id: 'taxi_night',         set: 'taxiNight',        opts: {},                                     label: 'inside a taxi at night (rain)' },
  { n: 61, id: 'classroom_kids',     set: 'classroom',        opts: { apples: [5, 6], kids: 4 },            label: 'classroom with kids + apple sums' },
];
// YOUR additions: library/sets/my_locations.js exports { SETS: { mySet }, LOCATIONS: [{ n: 101, id, set, opts, label }] }
// (new set files go in library/sets/my/). Never shipped or overwritten by plugin updates. A missing file is fine.
const MY = await import('./my_locations.js').catch(() => ({}));
export const SETS = { ...BUILTIN_SETS, ...(MY.SETS || {}) };
export const LOCATIONS = [...BUILTIN_LOCATIONS, ...(MY.LOCATIONS || [])];
// loc('street_night') or loc(20) -> (g, t, cam, extraOpts) => set result
export function loc(key) {
  const L = LOCATIONS.find(l => l.id === key || l.n === key);
  if (!L) throw new Error(`loc(): no location preset '${key}' in library/sets/catalog.js`);
  return (g, t, cam, extra = {}) => SETS[L.set](g, t, cam, { ...L.opts, ...extra });
}

// data-skills.js — the 32 named skills of DORONG SUNGAI, two per unit class.
// A skill is one data row the combat engine in world.js interprets:
//   kind    damage | shove | heal | buff | twist | swap | aoe | guard
//   power   damage/heal added to the user's attack (or flat heal for heal)
//   acc     hit-chance modifier added to the base 70
//   range   Manhattan range the skill can target at (min..max via minRange)
//   push    tiles the target is shoved away from the user (hazards bite!)
//   note    one-line rule text shown in the forecast box and roster
export const SKILLS = {
  // Prajurit Tombak — the river spearman, built around the signature shove
  tusukTombak:   { name: 'Tusuk Tombak',   kind: 'damage', power: 2, acc: 10, range: 1, push: 0, note: 'Reliable spear thrust, +10 hit.' },
  dorongBenteng: { name: 'Dorong Benteng', kind: 'shove',  power: 1, acc: 15, range: 1, push: 2, note: 'SHOVE 2 tiles — river, cliff and fire do the rest.' },
  // Penombak Panjang — reach-2 pike
  tombakPanjang: { name: 'Tombak Panjang', kind: 'damage', power: 1, acc: 5,  range: 2, minRange: 2, push: 0, note: 'Strikes at range 2, never adjacent.' },
  sapuKaki:      { name: 'Sapu Kaki',      kind: 'shove',  power: 0, acc: 20, range: 2, minRange: 2, push: 1, note: 'Sweeps a foe 1 tile at range 2.' },
  // Pemanah — longbow
  panahLurus:    { name: 'Panah Lurus',    kind: 'damage', power: 1, acc: 15, range: 3, minRange: 2, push: 0, note: 'Long shot, +15 hit. Hill adds +15 more.' },
  panahJatuh:    { name: 'Panah Jatuh',    kind: 'damage', power: 3, acc: -5, range: 4, minRange: 3, push: 1, note: 'Arcing arrow knocks the target 1 tile back.' },
  // Penunggang Kuda — cavalry
  serbuKuda:     { name: 'Serbu Kuda',     kind: 'damage', power: 3, acc: 5,  range: 1, push: 1, note: 'Charge: heavy hit and a 1-tile shove.' },
  putarKuda:     { name: 'Putar Kuda',     kind: 'twist',  power: 0, acc: 100, range: 2, push: 0, note: 'TWIST: rotate an enemy telegraph 90 degrees.' },
  // Perisai Besi — shield wall
  hantamPerisai: { name: 'Hantam Perisai', kind: 'shove',  power: 2, acc: 10, range: 1, push: 1, note: 'Shield slam: shove 1 tile, solid damage.' },
  tembokHidup:   { name: 'Tembok Hidup',   kind: 'guard',  power: 4, acc: 100, range: 0, push: 0, note: 'Guard: +4 defense until your next turn.' },
  // Dukun Perang — war shaman
  apiKecil:      { name: 'Api Kecil',      kind: 'damage', power: 2, acc: 10, range: 2, push: 0, burn: 2, note: 'Burns for 2 more damage next round.' },
  tukarBayang:   { name: 'Tukar Bayang',   kind: 'swap',   power: 0, acc: 100, range: 3, push: 0, note: 'SWAP two enemies — their telegraphs move with them.' },
  // Penyembuh — healer
  jamuHangat:    { name: 'Jamu Hangat',    kind: 'heal',   power: 6, acc: 100, range: 2, push: 0, note: 'Heal an ally for 6 + level.' },
  tarikNapas:    { name: 'Tarik Napas',    kind: 'heal',   power: 3, acc: 100, range: 0, push: 0, note: 'Heal yourself for 3 + level.' },
  // Pemburu — hunter
  bidikHutan:    { name: 'Bidik Hutan',    kind: 'damage', power: 2, acc: 20, range: 3, minRange: 2, push: 0, note: 'Ignores forest cover, +20 hit.' },
  jeratKaki:     { name: 'Jerat Kaki',     kind: 'damage', power: 0, acc: 25, range: 2, push: 0, slow: 2, note: 'Snare: target loses 2 move next turn.' },
  // Prajurit Keris — duelist
  tusukKeris:    { name: 'Tusuk Keris',    kind: 'damage', power: 4, acc: 0,  range: 1, push: 0, note: 'Deadly at arm length, no shove.' },
  langkahSamping:{ name: 'Langkah Samping',kind: 'twist',  power: 0, acc: 100, range: 1, push: 0, note: 'TWIST an adjacent telegraph 90 degrees.' },
  // Pemanah Api — fire archer
  panahBara:     { name: 'Panah Bara',     kind: 'damage', power: 2, acc: 5,  range: 3, minRange: 2, push: 0, burn: 2, note: 'Fire arrow: burn 2 next round.' },
  hujanBara:     { name: 'Hujan Bara',     kind: 'aoe',    power: 2, acc: 10, range: 3, minRange: 2, push: 0, note: 'Ember rain hits the target tile and its neighbours.' },
  // Penjaga Benteng — fort keeper
  paluGerbang:   { name: 'Palu Gerbang',   kind: 'shove',  power: 3, acc: 5,  range: 1, push: 1, note: 'Gate maul: shove 1, heavy damage.' },
  kunciBenteng:  { name: 'Kunci Benteng',  kind: 'guard',  power: 5, acc: 100, range: 0, push: 0, note: 'Guard: +5 defense until your next turn.' },
  // Penari Perang — war dancer
  putaranKipas:  { name: 'Putaran Kipas',  kind: 'aoe',    power: 1, acc: 15, range: 1, push: 1, note: 'Fan whirl: every adjacent foe is shoved 1 tile.' },
  iramaPerang:   { name: 'Irama Perang',   kind: 'buff',   power: 2, acc: 100, range: 2, push: 0, note: 'Ally gains +2 attack until their next turn.' },
  // Pengintai — scout
  lemparBatu:    { name: 'Lempar Batu',    kind: 'damage', power: 0, acc: 20, range: 2, push: 1, note: 'A stone that nudges a foe 1 tile. Cheap, handy.' },
  jejakSungai:   { name: 'Jejak Sungai',   kind: 'buff',   power: 2, acc: 100, range: 2, push: 0, moveBuff: 2, note: 'Ally gains +2 move on their next turn.' },
  // Pendekar — blade master
  sabetSungai:   { name: 'Sabet Sungai',   kind: 'damage', power: 3, acc: 10, range: 1, push: 1, note: 'River slash with a 1-tile shove.' },
  arusBalik:     { name: 'Arus Balik',     kind: 'twist',  power: 0, acc: 100, range: 2, push: 0, note: 'TWIST: reverse an enemy telegraph 180 degrees.' },
  // Penunggang Kerbau — buffalo rider
  tandukKerbau:  { name: 'Tanduk Kerbau',  kind: 'shove',  power: 2, acc: 5,  range: 1, push: 2, note: 'Buffalo horns: SHOVE 2 tiles.' },
  injakLumpur:   { name: 'Injak Lumpur',   kind: 'aoe',    power: 1, acc: 10, range: 1, push: 0, slow: 1, note: 'Mud stomp slows every adjacent foe.' },
  // Ratu Sungai — the river queen, hero of the final region
  titahSungai:   { name: 'Titah Sungai',   kind: 'shove',  power: 3, acc: 15, range: 2, push: 2, note: 'The river itself shoves 2 tiles at range 2.' },
  gelombangRatu: { name: 'Gelombang Ratu', kind: 'aoe',    power: 3, acc: 10, range: 2, push: 1, note: 'A wave shoves every foe within range 2.' },
};

export const SKILL_COUNT = Object.keys(SKILLS).length; // 32 named skills

export function skillName(id) {
  return SKILLS[id] ? SKILLS[id].name : id;
}

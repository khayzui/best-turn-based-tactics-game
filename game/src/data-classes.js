// data-classes.js — the 20 unit classes of the Tirtawangi river kingdom.
// Each class is one data row: combat stats, a distinct silhouette id the
// renderer draws, a banner colour, and two or three skills from
// data-skills.js (20 classes, 48 skills: 8 classes carry a third signature
// skill). Enemy forces reuse these classes with the red banner, plus five
// named two-phase bosses in data-missions.js.
//   hp atk def move range speed — base stats at level 1
//   shape — silhouette id drawn by drawUnitSilhouette in render.js
//   skills — [skillId, skillId] from SKILLS
export const CLASSES = {
  prajurit:  { name: 'Prajurit Tombak', hp: 16, atk: 5, def: 2, move: 3, range: 1, speed: 6, color: '#2ec4b6', shape: 'spear',  skills: ['tusukTombak', 'dorongBenteng', 'arusDorong'], blurb: 'River spearman. Shoves foes into the current.' },
  penombak:  { name: 'Penombak Panjang', hp: 15, atk: 5, def: 2, move: 3, range: 2, speed: 5, color: '#4cc9f0', shape: 'pike',   skills: ['tombakPanjang', 'sapuKaki'], blurb: 'Long pike strikes from behind the line.' },
  pemanah:   { name: 'Pemanah',          hp: 12, atk: 5, def: 1, move: 3, range: 3, speed: 7, color: '#ffd166', shape: 'bow',    skills: ['panahLurus', 'panahJatuh'], blurb: 'Longbow. Hills make her shots sing.' },
  kuda:      { name: 'Penunggang Kuda',  hp: 15, atk: 6, def: 2, move: 5, range: 1, speed: 9, color: '#f4845f', shape: 'horse',  skills: ['serbuKuda', 'putarKuda'], blurb: 'Fast cavalry that twists enemy aim.' },
  perisai:   { name: 'Perisai Besi',     hp: 22, atk: 4, def: 4, move: 2, range: 1, speed: 4, color: '#9db2ce', shape: 'shield', skills: ['hantamPerisai', 'tembokHidup'], blurb: 'A walking wall. Slow, nearly immovable.' },
  dukun:     { name: 'Dukun Perang',     hp: 12, atk: 6, def: 1, move: 3, range: 2, speed: 6, color: '#b388eb', shape: 'staff',  skills: ['apiKecil', 'tukarBayang', 'berkatArus'], blurb: 'War shaman. Swaps enemies into their own traps.' },
  penyembuh: { name: 'Penyembuh',        hp: 13, atk: 3, def: 2, move: 3, range: 2, speed: 6, color: '#8ce99a', shape: 'healer', skills: ['jamuHangat', 'tarikNapas'], blurb: 'Keeps the line standing with warm jamu.' },
  pemburu:   { name: 'Pemburu',          hp: 13, atk: 5, def: 2, move: 4, range: 3, speed: 8, color: '#74c69d', shape: 'hunter', skills: ['bidikHutan', 'jeratKaki'], blurb: 'Forest hunter. Cover means nothing to him.' },
  keris:     { name: 'Prajurit Keris',   hp: 14, atk: 7, def: 2, move: 4, range: 1, speed: 8, color: '#ef476f', shape: 'keris',  skills: ['tusukKeris', 'langkahSamping'], blurb: 'Keris duelist, lethal up close.' },
  pemanahApi:{ name: 'Pemanah Api',      hp: 12, atk: 5, def: 1, move: 3, range: 3, speed: 7, color: '#ff9f1c', shape: 'firebow',skills: ['panahBara', 'hujanBara'], blurb: 'Fire arrows that keep burning.' },
  penjaga:   { name: 'Penjaga Benteng',  hp: 20, atk: 5, def: 3, move: 2, range: 1, speed: 4, color: '#c8b6ff', shape: 'gate',   skills: ['paluGerbang', 'kunciBenteng'], blurb: 'Fort keeper with a gate maul.' },
  penari:    { name: 'Penari Perang',    hp: 13, atk: 4, def: 2, move: 4, range: 1, speed: 9, color: '#ff8fab', shape: 'dancer', skills: ['putaranKipas', 'iramaPerang'], blurb: 'War dancer. Her fan moves whole lines.' },
  pengintai: { name: 'Pengintai',        hp: 12, atk: 4, def: 2, move: 5, range: 2, speed: 10, color: '#a7c957', shape: 'scout',  skills: ['lemparBatu', 'jejakSungai'], blurb: 'Scout. First to move, first to nudge.' },
  pendekar:  { name: 'Pendekar',         hp: 16, atk: 6, def: 3, move: 4, range: 1, speed: 7, color: '#e9c46a', shape: 'blade',  skills: ['sabetSungai', 'arusBalik', 'tebasBerantai'], blurb: 'Blade master who reverses enemy aim.' },
  kerbau:    { name: 'Penunggang Kerbau',hp: 19, atk: 5, def: 3, move: 3, range: 1, speed: 5, color: '#d4a373', shape: 'buffalo',skills: ['tandukKerbau', 'injakLumpur'], blurb: 'Buffalo horns shove two tiles.' },
  ratu:      { name: 'Ratu Sungai',      hp: 18, atk: 7, def: 3, move: 4, range: 2, speed: 8, color: '#64dfdf', shape: 'queen',  skills: ['titahSungai', 'gelombangRatu', 'pasangNaik'], blurb: 'The River Queen herself. Joins late.' },
  // ---- v2: four estuary classes of the flooded final act ----
  nelayan:   { name: 'Nelayan Sungai',   hp: 14, atk: 5, def: 2, move: 4, range: 2, speed: 7, color: '#48cae4', shape: 'net',    skills: ['jalaSungai', 'dayungPukul', 'tarikArus'], blurb: 'River fisher. TARIK drags foes into the water.' },
  pawang:    { name: 'Pawang Hujan',     hp: 12, atk: 6, def: 1, move: 3, range: 3, speed: 6, color: '#90e0ef', shape: 'rain',   skills: ['hujanDeras', 'petirMuara', 'panggilBanjir'], blurb: 'Rain shaman. Lightning chains between foes.' },
  buaya:     { name: 'Pemburu Buaya',    hp: 15, atk: 6, def: 2, move: 4, range: 2, speed: 7, color: '#588157', shape: 'croc',   skills: ['tombakBuaya', 'jeratBuaya', 'sergapRawa'], blurb: 'Crocodile hunter of the swamp mouth.' },
  muara:     { name: 'Penjaga Muara',    hp: 20, atk: 5, def: 3, move: 2, range: 1, speed: 4, color: '#caf0f8', shape: 'estuary', skills: ['palangMuara', 'kunciMuara', 'arusMuara'], blurb: 'Estuary guard. The last bar before the capital.' },
};

export const CLASS_IDS = Object.keys(CLASSES);
export const CLASS_COUNT = CLASS_IDS.length; // 20 classes

// Roster order for the campaign: the squad you field grows as missions open.
// Mission N fields the first `squad` classes of this list (see data-missions).
export const SQUAD_ORDER = [
  'prajurit', 'pemanah', 'perisai', 'penyembuh', 'kuda', 'penombak',
  'dukun', 'pemburu', 'keris', 'pengintai', 'penari', 'penjaga',
  'pemanahApi', 'pendekar', 'kerbau', 'nelayan', 'buaya', 'pawang',
  'muara', 'ratu',
];

// Stats grow with level: +2 hp, +1 atk every level, +1 def every 2 levels.
export function classStatsAtLevel(classId, level) {
  const c = CLASSES[classId];
  const lv = Math.max(1, level || 1);
  return {
    hp: c.hp + (lv - 1) * 2,
    atk: c.atk + (lv - 1),
    def: c.def + Math.floor((lv - 1) / 2),
    move: c.move,
    range: c.range,
    speed: c.speed,
  };
}

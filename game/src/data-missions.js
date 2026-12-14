// data-missions.js — terrain rules, 10 hand-drawn 11x8 battle maps and the
// 36-mission campaign of the Tirtawangi river kingdom: hold the river forts
// until the harvest fleet arrives, or the rice never reaches the capital.
// Four biomes of 9 missions each: Sungai Tirtawangi, Sawah Panen, Hutan
// Gelap and the flooded Muara Banjir, where the estuary classes join.
// Map legend: . plain · F forest · R river · H hill · W sawah (rice paddy)
//             X fire · C cliff · B fort · # rock (impassable)
export const TERRAIN = {
  '.': { name: 'Plain',  cost: 1, def: 0, cover: 0,  color: '#7fb069', edge: '#6a9a55' },
  F:   { name: 'Forest', cost: 2, def: 2, cover: 20, color: '#2d6a4f', edge: '#1b4332', note: '+2 DEF, attackers -20 hit' },
  R:   { name: 'River',  cost: 2, def: 0, cover: 0,  color: '#3a86ff', edge: '#2667cc', hazard: 6, note: 'Shoved in: 6 dmg + slowed' },
  H:   { name: 'Hill',   cost: 2, def: 1, cover: 0,  color: '#bc9a5f', edge: '#9a7b45', note: '+15 hit, ranged +1 range' },
  W:   { name: 'Sawah',  cost: 2, def: 1, cover: 0,  color: '#95d5b2', edge: '#74b98f', note: 'Rice paddy: slow, +1 DEF' },
  X:   { name: 'Fire',   cost: 2, def: 0, cover: 0,  color: '#e85d04', edge: '#c44d02', hazard: 5, note: 'Shoved in: 5 dmg + burn' },
  C:   { name: 'Cliff',  cost: 99, def: 0, cover: 0, color: '#8d6e63', edge: '#6d4c41', hazard: 10, note: 'Shoved off: 10 fall dmg' },
  B:   { name: 'Fort',   cost: 1, def: 3, cover: 0,  color: '#adb5bd', edge: '#868e96', note: '+3 DEF. Hold the forts!' },
  '#': { name: 'Rock',   cost: 99, def: 0, cover: 0, color: '#5a5a5a', edge: '#3f3f3f', note: 'Impassable. Blocks shoves.' },
};
export const TERRAIN_COUNT = Object.keys(TERRAIN).length; // 9 terrain kinds

export const MAP_W = 11;
export const MAP_H = 8;

export const MAPS = {
  sungai1: [
    '..F....F...',
    '....RR.....',
    '.H..RR..F..',
    '....RR.....',
    '..F.RR..H..',
    '....RR.....',
    '.H..RR..F..',
    '....RR.....',
  ],
  sungai2: [
    '...RRR..F..',
    '.F.RRR.....',
    '...RRR..H..',
    '..HRRR.....',
    '...RRR..F..',
    '.F.RRR.....',
    '...RRR..H..',
    '..BRRR..B..',
  ],
  sawah1: [
    '.WW...WW...',
    '.WW.F.WW.H.',
    '...W....W..',
    '.F.W.RR.W..',
    '...W.RR....',
    '.WW..RR.WF.',
    '.WW..RR.W..',
    '....H...B..',
  ],
  sawah2: [
    '..W....X...',
    '.WW..F.X.F.',
    '..W..RR....',
    '.F...RR..W.',
    '....RRR.WW.',
    '.H..RR..WW.',
    '....RR..F..',
    '.B..RR.....',
  ],
  hutan1: [
    '.FF...FF...',
    '.F..H..F.F.',
    '...FF......',
    '.F..RR..FF.',
    '....RR..F..',
    '.FF.RR.....',
    '.F...H..FF.',
    '....RR..B..',
  ],
  hutan2: [
    '..F..##..F.',
    '.FF..##.FF.',
    '....F......',
    '.H..CCC..H.',
    '....CCC....',
    '.FF.....FF.',
    '..F..RR....',
    '.B...RR..F.',
  ],
  gunung1: [
    '..H..CC....',
    '.H...CC..H.',
    '....C......',
    '.F..CC..X..',
    '....CC..X..',
    '.H..CC.....',
    '....CC..F..',
    '.B..CC..B..',
  ],
  gunung2: [
    '.B..H....B.',
    '....CC.....',
    '.F..CC..F..',
    '....CC..X..',
    '.H..CC.....',
    '....CC..H..',
    '.F..RR..F..',
    '..B.RR..B..',
  ],
  // v2 maps: the river delta and the flooded estuary of the final act.
  muara1: [
    '..F..RR..F.',
    '.F...RR....',
    '..H..RR..H.',
    '.....FRR...',
    '.W...RR..W.',
    '..F..RR.F..',
    '.H...RR..H.',
    '..B..RR..B.',
  ],
  banjir1: [
    '.B..RRR..B.',
    '....RCR....',
    '.F..RCR..F.',
    '....RRR....',
    '.H..RCR..H.',
    '....RRR....',
    '.F..RCR..F.',
    '..B.RRR.B..',
  ],
};

export const MAP_COUNT = Object.keys(MAPS).length; // 10 hand-drawn maps

// The five named bosses. Each is a class row with boss stats and a wide
// telegraph: their attacks mark a cross or a 2x2 block of tiles. At half
// HP every boss enters FASE 2 (phase 2): +2 ATK and a wider telegraph —
// world.js applies it and the boss bar announces it.
export const BOSSES = {
  kaptenBajak: { name: 'Kapten Bajak Rawa', classId: 'kerbau', hp: 34, atk: 7, def: 3, move: 3, range: 1, speed: 5, telegraph: 'cross', blurb: 'River pirate who dams the harvest route.' },
  ibuApi:      { name: 'Ibu Api Sawah',     classId: 'pemanahApi', hp: 34, atk: 8, def: 2, move: 3, range: 3, speed: 7, telegraph: 'block', blurb: 'Burns the paddies the fleet must feed.' },
  rajaHutan:   { name: 'Raja Hutan Gelap',  classId: 'dukun', hp: 40, atk: 8, def: 3, move: 3, range: 2, speed: 6, telegraph: 'cross', blurb: 'Shaman-king of the dark forest.' },
  panglima:    { name: 'Panglima Batu',     classId: 'penjaga', hp: 50, atk: 9, def: 4, move: 2, range: 1, speed: 4, telegraph: 'block', blurb: 'Stone general holding the mountain fort.' },
  laksamana:   { name: 'Laksamana Banjir',  classId: 'pawang', hp: 54, atk: 9, def: 4, move: 3, range: 3, speed: 6, telegraph: 'cross', blurb: 'Flood admiral who would drown the harvest fleet at the estuary.' },
};

export const BOSS_COUNT = Object.keys(BOSSES).length; // 5 named bosses

// 36 missions in 4 biomes of 9. squad = how many of SQUAD_ORDER deploy.
// par = rounds for the "fast" star. objective: rout | boss | hold | fort.
// enemies: [classId, x, y] — boss missions add a bossId at [x, y].
// Every 3rd mission (3, 6, ... 36) also earns a relic (data-relics.js).
export const REGIONS = ['Sungai Tirtawangi', 'Sawah Panen', 'Hutan Gelap', 'Muara Banjir'];

function M(id, name, region, map, squad, par, objective, enemies, extra) {
  return Object.assign({ id, name, region, map, squad, par, objective, enemies }, extra || {});
}

export const MISSIONS = [
  // ---- Act I: Sungai Tirtawangi (missions 1-9) ----
  M(1, 'Jembatan Bambu', 0, 'sungai1', 4, 6, 'rout', [['prajurit', 8, 2], ['prajurit', 9, 5], ['pemanah', 10, 3]]),
  M(2, 'Arus Deras', 0, 'sungai1', 4, 6, 'rout', [['penombak', 8, 1], ['prajurit', 9, 4], ['pengintai', 10, 6], ['pemanah', 10, 2]]),
  M(3, 'Benteng Muara', 0, 'sungai2', 5, 7, 'fort', [['perisai', 8, 3], ['prajurit', 9, 5], ['pemanah', 10, 1], ['penombak', 9, 6]]),
  M(4, 'Dorong ke Arus', 0, 'sungai2', 5, 7, 'rout', [['kuda', 8, 2], ['prajurit', 9, 4], ['penombak', 10, 5], ['pemanah', 10, 7], ['pengintai', 9, 1]]),
  M(5, 'Tahan Dermaga', 0, 'sungai1', 5, 8, 'hold', [['prajurit', 8, 1], ['keris', 9, 3], ['pemanah', 10, 5], ['penombak', 9, 6], ['kuda', 10, 2]], { holdRounds: 4 }),
  M(6, 'Pusaran Muara', 0, 'muara1', 6, 8, 'rout', [['nelayan', 8, 2], ['prajurit', 9, 4], ['pemanah', 10, 5], ['penombak', 9, 6], ['pengintai', 10, 1]]),
  M(7, 'Jala di Arus', 0, 'muara1', 6, 8, 'rout', [['nelayan', 8, 3], ['buaya', 9, 5], ['kuda', 10, 2], ['pemanah', 10, 6], ['keris', 9, 1]]),
  M(8, 'Tahan Jembatan Bambu', 0, 'sungai2', 7, 9, 'hold', [['prajurit', 8, 2], ['penombak', 9, 4], ['pemanahApi', 10, 1], ['perisai', 9, 6], ['nelayan', 10, 5], ['dukun', 10, 7]], { holdRounds: 5 }),
  M(9, 'Kapten Bajak Rawa', 0, 'sungai2', 8, 10, 'boss', [['prajurit', 8, 2], ['pemanah', 10, 1], ['penombak', 9, 5], ['pengintai', 10, 6]], { bossId: 'kaptenBajak', bossAt: [9, 4] }),
  // ---- Act II: Sawah Panen (missions 10-18) ----
  M(10, 'Sawah Terbakar', 1, 'sawah1', 7, 7, 'rout', [['pemanahApi', 8, 2], ['prajurit', 9, 4], ['pemburu', 10, 6], ['penombak', 9, 1]]),
  M(11, 'Jalur Gabah', 1, 'sawah2', 7, 7, 'fort', [['perisai', 8, 4], ['keris', 9, 2], ['pemanah', 10, 5], ['dukun', 10, 7]]),
  M(12, 'Benteng Sungai Tengah', 1, 'sawah1', 8, 8, 'rout', [['kuda', 8, 1], ['penombak', 9, 3], ['pemanahApi', 10, 4], ['prajurit', 9, 6], ['pengintai', 10, 2], ['dukun', 10, 7]]),
  M(13, 'Api di Pematang', 1, 'sawah2', 8, 8, 'rout', [['keris', 8, 3], ['pemburu', 9, 5], ['pemanahApi', 10, 2], ['perisai', 9, 6], ['kuda', 10, 4]]),
  M(14, 'Lumbung Terbakar', 1, 'sawah2', 8, 9, 'rout', [['pawang', 8, 2], ['pemanahApi', 9, 4], ['keris', 10, 6], ['perisai', 9, 1], ['penombak', 10, 3]]),
  M(15, 'Tahan Lumbung', 1, 'sawah1', 9, 9, 'hold', [['prajurit', 8, 2], ['penari', 9, 4], ['pemanah', 10, 1], ['penombak', 9, 7], ['kerbau', 10, 5], ['dukun', 10, 3]], { holdRounds: 5 }),
  M(16, 'Hujan di Sawah', 1, 'sawah1', 9, 9, 'rout', [['pawang', 8, 3], ['nelayan', 9, 5], ['pemburu', 10, 2], ['kuda', 10, 6], ['dukun', 9, 1], ['keris', 10, 4]]),
  M(17, 'Gerbang Gabah', 1, 'sawah2', 9, 10, 'fort', [['penjaga', 8, 4], ['perisai', 9, 2], ['pemanahApi', 10, 5], ['pendekar', 9, 6], ['dukun', 10, 1]]),
  M(18, 'Ibu Api Sawah', 1, 'sawah2', 10, 11, 'boss', [['pemanahApi', 8, 2], ['keris', 9, 5], ['pemburu', 10, 3], ['prajurit', 9, 7]], { bossId: 'ibuApi', bossAt: [9, 4] }),
  // ---- Act III: Hutan Gelap (missions 19-27) ----
  M(19, 'Masuk Hutan', 2, 'hutan1', 10, 8, 'rout', [['pemburu', 8, 2], ['pengintai', 9, 4], ['keris', 10, 6], ['dukun', 10, 1], ['penari', 9, 7]]),
  M(20, 'Jurang Kabut', 2, 'hutan2', 10, 9, 'fort', [['perisai', 8, 3], ['pendekar', 9, 5], ['pemanah', 10, 2], ['dukun', 10, 6], ['penombak', 9, 1]]),
  M(21, 'Dorong ke Jurang', 2, 'hutan2', 11, 9, 'rout', [['kuda', 8, 1], ['kerbau', 9, 3], ['penari', 10, 5], ['pemburu', 10, 7], ['keris', 9, 6], ['dukun', 10, 2]]),
  M(22, 'Bayang di Balik Pohon', 2, 'hutan1', 11, 9, 'rout', [['pengintai', 8, 2], ['pendekar', 9, 4], ['pemanahApi', 10, 6], ['perisai', 9, 1], ['penari', 10, 3], ['dukun', 10, 7]]),
  M(23, 'Rawa Buaya', 2, 'hutan1', 11, 10, 'rout', [['buaya', 8, 3], ['buaya', 9, 5], ['nelayan', 10, 2], ['keris', 10, 6], ['dukun', 9, 1], ['pemburu', 10, 4]]),
  M(24, 'Tahan Pos Hutan', 2, 'hutan1', 12, 10, 'hold', [['kerbau', 8, 3], ['keris', 9, 5], ['pemanah', 10, 2], ['penjaga', 9, 7], ['kuda', 10, 4], ['dukun', 10, 6]], { holdRounds: 5 }),
  M(25, 'Kabut Berantai', 2, 'hutan2', 12, 10, 'rout', [['pendekar', 8, 2], ['pawang', 9, 4], ['keris', 10, 6], ['penari', 10, 1], ['dukun', 9, 7], ['buaya', 10, 3]]),
  M(26, 'Gerbang Hutan', 2, 'hutan2', 12, 11, 'fort', [['penjaga', 8, 3], ['perisai', 9, 5], ['pendekar', 10, 2], ['pemanah', 10, 6], ['dukun', 9, 1]]),
  M(27, 'Raja Hutan Gelap', 2, 'hutan2', 13, 12, 'boss', [['dukun', 8, 2], ['pendekar', 9, 5], ['pemburu', 10, 3], ['penari', 9, 7]], { bossId: 'rajaHutan', bossAt: [9, 4] }),
  // ---- Act IV: Muara Banjir (missions 28-36) ----
  M(28, 'Tangga Batu', 3, 'gunung1', 13, 9, 'rout', [['penjaga', 8, 2], ['pendekar', 9, 4], ['pemanahApi', 10, 6], ['kerbau', 9, 7], ['kuda', 10, 1], ['dukun', 10, 3]]),
  M(29, 'Muara Membanjir', 3, 'muara1', 14, 10, 'rout', [['nelayan', 8, 2], ['pawang', 9, 4], ['muara', 10, 5], ['buaya', 9, 6], ['pemanah', 10, 1], ['keris', 10, 3]]),
  M(30, 'Benteng Terakhir', 3, 'gunung2', 14, 10, 'fort', [['perisai', 8, 3], ['penjaga', 9, 5], ['pemanah', 10, 2], ['pendekar', 10, 6], ['penari', 9, 1], ['dukun', 10, 4]]),
  M(31, 'Api di Tebing', 3, 'gunung1', 15, 10, 'rout', [['keris', 8, 2], ['kerbau', 9, 4], ['pemanahApi', 10, 5], ['kuda', 10, 7], ['penjaga', 9, 1], ['dukun', 10, 3], ['penari', 9, 6]]),
  M(32, 'Armada Panen Tiba', 3, 'banjir1', 15, 11, 'hold', [['pendekar', 8, 3], ['kerbau', 9, 5], ['pemanah', 10, 1], ['muara', 9, 7], ['kuda', 10, 4], ['pawang', 10, 6], ['perisai', 9, 2]], { holdRounds: 6 }),
  M(33, 'Panglima Batu', 3, 'gunung2', 16, 12, 'boss', [['penjaga', 8, 2], ['pendekar', 9, 6], ['dukun', 10, 3], ['kerbau', 9, 1], ['pemanahApi', 10, 5]], { bossId: 'panglima', bossAt: [9, 4] }),
  M(34, 'Banjir Naik', 3, 'banjir1', 17, 11, 'rout', [['pawang', 8, 2], ['nelayan', 9, 4], ['buaya', 10, 6], ['muara', 9, 1], ['keris', 10, 3], ['dukun', 10, 5], ['pendekar', 9, 6]]),
  M(35, 'Gerbang Muara', 3, 'banjir1', 18, 12, 'fort', [['muara', 8, 3], ['penjaga', 9, 5], ['perisai', 10, 2], ['pendekar', 10, 6], ['pawang', 9, 1], ['dukun', 10, 4]]),
  M(36, 'Laksamana Banjir', 3, 'banjir1', 20, 13, 'boss', [['muara', 8, 2], ['pendekar', 9, 6], ['pawang', 10, 3], ['buaya', 9, 1], ['nelayan', 10, 5], ['keris', 10, 6]], { bossId: 'laksamana', bossAt: [8, 4] }),
];

export const MISSION_COUNT = MISSIONS.length; // 36 missions
export const STAR_TOTAL = MISSION_COUNT * 3; // 108 stars: win, no-loss, fast

export function missionById(id) {
  return MISSIONS.find((m) => m.id === id) || MISSIONS[0];
}

export function objectiveText(mission) {
  if (mission.objective === 'boss') return 'Defeat ' + BOSSES[mission.bossId].name;
  if (mission.objective === 'hold') return 'Hold the fort for ' + mission.holdRounds + ' rounds';
  if (mission.objective === 'fort') return 'Seize a Fort tile and hold it a full round';
  return 'Rout every enemy';
}

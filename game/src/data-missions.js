// data-missions.js — terrain rules, 8 hand-drawn 11x8 battle maps and the
// 24-mission campaign of the Tirtawangi river kingdom: hold the river forts
// until the harvest fleet arrives, or the rice never reaches the capital.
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
};

// The four named bosses. Each is a class row with boss stats and a wide
// telegraph: their attacks mark a cross or a 2x2 block of tiles.
export const BOSSES = {
  kaptenBajak: { name: 'Kapten Bajak Rawa', classId: 'kerbau', hp: 34, atk: 7, def: 3, move: 3, range: 1, speed: 5, telegraph: 'cross', blurb: 'River pirate who dams the harvest route.' },
  ibuApi:      { name: 'Ibu Api Sawah',     classId: 'pemanahApi', hp: 30, atk: 8, def: 2, move: 3, range: 3, speed: 7, telegraph: 'block', blurb: 'Burns the paddies the fleet must feed.' },
  rajaHutan:   { name: 'Raja Hutan Gelap',  classId: 'dukun', hp: 36, atk: 8, def: 3, move: 3, range: 2, speed: 6, telegraph: 'cross', blurb: 'Shaman-king of the dark forest.' },
  panglima:    { name: 'Panglima Batu',     classId: 'penjaga', hp: 46, atk: 9, def: 4, move: 2, range: 1, speed: 4, telegraph: 'block', blurb: 'Stone general holding the mountain fort.' },
};

// 24 missions in 4 regions of 6. squad = how many of SQUAD_ORDER deploy.
// par = rounds for the "fast" star. objective: rout | boss | hold | fort.
// enemies: [classId, x, y] — boss missions add a bossId at [x, y].
export const REGIONS = ['Sungai Tirtawangi', 'Sawah Panen', 'Hutan Gelap', 'Benteng Gunung'];

function M(id, name, region, map, squad, par, objective, enemies, extra) {
  return Object.assign({ id, name, region, map, squad, par, objective, enemies }, extra || {});
}

export const MISSIONS = [
  M(1, 'Jembatan Bambu', 0, 'sungai1', 4, 6, 'rout', [['prajurit', 8, 2], ['prajurit', 9, 5], ['pemanah', 10, 3]]),
  M(2, 'Arus Deras', 0, 'sungai1', 4, 6, 'rout', [['penombak', 8, 1], ['prajurit', 9, 4], ['pengintai', 10, 6], ['pemanah', 10, 2]]),
  M(3, 'Benteng Muara', 0, 'sungai2', 5, 7, 'fort', [['perisai', 8, 3], ['prajurit', 9, 5], ['pemanah', 10, 1], ['penombak', 9, 6]]),
  M(4, 'Dorong ke Arus', 0, 'sungai2', 5, 7, 'rout', [['kuda', 8, 2], ['prajurit', 9, 4], ['penombak', 10, 5], ['pemanah', 10, 7], ['pengintai', 9, 1]]),
  M(5, 'Tahan Dermaga', 0, 'sungai1', 5, 8, 'hold', [['prajurit', 8, 1], ['keris', 9, 3], ['pemanah', 10, 5], ['penombak', 9, 6], ['kuda', 10, 2]], { holdRounds: 4 }),
  M(6, 'Kapten Bajak Rawa', 0, 'sungai2', 6, 9, 'boss', [['prajurit', 8, 2], ['pemanah', 10, 1], ['penombak', 9, 5], ['pengintai', 10, 6]], { bossId: 'kaptenBajak', bossAt: [9, 4] }),
  M(7, 'Sawah Terbakar', 1, 'sawah1', 6, 7, 'rout', [['pemanahApi', 8, 2], ['prajurit', 9, 4], ['pemburu', 10, 6], ['penombak', 9, 1]]),
  M(8, 'Jalur Gabah', 1, 'sawah2', 6, 7, 'fort', [['perisai', 8, 4], ['keris', 9, 2], ['pemanah', 10, 5], ['dukun', 10, 7]]),
  M(9, 'Benteng Sungai Tengah', 1, 'sawah1', 7, 8, 'rout', [['kuda', 8, 1], ['penombak', 9, 3], ['pemanahApi', 10, 4], ['prajurit', 9, 6], ['pengintai', 10, 2], ['dukun', 10, 7]]),
  M(10, 'Api di Pematang', 1, 'sawah2', 7, 8, 'rout', [['keris', 8, 3], ['pemburu', 9, 5], ['pemanahApi', 10, 2], ['perisai', 9, 6], ['kuda', 10, 4]]),
  M(11, 'Tahan Lumbung', 1, 'sawah1', 7, 9, 'hold', [['prajurit', 8, 2], ['penari', 9, 4], ['pemanah', 10, 1], ['penombak', 9, 7], ['kerbau', 10, 5], ['dukun', 10, 3]], { holdRounds: 5 }),
  M(12, 'Ibu Api Sawah', 1, 'sawah2', 8, 10, 'boss', [['pemanahApi', 8, 2], ['keris', 9, 5], ['pemburu', 10, 3], ['prajurit', 9, 7]], { bossId: 'ibuApi', bossAt: [9, 4] }),
  M(13, 'Masuk Hutan', 2, 'hutan1', 8, 8, 'rout', [['pemburu', 8, 2], ['pengintai', 9, 4], ['keris', 10, 6], ['dukun', 10, 1], ['penari', 9, 7]]),
  M(14, 'Jurang Kabut', 2, 'hutan2', 8, 9, 'fort', [['perisai', 8, 3], ['pendekar', 9, 5], ['pemanah', 10, 2], ['dukun', 10, 6], ['penombak', 9, 1]]),
  M(15, 'Dorong ke Jurang', 2, 'hutan2', 9, 9, 'rout', [['kuda', 8, 1], ['kerbau', 9, 3], ['penari', 10, 5], ['pemburu', 10, 7], ['keris', 9, 6], ['dukun', 10, 2]]),
  M(16, 'Bayang di Balik Pohon', 2, 'hutan1', 9, 9, 'rout', [['pengintai', 8, 2], ['pendekar', 9, 4], ['pemanahApi', 10, 6], ['perisai', 9, 1], ['penari', 10, 3], ['dukun', 10, 7]]),
  M(17, 'Tahan Pos Hutan', 2, 'hutan1', 9, 10, 'hold', [['kerbau', 8, 3], ['keris', 9, 5], ['pemanah', 10, 2], ['penjaga', 9, 7], ['kuda', 10, 4], ['dukun', 10, 6]], { holdRounds: 5 }),
  M(18, 'Raja Hutan Gelap', 2, 'hutan2', 10, 11, 'boss', [['dukun', 8, 2], ['pendekar', 9, 5], ['pemburu', 10, 3], ['penari', 9, 7]], { bossId: 'rajaHutan', bossAt: [9, 4] }),
  M(19, 'Tangga Batu', 3, 'gunung1', 10, 9, 'rout', [['penjaga', 8, 2], ['pendekar', 9, 4], ['pemanahApi', 10, 6], ['kerbau', 9, 7], ['kuda', 10, 1], ['dukun', 10, 3]]),
  M(20, 'Benteng Terakhir', 3, 'gunung2', 10, 10, 'fort', [['perisai', 8, 3], ['penjaga', 9, 5], ['pemanah', 10, 2], ['pendekar', 10, 6], ['penari', 9, 1], ['dukun', 10, 4]]),
  M(21, 'Api di Tebing', 3, 'gunung1', 11, 10, 'rout', [['keris', 8, 2], ['kerbau', 9, 4], ['pemanahApi', 10, 5], ['kuda', 10, 7], ['penjaga', 9, 1], ['dukun', 10, 3], ['penari', 9, 6]]),
  M(22, 'Armada Panen Tiba', 3, 'gunung2', 11, 11, 'hold', [['pendekar', 8, 3], ['kerbau', 9, 5], ['pemanah', 10, 1], ['penjaga', 9, 7], ['kuda', 10, 4], ['dukun', 10, 6], ['perisai', 9, 2]], { holdRounds: 6 }),
  M(23, 'Gerbang Gunung', 3, 'gunung1', 14, 11, 'rout', [['penjaga', 8, 2], ['pendekar', 9, 4], ['keris', 10, 6], ['pemanahApi', 10, 1], ['kerbau', 9, 7], ['dukun', 10, 3], ['kuda', 9, 5]]),
  M(24, 'Panglima Batu', 3, 'gunung2', 16, 12, 'boss', [['penjaga', 8, 2], ['pendekar', 9, 6], ['dukun', 10, 3], ['kerbau', 9, 1], ['pemanahApi', 10, 5]], { bossId: 'panglima', bossAt: [9, 4] }),
];

export const MISSION_COUNT = MISSIONS.length; // 24 missions
export const STAR_TOTAL = MISSION_COUNT * 3; // 72 stars: win, no-loss, fast

export function missionById(id) {
  return MISSIONS.find((m) => m.id === id) || MISSIONS[0];
}

export function objectiveText(mission) {
  if (mission.objective === 'boss') return 'Defeat ' + BOSSES[mission.bossId].name;
  if (mission.objective === 'hold') return 'Hold the fort for ' + mission.holdRounds + ' rounds';
  if (mission.objective === 'fort') return 'Seize a Fort tile and hold it a full round';
  return 'Rout every enemy';
}

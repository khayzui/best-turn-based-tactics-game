// data-relics.js — the 12 named relics (pusaka) of the Tirtawangi river
// kingdom. One relic is earned for every 3 missions cleared (missions
// 3, 6, 9, ... 36), so a full 36-mission campaign earns all 12. Relics are
// real data rows: world.js aggregates their bonuses into every battle —
// attack, defense, hit chance, shove hazard damage, healing and max HP.
// They are shown in the roster relic shelf, the campaign header and the
// battle HUD strip, and they persist in the campaign save.
//   mission — clear this mission to earn the relic
//   bonus   — { atk, def, hp, hit, shoveHazard, heal } flat squad bonuses
export const RELICS = [
  { id: 'dayungEmas',    name: 'Dayung Emas',      mission: 3,  icon: '🛶', bonus: { shoveHazard: 1 },        note: 'Shove hazards +1 dmg. The river bites harder.' },
  { id: 'kerisPusaka',   name: 'Keris Pusaka',     mission: 6,  icon: '🗡️', bonus: { atk: 1 },                note: 'Every unit +1 ATK.' },
  { id: 'anyamanBambu',  name: 'Anyaman Bambu',    mission: 9,  icon: '🧺', bonus: { def: 1 },                note: 'Every unit +1 DEF.' },
  { id: 'lampuMinyak',   name: 'Lampu Minyak',     mission: 12, icon: '🪔', bonus: { hit: 5 },                note: '+5 hit chance for the whole squad.' },
  { id: 'gendangPerang', name: 'Gendang Perang',   mission: 15, icon: '🥁', bonus: { atk: 1 },                note: 'War drum: every unit +1 ATK.' },
  { id: 'jimatSungai',   name: 'Jimat Sungai',     mission: 18, icon: '📿', bonus: { shoveHazard: 1 },        note: 'Shove hazards +1 dmg (stacks with Dayung Emas).' },
  { id: 'sisirPerak',    name: 'Sisir Perak',      mission: 21, icon: '🪮', bonus: { heal: 2 },               note: 'Healing +2 on every heal skill.' },
  { id: 'tombakPusaka',  name: 'Tombak Pusaka',    mission: 24, icon: '🔱', bonus: { atk: 1, hit: 5 },        note: '+1 ATK and +5 hit for the whole squad.' },
  { id: 'perisaiRotan',  name: 'Perisai Rotan',    mission: 27, icon: '🛡️', bonus: { def: 1, hp: 2 },         note: '+1 DEF and +2 max HP for every unit.' },
  { id: 'layarPanen',    name: 'Layar Panen',      mission: 30, icon: '⛵', bonus: { hit: 5 },                note: 'Harvest sail: +5 hit chance.' },
  { id: 'mahkotaArus',   name: 'Mahkota Arus',     mission: 33, icon: '👑', bonus: { shoveHazard: 1, atk: 1 }, note: 'Shove hazards +1 and +1 ATK. The current obeys.' },
  { id: 'pusakaMuara',   name: 'Pusaka Muara',     mission: 36, icon: '🌊', bonus: { atk: 1, def: 1, hp: 2 }, note: 'The estuary heirloom: +1 ATK, +1 DEF, +2 HP.' },
];

export const RELIC_COUNT = RELICS.length; // 12 relics

export function relicById(id) {
  return RELICS.find((r) => r.id === id) || null;
}

// Which relics a save has earned: stored ids, plus any whose mission is
// already starred (so older saves and staged saves stay consistent).
export function earnedRelics(save) {
  const stored = new Set(save.relics || []);
  for (const r of RELICS) {
    if ((save.stars[r.mission] || 0) >= 1) stored.add(r.id);
  }
  return RELICS.filter((r) => stored.has(r.id));
}

// Aggregate squad bonuses from the earned relics. world.js applies these
// in makeUnit (hp/atk/def), forecastAttack (hit, shove hazard) and heals.
export function relicBonuses(save) {
  const total = { atk: 0, def: 0, hp: 0, hit: 0, shoveHazard: 0, heal: 0 };
  for (const r of earnedRelics(save)) {
    for (const k of Object.keys(total)) total[k] += r.bonus[k] || 0;
  }
  return total;
}

export function relicForMission(missionId) {
  return RELICS.find((r) => r.mission === missionId) || null;
}

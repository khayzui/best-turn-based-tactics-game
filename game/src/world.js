// world.js — battle state and rules for DORONG SUNGAI v2: turn order by
// speed, movement over terrain, damage forecasts with the full math
// spelled out (damage parts, hit parts, MISS-risk reasons, counter-attack
// preview, shove/pull hazard chains), the signature SHOVE into river/cliff/
// fire hazards plus TARIK pulls and CHAIN hits, an ARUS chain counter that
// rewards repeated hazard shoves in one round, telegraphed enemy attacks
// the player can twist or swap, two-phase bosses, 12 relics that buff the
// squad, enemy AI, XP levelling, wounded units, 3-star scoring and the
// localStorage campaign save.
import { CLASSES, SQUAD_ORDER, classStatsAtLevel } from './data-classes.js';
import { SKILLS } from './data-skills.js';
import { MAPS, MAP_W, MAP_H, TERRAIN, BOSSES, MISSION_COUNT, missionById } from './data-missions.js';
import { relicBonuses, relicForMission, earnedRelics } from './data-relics.js';

export const SAVE_KEY = 'dorong-sungai-save-v2';
export const BASE_HIT = 70;

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function freshSave() {
  return { stars: {}, unlocked: 1, levels: {}, wounded: [], wins: 0, relics: [] };
}

export function clearedCount(save) {
  return Object.values(save.stars).filter((v) => v >= 1).length;
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return Object.assign(freshSave(), JSON.parse(raw));
  } catch (e) { /* storage unavailable: play unsaved */ }
  return freshSave();
}

export function storeSave(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
}

export function totalStars(save) {
  return Object.values(save.stars).reduce((s, v) => s + v, 0);
}

let unitSeq = 0;
export function makeUnit(side, classId, x, y, level, bossId) {
  const c = CLASSES[classId];
  const boss = bossId ? BOSSES[bossId] : null;
  const st = boss
    ? { hp: boss.hp, atk: boss.atk, def: boss.def, move: boss.move, range: boss.range, speed: boss.speed }
    : classStatsAtLevel(classId, level || 1);
  unitSeq += 1;
  return {
    id: 'u' + unitSeq, side, classId, bossId: bossId || null,
    name: boss ? boss.name : c.name, x, y,
    hp: st.hp, maxHp: st.hp, atk: st.atk, def: st.def,
    move: st.move, range: st.range, speed: st.speed,
    level: level || 1, xp: 0, down: false,
    moved: false, done: false, guardDef: 0, atkBuff: 0, moveBuff: 0,
    slow: 0, burn: 0, telegraph: null, flash: 0, lastMiss: '',
    phase2: false, // bosses flip to FASE 2 at half HP (see applyDamage)
  };
}

export function newBattle(missionId, save, seed) {
  const mission = missionById(missionId);
  const grid = MAPS[mission.map].map((row) => row.split(''));
  const units = [];
  // Deploy on the west edge — never on a fort (would win 'fort' missions at
  // once) and never on a hazard tile.
  const deploySpots = [[0, 1], [0, 3], [0, 5], [1, 2], [1, 4], [1, 6], [0, 0], [0, 7], [1, 0], [1, 7], [2, 3], [2, 5], [2, 1], [2, 6], [2, 0], [2, 7]]
    .filter(([x, y]) => grid[y][x] !== 'B' && !TERRAIN[grid[y][x]].hazard && TERRAIN[grid[y][x]].cost < 99);
  const squadIds = SQUAD_ORDER.slice(0, mission.squad).filter((id) => !save.wounded.includes(id));
  const usedSpots = new Set();
  squadIds.forEach((classId, i) => {
    const lv = (save.levels[classId] && save.levels[classId].level) || 1;
    let spot = deploySpots.find(([x, y]) => !usedSpots.has(x + ',' + y));
    if (!spot) { // fallback: first free walkable tile scanning west to east
      outer: for (let x = 0; x < 4; x++) for (let y = 0; y < MAP_H; y++) {
        if (!usedSpots.has(x + ',' + y) && TERRAIN[grid[y][x]].cost < 99 && grid[y][x] !== 'B') { spot = [x, y]; break outer; }
      }
    }
    usedSpots.add(spot[0] + ',' + spot[1]);
    units.push(makeUnit('player', classId, spot[0], spot[1], lv));
  });
  const enemyLevel = 1 + Math.floor((mission.id - 1) / 6);
  mission.enemies.forEach(([classId, x, y]) => units.push(makeUnit('enemy', classId, x, y, enemyLevel)));
  if (mission.bossId) {
    const [bx, by] = mission.bossAt;
    units.push(makeUnit('enemy', BOSSES[mission.bossId].classId, bx, by, enemyLevel, mission.bossId));
  }
  // Relic bonuses ride into every battle: squad-wide hp/atk/def now,
  // hit/shove-hazard/heal bonuses read by forecasts and skills below.
  const relics = relicBonuses(save);
  for (const u of units) {
    if (u.side !== 'player') continue;
    u.maxHp += relics.hp; u.hp += relics.hp;
    u.atk += relics.atk; u.def += relics.def;
  }
  const state = {
    mission, grid, units, round: 1, rng: makeRng(seed || 12345),
    queue: [], turnIdx: 0, phase: 'move', pendingSkill: null, swapFirst: null,
    forecast: null, log: [], result: null, downedThisBattle: 0, save,
    relics, relicCount: earnedRelics(save).length,
    chain: 0, // ARUS chain: hazard shoves landed this round (+1 dmg each)
    anim: null, message: 'Hold the river forts until the harvest fleet arrives!',
  };
  startRound(state);
  logLine(state, 'Mission ' + mission.id + ': ' + mission.name + ' — Round 1');
  return state;
}

export function logLine(state, text) {
  state.log.unshift(text);
  if (state.log.length > 30) state.log.pop();
}

export function terrainAt(state, x, y) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return '#';
  return state.grid[y][x];
}

export function unitAt(state, x, y) {
  return state.units.find((u) => !u.down && u.x === x && u.y === y) || null;
}

export function livingUnits(state, side) {
  return state.units.filter((u) => !u.down && (!side || u.side === side));
}

export function currentUnit(state) {
  const id = state.queue[state.turnIdx];
  return state.units.find((u) => u.id === id) || null;
}

export function startRound(state) {
  state.chain = 0; // the ARUS chain resets every round
  // A player unit still on a fort tile as the round turns has held it.
  if (state.round > 1 && livingUnits(state, 'player').some((u) => terrainAt(state, u.x, u.y) === 'B')) state.fortHeld = true;
  const order = livingUnits(state).slice().sort((a, b) => (b.speed - a.speed) || (a.side === 'player' ? -1 : 1));
  state.queue = order.map((u) => u.id);
  state.turnIdx = 0;
  for (const u of state.units) { u.moved = false; u.done = false; }
  // Burn and fire tiles bite at the start of a round.
  for (const u of livingUnits(state)) {
    if (u.burn > 0) { applyDamage(state, u, u.burn, 'burn'); u.burn = 0; }
    if (!u.down && terrainAt(state, u.x, u.y) === 'X') applyDamage(state, u, 3, 'standing in fire');
  }
  checkBattleEnd(state);
}

export function advanceTurn(state) {
  state.forecast = null;
  state.pendingSkill = null;
  state.swapFirst = null;
  state.phase = 'move';
  do { state.turnIdx += 1; } while (state.turnIdx < state.queue.length && currentUnit(state).down);
  if (state.turnIdx >= state.queue.length) {
    state.round += 1;
    logLine(state, '— Round ' + state.round + ' —');
    startRound(state);
  }
  checkBattleEnd(state);
}

// Breadth-first movement: terrain costs, enemies block, allies can be passed.
export function reachableTiles(state, unit) {
  const budget = Math.max(1, unit.move + unit.moveBuff - unit.slow);
  const dist = new Map();
  const key = (x, y) => x + ',' + y;
  dist.set(key(unit.x, unit.y), 0);
  const frontier = [[unit.x, unit.y, 0]];
  while (frontier.length) {
    const [x, y, d] = frontier.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
      const t = TERRAIN[terrainAt(state, nx, ny)];
      if (t.cost >= 99) continue;
      const occ = unitAt(state, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const nd = d + t.cost;
      if (nd > budget) continue;
      if (!dist.has(key(nx, ny)) || nd < dist.get(key(nx, ny))) {
        dist.set(key(nx, ny), nd);
        frontier.push([nx, ny, nd]);
      }
    }
  }
  const tiles = [];
  for (const [k, d] of dist) {
    const [x, y] = k.split(',').map(Number);
    if (d > 0 && !unitAt(state, x, y)) tiles.push({ x, y, cost: d });
  }
  return tiles;
}

export function manhattan(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }

export function effectiveRange(state, unit, skill) {
  let r = skill ? skill.range : unit.range;
  if (r >= 2 && terrainAt(state, unit.x, unit.y) === 'H') r += 1; // hill: ranged +1
  return r;
}

export function inSkillRange(state, unit, skill, tx, ty) {
  const d = Math.abs(unit.x - tx) + Math.abs(unit.y - ty);
  const min = skill.minRange || (skill.range === 0 ? 0 : 1);
  return d >= min && d <= effectiveRange(state, unit, skill);
}

// Indonesian hazard names for the forecast shove line (DORONG → sungai).
export const HAZARD_ID = { R: 'sungai', X: 'api', C: 'jurang' };
export const HAZARD_FATE = { R: 'tenggelam + slow', X: 'terbakar', C: 'jatuh' };

// The forecast box v2: full damage math (ATK + skill + chain − DEF −
// terrain − guard), hit math with every modifier, the MISS-risk reasons,
// the shove/pull hazard chain spelled out, a counter-attack preview and
// a LETHAL tag — everything spelled out before the player commits.
export function forecastAttack(state, attacker, skill, target) {
  const relicHit = attacker.side === 'player' ? (state.relics ? state.relics.hit : 0) : 0;
  const relicShove = attacker.side === 'player' ? (state.relics ? state.relics.shoveHazard : 0) : 0;
  // ---- hit math + MISS-risk reasons ----
  const parts = [BASE_HIT + ' base'];
  const missReasons = [];
  let hit = BASE_HIT + skill.acc + relicHit;
  if (skill.acc !== 0) parts.push((skill.acc > 0 ? '+' : '') + skill.acc + ' skill');
  if (relicHit) parts.push('+' + relicHit + ' relics');
  if (terrainAt(state, attacker.x, attacker.y) === 'H' && skill.range >= 2) { hit += 15; parts.push('+15 hill'); }
  const cover = TERRAIN[terrainAt(state, target.x, target.y)].cover || 0;
  if (cover > 0 && skill.name !== 'Bidik Hutan') {
    hit -= cover; parts.push('-' + cover + ' forest cover');
    missReasons.push('forest +' + cover + ' evade');
  } else if (cover > 0) {
    missReasons.push('forest cover ignored by Bidik Hutan');
  }
  const lvlDiff = (attacker.level - target.level) * 2;
  if (lvlDiff !== 0) { hit += lvlDiff; parts.push((lvlDiff > 0 ? '+' : '') + lvlDiff + ' level'); }
  if (lvlDiff < 0) missReasons.push('target +' + (-lvlDiff) + ' level edge');
  hit = Math.max(30, Math.min(98, hit));
  const missChance = 100 - hit;
  const missText = 'MISS risk ' + missChance + '%' + (missReasons.length ? ' — ' + missReasons.join(', ') : ' — base accuracy only');
  // ---- damage math ----
  const tDef = TERRAIN[terrainAt(state, target.x, target.y)].def || 0;
  const tName = TERRAIN[terrainAt(state, target.x, target.y)].name.toLowerCase();
  const chainBonus = (skill.push > 0 || skill.kind === 'chain') ? (state.chain || 0) : 0;
  const rawDmg = attacker.atk + skill.power + attacker.atkBuff + chainBonus - target.def - tDef - target.guardDef;
  const dmg = Math.max(1, rawDmg);
  const dmgParts = ['ATK ' + attacker.atk, '+ skill ' + skill.power];
  if (attacker.atkBuff) dmgParts.push('+ buff ' + attacker.atkBuff);
  if (chainBonus) dmgParts.push('+ ARUS chain ×' + chainBonus + ' (+' + chainBonus + ')');
  dmgParts.push('− DEF ' + target.def);
  if (tDef) dmgParts.push('− ' + tName + ' ' + tDef);
  if (target.guardDef) dmgParts.push('− guard ' + target.guardDef);
  const dmgText = 'DMG ' + dmg + ' = ' + dmgParts.join(' ') + (rawDmg < 1 ? ' (min 1)' : '');
  // ---- shove / pull hazard chain ----
  let pushInfo = { note: '', hazard: 0 };
  if (skill.push > 0) pushInfo = shovePreview(state, attacker, target, skill.push, relicShove);
  else if (skill.pull > 0) pushInfo = pullPreview(state, attacker, target, skill.pull, relicShove);
  const hazard = pushInfo.hazard;
  const total = dmg + hazard;
  const lethal = total >= target.hp;
  const hazardText = pushInfo.note
    ? pushInfo.note + ' · total ' + dmg + (hazard ? ' + ' + hazard : '') + ' = ' + total + ' dmg'
    : '';
  // ---- CHAIN jump preview (kind 'chain': half damage to a neighbour) ----
  let chainText = '';
  let chainTarget = null, chainDmg = 0;
  if (skill.kind === 'chain') {
    chainDmg = Math.max(1, Math.ceil(dmg / 2));
    chainTarget = livingUnits(state, 'enemy')
      .filter((u) => u.id !== target.id && Math.abs(u.x - target.x) + Math.abs(u.y - target.y) <= 1)
      .sort((a, b) => a.hp - b.hp)[0] || null;
    chainText = chainTarget
      ? 'CHAIN ×0.5 → ' + chainDmg + ' dmg to ' + chainTarget.name + ' beside the target'
      : 'CHAIN ×0.5 — no foe beside the target to jump to';
  } else if (chainBonus) {
    chainText = 'ARUS chain ×' + chainBonus + ' active: +' + chainBonus + ' dmg from hazard shoves this round';
  }
  // ---- counter-attack preview ----
  let counter = null, counterText = '';
  if (lethal) {
    counterText = 'No counter — the target falls';
  } else if (target.side !== attacker.side) {
    const dist = Math.abs(attacker.x - target.x) + Math.abs(attacker.y - target.y);
    const targetRange = target.range + (terrainAt(state, target.x, target.y) === 'H' && target.range >= 2 ? 1 : 0);
    if (dist >= 1 && dist <= targetRange) {
      const aCover = TERRAIN[terrainAt(state, attacker.x, attacker.y)].cover || 0;
      const aDef = TERRAIN[terrainAt(state, attacker.x, attacker.y)].def || 0;
      const cDmg = Math.max(1, target.atk + 2 - attacker.def - aDef - attacker.guardDef);
      const cHit = Math.max(30, Math.min(95, 80 - aCover));
      counter = { dmg: cDmg, hit: cHit };
      counterText = 'Counter: ' + target.name + ' strikes back ' + cDmg + ' dmg @ ' + cHit + '%' + (cDmg >= attacker.hp ? ' — LETHAL to you!' : '');
    } else {
      counterText = 'No counter — you strike from outside ' + target.name + "'s range " + targetRange;
    }
  }
  return {
    attackerId: attacker.id, targetId: target.id, skillId: skill.name,
    dmg, dmgText, hit, parts, missText, missReasons, missChance,
    hazard, hazardText, pushNote: pushInfo.note,
    chainBonus, chainText, chainDmg, chainTargetId: chainTarget ? chainTarget.id : null,
    counter, counterText, total, lethal,
    text: total + ' dmg' + (hazard ? ' (' + dmg + ' + ' + hazard + ' hazard)' : '') +
      (lethal ? ' → LETHAL' : '') + ' · hit ' + hit + '% = ' + parts.join(' '),
  };
}

// Where would this shove send the target, and what would the hazard add?
// The note spells the chain out: "DORONG → sungai: +6 hazard + tenggelam".
export function shovePreview(state, attacker, target, push, relicShove) {
  const dir = shoveDirection(attacker, target);
  let x = target.x, y = target.y, hazard = 0, what = '';
  for (let i = 0; i < push; i++) {
    const nx = x + dir.x, ny = y + dir.y;
    const t = terrainAt(state, nx, ny);
    if (t === '#' || unitAt(state, nx, ny)) { hazard = 2; what = 'terhalang: +2 collision'; break; }
    x = nx; y = ny;
    if (TERRAIN[t].hazard) {
      hazard = TERRAIN[t].hazard + (relicShove || 0);
      what = (HAZARD_ID[t] || TERRAIN[t].name.toLowerCase()) + ': +' + hazard + ' hazard dmg + ' + (HAZARD_FATE[t] || '');
      break;
    }
  }
  if (!what) what = 'pushed ' + push + ' tile' + (push > 1 ? 's' : '') + ' (no hazard)';
  return { note: 'DORONG ' + push + ' → ' + what, hazard };
}

// TARIK preview: drag the target toward the attacker; hazards on the
// landing tile bite exactly like a shove.
export function pullPreview(state, attacker, target, pull, relicShove) {
  const dir = shoveDirection(target, attacker);
  let x = target.x, y = target.y, hazard = 0, what = '';
  for (let i = 0; i < pull; i++) {
    const nx = x + dir.x, ny = y + dir.y;
    if (nx === attacker.x && ny === attacker.y) { what = 'stops beside you'; break; }
    const t = terrainAt(state, nx, ny);
    if (t === '#' || unitAt(state, nx, ny)) { hazard = 2; what = 'terhalang: +2 collision'; break; }
    x = nx; y = ny;
    if (TERRAIN[t].hazard) {
      hazard = TERRAIN[t].hazard + (relicShove || 0);
      what = (HAZARD_ID[t] || TERRAIN[t].name.toLowerCase()) + ': +' + hazard + ' hazard dmg + ' + (HAZARD_FATE[t] || '');
      break;
    }
  }
  if (!what) what = 'dragged ' + pull + ' tile' + (pull > 1 ? 's' : '') + ' toward you';
  return { note: 'TARIK ' + pull + ' → ' + what, hazard };
}

export function shoveDirection(attacker, target) {
  const dx = target.x - attacker.x, dy = target.y - attacker.y;
  if (Math.abs(dx) >= Math.abs(dy)) return { x: Math.sign(dx) || 1, y: 0 };
  return { x: 0, y: Math.sign(dy) || 1 };
}

export function applyDamage(state, unit, dmg, why) {
  if (unit.down || dmg <= 0) return 0;
  unit.hp -= dmg;
  unit.flash = 8;
  if (unit.hp <= 0) {
    unit.hp = 0;
    unit.down = true;
    unit.telegraph = null;
    if (unit.side === 'player') state.downedThisBattle += 1;
    logLine(state, unit.name + ' is DOWN (' + why + ')');
  } else if (unit.bossId && !unit.phase2 && unit.hp <= unit.maxHp / 2) {
    // FASE 2: at half HP the boss enrages — +2 ATK and a wider telegraph.
    unit.phase2 = true;
    unit.atk += 2;
    logLine(state, unit.name.toUpperCase() + ' ENTERS FASE 2 — +2 ATK, wider telegraph!');
    state.message = unit.name + ' enters FASE 2! Wider telegraphs — twist or shove him now!';
    if (unit.telegraph) setTelegraph(state, unit);
  }
  return dmg;
}

export function gainXp(state, unit, amount) {
  if (unit.side !== 'player') return;
  unit.xp += amount;
  const need = 8 + unit.level * 4;
  if (unit.xp >= need) {
    unit.xp -= need;
    unit.level += 1;
    unit.maxHp += 2; unit.hp += 2; unit.atk += 1;
    if (unit.level % 2 === 1) unit.def += 1;
    logLine(state, unit.name + ' reaches level ' + unit.level + '!');
  }
}

// Execute one skill from attacker onto target unit (or tile for aoe/heal).
export function useSkill(state, attacker, skillId, target) {
  const skill = SKILLS[skillId];
  if (!skill || attacker.done) return false;
  if (skill.kind === 'guard') {
    attacker.guardDef = skill.power;
    logLine(state, attacker.name + ' guards (+' + skill.power + ' DEF)');
    return finishAction(state, attacker);
  }
  if (skill.kind === 'heal') {
    const t = skill.range === 0 ? attacker : target;
    if (!t) return false;
    const relicHeal = attacker.side === 'player' && state.relics ? state.relics.heal : 0;
    const healed = Math.min(t.maxHp - t.hp, skill.power + attacker.level + relicHeal);
    t.hp += healed;
    logLine(state, attacker.name + ' heals ' + t.name + ' for ' + healed + (relicHeal ? ' (incl. +' + relicHeal + ' relics)' : ''));
    gainXp(state, attacker, 3);
    return finishAction(state, attacker);
  }
  if (skill.kind === 'buff') {
    if (!target) return false;
    // atkBuff field wins; plain buffs add power as attack, move-only
    // buffs (moveBuff without atkBuff) add no attack.
    target.atkBuff += skill.atkBuff !== undefined ? skill.atkBuff : (skill.moveBuff ? 0 : skill.power);
    if (skill.moveBuff) target.moveBuff += skill.moveBuff;
    logLine(state, attacker.name + ' buffs ' + target.name + ' (' + skill.name + ')');
    return finishAction(state, attacker);
  }
  if (skill.kind === 'twist') {
    if (!target || !target.telegraph) return false;
    twistTelegraph(state, target, skill.turns || (skill.name === 'Arus Balik' ? 2 : 1));
    logLine(state, attacker.name + ' TWISTS ' + target.name + "'s telegraph!");
    gainXp(state, attacker, 2);
    return finishAction(state, attacker);
  }
  if (skill.kind === 'swap') {
    if (!state.swapFirst) { state.swapFirst = target; logLine(state, 'Swap: now pick the second enemy'); return false; }
    const a = state.swapFirst, b = target;
    if (!a || !b || a === b) return false;
    const ax = a.x, ay = a.y; a.x = b.x; a.y = b.y; b.x = ax; b.y = ay;
    state.swapFirst = null;
    logLine(state, attacker.name + ' SWAPS ' + a.name + ' and ' + b.name + ' — telegraphs move too!');
    gainXp(state, attacker, 3);
    return finishAction(state, attacker);
  }
  if (skill.kind === 'aoe') {
    if (!target) return false;
    const victims = skill.range <= 1
      ? livingUnits(state, 'enemy').filter((u) => manhattan(attacker, u) <= 1)
      : livingUnits(state, 'enemy').filter((u) => Math.abs(u.x - target.x) + Math.abs(u.y - target.y) <= 1);
    for (const v of victims) resolveHit(state, attacker, skill, v);
    return finishAction(state, attacker);
  }
  // damage / shove
  if (!target) return false;
  resolveHit(state, attacker, skill, target);
  return finishAction(state, attacker);
}

function resolveHit(state, attacker, skill, target) {
  const fc = forecastAttack(state, attacker, skill, target);
  const roll = Math.floor(state.rng() * 100) + 1;
  if (roll > fc.hit) {
    const cover = TERRAIN[terrainAt(state, target.x, target.y)].cover || 0;
    target.lastMiss = cover > 0 && skill.name !== 'Bidik Hutan'
      ? 'Missed — forest +' + cover + ' evade (rolled ' + roll + ' vs ' + fc.hit + '%)'
      : 'Missed — rolled ' + roll + ' vs ' + fc.hit + '%';
    logLine(state, attacker.name + ' misses ' + target.name + ' (' + target.lastMiss + ')');
    return;
  }
  applyDamage(state, target, fc.dmg, skill.name);
  gainXp(state, attacker, target.down ? 4 : 2);
  logLine(state, attacker.name + ' hits ' + target.name + ' for ' + fc.dmg + (fc.lethal ? ' — LETHAL' : ''));
  if (skill.burn && !target.down) target.burn = skill.burn;
  if (skill.slow && !target.down) target.slow = skill.slow;
  if (skill.push > 0 && !target.down) shoveUnit(state, attacker, target, skill.push);
  if (skill.pull > 0 && !target.down) pullUnit(state, attacker, target, skill.pull);
  // CHAIN: half the hit damage jumps to the foe the forecast named.
  if (skill.kind === 'chain' && fc.chainTargetId) {
    const jump = state.units.find((u) => u.id === fc.chainTargetId);
    if (jump && !jump.down) {
      applyDamage(state, jump, fc.chainDmg, skill.name + ' chain');
      logLine(state, 'CHAIN ×0.5 jumps to ' + jump.name + ' for ' + fc.chainDmg + '!');
      gainXp(state, attacker, jump.down ? 3 : 1);
    }
  }
}

// TARIK: drag a unit toward the attacker; hazard tiles bite on landing,
// exactly as the pull forecast promised.
export function pullUnit(state, attacker, target, pull) {
  const dir = shoveDirection(target, attacker);
  for (let i = 0; i < pull; i++) {
    const nx = target.x + dir.x, ny = target.y + dir.y;
    if (nx === attacker.x && ny === attacker.y) break;
    const t = terrainAt(state, nx, ny);
    const blocker = unitAt(state, nx, ny);
    if (t === '#' || blocker) {
      applyDamage(state, target, 2, 'collision');
      if (blocker) applyDamage(state, blocker, 2, 'collision');
      logLine(state, target.name + ' slams into ' + (blocker ? blocker.name : 'rock') + ' (+2)');
      return;
    }
    target.x = nx; target.y = ny;
    const baseHazard = TERRAIN[t].hazard || 0;
    if (baseHazard > 0) {
      const hazard = baseHazard + (attacker.side === 'player' && state.relics ? state.relics.shoveHazard : 0);
      applyDamage(state, target, hazard, TERRAIN[t].name + ' hazard');
      logLine(state, target.name + ' is TARIK-dragged into the ' + TERRAIN[t].name + ' (+' + hazard + ')!');
      if (t === 'R') target.slow = 2;
      if (t === 'X') target.burn = 2;
      if (attacker.side === 'player') { state.chain = (state.chain || 0) + 1; logLine(state, 'ARUS chain ×' + state.chain + ' — next shove +1 dmg'); }
      gainXp(state, attacker, 2);
      return;
    }
  }
  logLine(state, target.name + ' is dragged ' + pull + ' tile' + (pull > 1 ? 's' : '') + ' toward ' + attacker.name);
}

// The signature move: push a unit; river, fire and cliff do the heavy work.
export function shoveUnit(state, attacker, target, push) {
  const dir = shoveDirection(attacker, target);
  for (let i = 0; i < push; i++) {
    const nx = target.x + dir.x, ny = target.y + dir.y;
    const t = terrainAt(state, nx, ny);
    const blocker = unitAt(state, nx, ny);
    if (t === '#' || blocker) {
      applyDamage(state, target, 2, 'collision');
      if (blocker) applyDamage(state, blocker, 2, 'collision');
      logLine(state, target.name + ' slams into ' + (blocker ? blocker.name : 'rock') + ' (+2)');
      return;
    }
    target.x = nx; target.y = ny;
    const baseHazard = TERRAIN[t].hazard || 0;
    if (baseHazard > 0) {
      const hazard = baseHazard + (attacker.side === 'player' && state.relics ? state.relics.shoveHazard : 0);
      applyDamage(state, target, hazard, TERRAIN[t].name + ' hazard');
      logLine(state, target.name + ' is SHOVED into the ' + TERRAIN[t].name + ' (+' + hazard + ')!');
      if (t === 'R') target.slow = 2;
      if (t === 'X') target.burn = 2;
      if (attacker.side === 'player') { state.chain = (state.chain || 0) + 1; logLine(state, 'ARUS chain ×' + state.chain + ' — next shove +1 dmg'); }
      gainXp(state, attacker, 2);
      return;
    }
  }
  logLine(state, target.name + ' is shoved ' + push + ' tile' + (push > 1 ? 's' : ''));
}

export function twistTelegraph(state, enemy, quarterTurns) {
  if (!enemy.telegraph) return;
  let { x: dx, y: dy } = enemy.telegraph.dir;
  for (let i = 0; i < quarterTurns; i++) { const t = dx; dx = -dy; dy = t; }
  enemy.telegraph.dir = { x: dx, y: dy };
  enemy.telegraph.tiles = telegraphTiles(state, enemy, enemy.telegraph.anchor, { x: dx, y: dy });
}

export function telegraphTiles(state, enemy, anchor, dir) {
  const tiles = [];
  const kind = enemy.bossId ? BOSSES[enemy.bossId].telegraph : 'single';
  if (kind === 'cross' && enemy.phase2) {
    // FASE 2: the cross blooms into a full 3x3 block.
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) tiles.push({ x: anchor.x + dx, y: anchor.y + dy });
  } else if (kind === 'cross') {
    tiles.push(anchor, { x: anchor.x + 1, y: anchor.y }, { x: anchor.x - 1, y: anchor.y }, { x: anchor.x, y: anchor.y + 1 }, { x: anchor.x, y: anchor.y - 1 });
  } else if (kind === 'block') {
    const perp = dir.x !== 0 ? { x: 0, y: 1 } : { x: 1, y: 0 };
    tiles.push(anchor, { x: anchor.x + dir.x, y: anchor.y + dir.y },
      { x: anchor.x + perp.x, y: anchor.y + perp.y },
      { x: anchor.x + dir.x + perp.x, y: anchor.y + dir.y + perp.y });
    if (enemy.phase2) {
      // FASE 2: the 2x2 block stretches to 3x2.
      tiles.push({ x: anchor.x + dir.x * 2, y: anchor.y + dir.y * 2 },
        { x: anchor.x + dir.x * 2 + perp.x, y: anchor.y + dir.y * 2 + perp.y });
    }
  } else {
    tiles.push(anchor);
  }
  return tiles.filter((t) => t.x >= 0 && t.y >= 0 && t.x < MAP_W && t.y < MAP_H);
}

// An enemy marks its attack on the grid. It resolves at the start of that
// enemy's next turn — move away, shove the enemy, twist or swap to escape.
export function setTelegraph(state, enemy) {
  const targets = livingUnits(state, 'player');
  if (!targets.length) { enemy.telegraph = null; return; }
  targets.sort((a, b) => manhattan(enemy, a) - manhattan(enemy, b));
  const t = targets[0];
  const dir = shoveDirection(enemy, t);
  let anchor;
  if (enemy.range <= 1) anchor = { x: enemy.x + dir.x, y: enemy.y + dir.y };
  else anchor = { x: t.x, y: t.y };
  enemy.telegraph = {
    anchor, dir, dmg: enemy.atk + 2,
    tiles: telegraphTiles(state, enemy, anchor, dir),
    skillName: CLASSES[enemy.classId].skills[0],
  };
}

export function resolveTelegraph(state, enemy) {
  if (!enemy.telegraph || enemy.down) return;
  const tg = enemy.telegraph;
  enemy.telegraph = null;
  let hitAny = false;
  for (const tile of tg.tiles) {
    const victim = unitAt(state, tile.x, tile.y);
    if (!victim || victim.side !== 'player') continue;
    hitAny = true;
    const cover = TERRAIN[terrainAt(state, victim.x, victim.y)].cover || 0;
    const hitChance = Math.max(30, Math.min(95, 80 - cover));
    const roll = Math.floor(state.rng() * 100) + 1;
    if (roll > hitChance) {
      victim.lastMiss = 'Dodged ' + enemy.name + ' — ' + (cover ? 'forest cover -' + cover + '%' : 'rolled ' + roll + ' vs ' + hitChance + '%');
      logLine(state, victim.name + ' dodges the telegraphed attack!');
      continue;
    }
    const tDef = TERRAIN[terrainAt(state, victim.x, victim.y)].def || 0;
    const dmg = Math.max(1, tg.dmg - victim.def - tDef - victim.guardDef);
    applyDamage(state, victim, dmg, enemy.name + "'s telegraph");
    logLine(state, enemy.name + "'s telegraph hits " + victim.name + ' for ' + dmg);
  }
  if (!hitAny) logLine(state, enemy.name + "'s telegraphed attack hits empty ground");
}

export function finishAction(state, unit) {
  unit.done = true;
  unit.atkBuff = 0; unit.moveBuff = 0; unit.slow = 0;
  checkBattleEnd(state);
  return true;
}

export function moveUnit(state, unit, x, y) {
  const ok = reachableTiles(state, unit).some((t) => t.x === x && t.y === y);
  if (!ok) return false;
  unit.x = x; unit.y = y; unit.moved = true;
  state.phase = 'action';
  if (state.mission.objective === 'fort' && unit.side === 'player' && terrainAt(state, x, y) === 'B') {
    logLine(state, unit.name + ' seizes the fort — hold it until the next round!');
  }
  return true;
}

// Enemy turn: resolve the old telegraph, step toward the nearest player
// (avoiding hazards), then telegraph the next attack.
export function enemyTakeTurn(state, enemy) {
  resolveTelegraph(state, enemy);
  if (state.result) return;
  const targets = livingUnits(state, 'player');
  if (!targets.length) return;
  targets.sort((a, b) => manhattan(enemy, a) - manhattan(enemy, b));
  const target = targets[0];
  const spots = reachableTiles(state, enemy);
  spots.push({ x: enemy.x, y: enemy.y, cost: 0 });
  let best = null, bestScore = Infinity;
  for (const s of spots) {
    const d = Math.abs(s.x - target.x) + Math.abs(s.y - target.y);
    const t = terrainAt(state, s.x, s.y);
    // Rivers are crossable (small penalty); fire and cliffs are not worth it.
    let score = d * 10 + (t === 'R' ? 8 : TERRAIN[t].hazard ? 60 : 0) - (TERRAIN[t].def || 0) * 2;
    if (d <= enemy.range && d >= 1) score -= 25; // in striking range: good
    if (score < bestScore) { bestScore = score; best = s; }
  }
  if (best) { enemy.x = best.x; enemy.y = best.y; enemy.moved = true; }
  setTelegraph(state, enemy);
  finishAction(state, enemy);
}

// Player-side heuristic used by the headless autotest to prove a mission is
// winnable: take lethal/shove-into-hazard plays, dodge telegraphs, advance.
export function autoPlayerTurn(state, unit) {
  const enemies = livingUnits(state, 'enemy');
  if (!enemies.length) { finishAction(state, unit); return; }
  const onTelegraph = (x, y) => livingUnits(state, 'enemy').some((e) => e.telegraph && e.telegraph.tiles.some((t) => t.x === x && t.y === y));
  const tryAttack = () => {
    let best = null;
    for (const skillId of CLASSES[unit.classId].skills) {
      const skill = SKILLS[skillId];
      if (skill.kind === 'heal' || skill.kind === 'buff' || skill.kind === 'guard') continue;
      for (const e of enemies) {
        if (skill.kind === 'twist' && !e.telegraph) continue;
        if (!inSkillRange(state, unit, skill, e.x, e.y)) continue;
        const fc = skill.kind === 'twist' || skill.kind === 'swap' ? { dmg: 0, hit: 100, lethal: false } : forecastAttack(state, unit, skill, e);
        let score = fc.dmg * fc.hit / 100 + (fc.lethal ? 50 : 0) + (e.bossId ? 12 : 0) + (100 - e.hp) * 0.05;
        if (skill.push > 0) {
          const dir = shoveDirection(unit, e);
          const t = terrainAt(state, e.x + dir.x, e.y + dir.y);
          if (TERRAIN[t].hazard) score += TERRAIN[t].hazard * 2 + 10;
        }
        if (skill.pull > 0) {
          const dir = shoveDirection(e, unit);
          const t = terrainAt(state, e.x + dir.x, e.y + dir.y);
          if (TERRAIN[t].hazard) score += TERRAIN[t].hazard * 2 + 10;
        }
        if (skill.kind === 'chain' && fc.chainTargetId) score += fc.chainDmg * 1.5;
        if (skill.kind === 'twist' && onTelegraph(unit.x, unit.y)) score += 8;
        if (!best || score > best.score) best = { skillId, target: e, score };
      }
    }
    if (best) {
      if (SKILLS[best.skillId].kind === 'swap') {
        const other = enemies.find((e) => e !== best.target && inSkillRange(state, unit, SKILLS[best.skillId], e.x, e.y));
        if (!other) return false;
        useSkill(state, unit, best.skillId, best.target);
        useSkill(state, unit, best.skillId, other);
        return true;
      }
      return useSkill(state, unit, best.skillId, best.target);
    }
    return false;
  };
  if (tryAttack()) return;
  // Heal a hurt ally if we can.
  for (const skillId of CLASSES[unit.classId].skills) {
    const skill = SKILLS[skillId];
    if (skill.kind !== 'heal') continue;
    const hurt = livingUnits(state, 'player').filter((u) => u.hp <= u.maxHp - 5 && inSkillRange(state, unit, skill, u.x, u.y));
    if (hurt.length) { useSkill(state, unit, skillId, hurt[0]); return; }
  }
  // Move: prefer a tile that enables an attack, dodge telegraphs, close in.
  const spots = reachableTiles(state, unit);
  let best = null, bestScore = Infinity;
  for (const s of spots) {
    const nearest = Math.min(...enemies.map((e) => Math.abs(s.x - e.x) + Math.abs(s.y - e.y)));
    const st = terrainAt(state, s.x, s.y);
    let score = nearest * 10 + (onTelegraph(s.x, s.y) ? 40 : 0) + (st === 'R' ? 8 : TERRAIN[st].hazard ? 50 : 0);
    const canHit = CLASSES[unit.classId].skills.some((id) => {
      const sk = SKILLS[id];
      return (sk.kind === 'damage' || sk.kind === 'shove' || sk.kind === 'pull' || sk.kind === 'chain') && enemies.some((e) => {
        const d = Math.abs(s.x - e.x) + Math.abs(s.y - e.y);
        return d >= (sk.minRange || 1) && d <= sk.range;
      });
    });
    if (canHit) score -= 70; // trading a telegraph hit for a strike is worth it
    if (state.mission.objective === 'fort' && terrainAt(state, s.x, s.y) === 'B') score -= 100;
    if (state.mission.objective === 'fort' && terrainAt(state, unit.x, unit.y) === 'B') score += 200; // already holding: stay
    if (score < bestScore) { bestScore = score; best = s; }
  }
  const holdingFort = state.mission.objective === 'fort' && terrainAt(state, unit.x, unit.y) === 'B';
  if (best && !holdingFort) moveUnit(state, unit, best.x, best.y);
  if (state.result) return;
  if (tryAttack()) return;
  finishAction(state, unit);
}

export function checkBattleEnd(state) {
  if (state.result) return state.result;
  const players = livingUnits(state, 'player');
  const enemies = livingUnits(state, 'enemy');
  const m = state.mission;
  let won = false;
  if (m.objective === 'rout' && enemies.length === 0) won = true;
  if (m.objective === 'boss' && !enemies.some((e) => e.bossId)) won = true;
  if (m.objective === 'hold' && state.round > m.holdRounds) won = true;
  // Fort missions: a unit must still stand on the fort when a new round
  // starts — seizing it and surviving the enemy turns in between.
  if (m.objective === 'fort' && state.fortHeld) won = true;
  if (won) return endBattle(state, true);
  if (players.length === 0) return endBattle(state, false);
  return null;
}

export function endBattle(state, won) {
  const m = state.mission;
  const stars = won ? 1 + (state.downedThisBattle === 0 ? 1 : 0) + (state.round <= m.par ? 1 : 0) : 0;
  state.result = {
    won, stars, rounds: state.round,
    medals: won ? ['Victory', state.downedThisBattle === 0 ? 'No unit down' : null, state.round <= m.par ? 'Fast win (par ' + m.par + ')' : null].filter(Boolean) : [],
  };
  if (won) {
    const save = state.save;
    save.stars[m.id] = Math.max(save.stars[m.id] || 0, stars);
    save.unlocked = Math.max(save.unlocked, Math.min(MISSION_COUNT, m.id + 1));
    save.wins += 1;
    // Every 3rd mission earns a named relic for the rest of the campaign.
    const relic = relicForMission(m.id);
    if (relic) {
      save.relics = save.relics || [];
      if (!save.relics.includes(relic.id)) save.relics.push(relic.id);
      state.result.relic = relic.name;
      logLine(state, 'RELIC EARNED: ' + relic.icon + ' ' + relic.name + ' — ' + relic.note);
    }
    for (const u of state.units) {
      if (u.side !== 'player') continue;
      save.levels[u.classId] = { level: u.level, xp: u.xp };
    }
    // Permadeath-lite: downed units are wounded and sit out the next mission.
    save.wounded = state.units.filter((u) => u.side === 'player' && u.down).map((u) => u.classId);
    storeSave(save);
    logLine(state, 'VICTORY — ' + stars + ' stars in ' + state.round + ' rounds');
  } else {
    logLine(state, 'DEFEAT — the forts fall. Try again, commander.');
  }
  return state.result;
}

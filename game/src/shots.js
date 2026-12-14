// shots.js — deterministic staging for the four screenshots and the headless
// autotest. Every shot is built with the game's own rules (newBattle,
// forecastAttack, setTelegraph, applyDamage): the cover is a real late-game
// moment on Mission 29, Round 5 — a spearman about to DORONG a pikeman out
// of the forest into the river, ARUS chain ×2 burning, forecast math and
// MISS-risk spelled out, three enemy telegraphs on the grid. The boss shot
// is Mission 36 with Laksamana Banjir in FASE 2. The autotest plays real
// missions to wins with the real AI and checks forecast, shove, pull,
// chain, relic, boss-phase and star math.
import {
  newBattle, forecastAttack, setTelegraph, applyDamage, currentUnit,
  enemyTakeTurn, autoPlayerTurn, advanceTurn, livingUnits, shoveUnit,
  pullUnit, useSkill, freshSave, checkBattleEnd, terrainAt, makeUnit,
} from './world.js';
import { SKILLS, SKILL_COUNT } from './data-skills.js';
import { CLASS_COUNT, CLASS_IDS } from './data-classes.js';
import { MISSION_COUNT, STAR_TOTAL } from './data-missions.js';
import { RELIC_COUNT, earnedRelics, relicBonuses } from './data-relics.js';

// A mid-campaign save: 18/36 cleared, 6 relics earned, squad levelled.
export function demoSave() {
  const save = freshSave();
  save.stars = {
    1: 3, 2: 3, 3: 2, 4: 3, 5: 2, 6: 3, 7: 2, 8: 3, 9: 3,
    10: 2, 11: 3, 12: 2, 13: 3, 14: 2, 15: 3, 16: 2, 17: 3, 18: 2,
  };
  save.unlocked = 19;
  save.wins = 18;
  save.levels = {
    prajurit: { level: 4, xp: 6 }, pemanah: { level: 4, xp: 2 }, perisai: { level: 4, xp: 9 },
    penyembuh: { level: 3, xp: 4 }, kuda: { level: 3, xp: 7 }, penombak: { level: 4, xp: 1 },
    dukun: { level: 3, xp: 5 }, pemburu: { level: 3, xp: 3 }, keris: { level: 3, xp: 8 },
    pengintai: { level: 3, xp: 0 }, penari: { level: 3, xp: 6 }, penjaga: { level: 3, xp: 2 },
    pemanahApi: { level: 3, xp: 4 }, pendekar: { level: 3, xp: 7 },
    nelayan: { level: 2, xp: 3 }, buaya: { level: 2, xp: 1 }, pawang: { level: 2, xp: 5 },
    muara: { level: 2, xp: 0 }, kerbau: { level: 3, xp: 2 }, ratu: { level: 3, xp: 4 },
  };
  return save;
}

function place(state, classId, side, x, y, hpLoss) {
  const u = state.units.find((v) => v.classId === classId && v.side === side && !v.placed);
  if (!u) return null;
  u.x = x; u.y = y; u.placed = true;
  if (hpLoss) applyDamage(state, u, hpLoss, 'staging');
  return u;
}

function putCurrentFirst(state, unit) {
  const rest = state.units.filter((u) => u !== unit && !u.down).sort((a, b) => b.speed - a.speed);
  state.queue = [unit.id, ...rest.map((u) => u.id)];
  state.turnIdx = 0;
}

// COVER: Mission 29 (Muara Membanjir) mid/late battle, Round 5. The
// spearman stands west of a forest tile; the enemy pikeman hides in that
// forest with the river right behind him. Forecast: full damage math,
// MISS risk from forest evade, DORONG → sungai hazard chain, LETHAL.
export function stageBattleShot() {
  const state = newBattle(29, demoSave(), 777);
  state.units.forEach((u) => { u.placed = false; });
  const spear = place(state, 'prajurit', 'player', 4, 3, 4);
  place(state, 'pemanah', 'player', 2, 2, 0);
  place(state, 'perisai', 'player', 3, 5, 6);
  place(state, 'penyembuh', 'player', 2, 5, 0);
  place(state, 'kuda', 'player', 3, 1, 3);
  place(state, 'penombak', 'player', 3, 3, 0);
  place(state, 'dukun', 'player', 2, 6, 2);
  place(state, 'pemburu', 'player', 1, 4, 0);
  place(state, 'keris', 'player', 4, 5, 5);
  place(state, 'pengintai', 'player', 4, 1, 0);
  place(state, 'penari', 'player', 1, 2, 0);
  place(state, 'penjaga', 'player', 3, 6, 4);
  place(state, 'pemanahApi', 'player', 2, 4, 0);
  place(state, 'pendekar', 'player', 4, 4, 3);
  const pikeman = place(state, 'keris', 'enemy', 5, 3, 12);
  place(state, 'nelayan', 'enemy', 8, 2, 0);
  const shaman = place(state, 'pawang', 'enemy', 9, 4, 4);
  place(state, 'muara', 'enemy', 10, 5, 0);
  place(state, 'buaya', 'enemy', 9, 6, 0);
  const archer = place(state, 'pemanah', 'enemy', 10, 1, 0);
  state.round = 5;
  state.chain = 2; // two hazard shoves already landed this round
  state.log = [
    'ARUS chain ×2 — next shove +2 dmg',
    'Penunggang Kerbau SHOVES Pemburu Buaya into the River (+8)!',
    '— Round 5 —',
    'Dukun Perang TWISTS a telegraph!',
  ];
  putCurrentFirst(state, spear);
  spear.moved = false;
  state.phase = 'action';
  state.pendingSkill = 'dorongBenteng';
  state.forecast = forecastAttack(state, spear, SKILLS.dorongBenteng, pikeman);
  if (archer) setTelegraph(state, archer);
  if (shaman) setTelegraph(state, shaman);
  const guard = state.units.find((u) => u.classId === 'muara' && u.side === 'enemy');
  if (guard) setTelegraph(state, guard);
  state.message = 'DORONG the pikeman out of the forest into the river — ARUS chain ×2 makes it LETHAL!';
  return state;
}

// BOSS: Mission 36, Laksamana Banjir in FASE 2 (below half HP, 3x3
// telegraph burning), the full 20-class squad closing in. The River Queen
// is about to shove him west off the cliff at (5,4).
export function stageBossShot() {
  const save = demoSave();
  for (let id = 19; id <= 35; id++) save.stars[id] = id % 3 === 0 ? 2 : 3;
  save.unlocked = 36;
  save.wins = 35;
  for (const id of CLASS_IDS) save.levels[id] = { level: 6, xp: 2 };
  const state = newBattle(36, save, 4242);
  state.units.forEach((u) => { u.placed = false; });
  const queen = place(state, 'ratu', 'player', 8, 4, 5);
  place(state, 'pendekar', 'player', 7, 3, 0);
  place(state, 'kerbau', 'player', 7, 5, 9);
  place(state, 'nelayan', 'player', 7, 4, 0);
  place(state, 'pawang', 'player', 9, 3, 4);
  place(state, 'muara', 'player', 9, 5, 6);
  place(state, 'prajurit', 'player', 8, 3, 7);
  place(state, 'pemanah', 'player', 9, 2, 0);
  place(state, 'penyembuh', 'player', 9, 6, 4);
  place(state, 'perisai', 'player', 8, 5, 10);
  place(state, 'buaya', 'player', 7, 2, 0);
  place(state, 'dukun', 'player', 9, 4, 0);
  const boss = state.units.find((u) => u.bossId);
  if (boss) { boss.x = 6; boss.y = 4; boss.placed = true; applyDamage(state, boss, 32, 'staging'); }
  place(state, 'muara', 'enemy', 10, 2, 0);
  place(state, 'pendekar', 'enemy', 10, 6, 6);
  place(state, 'pawang', 'enemy', 10, 3, 0);
  place(state, 'buaya', 'enemy', 10, 1, 0);
  place(state, 'nelayan', 'enemy', 10, 5, 0);
  place(state, 'keris', 'enemy', 10, 4, 0);
  state.round = 7;
  state.chain = 1;
  state.log = [
    'LAKSAMANA BANJIR ENTERS FASE 2 — +2 ATK, wider telegraph!',
    'Pasang Naik shoves 3 foes!',
    '— Round 7 —',
  ];
  putCurrentFirst(state, queen);
  state.phase = 'action';
  state.pendingSkill = 'titahSungai';
  if (boss) state.forecast = forecastAttack(state, queen, SKILLS.titahSungai, boss);
  if (boss) setTelegraph(state, boss);
  const foePawang = state.units.find((u) => u.classId === 'pawang' && u.side === 'enemy');
  if (foePawang) setTelegraph(state, foePawang);
  state.message = 'FASE 2! Twist the 3x3 telegraph — or shove Laksamana Banjir off the cliff!';
  return state;
}

// ---- headless autotest -------------------------------------------------
export function runAutotest() {
  const checks = [];
  const ok = (name, cond, detail) => checks.push({ name, pass: !!cond, detail: detail || '' });
  const playMission = (id, seed, save) => {
    const s = newBattle(id, save || freshSave(), seed);
    let g = 0;
    while (!s.result && g < 6000) {
      g += 1;
      const cur = currentUnit(s);
      if (!cur || cur.down) { advanceTurn(s); continue; }
      if (cur.side === 'enemy') enemyTakeTurn(s, cur); else autoPlayerTurn(s, cur);
      if (!s.result) advanceTurn(s);
    }
    return s;
  };
  // 0) Content scale: the v2 tables really hold what the strip claims.
  ok('content-counts', MISSION_COUNT === 36 && CLASS_COUNT === 20 && SKILL_COUNT === 48 && RELIC_COUNT === 12 && STAR_TOTAL === 108,
    'missions=' + MISSION_COUNT + ' classes=' + CLASS_COUNT + ' skills=' + SKILL_COUNT + ' relics=' + RELIC_COUNT + ' stars=' + STAR_TOTAL);
  // 1) A full mission played by the real AI must be winnable.
  const save = freshSave();
  const state = playMission(1, 20261213, save);
  ok('mission1-winnable', state.result && state.result.won, 'result=' + JSON.stringify(state.result) + ' rounds=' + state.round);
  ok('stars-computed', state.result && state.result.stars >= 1 && state.result.stars <= 3, 'stars=' + (state.result && state.result.stars));
  ok('save-written', (save.stars[1] || 0) >= 1 && save.unlocked >= 2, 'stars1=' + save.stars[1] + ' unlocked=' + save.unlocked);
  // 2) Forecast v2: hill math, MISS-risk reason, damage parts, counter.
  const s2 = newBattle(1, freshSave(), 99);
  const archer = s2.units.find((u) => u.classId === 'pemanah' && u.side === 'player');
  const foe = s2.units.find((u) => u.side === 'enemy');
  archer.x = 1; archer.y = 2; // hill on sungai1
  foe.x = 4; foe.y = 2;
  const fc = forecastAttack(s2, archer, SKILLS.panahLurus, foe);
  ok('forecast-hill-math', fc.parts.some((p) => p.includes('+15 hill')) && fc.hit >= 85, fc.text);
  ok('forecast-damage-math', fc.dmgText.includes('DMG ' + fc.dmg + ' = ATK') && fc.dmgText.includes('− DEF'), fc.dmgText);
  ok('forecast-counter-preview', typeof fc.counterText === 'string' && fc.counterText.length > 5, fc.counterText);
  const s2b = newBattle(29, demoSave(), 55);
  const spear2 = s2b.units.find((u) => u.classId === 'prajurit' && u.side === 'player');
  const foe2 = s2b.units.find((u) => u.side === 'enemy');
  spear2.x = 4; spear2.y = 3; foe2.x = 5; foe2.y = 3; // foe hides in muara1 forest, river behind
  s2b.chain = 2;
  const fc2 = forecastAttack(s2b, spear2, SKILLS.dorongBenteng, foe2);
  ok('forecast-miss-reason', fc2.missText.includes('forest +20 evade') && fc2.missChance === 100 - fc2.hit, fc2.missText);
  ok('forecast-shove-chain-math', fc2.hazardText.includes('sungai') && fc2.total === fc2.dmg + fc2.hazard && fc2.chainBonus === 2, fc2.hazardText);
  ok('forecast-lethal-flag', typeof fc2.lethal === 'boolean' && fc2.dmg >= 1, fc2.text);
  // 3) Shove into the river deals hazard damage, slows, builds ARUS chain.
  const s3 = newBattle(1, freshSave(), 7);
  const spear = s3.units.find((u) => u.classId === 'prajurit' && u.side === 'player');
  const victim = s3.units.find((u) => u.side === 'enemy');
  spear.x = 3; spear.y = 3; victim.x = 4; victim.y = 3;
  const hpBefore = victim.hp;
  shoveUnit(s3, spear, victim, 1);
  ok('shove-river-hazard', terrainAt(s3, victim.x, victim.y) === 'R' && victim.hp <= hpBefore - 6 && victim.slow === 2 && s3.chain === 1,
    'at ' + victim.x + ',' + victim.y + ' hp ' + hpBefore + '->' + victim.hp + ' slow=' + victim.slow + ' chain=' + s3.chain);
  // 4) TARIK pull drags a foe toward the fisher, into the river hazard.
  const s4 = newBattle(29, demoSave(), 11);
  const fisher = makeUnit('player', 'nelayan', 3, 3, 3);
  s4.units.push(fisher);
  const pulled = s4.units.find((u) => u.side === 'enemy');
  pulled.x = 6; pulled.y = 3; // in the river east of the forest
  const pullHp = pulled.hp;
  pullUnit(s4, fisher, pulled, 1);
  ok('pull-tarik-hazard', pulled.x === 5 && terrainAt(s4, pulled.x, pulled.y) === 'F' || (pulled.x === 5 && pulled.hp < pullHp),
    'at ' + pulled.x + ',' + pulled.y + ' hp ' + pullHp + '->' + pulled.hp);
  const s4b = newBattle(29, demoSave(), 12);
  const fisher2 = makeUnit('player', 'nelayan', 7, 3, 3);
  s4b.units.push(fisher2);
  const pulled2 = s4b.units.find((u) => u.side === 'enemy');
  pulled2.x = 5; pulled2.y = 3; // forest; fisher east across the river drags him in
  const pullHp2 = pulled2.hp;
  pullUnit(s4b, fisher2, pulled2, 1);
  ok('pull-into-river', terrainAt(s4b, pulled2.x, pulled2.y) === 'R' && pulled2.hp <= pullHp2 - 6 && pulled2.slow === 2,
    'at ' + pulled2.x + ',' + pulled2.y + ' hp ' + pullHp2 + '->' + pulled2.hp);
  // 5) CHAIN: forecast names the neighbour; using the skill damages both.
  const s5 = newBattle(1, freshSave(), 21);
  const blade = makeUnit('player', 'pendekar', 4, 4, 5);
  s5.units.push(blade);
  const foes5 = s5.units.filter((u) => u.side === 'enemy');
  foes5[0].x = 5; foes5[0].y = 4; foes5[1].x = 5; foes5[1].y = 3;
  const fcChain = forecastAttack(s5, blade, SKILLS.tebasBerantai, foes5[0]);
  const chainHp = foes5[1].hp;
  let chainHit = false;
  for (let i = 0; i < 12 && !chainHit; i++) {
    foes5[0].hp = foes5[0].maxHp; foes5[0].down = false; foes5[0].x = 5; foes5[0].y = 4;
    foes5[1].hp = chainHp; foes5[1].down = false; foes5[1].x = 5; foes5[1].y = 3;
    blade.done = false;
    useSkill(s5, blade, 'tebasBerantai', foes5[0]);
    if (foes5[1].hp < chainHp) chainHit = true;
  }
  ok('chain-jump', fcChain.chainDmg >= 1 && fcChain.chainText.includes('CHAIN') && chainHit,
    fcChain.chainText + ' neighbourHp ' + chainHp + '->' + foes5[1].hp);
  // 6) Telegraph resolves onto its marked tile.
  const s6 = newBattle(1, freshSave(), 5);
  const enemy = s6.units.find((u) => u.side === 'enemy' && u.range <= 1) || s6.units.find((u) => u.side === 'enemy');
  const hero = s6.units.find((u) => u.side === 'player');
  enemy.x = 5; enemy.y = 4; hero.x = 6; hero.y = 4;
  setTelegraph(s6, enemy);
  const marked = enemy.telegraph && enemy.telegraph.tiles.some((t) => t.x === hero.x && t.y === hero.y);
  ok('telegraph-marks-target', marked, JSON.stringify(enemy.telegraph && enemy.telegraph.tiles));
  // 7) Boss FASE 2: half HP flips phase, +2 ATK, wider telegraph.
  const s7 = newBattle(36, demoSave(), 33);
  const boss = s7.units.find((u) => u.bossId);
  const bossAtk = boss.atk;
  applyDamage(s7, boss, Math.ceil(boss.maxHp / 2) + 1, 'autotest');
  setTelegraph(s7, boss);
  ok('boss-phase2', boss.phase2 === true && boss.atk === bossAtk + 2 && boss.telegraph.tiles.length >= 9,
    'phase2=' + boss.phase2 + ' atk ' + bossAtk + '->' + boss.atk + ' tiles=' + (boss.telegraph && boss.telegraph.tiles.length));
  // 8) Relics: earned by stars, bonuses reach units and forecasts.
  const relicSave = freshSave();
  relicSave.stars = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3 };
  const earned = earnedRelics(relicSave);
  const bonuses = relicBonuses(relicSave);
  const s8 = newBattle(7, relicSave, 44);
  const spear8 = s8.units.find((u) => u.classId === 'prajurit' && u.side === 'player');
  const foe8 = s8.units.find((u) => u.side === 'enemy');
  spear8.x = 4; spear8.y = 3; foe8.x = 5; foe8.y = 3;
  const fcRelic = forecastAttack(s8, spear8, SKILLS.dorongBenteng, foe8);
  ok('relics-earned-and-applied', earned.length === 2 && bonuses.shoveHazard === 1 && bonuses.atk === 1 && spear8.atk >= 6 && fcRelic.hazard >= 7,
    'earned=' + earned.map((r) => r.id).join(',') + ' atk=' + spear8.atk + ' hazard=' + fcRelic.hazard);
  // 9) Every one of the 36 missions starts with both sides alive.
  let allStart = true;
  for (let id = 1; id <= MISSION_COUNT; id++) {
    const s = newBattle(id, freshSave(), id * 31);
    if (!livingUnits(s, 'player').length || !livingUnits(s, 'enemy').length || s.queue.length !== livingUnits(s).length) allStart = false;
    checkBattleEnd(s);
    if (s.result) allStart = false;
  }
  ok('all-36-missions-start', allStart, '');
  // 10) The AI wins a fort, a hold, a boss and a late estuary mission.
  const fortRun = playMission(3, 31337);
  ok('fort-mission-winnable', fortRun.result && fortRun.result.won, 'rounds=' + fortRun.round);
  ok('relic-granted-on-win', fortRun.save.relics.includes('dayungEmas'), 'relics=' + fortRun.save.relics.join(','));
  const holdRun = playMission(5, 2718);
  ok('hold-mission-winnable', holdRun.result && holdRun.result.won, 'rounds=' + holdRun.round);
  const bossRun = playMission(9, 1618);
  ok('boss-mission-winnable', bossRun.result && bossRun.result.won, 'rounds=' + bossRun.round);
  const lateSave = demoSave();
  const lateRun = playMission(29, 90210, lateSave);
  ok('late-mission-winnable', lateRun.result && lateRun.result.won, 'rounds=' + lateRun.round + ' result=' + JSON.stringify(lateRun.result));
  // 11) The final boss falls to a levelled endgame squad with relics,
  // as a real campaign arrives after 35 missions.
  const endSave = freshSave();
  for (let id = 1; id <= 35; id++) endSave.stars[id] = 3;
  endSave.unlocked = 36;
  for (const id of CLASS_IDS) endSave.levels[id] = { level: 6, xp: 0 };
  const final = playMission(36, 777001, endSave);
  ok('final-boss-winnable-levelled', final.result && final.result.won, 'rounds=' + final.round + ' result=' + JSON.stringify(final.result));
  const passed = checks.filter((c) => c.pass).length;
  return { passed, total: checks.length, checks, mission1: state.result, rounds: state.round };
}

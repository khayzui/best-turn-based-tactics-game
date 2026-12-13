// shots.js — deterministic staging for the four screenshots and the headless
// autotest. Every shot is built with the game's own rules (newBattle,
// forecastAttack, setTelegraph, applyDamage): the cover is a real mid-game
// moment on Mission 9, Round 4 — a spearman about to SHOVE a duelist into
// the river while two enemy telegraphs burn on the grid. The autotest plays
// Mission 1 to a win with the real AI and checks forecast/shove/star math.
import {
  newBattle, forecastAttack, setTelegraph, applyDamage, currentUnit,
  enemyTakeTurn, autoPlayerTurn, advanceTurn, livingUnits, shoveUnit,
  forecastAttack as fc2, freshSave, checkBattleEnd, terrainAt, unitAt, makeUnit,
} from './world.js';
import { SKILLS } from './data-skills.js';

export function demoSave() {
  const save = freshSave();
  save.stars = { 1: 3, 2: 3, 3: 2, 4: 3, 5: 2, 6: 3, 7: 2, 8: 3 };
  save.unlocked = 9;
  save.wins = 8;
  save.levels = {
    prajurit: { level: 4, xp: 6 }, pemanah: { level: 3, xp: 2 }, perisai: { level: 3, xp: 9 },
    penyembuh: { level: 3, xp: 4 }, kuda: { level: 2, xp: 7 }, penombak: { level: 3, xp: 1 },
    dukun: { level: 2, xp: 5 },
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

// COVER: Mission 9 mid-battle, Round 4. The spearman is about to shove the
// enemy duelist east into the river; the forecast box shows the math and
// two red telegraphs mark where enemy attacks will land.
export function stageBattleShot() {
  const state = newBattle(9, demoSave(), 777);
  state.units.forEach((u) => { u.placed = false; });
  const spear = place(state, 'prajurit', 'player', 4, 3, 4);
  place(state, 'pemanah', 'player', 2, 2, 0);
  place(state, 'perisai', 'player', 3, 5, 6);
  place(state, 'penyembuh', 'player', 2, 5, 0);
  place(state, 'kuda', 'player', 3, 1, 3);
  place(state, 'penombak', 'player', 3, 3, 0);
  place(state, 'dukun', 'player', 2, 6, 2);
  const duelist = place(state, 'penombak', 'enemy', 5, 3, 5);
  place(state, 'kuda', 'enemy', 7, 1, 0);
  const archer = place(state, 'pemanahApi', 'enemy', 8, 4, 4);
  place(state, 'prajurit', 'enemy', 7, 3, 0);
  place(state, 'pengintai', 'enemy', 9, 2, 0);
  const shaman = place(state, 'dukun', 'enemy', 9, 7, 0);
  state.round = 4;
  state.log = [
    'Pemanah hits Pengintai for 5',
    'Perisai Besi guards (+4 DEF)',
    '— Round 4 —',
    'Dukun Perang TWISTS a telegraph!',
  ];
  putCurrentFirst(state, spear);
  spear.moved = false;
  state.phase = 'action';
  state.pendingSkill = 'dorongBenteng';
  state.forecast = forecastAttack(state, spear, SKILLS.dorongBenteng, duelist);
  if (archer) setTelegraph(state, archer);
  if (shaman) setTelegraph(state, shaman);
  state.message = 'SHOVE the duelist into the river — or twist the telegraphs first!';
  return state;
}

// BOSS: Mission 24, Panglima Batu at 60% HP, his 2x2 telegraph burning,
// the squad (with the River Queen) closing in from three sides.
export function stageBossShot() {
  const save = demoSave();
  save.unlocked = 24;
  save.levels.ratu = { level: 5, xp: 3 };
  save.levels.pendekar = { level: 5, xp: 8 };
  save.levels.kerbau = { level: 4, xp: 2 };
  const state = newBattle(24, save, 4242);
  // The endgame squad fields the River Queen and her champions.
  for (const heroId of ['ratu', 'pendekar', 'kerbau']) {
    if (!state.units.some((u) => u.classId === heroId && u.side === 'player')) {
      state.units.push(makeUnit('player', heroId, 0, 0, 5));
    }
  }
  state.units.forEach((u) => { u.placed = false; });
  // The Queen stands east of the boss: her Titah Sungai shoves him WEST
  // off the cliff at (5,4) — forecast reads 10 dmg +10 cliff → LETHAL.
  const queen = place(state, 'ratu', 'player', 8, 4, 3);
  place(state, 'pendekar', 'player', 7, 3, 0);
  place(state, 'kerbau', 'player', 7, 5, 7);
  place(state, 'perisai', 'player', 8, 5, 8);
  place(state, 'prajurit', 'player', 8, 3, 5);
  place(state, 'pemanah', 'player', 9, 2, 0);
  place(state, 'penyembuh', 'player', 9, 6, 4);
  place(state, 'penombak', 'player', 9, 4, 0);
  const boss = state.units.find((u) => u.bossId);
  if (boss) { boss.x = 6; boss.y = 4; boss.placed = true; applyDamage(state, boss, 26, 'staging'); }
  place(state, 'penjaga', 'enemy', 10, 2, 0);
  place(state, 'pendekar', 'enemy', 10, 6, 4);
  place(state, 'dukun', 'enemy', 10, 3, 0);
  place(state, 'pemanahApi', 'enemy', 10, 5, 0);
  state.round = 6;
  state.log = ['Gelombang Ratu shoves 3 foes!', 'Panglima Batu telegraphs a 2x2 block', '— Round 6 —'];
  putCurrentFirst(state, queen);
  state.phase = 'action';
  state.pendingSkill = 'titahSungai';
  if (boss) state.forecast = forecastAttack(state, queen, SKILLS.titahSungai, boss);
  if (boss) setTelegraph(state, boss);
  state.message = 'The last fort. Twist the Stone General’s telegraph — or shove him off the cliff!';
  return state;
}

// ---- headless autotest -------------------------------------------------
export function runAutotest() {
  const checks = [];
  const ok = (name, cond, detail) => checks.push({ name, pass: !!cond, detail: detail || '' });
  // 1) A full mission played by the real AI must be winnable.
  const save = freshSave();
  const state = newBattle(1, save, 20261213);
  let guard = 0;
  while (!state.result && guard < 600) {
    guard += 1;
    const cur = currentUnit(state);
    if (!cur || cur.down) { advanceTurn(state); continue; }
    if (cur.side === 'enemy') enemyTakeTurn(state, cur); else autoPlayerTurn(state, cur);
    if (!state.result) advanceTurn(state);
  }
  ok('mission1-winnable', state.result && state.result.won, 'result=' + JSON.stringify(state.result) + ' rounds=' + state.round);
  ok('stars-computed', state.result && state.result.stars >= 1 && state.result.stars <= 3, 'stars=' + (state.result && state.result.stars));
  ok('save-written', (save.stars[1] || 0) >= 1 && save.unlocked >= 2, 'stars1=' + save.stars[1] + ' unlocked=' + save.unlocked);
  // 2) Forecast math: hill gives a ranged attacker +15 hit, spelled out.
  const s2 = newBattle(1, freshSave(), 99);
  const archer = s2.units.find((u) => u.classId === 'pemanah' && u.side === 'player');
  const foe = s2.units.find((u) => u.side === 'enemy');
  archer.x = 1; archer.y = 2; // hill on sungai1
  foe.x = 4; foe.y = 2;
  const fc = fc2(s2, archer, SKILLS.panahLurus, foe);
  ok('forecast-hill-math', fc.parts.some((p) => p.includes('+15 hill')) && fc.hit >= 85, fc.text);
  ok('forecast-lethal-flag', typeof fc.lethal === 'boolean' && fc.dmg >= 1, fc.text);
  // 3) Shove into the river deals hazard damage and slows.
  const s3 = newBattle(1, freshSave(), 7);
  const spear = s3.units.find((u) => u.classId === 'prajurit' && u.side === 'player');
  const victim = s3.units.find((u) => u.side === 'enemy');
  spear.x = 3; spear.y = 3; victim.x = 4; victim.y = 3; // river at (4,3) on sungai1? push east lands (5,3) river too
  const hpBefore = victim.hp;
  shoveUnit(s3, spear, victim, 1);
  ok('shove-river-hazard', terrainAt(s3, victim.x, victim.y) === 'R' && victim.hp <= hpBefore - 6 && victim.slow === 2,
    'at ' + victim.x + ',' + victim.y + ' hp ' + hpBefore + '->' + victim.hp + ' slow=' + victim.slow);
  // 4) Telegraph resolves onto its marked tile.
  const s4 = newBattle(1, freshSave(), 5);
  const enemy = s4.units.find((u) => u.side === 'enemy' && u.range <= 1) || s4.units.find((u) => u.side === 'enemy');
  const hero = s4.units.find((u) => u.side === 'player');
  enemy.x = 5; enemy.y = 4; hero.x = 6; hero.y = 4;
  setTelegraph(s4, enemy);
  const marked = enemy.telegraph && enemy.telegraph.tiles.some((t) => t.x === hero.x && t.y === hero.y);
  ok('telegraph-marks-target', marked, JSON.stringify(enemy.telegraph && enemy.telegraph.tiles));
  // 5) Every mission starts with both sides alive and a full turn queue.
  let allStart = true;
  for (let id = 1; id <= 24; id++) {
    const s = newBattle(id, freshSave(), id * 31);
    if (!livingUnits(s, 'player').length || !livingUnits(s, 'enemy').length || s.queue.length !== livingUnits(s).length) allStart = false;
    checkBattleEnd(s);
    if (s.result) allStart = false;
  }
  ok('all-24-missions-start', allStart, '');
  // 6) The AI must also win a fort mission, a hold mission and a boss mission.
  const playMission = (id, seed) => {
    const s = newBattle(id, freshSave(), seed);
    let g = 0;
    while (!s.result && g < 1200) {
      g += 1;
      const cur = currentUnit(s);
      if (!cur || cur.down) { advanceTurn(s); continue; }
      if (cur.side === 'enemy') enemyTakeTurn(s, cur); else autoPlayerTurn(s, cur);
      if (!s.result) advanceTurn(s);
    }
    return s;
  };
  const fortRun = playMission(3, 31337);
  ok('fort-mission-winnable', fortRun.result && fortRun.result.won, 'rounds=' + fortRun.round);
  const holdRun = playMission(5, 2718);
  ok('hold-mission-winnable', holdRun.result && holdRun.result.won, 'rounds=' + holdRun.round);
  const bossRun = playMission(6, 1618);
  ok('boss-mission-winnable', bossRun.result && bossRun.result.won, 'rounds=' + bossRun.round + ' bossDown=' + !bossRun.units.some((u) => u.bossId && !u.down));
  // 7) The final boss falls to a levelled endgame squad (as a real campaign
  // arrives: XP from 23 earlier missions).
  const endSave = freshSave();
  for (const id of ['prajurit', 'pemanah', 'perisai', 'penyembuh', 'kuda', 'penombak', 'dukun', 'pemburu', 'keris', 'pengintai', 'penari', 'penjaga', 'pemanahApi', 'pendekar', 'kerbau', 'ratu']) {
    endSave.levels[id] = { level: 5, xp: 0 };
  }
  const final = newBattle(24, endSave, 777001);
  let g2 = 0;
  while (!final.result && g2 < 4000) {
    g2 += 1;
    const cur = currentUnit(final);
    if (!cur || cur.down) { advanceTurn(final); continue; }
    if (cur.side === 'enemy') enemyTakeTurn(final, cur); else autoPlayerTurn(final, cur);
    if (!final.result) advanceTurn(final);
  }
  ok('final-boss-winnable-levelled', final.result && final.result.won, 'rounds=' + final.round);
  const passed = checks.filter((c) => c.pass).length;
  return { passed, total: checks.length, checks, mission1: state.result, rounds: state.round };
}

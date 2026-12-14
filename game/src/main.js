// main.js — app glue for DORONG SUNGAI: screen flow (menu → campaign →
// battle), the battle turn loop (player input, enemy AI with a beat between
// actions), skill targeting with forecast-then-confirm, screenshot staging
// via ?shot=..., and the ?autotest=1 headless proof run.
import {
  newBattle, loadSave, currentUnit, moveUnit, useSkill, advanceTurn,
  enemyTakeTurn, forecastAttack, inSkillRange, unitAt, livingUnits, terrainAt,
  clearedCount,
} from './world.js';
import { CLASSES } from './data-classes.js';
import { SKILLS } from './data-skills.js';
import { TERRAIN, objectiveText } from './data-missions.js';
import { renderBattle, BOARD_W, BOARD_H } from './render.js';
import { renderCampaign, renderRoster, renderTurnOrder, unitCardHtml, forecastHtml, renderResult, bossBarHtml, CONTENT_STRIP } from './screens.js';
import { attachInput, moveCursor } from './input.js';
import { sfx, toggleMute } from './sound.js';
import { stageBattleShot, stageBossShot, demoSave, runAutotest } from './shots.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
canvas.width = BOARD_W; canvas.height = BOARD_H;

const el = (id) => document.getElementById(id);
const ui = { hover: null, cursor: null, showMove: true };
let save = loadSave();
let state = null;
let screen = 'menu';
let enemyTimer = null;
let inspectUnit = null;

// Collect page errors so the headless autotest can prove "0 console errors".
window.__pageErrors = [];
window.addEventListener('error', (e) => { window.__pageErrors.push(String(e.message || e)); });

function showScreen(name) {
  screen = name;
  el('screen-menu').style.display = name === 'menu' ? 'flex' : 'none';
  el('screen-campaign').style.display = name === 'campaign' ? 'block' : 'none';
  el('screen-roster').style.display = name === 'roster' ? 'block' : 'none';
  el('screen-battle').style.display = name === 'battle' ? 'flex' : 'none';
  if (name === 'campaign') renderCampaign(el('campaign-body'), save, (id) => startMission(id));
  if (name === 'roster') renderRoster(el('roster-body'), save);
}

function startMission(id) {
  clearTimeout(enemyTimer);
  state = newBattle(id, save, (Date.now() % 100000) + id);
  inspectUnit = null;
  showScreen('battle');
  refresh();
  maybeEnemyTurn();
}

function refresh() {
  if (!state) return;
  renderBattle(ctx, state, ui);
  renderTurnOrder(el('turn-order'), state);
  const cur = currentUnit(state);
  el('mission-strip').textContent = CONTENT_STRIP + ' · ' + clearedCount(save) + '/36 cleared · Mission ' + state.mission.id + '/36 · Round ' + state.round + ' · ' + objectiveText(state.mission);
  el('boss-slot').innerHTML = bossBarHtml(state);
  el('unit-slot').innerHTML = unitCardHtml(inspectUnit || cur);
  el('forecast-slot').innerHTML = forecastHtml(state);
  el('message-line').textContent = state.message || '';
  el('log-slot').innerHTML = state.log.slice(0, 7).map((l) => '<div>' + l + '</div>').join('');
  renderActions();
  if (state.result) {
    el('result-overlay').style.display = 'flex';
    renderResult(el('result-overlay'), state,
      () => { el('result-overlay').style.display = 'none'; startMission(state.mission.id + 1); },
      () => { el('result-overlay').style.display = 'none'; startMission(state.mission.id); },
      () => { el('result-overlay').style.display = 'none'; showScreen('campaign'); });
    if (state.result.won) sfx.win(); else sfx.lose();
  }
}

function renderActions() {
  const box = el('actions');
  const cur = currentUnit(state);
  if (!cur || state.result) { box.innerHTML = ''; return; }
  if (cur.side === 'enemy') { box.innerHTML = '<div class="enemy-turn">Enemy turn — ' + cur.name + ' acts…</div>'; return; }
  const cls = CLASSES[cur.classId];
  let html = '<div class="actions-title">' + cls.name + ' — ' + (cur.moved ? 'choose an action' : 'move (blue tiles) or act') + '</div>';
  cls.skills.forEach((skillId, i) => {
    const sk = SKILLS[skillId];
    html += '<button class="skill-btn' + (state.pendingSkill === skillId ? ' armed' : '') + '" data-skill="' + skillId + '">' +
      '<b>' + (i + 1) + '. ' + sk.name + '</b><span>' + sk.note + '</span></button>';
  });
  html += '<button class="skill-btn wait" id="btn-wait"><b>W. Wait</b><span>End this unit’s turn</span></button>';
  box.innerHTML = html;
  box.querySelectorAll('[data-skill]').forEach((b) => b.addEventListener('click', () => armSkill(b.dataset.skill)));
  const wait = box.querySelector('#btn-wait');
  if (wait) wait.addEventListener('click', () => endPlayerTurn());
}

function armSkill(skillId) {
  const cur = currentUnit(state);
  if (!cur || cur.side !== 'player' || state.result) return;
  const skill = SKILLS[skillId];
  sfx.select();
  if (skill.kind === 'guard') { useSkill(state, cur, skillId, null); afterPlayerAction(); return; }
  if (skill.kind === 'heal' && skill.range === 0) { useSkill(state, cur, skillId, cur); sfx.heal(); afterPlayerAction(); return; }
  state.pendingSkill = state.pendingSkill === skillId ? null : skillId;
  state.forecast = null;
  state.phase = 'target';
  refresh();
}

function endPlayerTurn() {
  const cur = currentUnit(state);
  if (!cur || cur.side !== 'player') return;
  cur.done = true;
  afterPlayerAction();
}

function afterPlayerAction() {
  refresh();
  if (state.result) return;
  setTimeout(() => { advanceTurn(state); refresh(); maybeEnemyTurn(); }, 420);
}

function maybeEnemyTurn() {
  if (!state || state.result) return;
  const cur = currentUnit(state);
  if (!cur) return;
  if (cur.side === 'player') { state.message = cur.name + ' to move — blue tiles, then a skill. Watch the red telegraphs!'; refresh(); return; }
  state.message = cur.name + ' is acting…';
  refresh();
  enemyTimer = setTimeout(() => {
    const before = livingUnits(state, 'player').reduce((s, u) => s + u.hp, 0);
    enemyTakeTurn(state, cur);
    const after = livingUnits(state, 'player').reduce((s, u) => s + u.hp, 0);
    if (after < before) sfx.hit(); else sfx.telegraph();
    refresh();
    if (state.result) return;
    setTimeout(() => { advanceTurn(state); refresh(); maybeEnemyTurn(); }, 380);
  }, 650);
}

function onTile(x, y) {
  if (!state || state.result || screen !== 'battle') return;
  const cur = currentUnit(state);
  if (!cur || cur.side !== 'player') return;
  const clicked = unitAt(state, x, y);
  if (clicked) inspectUnit = clicked;
  // Skill targeting: first click forecasts, second click on same target strikes.
  if (state.pendingSkill) {
    const skill = SKILLS[state.pendingSkill];
    const target = clicked;
    const validSide = skill.kind === 'heal' || skill.kind === 'buff' ? target && target.side === 'player' : target && target.side === 'enemy';
    if (target && validSide && inSkillRange(state, cur, skill, target.x, target.y)) {
      if (skill.kind === 'damage' || skill.kind === 'shove' || skill.kind === 'pull' || skill.kind === 'chain' || skill.kind === 'aoe') {
        if (state.forecast && state.forecast.targetId === target.id) {
          const hpBefore = target.hp;
          useSkill(state, cur, state.pendingSkill, target);
          if (target.hp < hpBefore) { sfx.hit(); if (skill.push > 0) sfx.shove(); } else sfx.miss();
          if (target.down) sfx.down();
          afterPlayerAction();
          return;
        }
        state.forecast = forecastAttack(state, cur, skill, target);
        sfx.select();
        refresh();
        return;
      }
      // heal / buff / twist / swap resolve immediately
      const done = useSkill(state, cur, state.pendingSkill, target);
      if (skill.kind === 'heal') sfx.heal();
      if (skill.kind === 'twist' || skill.kind === 'swap') sfx.twist();
      if (done) afterPlayerAction(); else refresh();
      return;
    }
    if (!target) { /* fall through to movement */ }
    else { state.message = 'Out of range for ' + skill.name + ' (range ' + skill.range + ')'; refresh(); return; }
  }
  if (!cur.moved && moveUnit(state, cur, x, y)) {
    sfx.move();
    state.message = cur.name + ' moved — now pick a skill or Wait.';
    refresh();
    if (state.result) refresh();
    return;
  }
  refresh();
}

function onHover(t) {
  ui.hover = t;
  if (!state || screen !== 'battle') return;
  if (t) {
    const u = unitAt(state, t.x, t.y);
    if (u) inspectUnit = u;
    const terr = TERRAIN[terrainAt(state, t.x, t.y)];
    el('terrain-line').textContent = terr.name + (terr.note ? ' — ' + terr.note : '') + (terr.def ? ' · +' + terr.def + ' DEF' : '');
    const cur = currentUnit(state);
    if (state.pendingSkill && cur && cur.side === 'player' && u && u.side === 'enemy') {
      const skill = SKILLS[state.pendingSkill];
      if ((skill.kind === 'damage' || skill.kind === 'shove' || skill.kind === 'pull' || skill.kind === 'chain' || skill.kind === 'aoe') && inSkillRange(state, cur, skill, u.x, u.y)) {
        state.forecast = forecastAttack(state, cur, skill, u);
      }
    }
  }
  refresh();
}

function onCancel() {
  if (!state) return;
  state.pendingSkill = null;
  state.forecast = null;
  state.swapFirst = null;
  state.phase = currentUnit(state) && currentUnit(state).moved ? 'action' : 'move';
  refresh();
}

// Flash decay + redraw loop (cheap; board is one canvas).
function loop() {
  if (state && screen === 'battle') {
    let dirty = false;
    for (const u of state.units) if (u.flash > 0) { u.flash -= 1; dirty = true; }
    if (dirty) renderBattle(ctx, state, ui);
  }
  requestAnimationFrame(loop);
}

attachInput(canvas, {
  onHover,
  onTile,
  onCancel,
  onSkillKey: (i) => {
    const cur = state && currentUnit(state);
    if (cur && cur.side === 'player' && CLASSES[cur.classId].skills[i]) armSkill(CLASSES[cur.classId].skills[i]);
  },
  onWait: () => endPlayerTurn(),
  onMute: () => { el('btn-mute').textContent = toggleMute() ? '🔇 Sound off' : '🔊 Sound on'; },
  onConfirm: () => { if (ui.cursor) onTile(ui.cursor.x, ui.cursor.y); },
  onCursor: (key) => { ui.cursor = moveCursor(ui.cursor, key); ui.hover = ui.cursor; refresh(); },
});

el('btn-play').addEventListener('click', () => showScreen('campaign'));
el('btn-roster').addEventListener('click', () => showScreen('roster'));
el('btn-roster-back').addEventListener('click', () => showScreen('menu'));
el('btn-campaign-back').addEventListener('click', () => showScreen('menu'));
el('btn-battle-quit').addEventListener('click', () => { clearTimeout(enemyTimer); showScreen('campaign'); });
el('btn-mute').addEventListener('click', () => { el('btn-mute').textContent = toggleMute() ? '🔇 Sound off' : '🔊 Sound on'; });

// ---- screenshot staging + autotest entry points -------------------------
const shot = params.get('shot');
if (shot === 'battle') {
  save = demoSave();
  state = stageBattleShot();
  showScreen('battle');
  refresh();
} else if (shot === 'boss') {
  save = demoSave();
  state = stageBossShot();
  showScreen('battle');
  refresh();
} else if (shot === 'campaign') {
  save = demoSave();
  showScreen('campaign');
} else if (shot === 'roster') {
  save = demoSave();
  showScreen('roster');
} else if (params.get('autotest') === '1') {
  const result = runAutotest();
  result.pageErrors = window.__pageErrors;
  window.__autotest = result;
  const pre = document.createElement('pre');
  pre.id = 'autotest-result';
  pre.textContent = JSON.stringify(result);
  document.body.appendChild(pre);
  document.title = 'AUTOTEST ' + result.passed + '/' + result.total + ' errors=' + result.pageErrors.length;
  showScreen('menu');
} else {
  showScreen('menu');
}
loop();

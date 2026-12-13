// screens.js — the non-battle screens and HUD panels of DORONG SUNGAI:
// the campaign map with 24 mission nodes and earned stars, the 16-class
// roster with stats and skills, the turn-order bar, the side panel with
// the damage forecast box (math spelled out), and the mission result card.
import { CLASSES, CLASS_IDS, classStatsAtLevel } from './data-classes.js';
import { SKILLS } from './data-skills.js';
import { MISSIONS, REGIONS, STAR_TOTAL, objectiveText } from './data-missions.js';
import { totalStars, currentUnit, livingUnits } from './world.js';

export const CONTENT_STRIP = '24 missions · 16 classes · 32 skills · 72★ · 9 terrains';

export function starString(n) {
  return '★'.repeat(n) + '☆'.repeat(3 - n);
}

export function renderCampaign(el, save, onPick) {
  const stars = totalStars(save);
  let html = '<div class="screen-head"><h2>Campaign — Hold the River Forts</h2>' +
    '<div class="strip">' + CONTENT_STRIP + ' · Stars ' + stars + '/' + STAR_TOTAL + ' · Missions open: ' + save.unlocked + '/24</div>' +
    '<p class="story">The harvest fleet sails in 24 missions. Hold every river fort of Tirtawangi until it arrives — if a fort falls, the rice never reaches the capital.</p></div>';
  html += '<div class="campaign-map">';
  REGIONS.forEach((region, ri) => {
    html += '<div class="region region-' + ri + '"><h3>' + region + '</h3><div class="nodes">';
    MISSIONS.filter((m) => m.region === ri).forEach((m) => {
      const locked = m.id > save.unlocked;
      const st = save.stars[m.id] || 0;
      html += '<button class="node' + (locked ? ' locked' : '') + (st === 3 ? ' perfect' : '') + '" data-mission="' + m.id + '"' + (locked ? ' disabled' : '') + '>' +
        '<span class="node-num">' + m.id + '</span>' +
        '<span class="node-name">' + m.name + '</span>' +
        '<span class="node-stars">' + (locked ? '🔒' : starString(st)) + '</span>' +
        '<span class="node-obj">' + objectiveText(m) + '</span></button>';
    });
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
  el.querySelectorAll('.node:not(.locked)').forEach((b) => {
    b.addEventListener('click', () => onPick(Number(b.dataset.mission)));
  });
}

export function renderRoster(el, save) {
  let html = '<div class="screen-head"><h2>Roster — 16 Classes, 32 Skills</h2>' +
    '<div class="strip">' + CONTENT_STRIP + ' · Squad levels persist between missions · Downed units are wounded and miss the next mission</div></div>';
  html += '<div class="roster-grid">';
  for (const id of CLASS_IDS) {
    const c = CLASSES[id];
    const lv = (save.levels[id] && save.levels[id].level) || 1;
    const st = classStatsAtLevel(id, lv);
    const wounded = save.wounded.includes(id);
    html += '<div class="roster-card' + (wounded ? ' wounded' : '') + '">' +
      '<div class="roster-top"><span class="dot" style="background:' + c.color + '"></span><b>' + c.name + '</b><span class="lv">Lv ' + lv + '</span></div>' +
      '<div class="roster-stats">HP ' + st.hp + ' · ATK ' + st.atk + ' · DEF ' + st.def + ' · MOV ' + st.move + ' · RNG ' + st.range + ' · SPD ' + st.speed + '</div>' +
      '<div class="roster-skills">' + c.skills.map((s) => '<span class="skill-chip">' + SKILLS[s].name + '</span>').join(' ') + '</div>' +
      '<div class="roster-blurb">' + c.blurb + (wounded ? ' <b class="hurt">WOUNDED — rests next mission</b>' : '') + '</div></div>';
  }
  html += '</div>';
  html += '<div class="roster-foot"><span class="strip">3 stars per mission: ★ win · ★ no unit down · ★ fast win (par rounds) = 72★</span>' +
    '<span class="roster-note">Every class has 2 skills — shoves, twists, swaps, heals, guards. Levels and XP persist across all 24 missions.</span></div>';
  el.innerHTML = html;
}

// Two-letter class codes keep all 20+ turn-order chips on one line.
export function classCode(unit) {
  if (unit.bossId) return '★BOSS';
  const words = CLASSES[unit.classId].name.split(' ');
  return words.map((w) => w[0]).join('').toUpperCase();
}

export function renderTurnOrder(el, state) {
  const cur = currentUnit(state);
  let html = '<span class="to-label">TURN ORDER →</span>';
  for (const id of state.queue) {
    const u = state.units.find((x) => x.id === id);
    if (!u) continue;
    const cls = CLASSES[u.classId];
    const clsName = u.bossId ? u.name : cls.name;
    html += '<span class="to-chip ' + u.side + (u.down ? ' down' : '') + (cur && cur.id === u.id ? ' active' : '') + '" title="' + clsName + '">' +
      '<span class="dot" style="background:' + cls.color + '"></span>' + classCode(u) + ' ' + Math.max(0, u.hp) + '♥</span>';
  }
  el.innerHTML = html;
}

export function unitCardHtml(unit) {
  if (!unit) return '<div class="unit-card">—</div>';
  const c = CLASSES[unit.classId];
  return '<div class="unit-card"><div class="unit-name"><span class="dot" style="background:' + c.color + '"></span>' +
    (unit.bossId ? unit.name : c.name) + ' <span class="lv">Lv ' + unit.level + '</span>' +
    (unit.side === 'enemy' ? ' <span class="foe">ENEMY</span>' : '') + '</div>' +
    '<div class="unit-stats">HP ' + unit.hp + '/' + unit.maxHp + ' · ATK ' + unit.atk + ' · DEF ' + unit.def + ' · MOV ' + unit.move + ' · RNG ' + unit.range + ' · SPD ' + unit.speed + '</div>' +
    (unit.lastMiss ? '<div class="miss-note">' + unit.lastMiss + '</div>' : '') + '</div>';
}

export function forecastHtml(state) {
  const fc = state.forecast;
  if (!fc) return '<div class="forecast empty">Pick a skill, then hover a target — the forecast spells out the math before you commit.</div>';
  const target = state.units.find((u) => u.id === fc.targetId);
  const attacker = state.units.find((u) => u.id === fc.attackerId);
  return '<div class="forecast"><div class="fc-title">FORECAST — ' + fc.skillId + '</div>' +
    '<div class="fc-line">' + attacker.name + ' → ' + target.name + ' (' + target.hp + ' HP)</div>' +
    '<div class="fc-math">' + fc.text + '</div>' +
    (fc.pushNote ? '<div class="fc-push">' + fc.pushNote + '</div>' : '') +
    '<div class="fc-hint">Click the target again to strike · Esc to cancel</div></div>';
}

export function renderResult(el, state, onNext, onRetry, onCampaign) {
  const r = state.result;
  const m = state.mission;
  el.innerHTML = '<div class="result-card"><h2>' + (r.won ? 'VICTORY — ' + m.name : 'DEFEAT — ' + m.name) + '</h2>' +
    (r.won
      ? '<div class="result-stars">' + starString(r.stars) + '</div><div class="result-medals">' + r.medals.map((x) => '<span class="medal">🏅 ' + x + '</span>').join(' ') + '</div>' +
        '<p>Won in ' + r.rounds + ' rounds (par ' + m.par + '). Stars total: ' + totalStars(state.save) + '/' + STAR_TOTAL + '. Survivors keep their XP; downed units rest one mission.</p>'
      : '<p>The fort falls and the harvest fleet turns back. Shove enemies into the river, twist their telegraphs, and try again.</p>') +
    '<div class="result-buttons">' +
    (r.won && m.id < 24 ? '<button id="btn-next">Next mission →</button>' : '') +
    '<button id="btn-retry">Replay mission</button><button id="btn-campaign">Campaign map</button></div></div>';
  const next = el.querySelector('#btn-next');
  if (next) next.addEventListener('click', onNext);
  el.querySelector('#btn-retry').addEventListener('click', onRetry);
  el.querySelector('#btn-campaign').addEventListener('click', onCampaign);
}

export function bossBarHtml(state) {
  const boss = livingUnits(state, 'enemy').find((u) => u.bossId);
  if (!boss) return '';
  const pct = Math.max(0, Math.round(100 * boss.hp / boss.maxHp));
  return '<div class="boss-bar"><span>' + boss.name.toUpperCase() + ' — ' + boss.hp + '/' + boss.maxHp + ' HP</span>' +
    '<div class="boss-track"><div class="boss-fill" style="width:' + pct + '%"></div></div>' +
    '<span class="boss-note">Wide telegraph: ' + (boss.telegraph ? boss.telegraph.tiles.length + ' tiles marked ⚠' : 'aiming…') + '</span></div>';
}

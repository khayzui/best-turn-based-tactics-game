// screens.js — the non-battle screens and HUD panels of DORONG SUNGAI v2:
// the campaign map with 36 mission nodes across 4 biomes, earned stars and
// relics, the 20-class roster with stats, skills and the relic shelf, the
// turn-order bar, the side panel with the v2 forecast box (damage math,
// MISS-risk reasons, shove chain, counter preview, LETHAL), the two-phase
// boss bar, and the mission result card.
import { CLASSES, CLASS_IDS, classStatsAtLevel } from './data-classes.js';
import { SKILLS } from './data-skills.js';
import { MISSIONS, REGIONS, MISSION_COUNT, STAR_TOTAL, objectiveText } from './data-missions.js';
import { RELICS, RELIC_COUNT, earnedRelics } from './data-relics.js';
import { totalStars, clearedCount, currentUnit, livingUnits } from './world.js';

export const CONTENT_STRIP = '36 missions · 20 classes · 48 skills · 12 relics · 108★';

export function starString(n) {
  return '★'.repeat(n) + '☆'.repeat(3 - n);
}

// Medal honours derived honestly from the save: every cleared mission earned
// the Victory medal; a perfect 3-star mission earned all three medals
// (Victory, No unit down, Fast win) on its result card.
export function medalSummary(save) {
  const values = Object.values(save.stars || {});
  const victories = values.filter((v) => v >= 1).length;
  const perfect = values.filter((v) => v === 3).length;
  return { victories, perfect, stars: totalStars(save) };
}

export function renderCampaign(el, save, onPick) {
  const stars = totalStars(save);
  const cleared = clearedCount(save);
  const relics = earnedRelics(save);
  let html = '<div class="screen-head"><h2>Campaign — Hold the River Forts</h2>' +
    '<div class="strip">' + CONTENT_STRIP + ' · ' + cleared + '/' + MISSION_COUNT + ' cleared · Stars ' + stars + '/' + STAR_TOTAL + ' · Relics ' + relics.length + '/' + RELIC_COUNT + '</div>' +
    '<p class="story">The harvest fleet sails in 36 missions. Hold every river fort of Tirtawangi until it arrives — if a fort falls, the rice never reaches the capital. Every 3rd mission earns a named relic: ' +
    (relics.length ? relics.map((r) => r.icon + ' ' + r.name).join(' · ') : 'none yet — clear Mission 3 for the Dayung Emas') + '.</p></div>';
  // Mode tiles: endless/daily skirmishes reuse unlocked missions through the
  // same mission-start path as the nodes below — no separate rules.
  html += '<div class="mode-row">' +
    '<button class="mode-tile endless" data-mode="endless"><b>🌊 ENDLESS SUNGAI</b><span>Endless skirmish — a random unlocked mission, fresh seed every run</span></button>' +
    '<button class="mode-tile daily" data-mode="daily"><b>☀ DAILY ARUS</b><span>Today\'s river challenge — one seeded mission for the whole day</span></button></div>';
  html += '<div class="campaign-map">';
  REGIONS.forEach((region, ri) => {
    html += '<div class="region region-' + ri + '"><h3>' + region + '</h3><div class="nodes">';
    MISSIONS.filter((m) => m.region === ri).forEach((m) => {
      const locked = m.id > save.unlocked;
      const st = save.stars[m.id] || 0;
      const relic = RELICS.find((r) => r.mission === m.id);
      html += '<button class="node' + (locked ? ' locked' : '') + (st === 3 ? ' perfect' : '') + '" data-mission="' + m.id + '"' + (locked ? ' disabled' : '') + '>' +
        '<span class="node-num">' + m.id + '</span>' +
        '<span class="node-name">' + m.name + '</span>' +
        '<span class="node-stars">' + (locked ? '🔒' : starString(st)) + '</span>' +
        '<span class="node-obj">' + objectiveText(m) + (relic ? ' · ' + relic.icon + ' ' + relic.name : '') + '</span></button>';
    });
    html += '</div></div>';
  });
  html += '</div>';
  el.innerHTML = html;
  el.querySelectorAll('.node:not(.locked)').forEach((b) => {
    b.addEventListener('click', () => onPick(Number(b.dataset.mission)));
  });
  el.querySelectorAll('[data-mode]').forEach((b) => {
    b.addEventListener('click', () => {
      const unlocked = Math.max(1, Math.min(MISSION_COUNT, save.unlocked || 1));
      if (b.dataset.mode === 'daily') {
        const day = new Date().toISOString().slice(0, 10);
        let h = 0;
        for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) % 9973;
        onPick((h % unlocked) + 1);
      } else {
        onPick(1 + Math.floor(Math.random() * unlocked));
      }
    });
  });
}

export function renderRoster(el, save) {
  const relics = earnedRelics(save);
  const earnedIds = new Set(relics.map((r) => r.id));
  let html = '<div class="screen-head"><h2>Roster — 20 Classes, 48 Skills, 12 Relics</h2>' +
    '<div class="strip">' + CONTENT_STRIP + ' · ' + clearedCount(save) + '/' + MISSION_COUNT + ' cleared · Relics ' + relics.length + '/' + RELIC_COUNT + ' earned · Levels persist · Wounded rest one mission</div></div>';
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
  // Medals strip: the result-card honours, visible beside the armory.
  const medals = medalSummary(save);
  html += '<div class="medal-strip"><span class="medal-title">MEDALS</span>' +
    '<span class="medal-badge earned">🏅 Victory ×' + medals.victories + '</span>' +
    '<span class="medal-badge' + (medals.perfect ? ' earned' : '') + '">🛡 No unit down</span>' +
    '<span class="medal-badge' + (medals.perfect ? ' earned' : '') + '">⚡ Fast win</span>' +
    '<span class="medal-badge perfect">★★★ Perfect missions ×' + medals.perfect + '</span>' +
    '<span class="medal-note">Medals are awarded on every result card — a 3★ win earns all three · Stars ' + medals.stars + '/' + STAR_TOTAL + '</span></div>';
  // The armory shelf: all 12 pusaka, earned ones lit with their bonus.
  html += '<div class="relic-shelf"><div class="relic-title">ARMORY — RELICS earned every 3 missions (' + relics.length + '/' + RELIC_COUNT + ')</div><div class="relic-row">';
  for (const r of RELICS) {
    const got = earnedIds.has(r.id);
    html += '<span class="relic-chip' + (got ? ' earned' : ' locked') + '" title="' + r.note + '">' + r.icon + ' ' + r.name + (got ? '' : ' · M' + r.mission) + '</span>';
  }
  html += '</div><div class="relic-note">' + (relics.length
    ? 'Active: ' + relics.map((r) => r.name + ' (' + r.note + ')').join(' · ')
    : 'Clear Mission 3 to earn the Dayung Emas: shove hazards +1 dmg.') + '</div></div>';
  html += '<div class="roster-foot"><span class="strip">3 stars per mission: ★ win · ★ no unit down · ★ fast win (par rounds) = 108★</span>' +
    '<span class="roster-note">48 skills: shoves, TARIK pulls, CHAIN hits, twists, swaps, heals, guards. Levels, XP and relics persist across all 36 missions.</span></div>';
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
  if (!fc) return '<div class="forecast empty">Pick a skill, then hover a target — the forecast spells out damage math, MISS risk, shove chain and the counter before you commit.</div>';
  const target = state.units.find((u) => u.id === fc.targetId);
  const attacker = state.units.find((u) => u.id === fc.attackerId);
  return '<div class="forecast"><div class="fc-title">FORECAST — ' + fc.skillId + (fc.lethal ? ' <span class="fc-lethal">LETHAL</span>' : '') + '</div>' +
    '<div class="fc-head"><span class="fc-big' + (fc.lethal ? ' kill' : '') + '">DMG ' + fc.total + '</span>' +
    '<span class="fc-chip hit">HIT ' + fc.hit + '%</span>' +
    '<span class="fc-chip miss">MISS ' + fc.missChance + '%</span>' +
    (fc.hazard > 0 ? '<span class="fc-chip hz">+' + fc.hazard + ' hazard</span>' : '') +
    (fc.lethal ? '<span class="fc-chip kill">☠ KILL</span>' : '') + '</div>' +
    '<div class="fc-line">' + attacker.name + ' → ' + target.name + ' (' + target.hp + '/' + target.maxHp + ' HP)</div>' +
    '<div class="fc-math">' + fc.dmgText + '</div>' +
    '<div class="fc-hit">hit ' + fc.hit + '% = ' + fc.parts.join(' ') + '</div>' +
    '<div class="fc-miss">' + fc.missText + '</div>' +
    (fc.hazardText ? '<div class="fc-push">' + fc.hazardText + '</div>' : '') +
    (fc.chainText ? '<div class="fc-chain">' + fc.chainText + '</div>' : '') +
    (fc.counterText ? '<div class="fc-counter">' + fc.counterText + '</div>' : '') +
    '<div class="fc-hint">Click the target again to strike · Esc to cancel</div></div>';
}

export function renderResult(el, state, onNext, onRetry, onCampaign) {
  const r = state.result;
  const m = state.mission;
  el.innerHTML = '<div class="result-card"><h2>' + (r.won ? 'VICTORY — ' + m.name : 'DEFEAT — ' + m.name) + '</h2>' +
    (r.won
      ? '<div class="result-stars">' + starString(r.stars) + '</div><div class="result-medals">' + r.medals.map((x) => '<span class="medal">🏅 ' + x + '</span>').join(' ') + '</div>' +
        (r.relic ? '<p class="result-relic">RELIC EARNED: ' + r.relic + ' — its bonus now rides with your squad.</p>' : '') +
        '<p>Won in ' + r.rounds + ' rounds (par ' + m.par + '). Stars total: ' + totalStars(state.save) + '/' + STAR_TOTAL + ' · ' + clearedCount(state.save) + '/' + MISSION_COUNT + ' cleared. Survivors keep their XP; downed units rest one mission.</p>'
      : '<p>The fort falls and the harvest fleet turns back. Shove enemies into the river, twist their telegraphs, and try again.</p>') +
    '<div class="result-buttons">' +
    (r.won && m.id < MISSION_COUNT ? '<button id="btn-next">Next mission →</button>' : '') +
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
  const phase = boss.phase2 ? 'FASE 2 — +2 ATK, wider telegraph!' : 'Fase 1 — FASE 2 at half HP';
  return '<div class="boss-bar"><span>' + boss.name.toUpperCase() + ' — ' + boss.hp + '/' + boss.maxHp + ' HP · ' + phase + '</span>' +
    '<div class="boss-track"><div class="boss-fill" style="width:' + pct + '%"></div></div>' +
    '<span class="boss-note">Wide telegraph: ' + (boss.telegraph ? boss.telegraph.tiles.length + ' tiles marked ⚠ for ' + boss.telegraph.dmg + ' dmg' : 'aiming…') + ' · Twist it, swap him, or shove him into a hazard</span></div>';
}

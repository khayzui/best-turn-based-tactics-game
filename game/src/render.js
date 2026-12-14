// render.js — draws the battle board on canvas: terrain with readable icons,
// move/range overlays that never hide the board, red telegraph tiles with
// their damage printed on them, the DORONG shove arrow and TARIK pull arrow
// into hazards, and large unit silhouettes that differ per class (spear,
// bow, horse, shield, staff, keris, buffalo horns, fishing net, rain cloud,
// crocodile, estuary bar, the River Queen's crown...) with HP bars, levels
// and a FASE 2 marker on enraged bosses.
import { MAP_W, MAP_H, TERRAIN } from './data-missions.js';
import { CLASSES } from './data-classes.js';
import { terrainAt, unitAt, currentUnit, reachableTiles, livingUnits, shoveDirection } from './world.js';
import { SKILLS } from './data-skills.js';

export const TILE_W = 80;
export const TILE_H = 72;
export const BOARD_W = MAP_W * TILE_W; // 880
export const BOARD_H = MAP_H * TILE_H; // 576

function tileXY(x, y) { return [x * TILE_W, y * TILE_H]; }

export function drawTerrainTile(ctx, ch, x, y) {
  const [px, py] = tileXY(x, y);
  const t = TERRAIN[ch];
  ctx.fillStyle = t.color;
  ctx.fillRect(px, py, TILE_W, TILE_H);
  ctx.strokeStyle = t.edge;
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE_W - 1, TILE_H - 1);
  ctx.save();
  ctx.translate(px, py);
  if (ch === 'F') { // forest: two pine triangles
    ctx.fillStyle = '#123524';
    for (const [ox, oy, s] of [[14, 30, 16], [46, 20, 20], [30, 44, 13]]) {
      ctx.beginPath(); ctx.moveTo(ox, oy - s); ctx.lineTo(ox - s * 0.6, oy + s * 0.5); ctx.lineTo(ox + s * 0.6, oy + s * 0.5); ctx.closePath(); ctx.fill();
    }
  } else if (ch === 'R') { // river: wave lines
    ctx.strokeStyle = '#bde0fe'; ctx.lineWidth = 3;
    for (const oy of [18, 36, 54]) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) { const wx = 6 + i * 17, wy = oy + (i % 2 ? -4 : 4); i ? ctx.lineTo(wx, wy) : ctx.moveTo(wx, wy); }
      ctx.stroke();
    }
  } else if (ch === 'H') { // hill: peak
    ctx.fillStyle = '#8a6d3b';
    ctx.beginPath(); ctx.moveTo(14, 56); ctx.lineTo(40, 16); ctx.lineTo(66, 56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8dcc3';
    ctx.beginPath(); ctx.moveTo(33, 27); ctx.lineTo(40, 16); ctx.lineTo(47, 27); ctx.lineTo(40, 32); ctx.closePath(); ctx.fill();
  } else if (ch === 'W') { // sawah: paddy rows
    ctx.strokeStyle = '#5da87e'; ctx.lineWidth = 2;
    for (const oy of [14, 28, 42, 56]) { ctx.beginPath(); ctx.moveTo(6, oy); ctx.lineTo(74, oy); ctx.stroke(); }
    ctx.fillStyle = '#2d6a4f';
    for (const ox of [16, 36, 56]) { ctx.fillRect(ox, 8, 3, 10); ctx.fillRect(ox + 6, 22, 3, 10); }
  } else if (ch === 'X') { // fire: flames
    ctx.fillStyle = '#ffba08';
    for (const [ox, oy, s] of [[22, 50, 22], [44, 54, 28], [62, 48, 18]]) {
      ctx.beginPath(); ctx.moveTo(ox - s * 0.4, oy); ctx.quadraticCurveTo(ox, oy - s, ox + s * 0.4, oy); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#dc2f02';
    ctx.beginPath(); ctx.moveTo(36, 58); ctx.quadraticCurveTo(46, 34, 54, 58); ctx.closePath(); ctx.fill();
  } else if (ch === 'C') { // cliff: cracked strata
    ctx.strokeStyle = '#4e342e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(8, 20); ctx.lineTo(38, 34); ctx.lineTo(30, 52); ctx.moveTo(38, 34); ctx.lineTo(70, 44); ctx.stroke();
    ctx.fillStyle = '#3e2723';
    ctx.font = 'bold 11px sans-serif'; ctx.fillText('CLIFF -10', 12, 66);
  } else if (ch === 'B') { // fort: battlements + flag
    ctx.fillStyle = '#6c757d';
    ctx.fillRect(10, 30, 60, 30);
    for (let i = 0; i < 4; i++) ctx.fillRect(10 + i * 16, 20, 9, 12);
    ctx.fillStyle = '#ffd60a'; ctx.fillRect(38, 6, 3, 16);
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(41, 6); ctx.lineTo(56, 10); ctx.lineTo(41, 15); ctx.closePath(); ctx.fill();
  } else if (ch === '#') { // rock
    ctx.fillStyle = '#343a40';
    ctx.beginPath(); ctx.moveTo(12, 58); ctx.lineTo(24, 24); ctx.lineTo(48, 14); ctx.lineTo(68, 34); ctx.lineTo(66, 58); ctx.closePath(); ctx.fill();
  } else { // plain: grass tufts
    ctx.strokeStyle = '#5c8a4d'; ctx.lineWidth = 2;
    for (const [ox, oy] of [[16, 22], [52, 44], [30, 58]]) {
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox - 3, oy - 8); ctx.moveTo(ox + 4, oy); ctx.lineTo(ox + 6, oy - 9); ctx.stroke();
    }
  }
  ctx.restore();
}

// One big, readable silhouette per class shape. Drawn inside a 64x60 box.
export function drawUnitSilhouette(ctx, shape, color, big) {
  const s = big ? 1.55 : 1.28;
  ctx.save();
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 2;
  const body = () => { // torso + head, the base every silhouette shares
    ctx.beginPath(); ctx.ellipse(0, 8, 13, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath(); ctx.arc(0, -14, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color;
  };
  const line = (x1, y1, x2, y2, w, col) => { ctx.strokeStyle = col || '#3a2c1a'; ctx.lineWidth = w || 3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2; };
  switch (shape) {
    case 'spear': body(); line(10, 14, 26, -22, 3); ctx.fillStyle = '#e9ecef'; ctx.beginPath(); ctx.moveTo(26, -28); ctx.lineTo(21, -16); ctx.lineTo(31, -16); ctx.closePath(); ctx.fill(); break;
    case 'pike': body(); line(8, 16, 30, -30, 3); ctx.fillStyle = '#e9ecef'; ctx.beginPath(); ctx.moveTo(30, -36); ctx.lineTo(25, -24); ctx.lineTo(35, -24); ctx.closePath(); ctx.fill(); break;
    case 'bow': case 'hunter': body(); ctx.strokeStyle = '#6f4e37'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(16, -2, 16, -1.2, 1.2); ctx.stroke(); line(24, -16, 24, 12, 1, '#ddd'); line(24, -2, 34, -2, 2, '#e9ecef'); break;
    case 'firebow': body(); ctx.strokeStyle = '#6f4e37'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(16, -2, 16, -1.2, 1.2); ctx.stroke(); ctx.fillStyle = '#ff8500'; ctx.beginPath(); ctx.moveTo(30, -8); ctx.quadraticCurveTo(38, 2, 30, 8); ctx.quadraticCurveTo(24, 0, 30, -8); ctx.fill(); break;
    case 'horse': ctx.beginPath(); ctx.ellipse(0, 14, 20, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(18, 2, 7, 5, -0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); body(); line(-14, 20, -16, 28, 3); line(14, 20, 16, 28, 3); break;
    case 'buffalo': ctx.beginPath(); ctx.ellipse(0, 14, 20, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#e9ecef'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(16, 6, 9, 2.6, 5.6); ctx.stroke(); ctx.beginPath(); ctx.arc(24, 6, 9, 3.6, 0.6, true); ctx.stroke(); body(); break;
    case 'shield': ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-16, -16); ctx.lineTo(16, -16); ctx.lineTo(16, 8); ctx.quadraticCurveTo(0, 26, -16, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e9ecef'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill(); break;
    case 'staff': body(); line(14, 18, 14, -24, 3); ctx.fillStyle = '#c77dff'; ctx.beginPath(); ctx.arc(14, -28, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); break;
    case 'healer': body(); ctx.fillStyle = '#ffffff'; ctx.fillRect(-14, -6, 28, 26); ctx.fillStyle = '#e63946'; ctx.fillRect(-3, -2, 6, 18); ctx.fillRect(-9, 4, 18, 6); break;
    case 'keris': body(); ctx.strokeStyle = '#e9ecef'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(12, 4); ctx.quadraticCurveTo(22, -4, 18, -12); ctx.quadraticCurveTo(26, -18, 24, -26); ctx.stroke(); break;
    case 'gate': body(); line(12, 10, 24, -14, 3); ctx.fillStyle = '#868e96'; ctx.fillRect(16, -24, 16, 12); ctx.strokeRect(16, -24, 16, 12); break;
    case 'dancer': body(); ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.moveTo(8, 6); ctx.lineTo(30, -14); ctx.lineTo(32, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
    case 'scout': body(); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, -16, 10, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#adb5bd'; ctx.beginPath(); ctx.arc(20, -6, 4, 0, Math.PI * 2); ctx.fill(); break;
    case 'blade': body(); line(12, 8, 28, -18, 4, '#e9ecef'); line(10, 2, 16, 10, 3, '#ffd60a'); break;
    case 'queen': body(); ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.moveTo(-10, -22); ctx.lineTo(-6, -32); ctx.lineTo(0, -24); ctx.lineTo(6, -32); ctx.lineTo(10, -22); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#64dfdf'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-18, 22); ctx.quadraticCurveTo(0, 12, 18, 22); ctx.stroke(); break;
    case 'net': body(); ctx.strokeStyle = '#e9ecef'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(16, 2, 13, 0, Math.PI * 2); ctx.stroke(); for (const o of [-7, 0, 7]) { line(16 + o, -10, 16 + o, 14, 1, '#e9ecef'); line(4, 2 + o, 28, 2 + o, 1, '#e9ecef'); } line(6, 12, 16, 2, 2, '#6f4e37'); break;
    case 'rain': body(); ctx.fillStyle = '#e9ecef'; ctx.beginPath(); ctx.arc(8, -26, 9, Math.PI * 0.5, Math.PI * 1.5); ctx.arc(18, -30, 10, Math.PI, Math.PI * 2); ctx.arc(26, -26, 8, Math.PI * 1.5, Math.PI * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 2; for (const o of [10, 18, 26]) { ctx.beginPath(); ctx.moveTo(o, -18); ctx.lineTo(o - 3, -8); ctx.stroke(); } line(-12, 16, -18, -16, 3); break;
    case 'croc': ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(0, 14, 21, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(14, 10); ctx.lineTo(30, 14); ctx.lineTo(14, 18); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffffff'; for (const o of [20, 25]) { ctx.beginPath(); ctx.moveTo(o, 13); ctx.lineTo(o + 2, 17); ctx.lineTo(o + 4, 13); ctx.closePath(); ctx.fill(); } ctx.fillStyle = color; for (const o of [-12, -4, 4]) { ctx.beginPath(); ctx.moveTo(o, 6); ctx.lineTo(o + 4, 0); ctx.lineTo(o + 8, 6); ctx.closePath(); ctx.fill(); } body(); line(-16, 14, -26, 20, 3); break;
    case 'estuary': body(); ctx.fillStyle = '#6c757d'; ctx.fillRect(10, -20, 6, 36); ctx.fillRect(22, -20, 6, 36); ctx.fillRect(8, -22, 22, 6); ctx.strokeRect(8, -22, 22, 6); ctx.strokeStyle = '#48cae4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-18, 24); ctx.quadraticCurveTo(-6, 16, 6, 24); ctx.quadraticCurveTo(14, 29, 24, 23); ctx.stroke(); break;
    default: body();
  }
  ctx.restore();
}

export function drawUnit(ctx, state, unit, ui) {
  const [px, py] = tileXY(unit.x, unit.y);
  const cx = px + TILE_W / 2, cy = py + TILE_H / 2;
  const cls = CLASSES[unit.classId];
  const isCurrent = currentUnit(state) && currentUnit(state).id === unit.id;
  // base disc: gold for the river kingdom, red for the enemy
  ctx.beginPath();
  ctx.ellipse(cx, cy + 24, 26, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = unit.side === 'player' ? 'rgba(255,214,10,0.85)' : 'rgba(230,57,70,0.85)';
  ctx.fill();
  if (isCurrent) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke(); }
  ctx.save();
  ctx.translate(cx, cy + 2);
  drawUnitSilhouette(ctx, cls.shape, cls.color, !!unit.bossId);
  ctx.restore();
  if (unit.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.6, unit.flash / 12) + ')'; ctx.fillRect(px + 8, py + 4, TILE_W - 16, TILE_H - 10); }
  // HP bar + level badge
  const w = 56, hx = cx - w / 2, hy = py + 4;
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(hx - 1, hy - 1, w + 2, 9);
  ctx.fillStyle = unit.hp / unit.maxHp > 0.35 ? '#51cf66' : '#ff6b6b';
  ctx.fillRect(hx, hy, w * Math.max(0, unit.hp / unit.maxHp), 7);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(unit.hp + '/' + unit.maxHp, cx, hy + 8);
  ctx.fillStyle = unit.side === 'player' ? '#ffd60a' : '#ff8787';
  ctx.beginPath(); ctx.arc(px + 11, py + TILE_H - 10, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1b1b1b'; ctx.font = 'bold 10px sans-serif';
  ctx.fillText('' + unit.level, px + 11, py + TILE_H - 6);
  if (unit.bossId) {
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(px - 6, py - 16, TILE_W + 12, 14);
    ctx.fillStyle = '#ffd60a'; ctx.font = 'bold 11px sans-serif';
    ctx.fillText(unit.name.toUpperCase() + (unit.phase2 ? ' · FASE 2' : ''), cx, py - 5);
    if (unit.phase2) { // enrage ring: the phase change is visible at a glance
      ctx.strokeStyle = '#ff922b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy + 24, 30, 10, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (unit.guardDef > 0) { ctx.fillStyle = '#a5d8ff'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('GUARD +' + unit.guardDef, cx, py + TILE_H - 4); }
  if (unit.burn > 0) { ctx.fillStyle = '#ff922b'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('BURN', cx + 22, py + TILE_H - 4); }
  ctx.textAlign = 'left';
}

export function drawTelegraphs(ctx, state, onTop) {
  for (const e of livingUnits(state, 'enemy')) {
    if (!e.telegraph) continue;
    for (const t of e.telegraph.tiles) {
      const [px, py] = tileXY(t.x, t.y);
      if (!onTop) {
        ctx.fillStyle = 'rgba(230,57,70,0.42)';
        ctx.fillRect(px + 2, py + 2, TILE_W - 4, TILE_H - 4);
        ctx.strokeStyle = 'rgba(230,57,70,0.75)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(px + 4, py + TILE_H - 4); ctx.lineTo(px + TILE_W - 4, py + 4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(px + 4, py + 4); ctx.lineTo(px + TILE_W - 4, py + TILE_H - 4); ctx.stroke();
      } else {
        // Drawn again above units so the warning is never hidden.
        ctx.strokeStyle = '#e63946'; ctx.lineWidth = 3;
        ctx.setLineDash([7, 4]); ctx.strokeRect(px + 3, py + 3, TILE_W - 6, TILE_H - 6); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(120,0,10,0.85)';
        ctx.fillRect(px + TILE_W / 2 - 24, py + TILE_H - 22, 48, 18);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('⚠ ' + e.telegraph.dmg, px + TILE_W / 2, py + TILE_H - 8);
        ctx.textAlign = 'left';
      }
    }
  }
}

export function drawShoveArrow(ctx, state, attacker, target, push) {
  const dir = shoveDirection(attacker, target);
  const [px, py] = tileXY(target.x, target.y);
  const cx = px + TILE_W / 2, cy = py + TILE_H / 2;
  const ex = cx + dir.x * TILE_W * push, ey = cy + dir.y * TILE_H * push;
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.moveTo(ex + dir.x * 14, ey + dir.y * 14);
  ctx.lineTo(ex - dir.y * 10, ey - dir.x * 10);
  ctx.lineTo(ex + dir.y * 10, ey + dir.x * 10);
  ctx.closePath(); ctx.fill();
  ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#1b1b1b';
  ctx.fillText('DORONG!', (cx + ex) / 2, (cy + ey) / 2 - 10);
  ctx.textAlign = 'left';
}

// TARIK arrow: from the target back toward the attacker, in river blue.
export function drawPullArrow(ctx, state, attacker, target, pull) {
  const dir = shoveDirection(target, attacker);
  const [px, py] = tileXY(target.x, target.y);
  const cx = px + TILE_W / 2, cy = py + TILE_H / 2;
  const ex = cx + dir.x * TILE_W * pull, ey = cy + dir.y * TILE_H * pull;
  ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.fillStyle = '#4cc9f0';
  ctx.beginPath();
  ctx.moveTo(ex + dir.x * 14, ey + dir.y * 14);
  ctx.lineTo(ex - dir.y * 10, ey - dir.x * 10);
  ctx.lineTo(ex + dir.y * 10, ey + dir.x * 10);
  ctx.closePath(); ctx.fill();
  ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#06231f';
  ctx.fillText('TARIK!', (cx + ex) / 2, (cy + ey) / 2 - 10);
  ctx.textAlign = 'left';
}

export function renderBattle(ctx, state, ui) {
  ctx.clearRect(0, 0, BOARD_W, BOARD_H);
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) drawTerrainTile(ctx, terrainAt(state, x, y), x, y);
  drawTelegraphs(ctx, state);
  const cur = currentUnit(state);
  // Move overlay for the active player unit (translucent: board stays visible)
  if (cur && cur.side === 'player' && !cur.moved && !state.result && ui.showMove) {
    for (const t of reachableTiles(state, cur)) {
      const [px, py] = tileXY(t.x, t.y);
      ctx.fillStyle = 'rgba(76,201,240,0.30)';
      ctx.fillRect(px + 2, py + 2, TILE_W - 4, TILE_H - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(px + TILE_W / 2, py + TILE_H / 2, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Attackable targets ring when a skill is armed
  if (state.pendingSkill && cur) {
    const skill = SKILLS[state.pendingSkill];
    for (const u of livingUnits(state)) {
      const foe = skill.kind === 'heal' || skill.kind === 'buff' ? u.side === 'player' : u.side === 'enemy';
      if (!foe) continue;
      const d = Math.abs(cur.x - u.x) + Math.abs(cur.y - u.y);
      if (d >= (skill.minRange || 1) && d <= skill.range + (terrainAt(state, cur.x, cur.y) === 'H' && skill.range >= 2 ? 1 : 0)) {
        const [px, py] = tileXY(u.x, u.y);
        ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 3;
        ctx.strokeRect(px + 3, py + 3, TILE_W - 6, TILE_H - 6);
      }
    }
  }
  if (ui.hover) {
    const [px, py] = tileXY(ui.hover.x, ui.hover.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2;
    ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
  }
  for (const u of livingUnits(state)) drawUnit(ctx, state, u, ui);
  drawTelegraphs(ctx, state, true);
  if (state.forecast && cur) {
    const target = state.units.find((u) => u.id === state.forecast.targetId);
    const skill = Object.values(SKILLS).find((s) => s.name === state.forecast.skillId);
    if (target && skill && skill.push > 0) drawShoveArrow(ctx, state, cur, target, skill.push);
    if (target && skill && skill.pull > 0) drawPullArrow(ctx, state, cur, target, skill.pull);
    if (target && skill && skill.kind === 'chain' && state.forecast.chainTargetId) {
      const jump = state.units.find((u) => u.id === state.forecast.chainTargetId);
      if (jump) { // lightning link to the chain neighbour
        const [tx, ty] = tileXY(target.x, target.y);
        const [jx, jy] = tileXY(jump.x, jump.y);
        ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(tx + TILE_W / 2, ty + TILE_H / 2);
        ctx.lineTo((tx + jx) / 2 + TILE_W / 2, (ty + jy) / 2 + TILE_H / 2 - 12);
        ctx.lineTo(jx + TILE_W / 2, jy + TILE_H / 2); ctx.stroke();
        ctx.fillStyle = '#1b1b1b'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('CHAIN ×0.5', (tx + jx) / 2 + TILE_W / 2, (ty + jy) / 2 + TILE_H / 2 - 18);
        ctx.textAlign = 'left';
      }
    }
  }
  // Round banner strip along the board foot: mission, round, ARUS chain,
  // relics carried and enemies left — progression printed in-frame.
  ctx.fillStyle = 'rgba(10,20,16,0.82)';
  ctx.fillRect(0, BOARD_H - 26, BOARD_W, 26);
  ctx.fillStyle = '#ffe66d'; ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Mission ' + state.mission.id + '/36 · Round ' + state.round + ' · ' + state.mission.name +
    ' · ARUS chain ×' + (state.chain || 0) + ' · Relics ' + (state.relicCount || 0) + '/12 · Enemies left: ' + livingUnits(state, 'enemy').length, 12, BOARD_H - 8);
}

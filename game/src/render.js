// render.js — draws the battle board on canvas as raised 2.5D blocks:
// every tile is extruded (south + east faces, taller for high terrain) so
// the board reads with real depth at screenshot size, while grid coords,
// telegraphs and labels stay exactly readable. Terrain with readable
// icons, move/range overlays that never hide the board, red telegraph
// tiles with their damage printed on them, the DORONG shove arrow and
// TARIK pull arrow into hazards, a forecast card pinned to the target
// (damage total, hit/miss, counter, LETHAL), and large unit silhouettes
// that differ per class (spear, bow, horse, shield, staff, keris,
// buffalo horns, fishing net, rain cloud, crocodile, estuary bar, the
// River Queen's crown...) with HP bars, levels and a FASE 2 marker on
// enraged bosses. The static terrain layer is cached offscreen; only
// overlays, units and arrows redraw per frame.
import { MAP_W, MAP_H, TERRAIN } from './data-missions.js';
import { CLASSES } from './data-classes.js';
import { terrainAt, unitAt, currentUnit, reachableTiles, livingUnits, shoveDirection } from './world.js';
import { SKILLS } from './data-skills.js';

export const TILE_W = 80;
export const TILE_H = 72;
export const BOARD_W = MAP_W * TILE_W; // 880
export const BOARD_H = MAP_H * TILE_H; // 576

function tileXY(x, y) { return [x * TILE_W, y * TILE_H]; }

// v4 pseudo-3D extrusion: each tile's top face lifts by its terrain
// height; the south face fills the gap to the tile's base line and a
// slim east face catches the light. High terrain (hills, cliffs, forts,
// rocks) stands taller; the river sits sunken below the banks. Row 0
// caps its lift so top faces and HP bars never clip off the canvas.
const LIFT = { '.': 8, F: 10, W: 7, R: 4, X: 7, H: 16, C: 20, B: 18, '#': 16 };
const EAST = 6; // east-face width in px
function tileLift(ch, y) {
  const l = LIFT[ch] !== undefined ? LIFT[ch] : 5;
  return y === 0 ? Math.min(l, 6) : l;
}
function tileTopY(x, y, state) { return y * TILE_H - tileLift(terrainAt(state, x, y), y); }
function tileCenter(state, x, y) {
  return [x * TILE_W + TILE_W / 2, y * TILE_H + TILE_H / 2 - tileLift(terrainAt(state, x, y), y)];
}

// Deterministic texture variation: the board looks hand-painted, but every
// screenshot of the same state renders identically.
function hash2(x, y, salt = 0) {
  const n = Math.sin((x + 1) * 127.1 + (y + 1) * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function roundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y); ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr); ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr); ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function softEllipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

function drawTileBlock(ctx, ch, x, y) {
  const [px, py] = tileXY(x, y);
  const t = TERRAIN[ch];
  const lift = tileLift(ch, y);
  const ty = py - lift; // top-face top edge
  // South face: the extruded front of the block, darkest at the foot.
  // High terrain gets faint strata so cliffs/hills read as rock, not paint.
  const south = ctx.createLinearGradient(px, ty + TILE_H, px, py + TILE_H);
  south.addColorStop(0, shade(t.color, -50));
  south.addColorStop(1, shade(t.color, -86));
  ctx.fillStyle = south;
  ctx.fillRect(px, ty + TILE_H, TILE_W, lift);
  if (lift >= 11) {
    ctx.strokeStyle = 'rgba(255,240,210,0.16)'; ctx.lineWidth = 1;
    for (let i = 1; i <= 2; i++) {
      const ly = ty + TILE_H + Math.round(lift * i / 3);
      ctx.beginPath(); ctx.moveTo(px + 2, ly); ctx.lineTo(px + TILE_W - 2, ly); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.moveTo(px + 2, ty + TILE_H + Math.round(lift / 2)); ctx.lineTo(px + TILE_W - 2, ty + TILE_H + Math.round(lift / 2)); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.40)';
  ctx.fillRect(px, py + TILE_H - 1.5, TILE_W, 1.5);
  // East face: a slim parallelogram catching mid light; the next tile's
  // top paints over most of it, leaving a bevel where heights differ.
  const east = ctx.createLinearGradient(px + TILE_W, ty, px + TILE_W + EAST, ty + TILE_H);
  east.addColorStop(0, shade(t.color, -16));
  east.addColorStop(1, shade(t.color, -44));
  ctx.fillStyle = east;
  ctx.beginPath();
  ctx.moveTo(px + TILE_W, ty);
  ctx.lineTo(px + TILE_W + EAST, ty + 3);
  ctx.lineTo(px + TILE_W + EAST, ty + TILE_H + 3);
  ctx.lineTo(px + TILE_W, ty + TILE_H);
  ctx.closePath(); ctx.fill();
  // Top face: the v3 gradient + mottle, lifted.
  const g = ctx.createLinearGradient(px, ty, px + TILE_W, ty + TILE_H);
  g.addColorStop(0, shade(t.color, ch === 'R' ? 26 : 18));
  g.addColorStop(0.52, t.color);
  g.addColorStop(1, shade(t.color, -20));
  ctx.fillStyle = g;
  ctx.fillRect(px, ty, TILE_W, TILE_H);
  // Mottled ground texture (kept faint so units and telegraphs stay readable).
  for (let i = 0; i < 5; i++) {
    const ox = 8 + hash2(x, y, i * 3 + 1) * 64;
    const oy = 8 + hash2(x, y, i * 3 + 2) * 56;
    const r = 7 + hash2(x, y, i * 3 + 3) * 13;
    softEllipse(ctx, px + ox, ty + oy, r, r * 0.42, i % 2 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.065)');
  }
  // Inner shade where the top face meets its front edge: sells the step.
  const step = ctx.createLinearGradient(px, ty + TILE_H - 7, px, ty + TILE_H);
  step.addColorStop(0, 'rgba(0,0,0,0)');
  step.addColorStop(1, 'rgba(0,0,0,0.20)');
  ctx.fillStyle = step;
  ctx.fillRect(px, ty + TILE_H - 7, TILE_W, 7);
  // Sun catches the top edge of every block; raised ground glints more.
  ctx.fillStyle = lift >= 11 ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.13)';
  ctx.fillRect(px, ty, TILE_W, lift >= 11 ? 3 : 2);
}

export function drawTerrainTile(ctx, ch, x, y) {
  const [px, py] = tileXY(x, y);
  const t = TERRAIN[ch];
  const ty = py - tileLift(ch, y);
  drawTileBlock(ctx, ch, x, y);
  ctx.save();
  ctx.translate(px, ty);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (ch === 'F') { // forest: layered canopies with trunks, shade and sunlit tops
    softEllipse(ctx, 40, 58, 31, 8, 'rgba(0,0,0,0.20)');
    const canopy = (cx, cy, r) => {
      ctx.fillStyle = '#3a2c1a'; ctx.fillRect(cx - 2, cy + r * 0.35, 4, r * 0.75);
      softEllipse(ctx, cx + 3, cy + 4, r, r * 0.82, '#0d2b1d');
      softEllipse(ctx, cx, cy, r, r * 0.82, '#17452e');
      softEllipse(ctx, cx - r * 0.25, cy - r * 0.25, r * 0.62, r * 0.48, '#23724a');
      softEllipse(ctx, cx - r * 0.38, cy - r * 0.42, r * 0.28, r * 0.18, 'rgba(183,228,199,0.55)');
    };
    canopy(20, 30, 17); canopy(52, 22, 21); canopy(38, 46, 15); canopy(66, 48, 12);
    ctx.fillStyle = 'rgba(255,230,109,0.65)';
    for (const [ox, oy] of [[16, 18], [48, 12], [62, 38]]) { ctx.beginPath(); ctx.arc(ox, oy, 2, 0, Math.PI * 2); ctx.fill(); }
  } else if (ch === 'R') { // river: gradient channel, layered waves, foam and sparkle
    const channel = ctx.createLinearGradient(0, 0, TILE_W, 0);
    channel.addColorStop(0, 'rgba(255,255,255,0.16)');
    channel.addColorStop(0.22, 'rgba(0,40,110,0.10)');
    channel.addColorStop(0.5, 'rgba(0,25,90,0.20)');
    channel.addColorStop(0.78, 'rgba(0,40,110,0.10)');
    channel.addColorStop(1, 'rgba(255,255,255,0.16)');
    ctx.fillStyle = channel; ctx.fillRect(0, 0, TILE_W, TILE_H);
    for (let row = 0; row < 4; row++) {
      const oy = 13 + row * 16;
      const off = (hash2(x, y, row + 20) - 0.5) * 8;
      ctx.strokeStyle = row % 2 ? 'rgba(189,224,254,0.88)' : 'rgba(224,242,254,0.96)';
      ctx.lineWidth = row % 2 ? 2.4 : 3.2;
      ctx.beginPath();
      ctx.moveTo(-4, oy + off);
      ctx.bezierCurveTo(16, oy - 7 + off, 30, oy + 7 + off, 48, oy + off);
      ctx.bezierCurveTo(62, oy - 5 + off, 74, oy + 3 + off, 86, oy - 2 + off);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(30,100,220,0.35)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(2, oy + 5 + off); ctx.bezierCurveTo(24, oy - 1 + off, 42, oy + 9 + off, 76, oy + 3 + off); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 7; i++) {
      const ox = 8 + hash2(x, y, 40 + i) * 64, oy = 8 + hash2(x, y, 50 + i) * 56;
      ctx.beginPath(); ctx.ellipse(ox, oy, 3.5, 1.4, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (ch === 'H') { // hill: raised terraces, faceted peak and stones
    softEllipse(ctx, 42, 61, 31, 7, 'rgba(0,0,0,0.24)');
    ctx.fillStyle = '#7a5a2e';
    ctx.beginPath(); ctx.moveTo(6, 62); ctx.lineTo(16, 48); ctx.lineTo(66, 48); ctx.lineTo(76, 62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a87f42';
    ctx.beginPath(); ctx.moveTo(12, 52); ctx.lineTo(40, 13); ctx.lineTo(54, 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a6d3b';
    ctx.beginPath(); ctx.moveTo(40, 13); ctx.lineTo(70, 52); ctx.lineTo(54, 52); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,200,0.45)'; ctx.lineWidth = 2;
    for (const [rx, ry] of [[24, 47], [31, 37], [36, 27]]) { ctx.beginPath(); ctx.ellipse(40, ry + 8, rx, 6, 0, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke(); }
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath(); ctx.moveTo(32, 27); ctx.lineTo(40, 13); ctx.lineTo(48, 27); ctx.lineTo(40, 33); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.moveTo(40, 13); ctx.lineTo(48, 27); ctx.lineTo(40, 33); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6d5636';
    for (const [ox, oy, r] of [[18, 58, 4], [62, 57, 5], [28, 51, 3]]) { ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.fill(); }
  } else if (ch === 'W') { // sawah: reflective paddy terraces and golden rice
    const sheen = ctx.createLinearGradient(0, 0, TILE_W, TILE_H);
    sheen.addColorStop(0, 'rgba(255,255,255,0.20)'); sheen.addColorStop(0.45, 'rgba(255,255,255,0.02)'); sheen.addColorStop(1, 'rgba(255,255,255,0.13)');
    ctx.fillStyle = sheen; ctx.fillRect(0, 0, TILE_W, TILE_H);
    ctx.strokeStyle = 'rgba(45,106,79,0.72)'; ctx.lineWidth = 2;
    for (const oy of [13, 27, 41, 55]) { ctx.beginPath(); ctx.moveTo(3, oy); ctx.bezierCurveTo(24, oy - 3, 52, oy + 3, 77, oy - 1); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.38)'; ctx.lineWidth = 1.2;
    for (const oy of [18, 34, 49]) { ctx.beginPath(); ctx.moveTo(8, oy); ctx.lineTo(34, oy - 2); ctx.moveTo(48, oy + 1); ctx.lineTo(72, oy - 1); ctx.stroke(); }
    for (const [ox, oy] of [[14, 18], [32, 12], [54, 20], [22, 34], [44, 30], [64, 38], [16, 52], [38, 48], [60, 56]]) {
      ctx.strokeStyle = '#2d6a4f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ox, oy + 7); ctx.lineTo(ox - 2, oy - 4); ctx.moveTo(ox + 3, oy + 7); ctx.lineTo(ox + 5, oy - 5); ctx.stroke();
      ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(ox - 2, oy - 5, 2, 0, Math.PI * 2); ctx.arc(ox + 5, oy - 6, 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (ch === 'X') { // fire: scorched ground, layered flames and embers
    softEllipse(ctx, 40, 60, 32, 8, 'rgba(40,0,0,0.35)');
    ctx.strokeStyle = 'rgba(255,186,8,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(8, 58); ctx.lineTo(28, 48); ctx.lineTo(44, 56); ctx.lineTo(66, 46); ctx.stroke();
    const flame = (cx, base, s) => {
      ctx.fillStyle = '#dc2f02'; ctx.beginPath(); ctx.moveTo(cx - s * 0.42, base); ctx.quadraticCurveTo(cx - s * 0.1, base - s * 0.55, cx, base - s); ctx.quadraticCurveTo(cx + s * 0.35, base - s * 0.45, cx + s * 0.42, base); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff8500'; ctx.beginPath(); ctx.moveTo(cx - s * 0.28, base); ctx.quadraticCurveTo(cx, base - s * 0.62, cx + s * 0.24, base); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.moveTo(cx - s * 0.13, base); ctx.quadraticCurveTo(cx + 1, base - s * 0.34, cx + s * 0.12, base); ctx.closePath(); ctx.fill();
    };
    flame(22, 58, 30); flame(44, 62, 40); flame(64, 56, 25);
    ctx.fillStyle = '#ffd60a';
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(10 + hash2(x, y, 70 + i) * 60, 12 + hash2(x, y, 80 + i) * 34, 1.6, 0, Math.PI * 2); ctx.fill(); }
  } else if (ch === 'C') { // cliff: raised plateau, strata face and a readable warning plate
    softEllipse(ctx, 41, 64, 32, 6, 'rgba(0,0,0,0.30)');
    ctx.fillStyle = '#a1887f';
    ctx.beginPath(); ctx.moveTo(7, 18); ctx.lineTo(30, 8); ctx.lineTo(72, 14); ctx.lineTo(76, 42); ctx.lineTo(52, 52); ctx.lineTo(12, 46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath(); ctx.moveTo(12, 46); ctx.lineTo(52, 52); ctx.lineTo(76, 42); ctx.lineTo(74, 64); ctx.lineTo(10, 64); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,235,205,0.35)'; ctx.lineWidth = 2;
    for (const oy of [50, 56, 61]) { ctx.beginPath(); ctx.moveTo(12, oy); ctx.lineTo(74, oy - 4); ctx.stroke(); }
    ctx.strokeStyle = '#3e2723'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(18, 22); ctx.lineTo(38, 34); ctx.lineTo(31, 48); ctx.moveTo(38, 34); ctx.lineTo(64, 28); ctx.stroke();
    ctx.fillStyle = 'rgba(30,15,8,0.82)'; roundedRect(ctx, 18, 54, 46, 15, 4); ctx.fill();
    ctx.fillStyle = '#ffe66d'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('CLIFF -10', 41, 65); ctx.textAlign = 'left';
  } else if (ch === 'B') { // fort: shaded stone platform, blockwork, battlements and banner
    softEllipse(ctx, 40, 63, 33, 7, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = '#5f6b73'; ctx.fillRect(8, 34, 64, 28);
    const wall = ctx.createLinearGradient(8, 20, 72, 62); wall.addColorStop(0, '#c3ccd3'); wall.addColorStop(0.55, '#8d99a3'); wall.addColorStop(1, '#5f6b73');
    ctx.fillStyle = wall; ctx.fillRect(10, 28, 60, 32);
    ctx.strokeStyle = 'rgba(45,55,62,0.45)'; ctx.lineWidth = 1.2;
    for (const oy of [38, 48, 57]) { ctx.beginPath(); ctx.moveTo(10, oy); ctx.lineTo(70, oy); ctx.stroke(); }
    for (const ox of [24, 39, 54]) { ctx.beginPath(); ctx.moveTo(ox, 28); ctx.lineTo(ox, 60); ctx.stroke(); }
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#aeb9c2'; ctx.fillRect(10 + i * 16, 18, 10, 13);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(10 + i * 16, 18, 10, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(17 + i * 16, 18, 3, 13);
    }
    ctx.fillStyle = '#343a40'; ctx.beginPath(); ctx.arc(40, 52, 8, Math.PI, 0); ctx.lineTo(48, 60); ctx.lineTo(32, 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd60a'; ctx.fillRect(38, 4, 3, 17);
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(41, 4); ctx.lineTo(58, 9); ctx.lineTo(41, 15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(15, 35, 2.5, 0, Math.PI * 2); ctx.arc(65, 35, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (ch === '#') { // rock: faceted boulders with light and shadow planes
    softEllipse(ctx, 41, 62, 30, 7, 'rgba(0,0,0,0.30)');
    ctx.fillStyle = '#343a40';
    ctx.beginPath(); ctx.moveTo(10, 60); ctx.lineTo(20, 28); ctx.lineTo(42, 13); ctx.lineTo(68, 32); ctx.lineTo(70, 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6c757d';
    ctx.beginPath(); ctx.moveTo(20, 28); ctx.lineTo(42, 13); ctx.lineTo(50, 34); ctx.lineTo(31, 48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#495057';
    ctx.beginPath(); ctx.moveTo(42, 13); ctx.lineTo(68, 32); ctx.lineTo(70, 60); ctx.lineTo(50, 34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(24, 30); ctx.lineTo(40, 19); ctx.lineTo(48, 32); ctx.stroke();
    ctx.strokeStyle = '#212529'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(38, 38); ctx.lineTo(46, 48); ctx.lineTo(42, 58); ctx.stroke();
    ctx.fillStyle = '#868e96';
    for (const [ox, oy, r] of [[16, 61, 4], [64, 61, 5], [56, 55, 3]]) { ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.fill(); }
  } else { // plain: mottled grass, tufts, pebbles and tiny flowers
    for (let i = 0; i < 6; i++) {
      const ox = 10 + hash2(x, y, 90 + i) * 58, oy = 12 + hash2(x, y, 100 + i) * 48;
      ctx.strokeStyle = i % 2 ? '#4e7d3a' : '#6da34f'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox, oy); ctx.lineTo(ox - 4, oy - 9);
      ctx.moveTo(ox + 3, oy); ctx.lineTo(ox + 3, oy - 11);
      ctx.moveTo(ox + 6, oy); ctx.lineTo(ox + 10, oy - 8);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(90,80,60,0.35)';
    for (const [ox, oy, r] of [[18, 58, 3], [58, 20, 2.5], [66, 52, 3.5]]) { ctx.beginPath(); ctx.ellipse(ox, oy, r, r * 0.55, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ffe66d';
    for (const [ox, oy] of [[26, 24], [52, 44]]) { ctx.beginPath(); ctx.arc(ox, oy, 2, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
  // Fine bevel on the top face: light catches the top/left, shade settles
  // at the front edge where the face steps down.
  ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(px + 0.5, ty + TILE_H - 1); ctx.lineTo(px + 0.5, ty + 0.5); ctx.lineTo(px + TILE_W - 1, ty + 0.5); ctx.stroke();
  ctx.strokeStyle = t.edge; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, ty + 0.5, TILE_W - 1, TILE_H - 1);
}

// One big, readable silhouette per class shape. Drawn inside a 64x60 box.
// v3 adds shaded clothing, headbands/sashes and larger class gear so the
// weapon or tool of each class survives at screenshot size.
// v4 scales figures up again so class gear reads at thumbnail size.
export function drawUnitSilhouette(ctx, shape, color, big) {
  const s = big ? 1.76 : 1.5;
  ctx.save();
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 2;
  const body = () => { // shaded torso + head, the base every silhouette shares
    const g = ctx.createRadialGradient(-5, -2, 3, 0, 9, 23);
    g.addColorStop(0, shade(color, 38));
    g.addColorStop(0.55, color);
    g.addColorStop(1, shade(color, -40));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 8, 13, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    softEllipse(ctx, 7, 11, 6.5, 12, 'rgba(0,0,0,0.16)');
    softEllipse(ctx, -6, 2, 5, 8, 'rgba(255,255,255,0.18)');
    ctx.fillStyle = shade(color, -24);
    ctx.beginPath(); ctx.ellipse(-12, -1, 5, 4, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, -1, 5, 4, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,10,0.88)'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 15); ctx.stroke();
    ctx.fillStyle = '#3a2c1a'; ctx.fillRect(-12, 16, 24, 4);
    ctx.fillStyle = '#ffd60a'; ctx.fillRect(-2, 16, 4, 4);
    const skin = ctx.createRadialGradient(-3, -18, 2, 0, -14, 10);
    skin.addColorStop(0, '#ffd8a8'); skin.addColorStop(1, '#e0a458');
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, -14, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = shade(color, -18); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -15, 8, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath(); ctx.arc(-3, -13, 1.1, 0, Math.PI * 2); ctx.arc(3, -13, 1.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2;
  };
  const line = (x1, y1, x2, y2, w, col) => { ctx.strokeStyle = col || '#3a2c1a'; ctx.lineWidth = w || 3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2; };
  const steelTip = (x, y, len) => {
    ctx.fillStyle = '#f1f3f5'; ctx.beginPath(); ctx.moveTo(x, y - len); ctx.lineTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.moveTo(x, y - len); ctx.lineTo(x + 2, y - 2); ctx.lineTo(x, y - 2); ctx.closePath(); ctx.fill();
  };
  const quiver = () => {
    ctx.save(); ctx.translate(-15, 4); ctx.rotate(-0.28);
    ctx.fillStyle = '#6f4e37'; roundedRect(ctx, -4, -8, 8, 18, 3); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e9ecef'; ctx.lineWidth = 1.6;
    for (const o of [-2, 1, 4]) { ctx.beginPath(); ctx.moveTo(o, -8); ctx.lineTo(o - 1, -15); ctx.stroke(); }
    ctx.restore();
  };
  const sparkle = (x, y, r, col) => {
    ctx.strokeStyle = col; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
  };
  switch (shape) {
    case 'spear':
      body(); line(10, 15, 27, -23, 3.4); line(13, 9, 26, -19, 1.2, '#a98467'); steelTip(27, -18, 11);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(24, -14); ctx.lineTo(33, -10); ctx.lineTo(24, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
    case 'pike':
      body(); line(7, 17, 31, -31, 3.4); line(11, 9, 29, -25, 1.2, '#a98467'); steelTip(31, -26, 12);
      ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.moveTo(27, -20); ctx.lineTo(37, -16); ctx.lineTo(27, -11); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
    case 'bow': case 'hunter':
      quiver(); body();
      ctx.strokeStyle = '#6f4e37'; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.arc(16, -2, 17, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = '#a98467'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(16, -2, 15, -1.1, 1.1); ctx.stroke();
      line(25, -17, 25, 13, 1.2, '#f8f9fa'); line(17, -2, 36, -2, 2.4, '#e9ecef'); steelTip(38, -1, 5);
      if (shape === 'hunter') { ctx.fillStyle = '#2d6a4f'; ctx.beginPath(); ctx.arc(0, -19, 9, Math.PI, 0); ctx.fill(); ctx.stroke(); } break;
    case 'firebow':
      quiver(); body(); ctx.strokeStyle = '#6f4e37'; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.arc(16, -2, 17, -1.25, 1.25); ctx.stroke();
      line(25, -17, 25, 13, 1.2, '#f8f9fa'); line(17, -2, 34, -2, 2.4, '#e9ecef');
      softEllipse(ctx, 34, -2, 8, 10, 'rgba(255,133,0,0.28)');
      ctx.fillStyle = '#ff8500'; ctx.beginPath(); ctx.moveTo(30, -10); ctx.quadraticCurveTo(40, 0, 30, 9); ctx.quadraticCurveTo(24, 0, 30, -10); ctx.fill();
      ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.moveTo(31, -5); ctx.quadraticCurveTo(36, 0, 31, 5); ctx.quadraticCurveTo(28, 0, 31, -5); ctx.fill(); break;
    case 'horse':
      ctx.strokeStyle = '#3a2c1a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-18, 8); ctx.quadraticCurveTo(-27, 14, -24, 25); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 14, 21, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      softEllipse(ctx, -6, 10, 12, 5, 'rgba(255,255,255,0.16)');
      ctx.beginPath(); ctx.ellipse(19, 2, 8, 5.5, -0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3a2c1a'; ctx.beginPath(); ctx.moveTo(12, -2); ctx.quadraticCurveTo(18, -9, 24, -3); ctx.lineTo(18, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e63946'; roundedRect(ctx, -10, 5, 20, 10, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd60a'; ctx.fillRect(-10, 12, 20, 2);
      body(); line(-14, 20, -17, 29, 3.4); line(14, 20, 17, 29, 3.4); line(-17, 29, -12, 29, 3, '#2b2118'); line(12, 29, 18, 29, 3, '#2b2118'); break;
    case 'buffalo':
      ctx.beginPath(); ctx.ellipse(0, 14, 21, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      softEllipse(ctx, -6, 10, 12, 5, 'rgba(255,255,255,0.15)');
      ctx.fillStyle = shade(color, -18); ctx.beginPath(); ctx.ellipse(19, 8, 8, 6, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#f8f9fa'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(13, 4, 10, 2.5, 5.7); ctx.stroke(); ctx.beginPath(); ctx.arc(26, 4, 10, 3.7, 0.5, true); ctx.stroke();
      ctx.fillStyle = '#2b2118'; ctx.beginPath(); ctx.arc(22, 8, 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#40916c'; roundedRect(ctx, -11, 4, 20, 9, 3); ctx.fill(); ctx.stroke();
      body(); line(-13, 21, -15, 29, 3.4); line(13, 21, 15, 29, 3.4); break;
    case 'shield':
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(-4, -25); ctx.quadraticCurveTo(4, -34, 12, -25); ctx.lineTo(5, -20); ctx.lineTo(-2, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
      body();
      ctx.fillStyle = shade(color, 12); ctx.beginPath(); ctx.moveTo(-17, -17); ctx.lineTo(17, -17); ctx.lineTo(17, 8); ctx.quadraticCurveTo(0, 27, -17, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#e9ecef'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, -12); ctx.lineTo(12, -12); ctx.lineTo(12, 7); ctx.quadraticCurveTo(0, 20, -12, 7); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff3bf'; ctx.beginPath(); ctx.arc(-2, -2, 2, 0, Math.PI * 2); ctx.fill(); break;
    case 'staff':
      body(); line(14, 19, 14, -24, 3.4); line(16, 12, 16, -18, 1.1, '#a98467');
      softEllipse(ctx, 14, -29, 11, 11, 'rgba(199,125,255,0.30)');
      ctx.fillStyle = '#c77dff'; ctx.beginPath(); ctx.arc(14, -29, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f3d5ff'; ctx.beginPath(); ctx.arc(12, -31, 2, 0, Math.PI * 2); ctx.fill();
      sparkle(24, -34, 4, '#e0aaff'); sparkle(5, -36, 3, '#e0aaff'); break;
    case 'healer':
      body();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -18, 9, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillRect(-15, -6, 30, 27); ctx.strokeRect(-15, -6, 30, 27);
      ctx.fillStyle = '#e63946'; ctx.fillRect(-3, -2, 6, 18); ctx.fillRect(-9, 4, 18, 6);
      ctx.fillStyle = '#74c69d'; roundedRect(ctx, 11, 8, 10, 13, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(15, 11, 2, 7); ctx.fillRect(13, 13, 6, 2); break;
    case 'keris':
      body();
      ctx.strokeStyle = '#f8f9fa'; ctx.lineWidth = 4.2; ctx.beginPath(); ctx.moveTo(12, 6); ctx.quadraticCurveTo(23, -3, 18, -12); ctx.quadraticCurveTo(27, -18, 25, -28); ctx.stroke();
      ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(12, 6); ctx.quadraticCurveTo(20, -3, 17, -11); ctx.stroke();
      ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(11, 8, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); break;
    case 'gate':
      body();
      ctx.fillStyle = '#adb5bd'; ctx.beginPath(); ctx.arc(0, -17, 10, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillRect(-10, -18, 20, 3);
      line(12, 12, 25, -15, 3.6);
      ctx.fillStyle = '#868e96'; roundedRect(ctx, 15, -27, 19, 14, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ced4da'; ctx.fillRect(17, -25, 15, 3); ctx.fillStyle = '#495057'; ctx.fillRect(23, -27, 3, 14); break;
    case 'dancer':
      body();
      ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.moveTo(7, 7); ctx.lineTo(31, -16); ctx.lineTo(34, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#b54708'; ctx.lineWidth = 1.6;
      for (const t of [0.25, 0.5, 0.75]) { ctx.beginPath(); ctx.moveTo(8, 6); ctx.lineTo(31 - (1 - t) * 4, -16 + t * 25); ctx.stroke(); }
      ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(8, -22, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(8, -22, 1.6, 0, Math.PI * 2); ctx.fill(); break;
    case 'scout':
      body();
      ctx.fillStyle = shade(color, -12); ctx.beginPath(); ctx.arc(0, -17, 10, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillRect(-12, -18, 24, 3);
      ctx.fillStyle = '#6f4e37'; roundedRect(ctx, -19, 6, 10, 13, 3); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#3a2c1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(12, 6); ctx.quadraticCurveTo(24, -8, 30, -2); ctx.stroke();
      ctx.fillStyle = '#adb5bd'; ctx.beginPath(); ctx.arc(30, -2, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); break;
    case 'blade':
      body();
      ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-7, -18); ctx.quadraticCurveTo(-16, -12, -18, -4); ctx.moveTo(7, -18); ctx.quadraticCurveTo(15, -13, 17, -6); ctx.stroke();
      ctx.strokeStyle = '#f8f9fa'; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.moveTo(12, 9); ctx.quadraticCurveTo(24, -5, 30, -20); ctx.stroke();
      ctx.strokeStyle = '#ced4da'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(14, 7); ctx.quadraticCurveTo(24, -5, 28, -17); ctx.stroke();
      line(9, 3, 16, 11, 3.4, '#ffd60a'); break;
    case 'queen':
      body();
      ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.moveTo(-11, -21); ctx.lineTo(-7, -34); ctx.lineTo(0, -25); ctx.lineTo(7, -34); ctx.lineTo(11, -21); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(0, -25, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4cc9f0'; ctx.beginPath(); ctx.arc(-7, -24, 1.7, 0, Math.PI * 2); ctx.arc(7, -24, 1.7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#64dfdf'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-20, 23); ctx.quadraticCurveTo(-8, 13, 2, 23); ctx.quadraticCurveTo(11, 30, 21, 22); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-17, 25); ctx.quadraticCurveTo(-5, 17, 5, 25); ctx.stroke(); break;
    case 'net':
      body();
      ctx.strokeStyle = '#f8f9fa'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(17, 2, 14, 0, Math.PI * 2); ctx.stroke();
      for (const o of [-8, -3, 3, 8]) { line(17 + o, -11, 17 + o, 15, 1.1, '#e9ecef'); line(4, 2 + o, 30, 2 + o, 1.1, '#e9ecef'); }
      ctx.fillStyle = '#ffd60a'; for (const [ox, oy] of [[5, -7], [17, -12], [29, -6], [30, 9], [17, 16], [4, 10]]) { ctx.beginPath(); ctx.arc(ox, oy, 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#90e0ef'; ctx.beginPath(); ctx.moveTo(13, 5); ctx.quadraticCurveTo(19, 0, 25, 5); ctx.quadraticCurveTo(19, 9, 13, 5); ctx.fill();
      line(5, 13, 16, 3, 2.4, '#6f4e37'); break;
    case 'rain':
      body();
      softEllipse(ctx, 18, -25, 16, 8, 'rgba(76,201,240,0.20)');
      ctx.fillStyle = '#f8f9fa'; ctx.beginPath(); ctx.arc(7, -26, 9, Math.PI * 0.5, Math.PI * 1.5); ctx.arc(17, -31, 10, Math.PI, Math.PI * 2); ctx.arc(26, -26, 8, Math.PI * 1.5, Math.PI * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(173,181,189,0.45)'; ctx.beginPath(); ctx.ellipse(20, -23, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 2.2; for (const o of [9, 17, 25]) { ctx.beginPath(); ctx.moveTo(o, -18); ctx.lineTo(o - 3, -8); ctx.stroke(); }
      ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.moveTo(19, -17); ctx.lineTo(14, -6); ctx.lineTo(19, -6); ctx.lineTo(16, 2); ctx.lineTo(24, -9); ctx.lineTo(19, -9); ctx.closePath(); ctx.fill();
      line(-12, 17, -18, -17, 3.2); break;
    case 'croc':
      ctx.beginPath(); ctx.ellipse(0, 14, 22, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.4;
      for (const o of [-12, -4, 4, 12]) { ctx.beginPath(); ctx.arc(o, 12, 4, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(13, 9); ctx.lineTo(31, 13); ctx.lineTo(13, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; for (const o of [19, 24, 28]) { ctx.beginPath(); ctx.moveTo(o, 12.5); ctx.lineTo(o + 2, 16.5); ctx.lineTo(o + 4, 12.5); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(15, 7, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(15, 7, 1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color; for (const o of [-13, -5, 3]) { ctx.beginPath(); ctx.moveTo(o, 6); ctx.lineTo(o + 4, -1); ctx.lineTo(o + 8, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      body(); ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-17, 14); ctx.quadraticCurveTo(-27, 16, -30, 23); ctx.stroke(); break;
    case 'estuary':
      body();
      ctx.fillStyle = '#6c757d'; ctx.fillRect(10, -21, 6, 38); ctx.fillRect(23, -21, 6, 38); ctx.fillRect(7, -23, 24, 6); ctx.strokeRect(7, -23, 24, 6);
      ctx.fillStyle = '#adb5bd'; ctx.fillRect(10, -21, 2, 38); ctx.fillRect(23, -21, 2, 38);
      ctx.strokeStyle = '#3a2c1a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(19, -17); ctx.lineTo(19, -10); ctx.stroke();
      softEllipse(ctx, 19, -6, 7, 7, 'rgba(255,214,10,0.28)');
      ctx.fillStyle = '#ffd60a'; roundedRect(ctx, 15, -10, 8, 9, 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#48cae4'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(-19, 24); ctx.quadraticCurveTo(-7, 15, 5, 24); ctx.quadraticCurveTo(14, 30, 25, 23); ctx.stroke(); break;
    default: body();
  }
  ctx.restore();
}

export function drawUnit(ctx, state, unit, ui) {
  const [px, py] = tileXY(unit.x, unit.y);
  const lift = tileLift(terrainAt(state, unit.x, unit.y), unit.y);
  const ty = py - lift; // the top face the unit stands on
  const cx = px + TILE_W / 2, cy = py + TILE_H / 2 - lift;
  const cls = CLASSES[unit.classId];
  const isCurrent = currentUnit(state) && currentUnit(state).id === unit.id;
  // Offset cast shadow: thrown down-right off the raised top face, so the
  // unit sits ON the block instead of floating in the tile.
  softEllipse(ctx, cx + 6, cy + 31, 34, 9.5, 'rgba(0,0,0,0.24)');
  softEllipse(ctx, cx + 3, cy + 29, 28, 8, 'rgba(0,0,0,0.26)');
  // Base disc: gold for the river kingdom, red for the enemy, with a lit rim.
  const base = ctx.createRadialGradient(cx - 8, cy + 19, 3, cx, cy + 24, 29);
  if (unit.side === 'player') { base.addColorStop(0, '#fff3bf'); base.addColorStop(0.55, '#ffd60a'); base.addColorStop(1, '#c9a100'); }
  else { base.addColorStop(0, '#ffc9c9'); base.addColorStop(0.55, '#e63946'); base.addColorStop(1, '#9d1b28'); }
  ctx.beginPath();
  ctx.ellipse(cx, cy + 24, 26, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = base;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx, cy + 22.5, 20, 5.2, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  if (isCurrent) {
    ctx.beginPath(); ctx.ellipse(cx, cy + 24, 29, 9.5, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy + 24, 27, 8.6, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.stroke();
  }
  ctx.save();
  ctx.translate(cx, cy + 1);
  drawUnitSilhouette(ctx, cls.shape, cls.color, !!unit.bossId);
  ctx.restore();
  if (unit.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.6, unit.flash / 12) + ')'; ctx.fillRect(px + 8, ty + 4, TILE_W - 16, TILE_H - 10); }
  // HP bar: rounded, segmented and glossed, with the numbers kept on top.
  const w = 56, hx = cx - w / 2, hy = Math.max(1, ty + 4);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; roundedRect(ctx, hx - 1, hy, w + 2, 10, 4); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.72)'; roundedRect(ctx, hx - 1, hy - 1, w + 2, 10, 4); ctx.fill();
  const hpW = w * Math.max(0, unit.hp / unit.maxHp);
  if (hpW > 0) {
    const hpGrad = ctx.createLinearGradient(hx, hy, hx, hy + 7);
    if (unit.hp / unit.maxHp > 0.35) { hpGrad.addColorStop(0, '#8ce99a'); hpGrad.addColorStop(1, '#2f9e44'); }
    else { hpGrad.addColorStop(0, '#ffa8a8'); hpGrad.addColorStop(1, '#e03131'); }
    ctx.fillStyle = hpGrad; roundedRect(ctx, hx, hy, Math.max(3, hpW), 7, 3); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1;
  for (const f of [0.25, 0.5, 0.75]) { ctx.beginPath(); ctx.moveTo(hx + w * f, hy + 1); ctx.lineTo(hx + w * f, hy + 6); ctx.stroke(); }
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(unit.hp + '/' + unit.maxHp, cx, hy + 8);
  // Level badge with a dark ring so it survives bright terrain.
  ctx.beginPath(); ctx.arc(px + 11, ty + TILE_H - 9, 9, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
  ctx.beginPath(); ctx.arc(px + 11, ty + TILE_H - 10, 8, 0, Math.PI * 2);
  ctx.fillStyle = unit.side === 'player' ? '#ffd60a' : '#ff8787'; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#1b1b1b'; ctx.font = 'bold 10px sans-serif';
  ctx.fillText('' + unit.level, px + 11, ty + TILE_H - 6);
  if (unit.bossId) {
    const plateY = Math.max(1, ty - 16);
    const plate = ctx.createLinearGradient(px - 6, plateY, px + TILE_W + 6, plateY + 14);
    plate.addColorStop(0, 'rgba(20,8,8,0.92)'); plate.addColorStop(0.5, 'rgba(70,12,16,0.92)'); plate.addColorStop(1, 'rgba(20,8,8,0.92)');
    ctx.fillStyle = plate; roundedRect(ctx, px - 6, plateY, TILE_W + 12, 14, 4); ctx.fill();
    ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#ffd60a'; ctx.font = 'bold 11px sans-serif';
    ctx.fillText(unit.name.toUpperCase() + (unit.phase2 ? ' · FASE 2' : ''), cx, plateY + 11);
    if (unit.phase2) { // enrage ring: the phase change is visible at a glance
      ctx.strokeStyle = 'rgba(255,146,43,0.35)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(cx, cy + 24, 31, 10.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ff922b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy + 24, 30, 10, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  const statusPill = (text, x, col) => {
    ctx.font = 'bold 10px sans-serif';
    const tw = ctx.measureText(text).width + 12;
    ctx.fillStyle = 'rgba(0,0,0,0.68)'; roundedRect(ctx, x - tw / 2, ty + TILE_H - 17, tw, 14, 6); ctx.fill();
    ctx.fillStyle = col; ctx.fillText(text, x, ty + TILE_H - 6);
  };
  if (unit.guardDef > 0) statusPill('GUARD +' + unit.guardDef, cx + 8, '#a5d8ff');
  if (unit.burn > 0) statusPill('BURN', cx + 24, '#ffb35c');
  ctx.textAlign = 'left';
}

export function drawTelegraphs(ctx, state, onTop) {
  for (const e of livingUnits(state, 'enemy')) {
    if (!e.telegraph) continue;
    for (const t of e.telegraph.tiles) {
      const [px, py] = tileXY(t.x, t.y);
      const ty = py - tileLift(terrainAt(state, t.x, t.y), t.y);
      if (!onTop) {
        ctx.fillStyle = 'rgba(230,57,70,0.42)';
        ctx.fillRect(px + 2, ty + 2, TILE_W - 4, TILE_H - 4);
        ctx.strokeStyle = 'rgba(230,57,70,0.75)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(px + 4, ty + TILE_H - 4); ctx.lineTo(px + TILE_W - 4, ty + 4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(px + 4, ty + 4); ctx.lineTo(px + TILE_W - 4, ty + TILE_H - 4); ctx.stroke();
      } else {
        // Drawn again above units so the warning is never hidden.
        ctx.strokeStyle = '#e63946'; ctx.lineWidth = 3;
        ctx.setLineDash([7, 4]); ctx.strokeRect(px + 3, ty + 3, TILE_W - 6, TILE_H - 6); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(120,0,10,0.85)';
        ctx.fillRect(px + TILE_W / 2 - 24, ty + TILE_H - 22, 48, 18);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('⚠ ' + e.telegraph.dmg, px + TILE_W / 2, ty + TILE_H - 8);
        ctx.textAlign = 'left';
      }
    }
  }
}

function drawActionArrow(ctx, state, attacker, target, steps, color, label, towardAttacker) {
  const dir = towardAttacker ? shoveDirection(target, attacker) : shoveDirection(attacker, target);
  const [cx, cy] = tileCenter(state, target.x, target.y);
  const destX = Math.max(0, Math.min(MAP_W - 1, target.x + dir.x * steps));
  const destY = Math.max(0, Math.min(MAP_H - 1, target.y + dir.y * steps));
  const [ex, ey] = tileCenter(state, destX, destY);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // dark under-stroke + coloured body + pale core: the arrow pops on any terrain
  for (const [w, col] of [[11, 'rgba(0,0,0,0.45)'], [7, color], [2.5, 'rgba(255,255,255,0.75)']]) {
    ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(ex + dir.x * 15, ey + dir.y * 15);
  ctx.lineTo(ex - dir.y * 11, ey - dir.x * 11);
  ctx.lineTo(ex + dir.y * 11, ey + dir.x * 11);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  const mx = (cx + ex) / 2, my = (cy + ey) / 2 - 14;
  ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
  const tw = ctx.measureText(label).width + 16;
  ctx.fillStyle = 'rgba(15,20,16,0.82)'; roundedRect(ctx, mx - tw / 2, my - 15, tw, 21, 7); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(label, mx, my);
  ctx.textAlign = 'left';
}

export function drawShoveArrow(ctx, state, attacker, target, push) {
  drawActionArrow(ctx, state, attacker, target, push, '#ffd60a', 'DORONG!', false);
}

// TARIK arrow: from the target back toward the attacker, in river blue.
export function drawPullArrow(ctx, state, attacker, target, pull) {
  drawActionArrow(ctx, state, attacker, target, pull, '#4cc9f0', 'TARIK!', true);
}

// The terrain never changes during a battle, so the extruded blocks,
// cast shadows and light wash are painted once into an offscreen layer
// and blitted per frame. Redraw cost then scales with units + overlays,
// not with 88 textured blocks.
let terrainCache = { sig: '', canvas: null };
function terrainLayer(state) {
  let sig = '';
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) sig += terrainAt(state, x, y);
  if (terrainCache.sig === sig && terrainCache.canvas) return terrainCache.canvas;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = BOARD_W; c.height = BOARD_H;
  const g = c.getContext('2d');
  g.fillStyle = '#14231a'; // dark earth behind the blocks
  g.fillRect(0, 0, BOARD_W, BOARD_H);
  // Painter's order: back rows first, so nearer blocks occlude the feet
  // of the blocks behind them — the occlusion that sells the depth.
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) drawTerrainTile(g, terrainAt(state, x, y), x, y);
  // Raised terrain casts a soft shadow onto the top face below it, so
  // hills, cliffs, forts and rocks sit IN the landscape instead of on it.
  for (let y = 0; y < MAP_H - 1; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const ch = terrainAt(state, x, y);
      if (tileLift(ch, y) < 11) continue;
      const [px] = tileXY(x, y + 1);
      const ty = tileTopY(x, y + 1, state);
      const cast = g.createLinearGradient(px, ty, px, ty + 22);
      cast.addColorStop(0, 'rgba(10,20,10,0.42)');
      cast.addColorStop(1, 'rgba(10,20,10,0)');
      g.fillStyle = cast;
      g.fillRect(px + 3, ty, TILE_W - 6, 22);
    }
  }
  // One soft light wash + gentle vignette: the board gains a lit centre
  // and shaded rim without hiding a single tile or telegraph.
  const light = g.createRadialGradient(BOARD_W * 0.42, BOARD_H * 0.36, 60, BOARD_W / 2, BOARD_H / 2, BOARD_W * 0.72);
  light.addColorStop(0, 'rgba(255,244,190,0.07)');
  light.addColorStop(0.62, 'rgba(255,255,255,0)');
  light.addColorStop(1, 'rgba(0,0,0,0.13)');
  g.fillStyle = light;
  g.fillRect(0, 0, BOARD_W, BOARD_H);
  terrainCache = { sig, canvas: c };
  return c;
}

// Forecast card pinned to the target on the board itself: the damage
// total, hit/miss split and counter verdict readable at the point of
// action, mirroring the side panel's full math.
function drawForecastCard(ctx, state, target) {
  const fc = state.forecast;
  if (!fc || !target) return;
  const [tcx, tcy] = tileCenter(state, target.x, target.y);
  const ty = tileTopY(target.x, target.y, state);
  const lines = [];
  lines.push({ text: 'DMG ' + fc.total + (fc.lethal ? '  ☠ LETHAL' : ''), font: 'bold 21px sans-serif', col: fc.lethal ? '#ff8787' : '#ffe66d' });
  let l2 = 'HIT ' + fc.hit + '% · MISS ' + fc.missChance + '%';
  if (fc.hazard > 0) l2 += ' · +' + fc.hazard + ' hazard';
  lines.push({ text: l2, font: 'bold 13px sans-serif', col: '#a5d8ff' });
  if (fc.counterText) {
    let ct = fc.counterText.replace(target.name + ' strikes back ', '').replace("you strike from outside " + target.name + "'s range", 'out of range');
    lines.push({ text: ct, font: 'bold 12px sans-serif', col: fc.counterText.includes('LETHAL to you') ? '#ff8787' : '#ffb3ba' });
  }
  let cardW = 150;
  for (const ln of lines) { ctx.font = ln.font; cardW = Math.max(cardW, ctx.measureText(ln.text).width + 22); }
  const cardH = 14 + lines.length * 19;
  let cx0 = Math.max(4, Math.min(BOARD_W - cardW - 4, tcx - cardW / 2));
  let cy0 = ty - cardH - 10;
  if (cy0 < 4) cy0 = Math.min(BOARD_H - 30 - cardH, ty + TILE_H + 8);
  // pointer nub toward the target
  ctx.fillStyle = 'rgba(12,20,14,0.94)';
  ctx.beginPath();
  const nubX = Math.max(cx0 + 14, Math.min(cx0 + cardW - 14, tcx));
  if (cy0 < ty) { ctx.moveTo(nubX - 7, cy0 + cardH); ctx.lineTo(nubX + 7, cy0 + cardH); ctx.lineTo(nubX, cy0 + cardH + 8); }
  else { ctx.moveTo(nubX - 7, cy0); ctx.lineTo(nubX + 7, cy0); ctx.lineTo(nubX, cy0 - 8); }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(12,20,14,0.94)';
  roundedRect(ctx, cx0, cy0, cardW, cardH, 8); ctx.fill();
  ctx.strokeStyle = fc.lethal ? '#e63946' : '#ffd60a'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.textAlign = 'center';
  lines.forEach((ln, i) => {
    ctx.font = ln.font; ctx.fillStyle = ln.col;
    ctx.fillText(ln.text, cx0 + cardW / 2, cy0 + 24 + i * 19);
  });
  ctx.textAlign = 'left';
}

export function renderBattle(ctx, state, ui) {
  ctx.clearRect(0, 0, BOARD_W, BOARD_H);
  const layer = terrainLayer(state);
  if (layer) ctx.drawImage(layer, 0, 0);
  else for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) drawTerrainTile(ctx, terrainAt(state, x, y), x, y);
  drawTelegraphs(ctx, state);
  const cur = currentUnit(state);
  // Move overlay for the active player unit (translucent: board stays visible)
  if (cur && cur.side === 'player' && !cur.moved && !state.result && ui.showMove) {
    for (const t of reachableTiles(state, cur)) {
      const [px, py] = tileXY(t.x, t.y);
      const ty = py - tileLift(terrainAt(state, t.x, t.y), t.y);
      ctx.fillStyle = 'rgba(76,201,240,0.30)';
      roundedRect(ctx, px + 3, ty + 3, TILE_W - 6, TILE_H - 6, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(190,235,255,0.75)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath(); ctx.arc(px + TILE_W / 2, ty + TILE_H / 2, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(20,90,140,0.65)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(px + TILE_W / 2, ty + TILE_H / 2, 7, 0, Math.PI * 2); ctx.stroke();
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
        const ty = py - tileLift(terrainAt(state, u.x, u.y), u.y);
        ctx.fillStyle = 'rgba(255,107,107,0.10)';
        roundedRect(ctx, px + 3, ty + 3, TILE_W - 6, TILE_H - 6, 8); ctx.fill();
        // Corner brackets read as a targeting reticle, not another grid line.
        ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        const c = 13, x0 = px + 4, y0 = ty + 4, x1 = px + TILE_W - 4, y1 = ty + TILE_H - 4;
        ctx.beginPath();
        ctx.moveTo(x0, y0 + c); ctx.lineTo(x0, y0); ctx.lineTo(x0 + c, y0);
        ctx.moveTo(x1 - c, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + c);
        ctx.moveTo(x1, y1 - c); ctx.lineTo(x1, y1); ctx.lineTo(x1 - c, y1);
        ctx.moveTo(x0 + c, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - c);
        ctx.stroke();
      }
    }
  }
  if (ui.hover) {
    const [px, py] = tileXY(ui.hover.x, ui.hover.y);
    const ty = py - tileLift(terrainAt(state, ui.hover.x, ui.hover.y), ui.hover.y);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 4;
    roundedRect(ctx, px + 2, ty + 2, TILE_W - 4, TILE_H - 4, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2;
    roundedRect(ctx, px + 2, ty + 2, TILE_W - 4, TILE_H - 4, 7); ctx.stroke();
  }
  // Painter's order: lower rows draw over upper rows, so units gain depth.
  const drawOrder = [...livingUnits(state)].sort((a, b) => (a.y - b.y) || (a.x - b.x));
  for (const u of drawOrder) drawUnit(ctx, state, u, ui);
  drawTelegraphs(ctx, state, true);
  if (state.forecast && cur) {
    const target = state.units.find((u) => u.id === state.forecast.targetId);
    const skill = Object.values(SKILLS).find((s) => s.name === state.forecast.skillId);
    if (target && skill && skill.push > 0) drawShoveArrow(ctx, state, cur, target, skill.push);
    if (target && skill && skill.pull > 0) drawPullArrow(ctx, state, cur, target, skill.pull);
    if (target && skill && skill.kind === 'chain' && state.forecast.chainTargetId) {
      const jump = state.units.find((u) => u.id === state.forecast.chainTargetId);
      if (jump) { // lightning link to the chain neighbour, with a soft glow
        const [tcx, tcy] = tileCenter(state, target.x, target.y);
        const [jcx, jcy] = tileCenter(state, jump.x, jump.y);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const [w, col] of [[7, 'rgba(255,214,10,0.28)'], [3.4, '#ffe66d'], [1.4, '#ffffff']]) {
          ctx.strokeStyle = col; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(tcx, tcy);
          ctx.lineTo((tcx + jcx) / 2, (tcy + jcy) / 2 - 12);
          ctx.lineTo(jcx, jcy); ctx.stroke();
        }
        ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
        const lx = (tcx + jcx) / 2, ly = (tcy + jcy) / 2 - 18;
        const tw = ctx.measureText('CHAIN ×0.5').width + 14;
        ctx.fillStyle = 'rgba(15,20,16,0.82)'; roundedRect(ctx, lx - tw / 2, ly - 14, tw, 19, 6); ctx.fill();
        ctx.fillStyle = '#ffe66d';
        ctx.fillText('CHAIN ×0.5', lx, ly);
        ctx.textAlign = 'left';
      }
    }
    if (target) drawForecastCard(ctx, state, target);
  }
  // Round banner strip along the board foot: mission, round, ARUS chain,
  // relics carried and enemies left — progression printed in-frame.
  const banner = ctx.createLinearGradient(0, BOARD_H - 26, 0, BOARD_H);
  banner.addColorStop(0, 'rgba(16,38,28,0.92)');
  banner.addColorStop(1, 'rgba(5,14,10,0.94)');
  ctx.fillStyle = banner;
  ctx.fillRect(0, BOARD_H - 26, BOARD_W, 26);
  ctx.fillStyle = '#ffd60a';
  ctx.fillRect(0, BOARD_H - 26, BOARD_W, 2);
  ctx.fillStyle = '#ffe66d'; ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Mission ' + state.mission.id + '/36 · Round ' + state.round + ' · ' + state.mission.name +
    ' · ARUS chain ×' + (state.chain || 0) + ' · Relics ' + (state.relicCount || 0) + '/12 · Enemies left: ' + livingUnits(state, 'enemy').length, 12, BOARD_H - 8);
}

// input.js — mouse and keyboard for DORONG SUNGAI. Click a glowing tile to
// move, click a skill then a target to see the forecast, click again to
// strike. Keyboard: arrows move the cursor, Enter confirms, 1/2/3 arm
// skills, W waits, Esc cancels, M mutes.
import { TILE_W, TILE_H } from './render.js';
import { MAP_W, MAP_H } from './data-missions.js';

export function tileFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) / rect.width * MAP_W);
  const y = Math.floor((event.clientY - rect.top) / rect.height * MAP_H);
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return null;
  return { x, y };
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (e) => {
    const t = tileFromEvent(canvas, e);
    handlers.onHover(t);
  });
  canvas.addEventListener('mouseleave', () => handlers.onHover(null));
  canvas.addEventListener('click', (e) => {
    const t = tileFromEvent(canvas, e);
    if (t) handlers.onTile(t.x, t.y);
  });
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    handlers.onCancel();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') handlers.onCancel();
    else if (e.key === '1') handlers.onSkillKey(0);
    else if (e.key === '2') handlers.onSkillKey(1);
    else if (e.key === '3') handlers.onSkillKey(2);
    else if (e.key === 'w' || e.key === 'W') handlers.onWait();
    else if (e.key === 'm' || e.key === 'M') handlers.onMute();
    else if (e.key === 'Enter') handlers.onConfirm();
    else if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      handlers.onCursor(e.key);
    }
  });
}

export function moveCursor(cursor, key) {
  const c = cursor ? { x: cursor.x, y: cursor.y } : { x: 0, y: 0 };
  if (key === 'ArrowLeft') c.x = Math.max(0, c.x - 1);
  if (key === 'ArrowRight') c.x = Math.min(MAP_W - 1, c.x + 1);
  if (key === 'ArrowUp') c.y = Math.max(0, c.y - 1);
  if (key === 'ArrowDown') c.y = Math.min(MAP_H - 1, c.y + 1);
  return c;
}

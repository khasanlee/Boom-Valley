// Отрисовка снарядов (со следом), взрывов и всплывающего урона — в пиксель-арте.

import { OUTLINE_COLOR } from '../config.js';
import { easeOutCubic } from '../core/math.js';
import { pixelCircle, pixelRect, pixelRing, toPx } from './pixel.js';
import { drawPixelText } from './pixelFont.js';

const CREAM = '#f8f8f1';
// Цвета взрыва: от края к центру.
const BLAST_COLORS = ['#e8625a', '#ef9a5c', '#f6d58e', '#fffaf0'];
const SMOKE_COLOR = '#c5d3cc';

export function drawProjectile(ctx, projectile) {
  drawTrail(ctx, projectile.trail);

  const x = toPx(projectile.x);
  const y = toPx(projectile.y);
  if (y < 0) {
    drawOffscreenMarker(ctx, x);
    return;
  }

  // Ядро 4×4 со срезанными углами и бликом.
  pixelRect(ctx, x - 1, y - 2, 2, 4, OUTLINE_COLOR);
  pixelRect(ctx, x - 2, y - 1, 4, 2, OUTLINE_COLOR);
  pixelRect(ctx, x - 1, y - 1, 1, 1, CREAM);
}

/** След из точек: к хвосту реже и прозрачнее. */
function drawTrail(ctx, trail) {
  ctx.save();
  ctx.fillStyle = CREAM;
  for (let i = 0; i < trail.length; i += 2) {
    ctx.globalAlpha = (i / trail.length) * 0.9;
    ctx.fillRect(toPx(trail[i].x), toPx(trail[i].y), 1, 1);
  }
  ctx.restore();
}

/** Снаряд улетел выше экрана — стрелка у верхнего края. */
function drawOffscreenMarker(ctx, x) {
  for (let row = 0; row < 4; row++) pixelRect(ctx, x - row - 1, 1 + row, row * 2 + 3, 1, OUTLINE_COLOR);
  for (let row = 0; row < 3; row++) pixelRect(ctx, x - row, 2 + row, row * 2 + 1, 1, '#f2c46d');
}

export function drawExplosion(ctx, explosion) {
  const t = explosion.progress;
  const x = toPx(explosion.x);
  const y = toPx(explosion.y);
  const radius = toPx(explosion.radius);

  if (t < 0.5) {
    // Огненный шар: концентрические круги, центр сжимается.
    const r = radius * (0.5 + 0.65 * easeOutCubic(Math.min(1, t * 2.2)));
    pixelCircle(ctx, x, y, r, BLAST_COLORS[0]);
    pixelCircle(ctx, x, y, r * 0.75, BLAST_COLORS[1]);
    pixelCircle(ctx, x, y, r * 0.5, BLAST_COLORS[2]);
    pixelCircle(ctx, x, y, r * 0.3 * (1 - t * 2), BLAST_COLORS[3]);
    pixelRing(ctx, x, y, r + 1, OUTLINE_COLOR);
  } else if (t < 1) {
    // Облачко дыма, которое тает.
    ctx.save();
    ctx.globalAlpha = (1 - t) * 1.6;
    pixelCircle(ctx, x, y - Math.round((t - 0.5) * 10), radius * (1.1 - (t - 0.5)), SMOKE_COLOR);
    ctx.restore();
  }

  ctx.save();
  for (const p of explosion.particles) {
    if (p.life <= 0) continue;
    ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.5);
    const size = p.size > 3.5 ? 2 : 1;
    pixelRect(ctx, toPx(p.x), toPx(p.y), size, size, p.color);
  }
  ctx.restore();
}

/** Всплывающий урон пиксельным шрифтом; в конце тает. */
export function drawFloatingText(ctx, text) {
  const t = text.progress;
  ctx.save();
  ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
  drawPixelText(ctx, text.text, toPx(text.x), toPx(text.y), {
    color: text.color,
    outline: OUTLINE_COLOR,
    scale: 2,
  });
  ctx.restore();
}

// Отрисовка снарядов (со следом), взрывов и всплывающего урона.

import { OUTLINE_COLOR } from '../config.js';
import { easeOutCubic } from '../core/math.js';

export function drawProjectile(ctx, projectile) {
  drawTrail(ctx, projectile.trail);

  if (projectile.y < 0) {
    drawOffscreenMarker(ctx, projectile);
    return;
  }

  ctx.beginPath();
  ctx.arc(projectile.x, projectile.y, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#2b2b3a';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#fff';
  ctx.stroke();

  // Блик
  ctx.beginPath();
  ctx.arc(projectile.x - 1.5, projectile.y - 1.5, 1.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fill();
}

/** След тает к хвосту. */
function drawTrail(ctx, trail) {
  ctx.lineCap = 'round';
  for (let i = 1; i < trail.length; i++) {
    const alpha = i / trail.length;
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
    ctx.lineTo(trail[i].x, trail[i].y);
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.8})`;
    ctx.lineWidth = 1 + alpha * 3;
    ctx.stroke();
  }
}

/** Снаряд улетел выше экрана — показываем стрелку у верхнего края. */
function drawOffscreenMarker(ctx, projectile) {
  const x = projectile.x;
  ctx.beginPath();
  ctx.moveTo(x, 4);
  ctx.lineTo(x - 7, 16);
  ctx.lineTo(x + 7, 16);
  ctx.closePath();
  ctx.fillStyle = '#ffe066';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.stroke();
}

export function drawExplosion(ctx, explosion) {
  const t = explosion.progress;

  if (t < 1) {
    const grow = easeOutCubic(Math.min(1, t * 1.8));
    const r = explosion.radius * (0.5 + 0.65 * grow);
    ctx.save();
    ctx.globalAlpha = 1 - t;

    fillCircle(ctx, explosion.x, explosion.y, r, '#ff7b00');
    fillCircle(ctx, explosion.x, explosion.y, r * 0.72, '#ffb703');
    fillCircle(ctx, explosion.x, explosion.y, r * 0.42 * (1 - t), '#fff3b0');

    ctx.beginPath();
    ctx.arc(explosion.x, explosion.y, r, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();
    ctx.restore();
  }

  for (const p of explosion.particles) {
    if (p.life <= 0) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

/** Всплывающий текст: «выпрыгивает», поднимается и тает. */
export function drawFloatingText(ctx, text) {
  const t = text.progress;
  const pop = t < 0.15 ? 0.6 + (t / 0.15) * 0.6 : 1.2 - Math.min(0.2, (t - 0.15) * 0.6);

  ctx.save();
  ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
  ctx.translate(text.x, text.y);
  ctx.scale(pop, pop);
  ctx.font = '900 22px ui-rounded, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.strokeText(text.text, 0, 0);
  ctx.fillStyle = text.color;
  ctx.fillText(text.text, 0, 0);
  ctx.restore();
}

function fillCircle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

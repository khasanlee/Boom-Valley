// Инструменты для пиксель-арта.
// Все функции рисуют на холсте низкого разрешения целыми пикселями — без сглаживания.
// Координаты здесь — «художественные» пиксели (игровые, делённые на RENDER.pixelScale).

import { RENDER } from '../config.js';

const S = RENDER.pixelScale;

/** Игровая координата → пиксель холста. */
export const toPx = (value) => Math.round(value / S);

export function pixel(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

export function pixelRect(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

/** Закрашенный круг из горизонтальных полосок — ровные «ступеньки», как в пиксель-арте. */
export function pixelCircle(ctx, cx, cy, radius, color) {
  cx = Math.round(cx);
  cy = Math.round(cy);
  const r = Math.max(0, Math.round(radius));
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy + r * 0.8));
    ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}

/** Кольцо толщиной в 1 пиксель. */
export function pixelRing(ctx, cx, cy, radius, color) {
  cx = Math.round(cx);
  cy = Math.round(cy);
  const r = Math.max(1, Math.round(radius));
  ctx.fillStyle = color;
  const steps = Math.max(12, Math.round(r * 7));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
  }
}

/** Линия по алгоритму Брезенхэма; thickness — толщина в пикселях (квадратная «кисть»). */
export function pixelLine(ctx, x0, y0, x1, y1, color, thickness = 1) {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  const offset = Math.floor((thickness - 1) / 2);
  let err = dx + dy;

  ctx.fillStyle = color;
  for (;;) {
    ctx.fillRect(x0 - offset, y0 - offset, thickness, thickness);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
}

/** Отдельный маленький холст (для спрайтов и заранее нарисованных слоёв). */
export function createLayer(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

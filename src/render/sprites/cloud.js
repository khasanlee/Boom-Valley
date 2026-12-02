// Пиксельное облако: несколько «пушистых» кругов с плоским низом и тенью снизу.

import { createLayer, pixelCircle } from '../pixel.js';

/**
 * Нарисовать облако в отдельный слой (один раз), потом его можно просто двигать.
 * @returns {HTMLCanvasElement}
 */
export function createCloudSprite(width, colors, random = Math.random) {
  const height = Math.round(width * 0.45);
  const { canvas, ctx } = createLayer(width, height);
  const base = height - 2; // плоский низ облака

  // Круги: по краям меньше, в середине выше.
  const puffs = [];
  const count = 4 + Math.floor(random() * 3);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const r = width * (0.12 + 0.14 * Math.sin(t * Math.PI)) * (0.85 + random() * 0.3);
    puffs.push({ x: width * (0.12 + t * 0.76), y: base - r * 0.55, r });
  }

  // Тень (снизу), затем основной цвет чуть выше — внизу остаётся полоска тени.
  for (const p of puffs) pixelCircle(ctx, p.x, p.y, p.r, colors.cloudShade);
  for (const p of puffs) pixelCircle(ctx, p.x, p.y - 2, p.r - 1, colors.cloud);

  // Срезаем всё ниже плоского дна.
  ctx.clearRect(0, base + 1, width, height);
  return canvas;
}

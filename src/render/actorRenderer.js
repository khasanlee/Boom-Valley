// Отрисовка «актёров» (самолёт) и маркера цели для оружия, которое наводится кликом по карте.

import { OUTLINE_COLOR } from '../config.js';
import { Plane } from '../entities/plane.js';
import { pixelRect, toPx } from './pixel.js';
import { PLANE_SPRITE_HEIGHT, PLANE_SPRITE_WIDTH, getPlaneSprite } from './sprites/planeSprite.js';

export function drawActor(ctx, actor) {
  if (actor instanceof Plane) {
    const sprite = getPlaneSprite(OUTLINE_COLOR);
    ctx.drawImage(
      sprite,
      toPx(actor.x) - Math.floor(PLANE_SPRITE_WIDTH / 2),
      toPx(actor.y) - Math.floor(PLANE_SPRITE_HEIGHT / 2),
    );
  }
}

/**
 * Маркер цели: пунктир сверху вниз и перекрестие на земле.
 * @param {number} x игровая координата
 * @param {number} groundY игровая координата поверхности земли
 */
export function drawTargetMarker(ctx, x, groundY, color, time) {
  const px = toPx(x);
  const py = toPx(groundY);
  const shift = Math.floor(time * 12) % 4;

  ctx.save();
  ctx.globalAlpha = 0.8;
  for (let y = shift; y < py - 4; y += 4) pixelRect(ctx, px, y, 1, 2, color);
  ctx.restore();

  // Перекрестие с контуром.
  const size = 4 + (Math.floor(time * 4) % 2);
  pixelRect(ctx, px - size - 1, py - 1, size * 2 + 3, 3, OUTLINE_COLOR);
  pixelRect(ctx, px - 1, py - size - 1, 3, size * 2 + 3, OUTLINE_COLOR);
  pixelRect(ctx, px - size, py, size * 2 + 1, 1, color);
  pixelRect(ctx, px, py - size, 1, size * 2 + 1, color);
}

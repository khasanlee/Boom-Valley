// Пиксельный самолёт для «Атомной бомбы». Смотрит вправо.
//
// Обозначения:  . — пусто   o — контур   b — корпус   d — тень   w — окно   r — полоса   p — винт

import { createLayer } from '../pixel.js';

const PLANE_MAP = [
  '.oo.....................',
  '.obo....................',
  '.obbo........oooo.......',
  '.obbbooooooooobbboooo..p',
  'oorrrrrrrrrrrrrrbbwwbbop',
  'obbbbbbbbbbbbbbbbbbbbbop',
  '.oddddddddoooddddddddo.p',
  '..ooooooooodddoooooo....',
  '..........oddo..........',
  '..........ooo...........',
];

export const PLANE_SPRITE_WIDTH = PLANE_MAP[0].length;
export const PLANE_SPRITE_HEIGHT = PLANE_MAP.length;

let sprite = null;

export function getPlaneSprite(outline) {
  if (sprite) return sprite;
  const palette = { o: outline, b: '#c5d3cc', d: '#8d9993', w: '#7fd3e0', r: '#e8625a', p: '#f8f8f1' };
  const { canvas, ctx } = createLayer(PLANE_SPRITE_WIDTH, PLANE_SPRITE_HEIGHT);
  PLANE_MAP.forEach((row, y) => {
    [...row].forEach((symbol, x) => {
      if (!palette[symbol]) return;
      ctx.fillStyle = palette[symbol];
      ctx.fillRect(x, y, 1, 1);
    });
  });
  sprite = canvas;
  return canvas;
}

// Пиксельный спрайт танка. Рисуется по «карте» из символов — так его легко подправить руками.
//
// Обозначения:  . — пусто   o — контур   c — цвет игрока   d — тёмный   l — светлый
//               t — гусеница   w — колесо

import { createLayer } from '../pixel.js';

const TANK_MAP = [
  '........oooooo........',
  '.......ollcccco.......',
  '...oooooccccccooooo...',
  '..ollllcccccccccccdo..',
  '.occcccccccccccccccdo.',
  '.oddddddddddddddddddo.',
  'oooooooooooooooooooooo',
  'otttttttttttttttttttto',
  'otwttwttwttwttwttwttto',
  'otttttttttttttttttttto',
  '.oooooooooooooooooooo.',
];

export const TANK_SPRITE_WIDTH = TANK_MAP[0].length;
export const TANK_SPRITE_HEIGHT = TANK_MAP.length;

const TRACK = '#4b5d56';
const WHEEL = '#a9bdb3';

const cache = new Map();

/**
 * Спрайт танка в нужных цветах (кэшируется).
 * @param {{color:string, dark:string, light:string}} colors
 * @param {string} outline
 */
export function getTankSprite(colors, outline) {
  const key = `${colors.color}|${colors.dark}|${colors.light}|${outline}`;
  if (cache.has(key)) return cache.get(key);

  const palette = { o: outline, c: colors.color, d: colors.dark, l: colors.light, t: TRACK, w: WHEEL };
  const { canvas, ctx } = createLayer(TANK_SPRITE_WIDTH, TANK_SPRITE_HEIGHT);
  TANK_MAP.forEach((row, y) => {
    [...row].forEach((symbol, x) => {
      if (!palette[symbol]) return;
      ctx.fillStyle = palette[symbol];
      ctx.fillRect(x, y, 1, 1);
    });
  });

  cache.set(key, canvas);
  return canvas;
}

// Превью карты для меню: небо, рельеф и вода в цветах карты. Рельеф — настоящий,
// из генератора карты (с постоянным зерном), так что превью похоже на то, что будет в игре.

import { WORLD } from '../../config.js';
import { mixHex } from '../../core/color.js';
import { createRandom } from '../../core/random.js';
import { generateHeights } from '../../world/terrainGenerator.js';

const WIDTH = 128;
const HEIGHT = 72;
const cache = new Map();

export function getMapPreviewUrl(map) {
  if (cache.has(map.id)) return cache.get(map.id);

  const p = map.palette;
  const heights = generateHeights(WORLD.width, WORLD.height, map.terrain, map.spawn, createRandom(7));
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');

  // Небо полосами.
  for (let y = 0; y < HEIGHT; y++) {
    ctx.fillStyle = mixHex(p.skyTop, p.skyBottom, Math.min(1, Math.floor((y / (HEIGHT * 0.6)) * 4) / 3));
    ctx.fillRect(0, y, WIDTH, 1);
  }
  if (p.stars) {
    ctx.fillStyle = '#dfe6f5';
    for (let i = 0; i < 14; i++) ctx.fillRect((i * 37) % WIDTH, (i * 23) % (HEIGHT / 2), 1, 1);
  }
  if (p.sun || p.moon) {
    ctx.fillStyle = p.sun ?? p.moon;
    ctx.fillRect(98, 8, 7, 7);
  }

  // Дальний план — полоса пейзажа.
  ctx.fillStyle = p.farTrees;
  ctx.fillRect(0, Math.round(HEIGHT * 0.52), WIDTH, HEIGHT);

  // Рельеф: трава сверху, ниже грунт, тёмный контур.
  const scale = WORLD.width / WIDTH;
  for (let x = 0; x < WIDTH; x++) {
    const top = Math.round(heights[Math.floor(x * scale)] / scale);
    if (top >= HEIGHT) continue;
    ctx.fillStyle = p.dirt;
    ctx.fillRect(x, top, 1, HEIGHT - top);
    ctx.fillStyle = p.grass;
    ctx.fillRect(x, top, 1, 3);
    ctx.fillStyle = p.terrainOutline;
    ctx.fillRect(x, top, 1, 1);
  }

  // Вода (или лава) внизу.
  ctx.fillStyle = p.water;
  ctx.fillRect(0, HEIGHT - 3, WIDTH, 3);
  ctx.fillStyle = p.waterLight;
  ctx.fillRect(0, HEIGHT - 3, WIDTH, 1);

  const url = canvas.toDataURL();
  cache.set(map.id, url);
  return url;
}

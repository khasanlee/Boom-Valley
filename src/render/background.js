// Фон в стиле пиксель-арт: мятное небо полосами, облака, которые плывут по ветру,
// дальний лес-силуэт и ближний лес из сосен. Фон декоративный и на игру не влияет.
//
// Небо и лес рисуются один раз в отдельные слои; каждый кадр двигаются только облака.

import { mixHex } from '../core/color.js';
import { createLayer } from './pixel.js';
import { createCloudSprite } from './sprites/cloud.js';
import { drawPine } from './sprites/pine.js';

const SKY_BANDS = 6;

export class Background {
  /**
   * @param {object} palette палитра карты
   * @param {number} width ширина холста низкого разрешения
   * @param {number} height высота холста низкого разрешения
   */
  constructor(palette, width, height) {
    this.width = width;
    this.height = height;
    this.sky = createSkyLayer(palette, width, height);
    this.scenery = createSceneryLayer(palette, width, height);
    this.clouds = Array.from({ length: 5 }, (_, i) => {
      const sprite = createCloudSprite(Math.round(50 + Math.random() * 70), palette);
      return {
        sprite,
        x: (i / 5) * width + Math.random() * 40,
        y: Math.round(18 + Math.random() * height * 0.3),
        depth: 0.5 + Math.random() * 0.8, // дальние облака двигаются медленнее
      };
    });
  }

  /** Облака плывут по ветру (небольшая базовая скорость, чтобы не стояли в штиль). */
  update(dt, windAccel) {
    const speed = windAccel * 0.3 + Math.sign(windAccel || 1) * 3;
    for (const cloud of this.clouds) {
      cloud.x += speed * cloud.depth * dt;
      const w = cloud.sprite.width;
      if (cloud.x > this.width + 10) cloud.x -= this.width + w + 20;
      if (cloud.x < -w - 10) cloud.x += this.width + w + 20;
    }
  }

  draw(ctx) {
    ctx.drawImage(this.sky, 0, 0);
    for (const cloud of this.clouds) ctx.drawImage(cloud.sprite, Math.round(cloud.x), cloud.y);
    ctx.drawImage(this.scenery, 0, 0);
  }
}

/** Небо: несколько полос от тёмной к светлой, на стыках — шахматный дизеринг. */
function createSkyLayer(palette, width, height) {
  const { canvas, ctx } = createLayer(width, height);
  const skyHeight = height * 0.6;
  const colorOf = (band) => mixHex(palette.skyTop, palette.skyBottom, band / (SKY_BANDS - 1));

  for (let y = 0; y < height; y++) {
    const position = Math.min(1, y / skyHeight) * (SKY_BANDS - 1);
    const band = Math.floor(position);
    const frac = position - band;
    ctx.fillStyle = colorOf(band);
    ctx.fillRect(0, y, width, 1);

    // В последней четверти полосы через пиксель подмешиваем следующий цвет.
    if (frac > 0.75 && band < SKY_BANDS - 1) {
      ctx.fillStyle = colorOf(band + 1);
      for (let x = y % 2; x < width; x += 2) ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}

/** Лес: дальний ряд бледных силуэтов и ближние группы сосен. */
function createSceneryLayer(palette, width, height) {
  const { canvas, ctx } = createLayer(width, height);

  // Дальний лес — сплошной ряд маленьких сосен одного цвета.
  const farY = Math.round(height * 0.5);
  const silhouette = {
    foliage: palette.farTrees,
    shade: palette.farTrees,
    light: palette.farTrees,
    outline: palette.farTrees,
    trunk: palette.farTrees,
    trunkDark: palette.farTrees,
  };
  ctx.fillStyle = palette.farTrees;
  ctx.fillRect(0, farY, width, height - farY);
  for (let x = -4; x < width + 8; x += 5 + Math.floor(Math.random() * 6)) {
    drawPine(ctx, x, farY + Math.floor(Math.random() * 3), 9 + Math.floor(Math.random() * 13), silhouette);
  }

  // Ближний лес — группы деталированных сосен на своей полосе земли.
  const midY = Math.round(height * 0.58);
  ctx.fillStyle = palette.midGround;
  ctx.fillRect(0, midY, width, height - midY);
  const pine = {
    foliage: palette.pineFoliage,
    shade: palette.pineShade,
    light: palette.pineLight,
    outline: palette.pineOutline,
    trunk: palette.trunk,
    trunkDark: palette.trunkDark,
  };
  const groups = 5;
  for (let g = 0; g < groups; g++) {
    const center = ((g + 0.5) / groups) * width + (Math.random() - 0.5) * 50;
    const count = 2 + Math.floor(Math.random() * 3);
    // Сзади выше, спереди ниже — рисуем от дальних к ближним.
    for (let i = 0; i < count; i++) {
      const x = center + (i - count / 2) * (10 + Math.random() * 6);
      drawPine(ctx, x, midY + 1 + Math.floor(Math.random() * 3), 26 + Math.floor(Math.random() * 26), pine);
    }
  }
  return canvas;
}

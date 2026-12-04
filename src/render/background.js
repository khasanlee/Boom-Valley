// Фон в стиле пиксель-арт: небо полосами (с солнцем, луной или звёздами), облака, которые
// плывут по ветру, пейзаж карты (лес, пустыня, горы, вулкан, руины) и погода (снег, искры).
// Фон декоративный и на игру не влияет.
//
// Небо и пейзаж рисуются один раз в отдельные слои; каждый кадр двигаются только облака и погода.

import { mixHex } from '../core/color.js';
import { createLayer, pixelCircle } from './pixel.js';
import { SCENERY } from './scenery/index.js';
import { createCloudSprite } from './sprites/cloud.js';

const SKY_BANDS = 6;
const WEATHER_PARTICLES = { snow: 70, embers: 26 };

export class Background {
  /**
   * @param {object} map карта: палитра, вид пейзажа (scenery) и погода (weather)
   * @param {number} width ширина холста низкого разрешения
   * @param {number} height высота холста низкого разрешения
   */
  constructor(map, width, height) {
    const { palette } = map;
    this.width = width;
    this.height = height;
    this.weather = map.weather;
    this.palette = palette;

    this.sky = createSkyLayer(palette, width, height);
    const scenery = createLayer(width, height);
    (SCENERY[map.scenery] ?? SCENERY.pines)(scenery.ctx, palette, width, height);
    this.scenery = scenery.canvas;

    const cloudCount = palette.cloudCount ?? 5;
    this.clouds = Array.from({ length: cloudCount }, (_, i) => ({
      sprite: createCloudSprite(Math.round(50 + Math.random() * 70), palette),
      x: (i / cloudCount) * width + Math.random() * 40,
      // Облака не заслоняют луну и солнце: держим их ниже, если на небе светило.
      y: Math.round((palette.moon || palette.sun ? 70 : 18) + Math.random() * height * 0.25),
      depth: 0.5 + Math.random() * 0.8, // дальние облака двигаются медленнее
    }));

    this.particles = Array.from({ length: WEATHER_PARTICLES[this.weather] ?? 0 }, () => this.spawnParticle(true));
  }

  /** Снежинка падает сверху; искра поднимается снизу. scatter — разбросать по всему экрану (в начале). */
  spawnParticle(scatter = false) {
    const embers = this.weather === 'embers';
    return {
      x: Math.random() * this.width,
      y: scatter ? Math.random() * this.height : embers ? this.height + 2 : -2,
      speed: embers ? -(8 + Math.random() * 14) : 8 + Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
      big: Math.random() < 0.25,
    };
  }

  /** Облака и погода движутся по ветру (небольшая базовая скорость, чтобы не стояли в штиль). */
  update(dt, windAccel) {
    const speed = windAccel * 0.3 + Math.sign(windAccel || 1) * 3;
    for (const cloud of this.clouds) {
      cloud.x += speed * cloud.depth * dt;
      const w = cloud.sprite.width;
      if (cloud.x > this.width + 10) cloud.x -= this.width + w + 20;
      if (cloud.x < -w - 10) cloud.x += this.width + w + 20;
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.phase += dt * 2;
      p.y += p.speed * dt;
      p.x += (windAccel * 0.15 + Math.sin(p.phase) * 4) * dt;
      if (p.x < -2) p.x += this.width + 4;
      if (p.x > this.width + 2) p.x -= this.width + 4;
      const gone = this.weather === 'embers' ? p.y < this.height * 0.3 : p.y > this.height;
      if (gone) this.particles[i] = this.spawnParticle();
    }
  }

  draw(ctx) {
    ctx.drawImage(this.sky, 0, 0);
    for (const cloud of this.clouds) ctx.drawImage(cloud.sprite, Math.round(cloud.x), cloud.y);
    ctx.drawImage(this.scenery, 0, 0);
  }

  /** Погода поверх всего поля (рисуется после земли и танков). */
  drawWeather(ctx) {
    if (this.particles.length === 0) return;
    const embers = this.weather === 'embers';
    ctx.save();
    for (const p of this.particles) {
      if (embers) {
        // Искра тускнеет, поднимаясь.
        ctx.globalAlpha = Math.max(0, Math.min(1, (p.y / this.height - 0.3) * 1.6));
        ctx.fillStyle = Math.sin(p.phase * 3) > 0 ? '#f6d58e' : '#ef8a5c';
      } else {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#ffffff';
      }
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.big ? 2 : 1, p.big ? 2 : 1);
    }
    ctx.restore();
  }
}

/** Небо: несколько полос от тёмной к светлой, на стыках — шахматный дизеринг; солнце, луна, звёзды. */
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

  if (palette.stars) {
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = Math.random() < 0.2 ? '#f6d58e' : '#dfe6f5';
      ctx.globalAlpha = 0.4 + Math.random() * 0.6;
      ctx.fillRect(Math.floor(Math.random() * width), Math.floor(Math.random() * height * 0.5), 1, 1);
    }
    ctx.globalAlpha = 1;
  }
  if (palette.sun) {
    const [x, y] = [Math.round(width * 0.64), Math.round(height * 0.12)];
    pixelCircle(ctx, x, y, 22, mixHex(palette.sun, palette.skyTop, 0.5)); // мягкое сияние
    pixelCircle(ctx, x, y, 15, palette.sun);
  }
  if (palette.moon) {
    // Полумесяц: круг луны, сверху — круг цвета неба со сдвигом.
    const [x, y] = [Math.round(width * 0.64), Math.round(height * 0.11)];
    pixelCircle(ctx, x, y, 13, palette.moon);
    pixelCircle(ctx, x + 7, y - 4, 10, palette.skyTop);
  }
  return canvas;
}

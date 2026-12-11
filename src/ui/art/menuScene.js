// Ночная долина за главным меню: небо со звёздами и луной, слои холмов с соснами,
// два танка на краях. Изредка один из них стреляет — снаряд летит дугой и лопается над долиной.
// Рисуется крупными пикселями (1 пиксель сцены = SCALE пикселей экрана), как и само поле.
// Если в системе включено «уменьшить движение», сцена неподвижна.

import { PLAYERS } from '../../config.js';
import { createRandom } from '../../core/random.js';
import { getTankSprite, TANK_SPRITE_HEIGHT, TANK_SPRITE_WIDTH } from '../../render/sprites/tankSprite.js';

const SCALE = 3;
const OUTLINE = '#2a160c';

const SKY = ['#1b2720', '#1e2b23', '#212f26', '#25342a', '#2a3a2e', '#2f4033', '#354738'];
const STAR_COLORS = ['#c9d6b8', '#9fb8a3', '#f6d58e'];
const FAR_RIDGE = '#2a3c2f';
const PINE = '#24352a';
const MID_HILLS = '#304836';
const GRASS_LIGHT = '#82b089';
const GRASS = '#4f7a46';
const DIRT = '#5b3d28';
const DIRT_DARK = '#51362a';
const FIRE = ['#ffe9a8', '#f6d58e', '#ef9a5c', '#e8625a'];
const SMOKE = '#7f8b85';

const SHOT_EVERY = [4, 7]; // пауза между выстрелами, сек
const GRAVITY = 70; // px сцены / с²
const PUFF_TIME = 0.7;

export class MenuScene {
  /** @param {HTMLCanvasElement} canvas холст на весь экран (растягивается без сглаживания) */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.running = false;
    this.shell = null;
    this.puff = null;
    this.nextShot = 2;
    this.rng = createRandom(7); // одна и та же долина при каждом запуске
    window.addEventListener('resize', () => this.layout());
    this.layout();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const frame = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.update(dt);
      this.draw();
      if (!this.still) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  stop() {
    this.running = false;
  }

  /** Размер под окно и заново нарисованный неподвижный фон. */
  layout() {
    const w = Math.ceil(window.innerWidth / SCALE);
    const h = Math.ceil(window.innerHeight / SCALE);
    this.canvas.width = w;
    this.canvas.height = h;
    this.w = w;
    this.h = h;
    this.backdrop = this.paintBackdrop(w, h);
    this.shell = null; // долина перерисована под новый размер — летящий снаряд больше не на месте
    this.puff = null;
    this.draw();
  }

  // ─── Неподвижный фон ───

  paintBackdrop(w, h) {
    const layer = document.createElement('canvas');
    layer.width = w;
    layer.height = h;
    const ctx = layer.getContext('2d');
    const rng = createRandom(7);

    // Небо полосами: к горизонту светлее.
    const skyBottom = Math.round(h * 0.72);
    SKY.forEach((color, i) => {
      const y0 = Math.round((skyBottom * i) / SKY.length);
      ctx.fillStyle = color;
      ctx.fillRect(0, y0, w, skyBottom - y0);
    });

    // Звёзды — только в верхней половине неба.
    for (let i = 0; i < w / 6; i++) {
      ctx.fillStyle = STAR_COLORS[rng.int(0, STAR_COLORS.length - 1)];
      ctx.fillRect(rng.int(0, w), rng.int(0, Math.round(h * 0.4)), 1, 1);
    }

    // Луна с ореолом и парой кратеров.
    const moon = { x: Math.round(w * 0.83), y: Math.round(h * 0.16), r: 9 };
    disc(ctx, moon.x, moon.y, moon.r + 4, '#2c3d31');
    disc(ctx, moon.x, moon.y, moon.r, '#e9e4c4');
    disc(ctx, moon.x - 3, moon.y - 2, 2, '#cfc9a6');
    disc(ctx, moon.x + 3, moon.y + 3, 1.5, '#cfc9a6');

    // Дальний хребет и сосны на нём.
    const far = (x) => h * 0.6 + Math.sin(x * 0.021) * h * 0.04 + Math.sin(x * 0.057 + 1) * h * 0.015;
    fillBelow(ctx, w, h, far, FAR_RIDGE);
    for (let x = rng.int(2, 8); x < w; x += rng.int(5, 14)) pine(ctx, x, Math.round(far(x)) + 1, rng.int(6, 11));

    // Средние холмы.
    const mid = (x) => h * 0.7 + Math.sin(x * 0.015 + 2) * h * 0.035 + Math.sin(x * 0.043) * h * 0.012;
    fillBelow(ctx, w, h, mid, MID_HILLS);

    // Ближняя долина: высоко у краёв (там танки), низко посередине.
    this.ground = (x) => {
      const t = x / w;
      const bowl = (Math.cos(t * Math.PI * 2) + 1) / 2; // 1 у краёв, 0 в середине
      return Math.round(h * 0.86 - bowl * h * 0.12 + Math.sin(x * 0.05) * 2);
    };
    for (let x = 0; x < w; x++) {
      const top = this.ground(x);
      // Пласты земли — волнистые полосы двух оттенков, как на поле боя.
      const wave = Math.round(Math.sin(x * 0.06) * 2 + Math.sin(x * 0.17) * 1);
      for (let y = top; y < h; y++) {
        ctx.fillStyle = Math.floor((y + wave) / 7) % 2 === 0 ? DIRT : DIRT_DARK;
        ctx.fillRect(x, y, 1, 1);
      }
      ctx.fillStyle = GRASS;
      ctx.fillRect(x, top, 1, 3);
      ctx.fillStyle = GRASS_LIGHT;
      ctx.fillRect(x, top, 1, 1);
    }

    // Танки на краях смотрят друг на друга.
    this.tanks = [
      { x: Math.round(w * 0.055), player: PLAYERS[0], dir: 1 },
      { x: Math.round(w * 0.945), player: PLAYERS[1], dir: -1 },
    ];
    for (const tank of this.tanks) {
      tank.y = this.ground(tank.x);
      drawTank(ctx, tank);
    }
    return layer;
  }

  // ─── Движение: редкий выстрел ───

  update(dt) {
    if (this.still) return;
    if (this.shell) {
      const s = this.shell;
      s.vy += GRAVITY * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 30) s.trail.shift();
      if (s.vy > 0 && s.y >= this.ground(Math.round(s.x)) - 4) {
        this.puff = { x: s.x, y: s.y, age: 0 };
        this.shell = null;
      }
    } else {
      this.nextShot -= dt;
      if (this.nextShot <= 0) this.fire();
    }
    if (this.puff) {
      this.puff.age += dt;
      if (this.puff.age > PUFF_TIME) this.puff = null;
    }
  }

  /**
   * Выстрел из случайного танка через всю долину: высокая дуга над табличками меню,
   * снаряд падает прямо на танк на другом краю или чуть за ним — там его вспышку видно.
   */
  fire() {
    const tank = this.rng.pick(this.tanks);
    const enemy = this.tanks.find((t) => t !== tank);
    const start = barrelTip(tank);
    const targetX = enemy.x + tank.dir * this.rng.range(-3, 10);
    const targetY = this.ground(Math.round(targetX)) - 4; // на уровне корпуса
    const apexY = this.h * this.rng.range(0.02, 0.06); // выше вывески
    const vy = -Math.sqrt(2 * GRAVITY * (start.y - apexY));
    const time = -vy / GRAVITY + Math.sqrt((2 * (targetY - apexY)) / GRAVITY);
    this.shell = { x: start.x, y: start.y, vx: (targetX - start.x) / time, vy, trail: [] };
    this.nextShot = this.rng.range(...SHOT_EVERY);
  }

  draw() {
    const { ctx } = this;
    ctx.drawImage(this.backdrop, 0, 0);
    if (this.shell) {
      // Пунктирный след и сам снаряд — светится в темноте, как трассер.
      this.shell.trail.forEach((p, i) => {
        if (i % 3 !== 0) return;
        ctx.fillStyle = '#9fb8a3';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      });
      const x = Math.round(this.shell.x);
      const y = Math.round(this.shell.y);
      ctx.fillStyle = FIRE[2];
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
      ctx.fillStyle = FIRE[0];
      ctx.fillRect(x, y, 1, 1);
    }
    if (this.puff) {
      // Вспышка, которая превращается в дымок и тает.
      const t = this.puff.age / PUFF_TIME;
      const r = 2 + t * 7;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      if (t < 0.45) {
        disc(ctx, this.puff.x, this.puff.y - r * 0.6, r, FIRE[3]);
        disc(ctx, this.puff.x, this.puff.y - r * 0.6, r * 0.7, FIRE[2]);
        disc(ctx, this.puff.x, this.puff.y - r * 0.6, r * 0.4, FIRE[0]);
      } else {
        disc(ctx, this.puff.x, this.puff.y - r, r * 0.8, SMOKE);
      }
      ctx.restore();
    }
  }
}

// ─── Рисование ───

/** Залить всё ниже линии height(x). */
function fillBelow(ctx, w, h, height, color) {
  ctx.fillStyle = color;
  for (let x = 0; x < w; x++) {
    const top = Math.round(height(x));
    ctx.fillRect(x, top, 1, h - top);
  }
}

/** Пиксельный круг. */
function disc(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) {
    const half = Math.floor(Math.sqrt(Math.max(0, r * r - y * y)));
    ctx.fillRect(Math.round(cx) - half, Math.round(cy) + y, half * 2 + 1, 1);
  }
}

/** Силуэт сосны: ярусы, сужающиеся кверху. */
function pine(ctx, x, baseY, height) {
  ctx.fillStyle = PINE;
  for (let i = 0; i < height; i++) {
    const half = Math.floor(((height - i) / height) * (height / 3)) + (i % 3 === 0 ? 1 : 0);
    ctx.fillRect(x - half, baseY - i, half * 2 + 1, 1);
  }
}

/** Конец ствола: ствол смотрит вверх, в сторону долины. */
function barrelTip(tank) {
  const pivotY = tank.y - TANK_SPRITE_HEIGHT + 2;
  return { x: tank.x + tank.dir * 9, y: pivotY - 7 };
}

function drawTank(ctx, tank) {
  const { x, y, dir, player } = tank;
  const pivotY = y - TANK_SPRITE_HEIGHT + 2;
  const tip = barrelTip(tank);
  // Ствол: контур в 3 пикселя и цветная середина.
  for (let i = 0; i <= 9; i++) {
    const px = Math.round(x + ((tip.x - x) * i) / 9);
    const py = Math.round(pivotY + ((tip.y - pivotY) * i) / 9);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(px - 1, py - 1, 3, 3);
  }
  for (let i = 0; i <= 9; i++) {
    ctx.fillStyle = player.dark;
    ctx.fillRect(Math.round(x + ((tip.x - x) * i) / 9), Math.round(pivotY + ((tip.y - pivotY) * i) / 9), 1, 1);
  }
  const sprite = getTankSprite(player, OUTLINE);
  ctx.drawImage(sprite, x - Math.floor(TANK_SPRITE_WIDTH / 2), y - TANK_SPRITE_HEIGHT + 1);
}

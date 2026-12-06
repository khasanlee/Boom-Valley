// Разрушаемая местность.
// Земля хранится в полном разрешении (1280×720), а на экран выводится уменьшенной вдвое
// без сглаживания — поэтому все узоры рассчитаны блоками 2×2.
// Земля хранится как маска: для каждого пикселя 1 — земля, 0 — воздух.
// Вторая маска hard — прочный камень: он тоже земля, но взрывы и туннели его не разрушают.
// Картинка земли рисуется попиксельно в отдельный canvas и перерисовывается
// только в тех столбцах, которые изменились (после взрыва).

import { hexToPixel, hexToRgb, rgbToPixel } from '../core/color.js';

const GRASS_DEPTH = 12; // толщина слоя травы от исходной поверхности, px
const GRASS_LIGHT_DEPTH = 6; // светлая полоска травы сверху, px
const DIRT_BAND_HEIGHT = 24; // высота «полосок» грунта, px
const SCORCH_WIDTH = 0.35; // ширина подпалины вокруг воронки — доля радиуса
const SCORCH_MIN = 6; // и не меньше, px
const BURNT_SHADE = 0.45; // насколько подпалина темнее земли: 0 — как была, 1 — цвет контура

export class Terrain {
  constructor(width, height, palette) {
    this.width = width;
    this.height = height;
    this.mask = new Uint8Array(width * height);
    this.hard = new Uint8Array(width * height); // 1 — неразрушимый камень
    // Подпалины вокруг воронок: 0 — нет, 1 — лёгкая, 2 — сильная (у самого края воронки).
    this.burn = new Uint8Array(width * height);
    // Исходная линия поверхности: трава растёт только возле неё,
    // а стенки воронок рисуются как голый грунт.
    this.grassLine = new Float32Array(width);

    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d');
    this.image = this.ctx.createImageData(width, height);
    this.pixels = new Uint32Array(this.image.data.buffer);

    this.colors = {
      outline: hexToPixel(palette.terrainOutline),
      grassLight: hexToPixel(palette.grassLight),
      grass: hexToPixel(palette.grass),
      dirt: hexToPixel(palette.dirt),
      dirtDark: hexToPixel(palette.dirtDark),
      speck: hexToPixel(palette.speck),
      rock: hexToPixel(palette.rock ?? '#9aa39f'),
      rockLight: hexToPixel(palette.rockLight ?? '#bcc4c0'),
      rockDark: hexToPixel(palette.rockDark ?? '#7a8480'),
    };
    // Обожжённые варианты цветов земли: смешаны с цветом контура.
    const burnt = (hex, t) => rgbToPixel(mixRgb(hexToRgb(hex), hexToRgb(palette.terrainOutline), t));
    this.burnt = new Map();
    for (const key of ['grassLight', 'grass', 'dirt', 'dirtDark', 'speck']) {
      this.burnt.set(this.colors[key], [burnt(palette[key], BURNT_SHADE * 0.55), burnt(palette[key], BURNT_SHADE)]);
    }
  }

  /** Прочный камень в этой точке? */
  isHard(x, y) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return false;
    return this.hard[y * this.width + x] === 1;
  }

  /**
   * Положить неразрушимый камень: круг с неровным краем (радиус «гуляет» по углу).
   * @param {number[]} bumps коэффициенты неровности края, по одному на сектор
   */
  addRock(cx, cy, radius, bumps) {
    const { width, height, mask, hard } = this;
    const reach = radius * 1.25;
    const x0 = Math.max(0, Math.floor(cx - reach));
    const x1 = Math.min(width - 1, Math.ceil(cx + reach));
    const y0 = Math.max(0, Math.floor(cy - reach));
    const y1 = Math.min(height - 1, Math.ceil(cy + reach));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const angle = Math.atan2(y - cy, x - cx) + Math.PI; // 0..2π
        const sector = (angle / (Math.PI * 2)) * bumps.length;
        const i = Math.floor(sector) % bumps.length;
        const j = (i + 1) % bumps.length;
        const k = bumps[i] + (bumps[j] - bumps[i]) * (sector - Math.floor(sector)); // плавно между секторами
        if (Math.hypot(x - cx, (y - cy) * 1.15) <= radius * k) {
          mask[y * width + x] = 1;
          hard[y * width + x] = 1;
        }
      }
    }
    this.redraw(x0 - 3, x1 + 3);
  }

  /** Заполнить землю по карте высот (всё ниже линии — земля). */
  fillFromHeights(heights) {
    const { width, height, mask } = this;
    for (let x = 0; x < width; x++) {
      this.grassLine[x] = heights[x];
      for (let y = Math.max(0, Math.round(heights[x])); y < height; y++) {
        mask[y * width + x] = 1;
      }
    }
    this.redraw();
  }

  /** Есть ли земля в точке. За нижним краем — всегда земля, за боковыми и верхним — воздух. */
  isSolid(x, y) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || x >= this.width || y < 0) return false;
    if (y >= this.height) return true;
    return this.mask[y * this.width + x] === 1;
  }

  /** Первая точка земли в столбце x, если идти вниз от fromY. Если земли нет — высота мира. */
  surfaceY(x, fromY = 0) {
    x = Math.floor(x);
    if (x < 0 || x >= this.width) return this.height;
    for (let y = Math.max(0, Math.floor(fromY)); y < this.height; y++) {
      if (this.mask[y * this.width + x]) return y;
    }
    return this.height;
  }

  /**
   * Вырезать круг (воронку от взрыва).
   * @param {{scorch?: boolean}} options scorch — обжечь землю вокруг воронки (взрыв, а не туннель)
   */
  carveCircle(cx, cy, radius, { scorch = false } = {}) {
    const { width, height, mask } = this;
    const r2 = radius * radius;
    const reach = scorch ? radius + Math.max(SCORCH_MIN, radius * SCORCH_WIDTH) : radius;
    if (scorch) this.scorchRing(cx, cy, radius, reach);
    const x0 = Math.max(0, Math.floor(cx - reach));
    const x1 = Math.min(width - 1, Math.ceil(cx + reach));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const y1 = Math.min(height - 1, Math.ceil(cy + radius));

    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const i = y * width + x;
        if (dx * dx + dy * dy <= r2 && !this.hard[i]) mask[i] = 0; // камень не разрушается
      }
    }
    // +3 столбца по краям: у соседей мог появиться новый контур (он проверяется на 2 px вбок).
    this.redraw(x0 - 3, x1 + 3);
  }

  /**
   * Подпалина: кольцо от radius до reach вокруг центра. Край неровный, к внешней стороне — реже
   * (шахматкой блоками 2×2, как остальной пиксель-арт). Камень не обжигается.
   */
  scorchRing(cx, cy, radius, reach) {
    const { width, height, burn, hard } = this;
    const x0 = Math.max(0, Math.floor(cx - reach));
    const x1 = Math.min(width - 1, Math.ceil(cx + reach));
    const y0 = Math.max(0, Math.floor(cy - reach));
    const y1 = Math.min(height - 1, Math.ceil(cy + reach));
    const band = reach - radius;
    for (let y = y0; y <= y1; y++) {
      const by = y >> 1;
      for (let x = x0; x <= x1; x++) {
        const i = y * width + x;
        if (hard[i]) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (d < radius - 2 || d > reach) continue;
        const bx = x >> 1;
        const t = (d - radius) / band; // 0 у края воронки, 1 снаружи
        const ragged = (pixelHash(bx, by) % 100) / 100;
        if (t > 0.35 + ragged * 0.65) continue; // неровный внешний край
        const level = t < 0.3 + ragged * 0.2 ? 2 : (bx + by) & 1 ? 1 : 0;
        if (level > burn[i]) burn[i] = level;
      }
    }
  }

  /** Насыпать круг земли (Насыпь). Трава на новой земле не растёт — там голый грунт. */
  addCircle(cx, cy, radius) {
    const { width, height, mask } = this;
    const r2 = radius * radius;
    const x0 = Math.max(0, Math.floor(cx - radius));
    const x1 = Math.min(width - 1, Math.ceil(cx + radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const y1 = Math.min(height - 1, Math.ceil(cy + radius));

    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy <= r2) {
          mask[y * width + x] = 1;
          this.burn[y * width + x] = 0; // свежая земля — не обожжённая
        }
      }
    }
    this.redraw(x0 - 3, x1 + 3);
  }

  /** Вырезать прямоугольник (яма под танком в зыбучем песке). Камень не трогается. */
  carveRect(x, y, w, h) {
    const { width, height, mask, hard } = this;
    const x0 = Math.max(0, Math.floor(x));
    const x1 = Math.min(width - 1, Math.ceil(x + w) - 1);
    const y0 = Math.max(0, Math.floor(y));
    const y1 = Math.min(height - 1, Math.ceil(y + h) - 1);
    for (let yy = y0; yy <= y1; yy++) {
      for (let xx = x0; xx <= x1; xx++) {
        const i = yy * width + xx;
        if (!hard[i]) mask[i] = 0;
      }
    }
    this.redraw(x0 - 3, x1 + 3);
  }

  /** Насыпать прямоугольник земли (Стена). x, y — левый верхний угол. */
  addRect(x, y, w, h) {
    const { width, height, mask } = this;
    const x0 = Math.max(0, Math.floor(x));
    const x1 = Math.min(width - 1, Math.ceil(x + w) - 1);
    const y0 = Math.max(0, Math.floor(y));
    const y1 = Math.min(height - 1, Math.ceil(y + h) - 1);
    for (let yy = y0; yy <= y1; yy++) {
      mask.fill(1, yy * width + x0, yy * width + x1 + 1);
      this.burn.fill(0, yy * width + x0, yy * width + x1 + 1);
    }
    this.redraw(x0 - 3, x1 + 3);
  }

  /** Перерисовать столбцы от x0 до x1 включительно. */
  redraw(x0 = 0, x1 = this.width - 1) {
    x0 = Math.max(0, x0);
    x1 = Math.min(this.width - 1, x1);
    for (let x = x0; x <= x1; x++) this.paintColumn(x);
    this.ctx.putImageData(this.image, 0, 0, x0, 0, x1 - x0 + 1, this.height);
  }

  paintColumn(x) {
    const { width, height, mask, pixels, colors, grassLine } = this;
    // Узоры считаются блоками 2×2: на экране один блок = один пиксель пиксель-арта.
    const bx = x >> 1;
    const grassTop = grassLine[x];
    const grassDepth = GRASS_DEPTH + (pixelHash(bx, 0) % 3) * 2; // неровный нижний край травы
    const bandOffset = Math.round(Math.sin(bx * 0.06) * 3) * 2; // полосы грунта слегка волнистые

    for (let y = 0; y < height; y++) {
      const i = y * width + x;
      if (!mask[i]) {
        pixels[i] = 0; // прозрачный пиксель — видно небо
        continue;
      }

      if (this.hard[i]) {
        pixels[i] = this.rockPixel(x, y);
        continue;
      }

      if (this.isEdge(x, y)) {
        pixels[i] = colors.outline;
        continue;
      }
      const color = this.groundPixel(x, y, y - grassTop, grassDepth, bx, bandOffset);
      pixels[i] = this.burn[i] ? this.burnt.get(color)[this.burn[i] - 1] : color;
    }
  }

  /** Цвет земли внутри (не на контуре): трава у поверхности, ниже — полосы грунта с камушками. */
  groundPixel(x, y, depth, grassDepth, bx, bandOffset) {
    const { colors } = this;
    // depth < 0 — земля выше исходной травы (Насыпь, Стена): там голый грунт.
    if (depth >= 0 && depth < GRASS_LIGHT_DEPTH) return colors.grassLight;
    if (depth >= 0 && depth < grassDepth) return colors.grass;
    const by = y >> 1;
    if (pixelHash(bx, by) % 31 === 0) return colors.speck; // редкие камушки
    const shifted = y + bandOffset;
    const band = Math.floor(shifted / DIRT_BAND_HEIGHT);
    let dark = band & 1;
    // На стыке полос — шахматный дизеринг, как в пиксель-арте.
    if (shifted - band * DIRT_BAND_HEIGHT < 4 && (bx + by) & 1) dark ^= 1;
    return dark ? colors.dirtDark : colors.dirt;
  }

  /** Цвет пикселя камня: контур по краю, блик сверху-слева, тень снизу-справа, редкие трещинки. */
  rockPixel(x, y) {
    const { colors } = this;
    const bx = x & ~1; // блоки 2×2, как у остальной земли
    const by = y & ~1;
    const rockAt = (dx, dy) => this.isHard(bx + dx, by + dy);
    if (!rockAt(-2, 0) || !rockAt(2, 0) || !rockAt(0, -2) || !rockAt(0, 2)) return colors.outline;
    if (!rockAt(-6, -6) || !rockAt(0, -6)) return colors.rockLight;
    if (!rockAt(6, 6) || !rockAt(0, 8)) return colors.rockDark;
    if (pixelHash(bx >> 1, by >> 1) % 23 === 0) return colors.rockDark;
    return colors.rock;
  }

  /** Пиксель земли на границе с воздухом — рисуем его контуром (толщиной в 2 px = 1 пиксель на экране). */
  isEdge(x, y) {
    if (!this.isSolid(x, y - 1) || !this.isSolid(x, y - 2)) return true;
    // Боковые края мира не проверяем, чтобы вдоль рамки экрана не было обводки.
    for (const dx of [-2, -1, 1, 2]) {
      const nx = x + dx;
      if (nx >= 0 && nx < this.width && !this.isSolid(nx, y)) return true;
    }
    return false;
  }
}

function mixRgb(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

/** Детерминированный «шум» для пикселя — одинаковый при каждой перерисовке. */
function pixelHash(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

// Разрушаемая местность.
// Земля хранится как маска: для каждого пикселя 1 — земля, 0 — воздух.
// Картинка земли рисуется попиксельно в отдельный canvas и перерисовывается
// только в тех столбцах, которые изменились (после взрыва).

import { hexToPixel } from '../core/color.js';

const GRASS_DEPTH = 12; // толщина слоя травы от исходной поверхности, px
const GRASS_LIGHT_DEPTH = 5; // светлая полоска травы сверху, px
const DIRT_BAND_HEIGHT = 22; // высота «полосок» грунта, px

export class Terrain {
  constructor(width, height, palette) {
    this.width = width;
    this.height = height;
    this.mask = new Uint8Array(width * height);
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
    };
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

  /** Вырезать круг (воронку от взрыва). */
  carveCircle(cx, cy, radius) {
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
        if (dx * dx + dy * dy <= r2) mask[y * width + x] = 0;
      }
    }
    // +2 столбца по краям: у соседей мог появиться новый контур.
    this.redraw(x0 - 2, x1 + 2);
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
    const grassTop = grassLine[x];
    const bandOffset = Math.sin(x * 0.03) * 5; // полоски грунта слегка волнистые

    for (let y = 0; y < height; y++) {
      const i = y * width + x;
      if (!mask[i]) {
        pixels[i] = 0; // прозрачный пиксель — видно небо
        continue;
      }

      if (this.isEdge(x, y)) {
        pixels[i] = colors.outline;
      } else if (y < grassTop + GRASS_LIGHT_DEPTH) {
        pixels[i] = colors.grassLight;
      } else if (y < grassTop + GRASS_DEPTH) {
        pixels[i] = colors.grass;
      } else if (pixelHash(x, y) % 23 === 0) {
        pixels[i] = colors.speck; // редкие камушки в грунте
      } else {
        const band = Math.floor((y + bandOffset) / DIRT_BAND_HEIGHT) & 1;
        pixels[i] = band ? colors.dirtDark : colors.dirt;
      }
    }
  }

  /** Пиксель земли на границе с воздухом — рисуем его контуром (мультяшная обводка). */
  isEdge(x, y) {
    if (!this.isSolid(x, y - 1) || !this.isSolid(x, y - 2)) return true;
    // Боковые края мира не проверяем, чтобы вдоль рамки экрана не было обводки.
    if (x > 0 && !this.isSolid(x - 1, y)) return true;
    if (x < this.width - 1 && !this.isSolid(x + 1, y)) return true;
    return false;
  }
}

/** Детерминированный «шум» для пикселя — одинаковый при каждой перерисовке. */
function pixelHash(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

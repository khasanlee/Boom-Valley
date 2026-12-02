// Крошечный пиксельный шрифт 3×5 для цифр на поле (урон, сила).
// Обычный шрифт на холсте низкого разрешения размывается, а этот остаётся чётким.

const GLYPHS = {
  0: ['111', '101', '101', '101', '111'],
  1: ['010', '110', '010', '010', '111'],
  2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '011', '001', '111'],
  4: ['101', '101', '111', '001', '001'],
  5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'],
  7: ['111', '001', '010', '010', '010'],
  8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'],
  '-': ['000', '000', '111', '000', '000'],
  '+': ['000', '010', '111', '010', '000'],
};

const GLYPH_WIDTH = 3;
const GLYPH_HEIGHT = 5;
const SPACING = 1;

/** Ширина текста в пикселях при данном масштабе. */
export function measurePixelText(text, scale = 1) {
  return (text.length * (GLYPH_WIDTH + SPACING) - SPACING) * scale;
}

/**
 * Нарисовать текст с центром в (x, y).
 * @param {string} outline цвет обводки (1 пиксель вокруг каждой буквы) или null
 */
export function drawPixelText(ctx, text, x, y, { color, outline = null, scale = 1 }) {
  const width = measurePixelText(text, scale);
  const left = Math.round(x - width / 2);
  const top = Math.round(y - (GLYPH_HEIGHT * scale) / 2);

  const paint = (fill, grow) => {
    ctx.fillStyle = fill;
    [...text].forEach((char, i) => {
      const glyph = GLYPHS[char];
      if (!glyph) return;
      const gx = left + i * (GLYPH_WIDTH + SPACING) * scale;
      for (let row = 0; row < GLYPH_HEIGHT; row++) {
        for (let col = 0; col < GLYPH_WIDTH; col++) {
          if (glyph[row][col] !== '1') continue;
          ctx.fillRect(gx + col * scale - grow, top + row * scale - grow, scale + grow * 2, scale + grow * 2);
        }
      }
    });
  };

  if (outline) paint(outline, 1);
  paint(color, 0);
}

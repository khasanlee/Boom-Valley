// Пиксельная деревянная табличка с лианами — фон для кнопок и панелей.
//
// Картинка маленькая (28×20) и строится кодом: толстая рамка из бревна + доски внутри,
// а по углам — пучки листьев, нарисованные вручную «картой» из символов.
// CSS растягивает картинку как «9-slice» (border-image): углы не тянутся,
// края и середина повторяются — поэтому одна табличка подходит для кнопки любой ширины.

const WIDTH = 28;
const HEIGHT = 20;

/** Сколько пикселей картинки занимают углы (для border-image-slice). */
export const WOOD_SLICE = 8;

const COLORS = {
  k: '#2a160c', // контур
  O: '#eaa458', // светлое дерево рамки
  o: '#c97830', // дерево рамки
  r: '#8c4a1c', // тёмное дерево рамки
  g: '#3f7a2a', // стебель
  l: '#6fae3a', // лист
  G: '#a8d85a', // светлый лист
};

// Доски: обычная табличка и «выбранная» (светлее).
const PLANKS = {
  normal: { h: '#5e3d28', p: '#4f3220', P: '#3b2417' },
  active: { h: '#7a5434', p: '#6a4529', P: '#4f3220' },
};

// Пучок листьев для левого верхнего угла (8×8). «.» — не трогать то, что под ним.
// Для остальных углов картинка зеркалится.
const CORNER_VINE = [
  '..gG....',
  '.gGlg.l.',
  'lgGgGgl.',
  'gGl..gG.',
  '.gl...g.',
  'lG......',
  '.g......',
  '.l......',
];

/** Детерминированный «шум» — чтобы текстура дерева была одинаковой при каждом запуске. */
function noise(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Цвет пикселя рамки и досок (без листьев). */
function woodPixel(x, y, planks) {
  const right = WIDTH - 1 - x;
  const bottom = HEIGHT - 1 - y;
  const ring = Math.min(x, y, right, bottom); // насколько пиксель далеко от края
  const lit = y === ring || x === ring; // верх и левая сторона освещены

  if (ring === 0) return (x === 0 || right === 0) && (y === 0 || bottom === 0) ? null : COLORS.k;
  if (ring === 1) return lit ? COLORS.O : COLORS.r;
  if (ring === 2) return noise(x, y) % 7 === 0 ? COLORS.r : COLORS.o; // волокна дерева
  if (ring === 3) return lit ? COLORS.o : COLORS.r;
  if (ring === 4) return COLORS.k;

  // Доски: светлая полоса сверху, щели между досками каждые 5 строк, редкие трещины.
  if (y === 5) return planks.h;
  if ((y - 5) % 5 === 4) return planks.P;
  return noise(x, y) % 11 === 0 ? planks.P : planks.p;
}

function renderWood(planks) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');

  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const color = woodPixel(x, y, planks);
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // Листья во всех четырёх углах (зеркально).
  const size = CORNER_VINE.length;
  CORNER_VINE.forEach((row, cy) => {
    [...row].forEach((symbol, cx) => {
      if (!COLORS[symbol]) return;
      ctx.fillStyle = COLORS[symbol];
      ctx.fillRect(cx, cy, 1, 1); // левый верхний
      ctx.fillRect(WIDTH - 1 - cx, HEIGHT - 1 - cy, 1, 1); // правый нижний
      if (cy < size - 3) {
        // В двух других углах — пучок поменьше.
        ctx.fillRect(WIDTH - 1 - cx, cy, 1, 1); // правый верхний
        ctx.fillRect(cx, HEIGHT - 1 - cy, 1, 1); // левый нижний
      }
    });
  });

  return canvas.toDataURL();
}

/** Нарисовать таблички и отдать их в CSS как переменные --wood и --wood-active. */
export function installWoodArt(root = document.documentElement) {
  root.style.setProperty('--wood', `url(${renderWood(PLANKS.normal)})`);
  root.style.setProperty('--wood-active', `url(${renderWood(PLANKS.active)})`);
}

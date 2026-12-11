// Отрисовка опасностей карты: зыбучий песок, вулканы, сосульки, курицы — и ящиков с припасами.
// Слой 'ground' рисуется сразу после земли, 'sky' — поверх снарядов.

import { OUTLINE_COLOR } from '../config.js';
import { CRATE } from '../world/crates.js';
import { ICE_LEDGE } from '../world/hazards/icicles.js';
import { pixelCircle, pixelRect, toPx } from './pixel.js';

const DRAW = {
  quicksand: drawQuicksand,
  vents: drawVents,
  icicles: drawIcicles,
  chickens: drawChickens,
  crates: drawCrates,
};

const CRATE_WOOD = '#c08a52';
const CRATE_DARK = '#8a5a32';
const CHUTE = ['#f8f8f1', '#e8625a'];

/** Ящик с припасами: деревянный, с перекрестьем; пока спускается — над ним парашют в полоску. */
function drawCrates(ctx, hazard, game, time) {
  const size = toPx(CRATE.half * 2);
  for (const crate of hazard.list) {
    const x = toPx(crate.x) - size / 2;
    const y = toPx(crate.y) - size;
    // Последний ход перед тем, как исчезнуть, — мигает (если ящик вообще живёт дольше одного хода).
    const lastTurn = crate.turnsLeft <= 1 && hazard.rules.lifeTurns > 1;
    if (lastTurn && Math.floor(time * 4) % 2 === 0) continue;
    if (crate.chute) drawChute(ctx, x + size / 2, y, time + crate.x);
    pixelRect(ctx, x - 1, y - 1, size + 2, size + 2, OUTLINE_COLOR);
    pixelRect(ctx, x, y, size, size, CRATE_WOOD);
    pixelRect(ctx, x, y + 3, size, 1, CRATE_DARK); // доски
    pixelRect(ctx, x, y, 1, size, CRATE_DARK);
    pixelRect(ctx, x + size - 1, y, 1, size, CRATE_DARK);
    pixelRect(ctx, x + 3, y + 1, 2, size - 2, '#f6d58e'); // жёлтая лента крест-накрест
    pixelRect(ctx, x + 1, y + 4, size - 2, 1, '#f6d58e');
    pixelRect(ctx, x + 1, y + 1, 1, 1, '#e0b07a'); // блик
  }
}

/** Парашют: полосатый купол и стропы к ящику; чуть покачивается. */
function drawChute(ctx, cx, crateTop, time) {
  const sway = Math.round(Math.sin(time * 2) * 1.5);
  const top = crateTop - 12;
  const r = 7;
  for (let row = 0; row < 5; row++) {
    const half = Math.round(Math.sqrt(r * r - (5 - row) ** 2 * 1.6) || 2);
    pixelRect(ctx, cx + sway - half - 1, top + row, half * 2 + 3, 1, OUTLINE_COLOR);
    for (let px = -half; px <= half; px++) {
      pixelRect(ctx, cx + sway + px, top + row, 1, 1, CHUTE[Math.floor((px + half) / 3) % 2]);
    }
  }
  pixelRect(ctx, cx + sway - r - 1, top + 5, r * 2 + 3, 1, OUTLINE_COLOR);
  // Стропы — от краёв купола к углам ящика.
  for (let i = 1; i < 7; i++) {
    const t = i / 7;
    pixelRect(ctx, Math.round(cx + sway - r + (sway * -1 + r - 3) * t), top + 5 + i, 1, 1, OUTLINE_COLOR);
    pixelRect(ctx, Math.round(cx + sway + r - (sway + r - 3) * t), top + 5 + i, 1, 1, OUTLINE_COLOR);
  }
}

export function drawHazards(ctx, game, layer, time) {
  for (const hazard of game.hazards) {
    if (hazard.layer === layer) DRAW[hazard.type]?.(ctx, hazard, game, time);
  }
}

/** Зыбучий песок: тёмная «воронка» по поверхности с текущим узором и пузырьками. */
function drawQuicksand(ctx, hazard, game, time) {
  const { palette } = game.map;
  const light = palette.quicksand ?? '#c98f5c';
  const dark = palette.quicksandDark ?? '#9a6440';
  for (const patch of hazard.patches) {
    if (!patch.active) continue;
    const x0 = toPx(patch.x - patch.half);
    const x1 = toPx(patch.x + patch.half);
    const cx = (x0 + x1) / 2;
    const shift = Math.floor(time * 5);
    for (let x = x0; x <= x1; x++) {
      const top = toPx(game.terrain.surfaceY(x * 2));
      if (top >= 360) continue;
      // В середине пятно глубже — чаша из песка, полосы ползут к центру («втягивает»).
      const edge = Math.min(x - x0, x1 - x);
      const depth = Math.min(12, 3 + Math.round(edge * 0.7));
      pixelRect(ctx, x, top, 1, 1, OUTLINE_COLOR);
      for (let d = 1; d < depth; d++) {
        const swirl = (Math.abs(x - cx) + d * 2 + shift) % 6 < 2;
        pixelRect(ctx, x, top + d, 1, 1, swirl ? dark : light);
      }
      pixelRect(ctx, x, top + depth, 1, 1, dark); // нижний край чаши
    }
    // Пузырьки поднимаются и лопаются.
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.8 + i / 3) % 1;
      const bx = x0 + 4 + Math.round(((i * 37) % 100) / 100 * (x1 - x0 - 8));
      const by = toPx(game.terrain.surfaceY(bx * 2)) - Math.round(t * 4);
      if (t < 0.8) pixelRect(ctx, bx, by, 1, 1, dark);
    }
  }
}

/** Вулканчик: конус из тёмного камня, светящееся жерло, дымок. */
function drawVents(ctx, hazard, game, time) {
  for (const vent of hazard.vents) {
    if (!vent.active) continue;
    const ground = game.terrain.surfaceY(vent.x);
    if (ground >= game.terrain.height) continue;
    const x = toPx(vent.x);
    const base = toPx(ground) + 1;
    // Конус: 10 рядов, расширяется книзу; по склонам стекают струйки лавы.
    const rows = 10;
    for (let i = 0; i < rows; i++) {
      const half = 2 + Math.round(i * 0.9);
      const y = base - rows + i;
      pixelRect(ctx, x - half - 1, y, half * 2 + 3, 1, OUTLINE_COLOR);
      pixelRect(ctx, x - half, y, half * 2 + 1, 1, i < 3 ? '#6b4f4a' : '#4a3836');
      pixelRect(ctx, x - half, y, 1, 1, '#7d605a'); // блик слева
    }
    // Лава в жерле и на склонах — мерцает.
    const hot = Math.sin(vent.phase * 5) > 0;
    const glow = hot ? '#f6d58e' : '#ef8a5c';
    pixelRect(ctx, x - 2, base - rows - 1, 5, 2, glow);
    pixelRect(ctx, x - 1, base - rows - 2, 3, 1, hot ? '#ef8a5c' : '#e8625a');
    pixelRect(ctx, x - 3, base - rows + 1, 1, 4, '#e8625a');
    pixelRect(ctx, x + 3, base - rows + 2, 1, 3, '#ef8a5c');
    // Дым: два клубка поднимаются и тают.
    ctx.save();
    for (const offset of [0, 0.5]) {
      const t = (vent.phase * 0.5 + offset) % 1;
      ctx.globalAlpha = 0.55 * (1 - t);
      const sx = x + Math.round(Math.sin(vent.phase + offset * 6) * 3);
      pixelCircle(ctx, sx, base - rows - 4 - Math.round(t * 24), 2 + t * 4, '#c2aaa2');
    }
    ctx.restore();
  }
}

/** Ледяной карниз сверху и сосульки. */
function drawIcicles(ctx, hazard, game) {
  const width = game.terrain.width / 2;
  const ledge = toPx(ICE_LEDGE);
  pixelRect(ctx, 0, 0, width, ledge, '#e9f3f8');
  pixelRect(ctx, 0, ledge, width, 1, '#4c6170');
  for (let x = 0; x < width; x += 7) pixelRect(ctx, x, ledge - 1, 3, 1, '#ffffff');

  for (const icicle of hazard.icicles) {
    const cx = toPx(icicle.x);
    const length = toPx(icicle.length);
    const half = icicle.width / 4;
    for (let i = 0; i <= length; i++) {
      const w = Math.round(half * (1 - i / length));
      const y = ledge + i;
      pixelRect(ctx, cx - w - 1, y, w * 2 + 3, 1, '#4c6170');
      if (w > 0) {
        pixelRect(ctx, cx - w, y, w * 2 + 1, 1, '#d6ecf5');
        pixelRect(ctx, cx - w, y, 1, 1, '#ffffff'); // блик слева
        pixelRect(ctx, cx + w, y, 1, 1, '#a9d3e6'); // тень справа
      }
    }
  }
}

// Курица 11×9, два кадра взмаха крыльев. o — контур, w — белое, y — клюв и лапы, r — гребешок, k — глаз.
const CHICKEN_FRAMES = [
  [
    '......rr...',
    '.....owwoo.',
    '....owwkwyy',
    '.oo.owwwwo.',
    'owwoowwwwo.',
    'owwwwwwwwo.',
    '.owwwwwwo..',
    '..oooooo...',
    '...y..y....',
  ],
  [
    '......rr...',
    '.....owwoo.',
    '....owwkwyy',
    '....owwwwo.',
    '.ooooowwwwo',
    'owwwwwwwwo.',
    'owwwwwwwo..',
    '.ooooooo...',
    '...y..y....',
  ],
];
const CHICKEN_COLORS = { o: OUTLINE_COLOR, w: '#fbf6ea', y: '#f2b84b', r: '#e8625a', k: '#2a160c' };

function drawChickens(ctx, hazard) {
  for (const chicken of hazard.chickens) {
    const frame = CHICKEN_FRAMES[Math.floor(chicken.phase * 8) % 2];
    const x0 = toPx(chicken.x) - 5;
    const y0 = toPx(chicken.y) - 4;
    frame.forEach((row, y) => {
      [...row].forEach((symbol, x) => {
        const color = CHICKEN_COLORS[symbol];
        if (!color) return;
        // Смотрит в сторону полёта.
        const px = chicken.dir > 0 ? x0 + x : x0 + (row.length - 1 - x);
        pixelRect(ctx, px, y0 + y, 1, 1, color);
      });
    });
  }
}

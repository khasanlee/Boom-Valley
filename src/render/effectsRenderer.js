// Отрисовка снарядов (со следом), взрывов и всплывающего урона — в пиксель-арте.
//
// Как выглядит снаряд, задаёт его look (см. поле look у оружия).

import { OUTLINE_COLOR } from '../config.js';
import { easeOutCubic } from '../core/math.js';
import { createLayer, pixelCircle, pixelLine, pixelRect, pixelRing, toPx } from './pixel.js';
import { drawPixelText } from './pixelFont.js';

const CREAM = '#f8f8f1';
// Цвета взрыва: от края к центру.
const BLAST_COLORS = ['#e8625a', '#ef9a5c', '#f6d58e', '#fffaf0'];
const SMOKE_COLOR = '#c5d3cc';
const TELEPORT_COLORS = ['#7fd3e0', '#b48ce0', CREAM];
const TRAIL_ALPHA = 0.5; // прозрачность линии следа прошлого выстрела
let trailLayer = null; // слой для следа — создаётся один раз под размер холста

// След за снарядом: цвет по виду снаряда.
const TRAIL_COLORS = {
  meteor: '#ef9a5c',
  lava: '#ef9a5c',
  homing: '#b48ce0',
  nuke: '#c5d3cc',
  bomb: '#c5d3cc',
  icicle: '#ffffff',
  egg: '#f3ecdc',
  spark: '#f6d58e',
  smoke: '#a9b5ae',
};

const SPARK_COLORS = ['#e8625a', '#f6d58e', '#7fd3e0', '#b48ce0', '#82b089'];

// Как рисовать каждый вид снаряда. x, y — пиксели холста.
const LOOKS = {
  ball: (ctx, x, y) => drawBall(ctx, x, y, 2, OUTLINE_COLOR, CREAM),
  small: (ctx, x, y) => {
    pixelRect(ctx, x - 1, y, 3, 1, OUTLINE_COLOR);
    pixelRect(ctx, x, y - 1, 1, 3, OUTLINE_COLOR);
  },
  heavy: (ctx, x, y) => drawBall(ctx, x, y, 3, OUTLINE_COLOR, CREAM),
  big: (ctx, x, y) => {
    drawBall(ctx, x, y, 4, OUTLINE_COLOR, CREAM);
    pixelRect(ctx, x - 3, y, 7, 1, '#e8625a'); // красная полоса — «опасно»
  },
  bullet: (ctx, x, y) => {
    pixelRect(ctx, x - 1, y - 1, 3, 3, OUTLINE_COLOR);
    pixelRect(ctx, x, y, 1, 1, '#f6d58e');
  },
  bomblet: (ctx, x, y) => {
    pixelRect(ctx, x - 1, y - 1, 3, 3, OUTLINE_COLOR);
    pixelRect(ctx, x - 1, y - 1, 1, 1, '#8d9993');
  },
  smoke: (ctx, x, y, projectile) => {
    drawBall(ctx, x, y, 2, OUTLINE_COLOR, '#c5d3cc');
    pixelRect(ctx, x, y, 1, 1, '#8d9993');
    // Шашка дымит на лету.
    if ((projectile.age * 10) % 2 < 1) pixelRect(ctx, x - 1, y - 3, 2, 1, '#c5d3cc');
  },
  mineShell: (ctx, x, y) => {
    drawBall(ctx, x, y, 3, OUTLINE_COLOR, CREAM);
    pixelRect(ctx, x - 1, y, 3, 1, '#e8625a'); // красная полоса — внутри мины
  },
  mine: (ctx, x, y) => drawMineBody(ctx, x, y + 1, '#e8625a', true),
  homing: (ctx, x, y) => {
    drawBall(ctx, x, y, 2, OUTLINE_COLOR, '#7fd3e0');
    pixelRect(ctx, x, y, 1, 1, '#b48ce0');
  },
  dirt: (ctx, x, y) => {
    drawBall(ctx, x, y, 3, '#6b4a33', '#a5806a');
    pixelRect(ctx, x + 1, y + 1, 1, 1, '#4a3222');
  },
  lava: (ctx, x, y, projectile) => {
    if (projectile.data.pooled) {
      // Застывающая лужа: плоская и мерцает.
      pixelRect(ctx, x - 3, y - 1, 7, 2, '#e8625a');
      pixelRect(ctx, x - 2, y - 1, 4, 1, (projectile.age * 8) % 2 < 1 ? '#f6d58e' : '#ef9a5c');
      return;
    }
    pixelRect(ctx, x - 1, y - 2, 3, 4, '#e8625a');
    pixelRect(ctx, x - 2, y - 1, 5, 2, '#e8625a');
    pixelRect(ctx, x, y - 1, 1, 2, '#f6d58e');
  },
  meteor: (ctx, x, y) => {
    drawBall(ctx, x, y, 3, '#4a3222', '#a5806a');
    pixelRect(ctx, x - 2, y - 3, 3, 1, '#ef9a5c'); // раскалённый край сверху
    pixelRect(ctx, x - 3, y - 2, 1, 2, '#f6d58e');
  },
  bomb: (ctx, x, y) => {
    pixelRect(ctx, x - 2, y - 4, 5, 2, OUTLINE_COLOR); // стабилизатор
    pixelRect(ctx, x - 1, y - 3, 3, 6, OUTLINE_COLOR);
    pixelRect(ctx, x - 2, y - 2, 5, 4, OUTLINE_COLOR);
    pixelRect(ctx, x - 1, y - 2, 1, 2, '#8d9993');
  },
  spark: (ctx, x, y, projectile) => {
    const color = SPARK_COLORS[(projectile.data.hue ?? 1) % SPARK_COLORS.length];
    pixelRect(ctx, x - 1, y - 1, 3, 3, OUTLINE_COLOR);
    pixelRect(ctx, x, y, 1, 1, color);
    if ((projectile.age * 16) % 2 < 1) {
      pixelRect(ctx, x - 2, y, 1, 1, color);
      pixelRect(ctx, x + 2, y, 1, 1, color);
    }
  },
  icicle: (ctx, x, y, projectile) => {
    // Падает остриём вниз: (x, y) — острие.
    const length = Math.round((projectile.data.length ?? 80) / 2);
    const half = Math.round((projectile.data.width ?? 16) / 4);
    for (let i = 0; i < length; i++) {
      const w = Math.max(0, Math.round(half * (i / length)));
      const row = y - i;
      pixelRect(ctx, x - w - 1, row, w * 2 + 3, 1, '#4c6170');
      if (w > 0) {
        pixelRect(ctx, x - w, row, w * 2 + 1, 1, '#d6ecf5');
        pixelRect(ctx, x - w, row, 1, 1, '#ffffff');
      }
    }
  },
  egg: (ctx, x, y) => {
    pixelRect(ctx, x - 2, y - 3, 5, 7, OUTLINE_COLOR);
    pixelRect(ctx, x - 3, y - 2, 7, 5, OUTLINE_COLOR);
    pixelRect(ctx, x - 1, y - 2, 3, 5, '#fbf6ea');
    pixelRect(ctx, x - 2, y - 1, 5, 3, '#fbf6ea');
    pixelRect(ctx, x - 1, y - 2, 1, 1, '#ffffff');
  },
  nuke: (ctx, x, y) => {
    // Бомба носом вниз: корпус, стабилизаторы сверху.
    pixelRect(ctx, x - 3, y - 7, 7, 3, OUTLINE_COLOR);
    pixelRect(ctx, x - 2, y - 6, 5, 1, '#8d9993');
    pixelRect(ctx, x - 2, y - 5, 5, 8, OUTLINE_COLOR);
    pixelRect(ctx, x - 1, y - 4, 3, 6, '#8d9993');
    pixelRect(ctx, x - 1, y - 4, 1, 4, '#c5d3cc');
    pixelRect(ctx, x - 1, y, 3, 1, '#f6d58e'); // жёлтая полоса
    pixelRect(ctx, x - 1, y + 3, 3, 1, OUTLINE_COLOR);
  },
};

export function drawProjectile(ctx, projectile) {
  if (projectile.mode === 'fly') drawTrail(ctx, projectile.trail, TRAIL_COLORS[projectile.look] ?? CREAM);

  const x = toPx(projectile.x);
  const y = toPx(projectile.y);
  if (y < 0) {
    drawOffscreenMarker(ctx, x);
    return;
  }
  (LOOKS[projectile.look] ?? LOOKS.ball)(ctx, x, y, projectile);
}

/**
 * Мина: тёмный купол на ножках и огонёк сверху. (x, y) — низ мины.
 * light — цвет огонька (цвет хозяина), lit — горит ли он сейчас.
 */
function drawMineBody(ctx, x, y, light, lit) {
  pixelRect(ctx, x - 3, y - 2, 7, 2, OUTLINE_COLOR);
  pixelRect(ctx, x - 2, y - 3, 5, 1, OUTLINE_COLOR);
  pixelRect(ctx, x - 2, y - 2, 5, 1, '#8d9993');
  pixelRect(ctx, x - 1, y - 2, 1, 1, '#c5d3cc'); // блик
  pixelRect(ctx, x, y - 4, 1, 1, lit ? light : OUTLINE_COLOR);
}

/** Мины на земле: огонёк мигает цветом того, кто их поставил; перед взрывом мигает часто. */
export function drawMines(ctx, mines) {
  for (const mine of mines) {
    const rate = mine.fuse !== null ? 12 : 1.2;
    const lit = (mine.phase * rate) % 1 < (mine.fuse !== null ? 0.5 : 0.35);
    drawMineBody(ctx, toPx(mine.x), toPx(mine.y), mine.owner.color, lit);
  }
}

/** Круглое ядро со срезанными углами и бликом. r — «радиус» в пикселях холста. */
function drawBall(ctx, x, y, r, color, highlight) {
  pixelRect(ctx, x - r + 1, y - r, r * 2 - 1, r * 2 + 1, color);
  pixelRect(ctx, x - r, y - r + 1, r * 2 + 1, r * 2 - 1, color);
  pixelRect(ctx, x - r + 1, y - r + 1, 1, 1, highlight);
}

/** След из точек: к хвосту реже и прозрачнее. */
function drawTrail(ctx, trail, color) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < trail.length; i += 2) {
    ctx.globalAlpha = (i / trail.length) * 0.9;
    ctx.fillRect(toPx(trail[i].x), toPx(trail[i].y), 1, 1);
  }
  ctx.restore();
}

/** Снаряд улетел выше экрана — стрелка у верхнего края. */
function drawOffscreenMarker(ctx, x) {
  for (let row = 0; row < 4; row++) pixelRect(ctx, x - row - 1, 1 + row, row * 2 + 3, 1, OUTLINE_COLOR);
  for (let row = 0; row < 3; row++) pixelRect(ctx, x - row, 2 + row, row * 2 + 1, 1, '#f2c46d');
}

export function drawExplosion(ctx, explosion) {
  const t = explosion.progress;
  const x = toPx(explosion.x);
  const y = toPx(explosion.y);
  const radius = toPx(explosion.radius);

  if (explosion.style === 'blast') drawBlast(ctx, x, y, radius, t);
  else if (explosion.style === 'dust') drawDust(ctx, x, y, radius, t);
  else if (explosion.style === 'teleport') drawTeleport(ctx, x, y, radius, t);
  else if (explosion.style === 'wave') drawWave(ctx, x, y, radius, t);
  else if (explosion.style === 'shield') drawShieldBreak(ctx, x, y, radius, t);

  ctx.save();
  for (const p of explosion.particles) {
    if (p.life <= 0) continue;
    ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.5);
    const size = p.size > 3.5 ? 2 : 1;
    pixelRect(ctx, toPx(p.x), toPx(p.y), size, size, p.color);
  }
  ctx.restore();
}

/** Лопнувший щит: голубое кольцо расходится и тает. */
function drawShieldBreak(ctx, x, y, radius, t) {
  ctx.save();
  ctx.globalAlpha = 1 - t;
  pixelRing(ctx, x, y, radius * (0.7 + t * 0.6), '#7fd3e0');
  pixelRing(ctx, x, y, radius * (0.7 + t * 0.6) - 1, '#f8f8f1');
  ctx.restore();
}

function drawBlast(ctx, x, y, radius, t) {
  if (t < 0.5) {
    // Огненный шар: концентрические круги, центр сжимается.
    const r = radius * (0.5 + 0.65 * easeOutCubic(Math.min(1, t * 2.2)));
    pixelCircle(ctx, x, y, r, BLAST_COLORS[0]);
    pixelCircle(ctx, x, y, r * 0.75, BLAST_COLORS[1]);
    pixelCircle(ctx, x, y, r * 0.5, BLAST_COLORS[2]);
    pixelCircle(ctx, x, y, r * 0.3 * (1 - t * 2), BLAST_COLORS[3]);
    pixelRing(ctx, x, y, r + 1, OUTLINE_COLOR);
  } else if (t < 1) {
    // Облачко дыма, которое тает.
    ctx.save();
    ctx.globalAlpha = (1 - t) * 1.6;
    pixelCircle(ctx, x, y - Math.round((t - 0.5) * 10), radius * (1.1 - (t - 0.5)), SMOKE_COLOR);
    ctx.restore();
  }
}

/** Облако пыли (Насыпь): мягкое, без огня. */
function drawDust(ctx, x, y, radius, t) {
  ctx.save();
  ctx.globalAlpha = 0.7 * (1 - t);
  pixelCircle(ctx, x, y - Math.round(t * 6), radius * (0.6 + 0.5 * easeOutCubic(t)), '#d9c9a8');
  ctx.restore();
}

/** Вспышка телепорта: расходящиеся кольца и столб света. */
function drawTeleport(ctx, x, y, radius, t) {
  ctx.save();
  ctx.globalAlpha = 1 - t;
  const beam = Math.max(1, Math.round(4 * (1 - t)));
  pixelRect(ctx, x - Math.floor(beam / 2), 0, beam, y + 4, TELEPORT_COLORS[2]);
  for (let i = 0; i < 3; i++) {
    const r = radius * (0.3 + easeOutCubic(t) * (0.6 + i * 0.35));
    pixelRing(ctx, x, y, r, TELEPORT_COLORS[i % 2]);
  }
  ctx.restore();
}

/** Ударная волна: два светлых кольца быстро расходятся. */
function drawWave(ctx, x, y, radius, t) {
  ctx.save();
  ctx.globalAlpha = 1 - t;
  pixelRing(ctx, x, y, radius * (0.3 + easeOutCubic(t) * 1.1), CREAM);
  pixelRing(ctx, x, y, radius * (0.2 + easeOutCubic(t) * 0.8), '#c5d3cc');
  ctx.restore();
}

/** Облако Дымовой завесы: тёмные клубки снизу, светлые сверху, всё медленно колышется. */
export function drawSmokeCloud(ctx, smoke, time) {
  const strength = smoke.strength;
  if (strength <= 0) return;
  ctx.save();
  const layers = [
    { color: '#7f8b85', alpha: 0.75, shift: 2, scale: 1 },
    { color: '#a9b5ae', alpha: 0.75, shift: 0, scale: 0.92 },
    { color: '#c5d3cc', alpha: 0.6, shift: -2, scale: 0.7 },
  ];
  for (const layer of layers) {
    ctx.globalAlpha = layer.alpha * strength;
    for (const puff of smoke.puffs) {
      const wobble = Math.sin(time * 0.9 + puff.phase);
      const px = toPx(smoke.x + puff.dx) + Math.round(wobble * 1.5);
      const py = toPx(smoke.y + puff.dy) + layer.shift + Math.round(Math.cos(time * 0.7 + puff.phase));
      const r = toPx(puff.size) * layer.scale * (0.5 + 0.5 * strength) + wobble * 0.6;
      pixelCircle(ctx, px, py, r, layer.color);
    }
  }
  ctx.restore();
}

/**
 * След прошлого выстрела: толстая полупрозрачная линия по пути каждого снаряда (тёмный кант + цвет игрока)
 * и крестик там, где снаряд упал. Линия рисуется сначала на отдельном слое целиком, потом накладывается
 * с прозрачностью — так на изгибах не остаётся тёмных пятен от наложения отрезков.
 * @param {Array<Array<{x:number, y:number}>>} paths
 * @param {string} edge цвет канта: тёмный, а на тёмной карте — светлый
 */
export function drawShotTrail(ctx, paths, color, edge = OUTLINE_COLOR) {
  const { canvas } = ctx;
  if (!trailLayer || trailLayer.canvas.width !== canvas.width || trailLayer.canvas.height !== canvas.height) {
    trailLayer = createLayer(canvas.width, canvas.height);
  }
  const layer = trailLayer.ctx;
  layer.clearRect(0, 0, canvas.width, canvas.height);
  const lines = (thickness, fill) => {
    for (const path of paths) {
      for (let i = 1; i < path.length; i++) {
        pixelLine(layer, toPx(path[i - 1].x), toPx(path[i - 1].y), toPx(path[i].x), toPx(path[i].y), fill, thickness);
      }
    }
  };
  lines(4, edge);
  lines(2, color);

  ctx.save();
  ctx.globalAlpha = TRAIL_ALPHA;
  ctx.drawImage(trailLayer.canvas, 0, 0);
  ctx.restore();

  // Крестик на месте падения — непрозрачный, чтобы точку было хорошо видно.
  for (const path of paths) {
    const end = path[path.length - 1];
    if (path.length < 2 || toPx(end.y) < 0) continue;
    const x = toPx(end.x);
    const y = toPx(end.y);
    for (let d = -3; d <= 3; d++) {
      pixelRect(ctx, x + d - 1, y + d - 1, 3, 3, OUTLINE_COLOR);
      pixelRect(ctx, x + d - 1, y - d - 1, 3, 3, OUTLINE_COLOR);
    }
    for (let d = -2; d <= 2; d++) {
      pixelRect(ctx, x + d, y + d, 1, 1, color);
      pixelRect(ctx, x + d, y - d, 1, 1, color);
    }
  }
}

/** Всплывающий урон пиксельным шрифтом; в конце тает. */
export function drawFloatingText(ctx, text) {
  const t = text.progress;
  ctx.save();
  ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
  drawPixelText(ctx, text.text, toPx(text.x), toPx(text.y), {
    color: text.color,
    outline: OUTLINE_COLOR,
    scale: 2,
  });
  ctx.restore();
}

/** Частицы: точки и клубки дыма или пыли, которые растут и тают. */
export function drawParticles(ctx, particles) {
  ctx.save();
  for (const p of particles.list) {
    const t = p.age / p.life;
    const x = toPx(p.x);
    const y = toPx(p.y);
    if (p.kind === 'puff') {
      ctx.globalAlpha = p.alpha * (1 - t * t);
      pixelCircle(ctx, x, y, p.size + p.grow * p.age, p.color);
    } else {
      ctx.globalAlpha = p.alpha * Math.min(1, (1 - t) * 2);
      pixelRect(ctx, x, y, p.size, p.size, p.color);
    }
  }
  ctx.restore();
}

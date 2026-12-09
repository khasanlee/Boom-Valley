// Отрисовка танка в пиксель-арте: спрайт корпуса, ствол линией из пикселей,
// прицел, шкала силы, стрелка «чей ход», дым у подбитого танка.

import { CHARGE, OUTLINE_COLOR } from '../config.js';
import { degToRad } from '../core/math.js';
import { pixelCircle, pixelLine, pixelRect, pixelRing, toPx } from './pixel.js';
import { drawPixelText } from './pixelFont.js';
import { TANK_SPRITE_HEIGHT, TANK_SPRITE_WIDTH, getTankSprite } from './sprites/tankSprite.js';

const WRECK_COLORS = { color: '#8d9993', dark: '#6c7772', light: '#a8b3ad' }; // подбитый танк
const FLASH_COLORS = { color: '#f8f8f1', dark: '#d9d6c8', light: '#ffffff' }; // вспышка при попадании
const ICE_COLORS = { color: '#bfe3ef', dark: '#8fc3d6', light: '#ffffff' }; // замороженный танк
const RECOIL = 0.3; // на какую долю ствол уходит назад при выстреле
const CREAM = '#f8f8f1';
const TILT_STEP = 0.15; // наклон корпуса ступеньками — повёрнутый пиксель-арт так выглядит аккуратнее

/**
 * @param {CanvasRenderingContext2D} ctx холст низкого разрешения
 * @param {import('../entities/tank.js').Tank} tank
 * @param {{active:boolean, charging:boolean, aimGuide:boolean, powerMark:boolean, time:number}} options
 *   active — этот танк сейчас ходит; charging — игрок набирает силу;
 *   aimGuide — показывать пунктир прицела (нет у оружия без ствола: телепорт, авиаудар);
 *   powerMark — метка силы прошлого выстрела на шкале (в дыму её нет)
 */
export function drawTank(
  ctx,
  tank,
  { active, charging, aimGuide = true, powerMark = true, ink = OUTLINE_COLOR, damaged = false, time },
) {
  // После попадания танк пару раз мигает светлым.
  const flash = tank.hitFlash > 0 && Math.floor(tank.hitFlash * 16) % 2 === 0;
  const colors = flash ? FLASH_COLORS : tank.destroyed ? WRECK_COLORS : tank;
  const frozen = tank.frozen && !tank.destroyed && !flash;
  drawBarrel(ctx, tank, frozen ? ICE_COLORS : colors);
  drawBody(ctx, tank, colors);
  if (frozen) drawIce(ctx, tank, time);
  if (tank.shield && !tank.destroyed) drawShield(ctx, tank, time);

  if (tank.destroyed) {
    drawSmoke(ctx, tank, time);
    return;
  }
  if (damaged) drawDamageSmoke(ctx, tank, time);
  if (!active) return;

  if (aimGuide) drawAimGuide(ctx, tank, charging, ink);
  if (charging) drawChargeBar(ctx, tank, powerMark);
  else drawTurnMarker(ctx, tank, time);
}

function drawBarrel(ctx, tank, colors) {
  const pivot = tank.pivot;
  const tip = tank.barrelTip;
  // Отдача: сразу после выстрела ствол короче и плавно возвращается.
  const length = 1 - RECOIL * tank.recoil;
  const [x0, y0] = [toPx(pivot.x), toPx(pivot.y)];
  const x1 = toPx(pivot.x + (tip.x - pivot.x) * length);
  const y1 = toPx(pivot.y + (tip.y - pivot.y) * length);
  pixelLine(ctx, x0, y0, x1, y1, OUTLINE_COLOR, 3);
  pixelLine(ctx, x0, y0, x1, y1, colors.dark, 1);
}

function drawBody(ctx, tank, colors) {
  const sprite = getTankSprite(colors, OUTLINE_COLOR);
  const tilt = Math.round(tank.tilt / TILT_STEP) * TILT_STEP;

  ctx.save();
  ctx.translate(toPx(tank.x), toPx(tank.y));
  if (tilt !== 0) ctx.rotate(tilt);
  ctx.drawImage(sprite, -Math.floor(TANK_SPRITE_WIDTH / 2), -TANK_SPRITE_HEIGHT);
  ctx.restore();
}

/** Лёд на замороженном танке: корпус под голубой коркой, снизу сосульки, по корке пробегает искра. */
function drawIce(ctx, tank, time) {
  const tilt = Math.round(tank.tilt / TILT_STEP) * TILT_STEP;
  ctx.save();
  ctx.translate(toPx(tank.x), toPx(tank.y));
  if (tilt !== 0) ctx.rotate(tilt);
  ctx.globalAlpha = 0.85;
  ctx.drawImage(getTankSprite(ICE_COLORS, '#4c6170'), -Math.floor(TANK_SPRITE_WIDTH / 2), -TANK_SPRITE_HEIGHT);
  ctx.globalAlpha = 1;
  const half = Math.floor(TANK_SPRITE_WIDTH / 2);
  // Снежная шапка по верху корпуса и сосульки под ним.
  pixelRect(ctx, -half + 3, -TANK_SPRITE_HEIGHT + 3, 15, 1, '#ffffff');
  pixelRect(ctx, -3, -TANK_SPRITE_HEIGHT + 1, 5, 1, '#ffffff');
  for (const [dx, length] of [[-half + 3, 3], [-4, 4], [1, 2], [half - 5, 3]]) {
    pixelRect(ctx, dx - 1, 0, 3, 1, '#4c6170');
    pixelRect(ctx, dx, 0, 1, length, '#4c6170');
    pixelRect(ctx, dx, 0, 1, length - 1, '#ffffff');
  }
  // Искра: раз в пару секунд вспыхивает в новом месте корки.
  const step = Math.floor(time * 0.8);
  const glint = (time * 0.8) % 1;
  if (glint < 0.25) {
    const gx = ((step * 7) % (TANK_SPRITE_WIDTH - 6)) - half + 3;
    const gy = -3 - ((step * 3) % (TANK_SPRITE_HEIGHT - 5));
    pixelRect(ctx, gx, gy, 1, 1, '#ffffff');
    pixelRect(ctx, gx - 1, gy, 3, 1, '#ffffff');
    pixelRect(ctx, gx, gy - 1, 1, 3, '#ffffff');
  }
  ctx.restore();
}

/** Щит: полупрозрачный купол вокруг танка, по нему бежит блик. */
function drawShield(ctx, tank, time) {
  const x = toPx(tank.x);
  const y = toPx(tank.center.y);
  const r = TANK_SPRITE_WIDTH / 2 + 3;
  ctx.save();
  ctx.globalAlpha = 0.18;
  pixelCircle(ctx, x, y, r, '#7fd3e0');
  ctx.globalAlpha = 0.75 + Math.sin(time * 4) * 0.2;
  pixelRing(ctx, x, y, r, '#7fd3e0');
  // Блик: две светлые точки кружат по краю купола.
  ctx.globalAlpha = 1;
  for (const shift of [0, Math.PI]) {
    const a = time * 1.5 + shift;
    pixelRect(ctx, Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1, '#f8f8f1');
  }
  ctx.restore();
}

/** Дым над подбитым танком: клубы поднимаются, растут и тают. */
function drawSmoke(ctx, tank, time) {
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const phase = (time * 0.5 + i / 4) % 1;
    const x = toPx(tank.x) + Math.round(Math.sin(phase * 6 + i * 2) * 3);
    const y = toPx(tank.y) - TANK_SPRITE_HEIGHT - 2 - Math.round(phase * 26);
    ctx.globalAlpha = 0.6 * (1 - phase);
    pixelCircle(ctx, x, y, 2 + phase * 5, '#7f8b85');
  }
  ctx.restore();
}

/** Повреждённый танк: из-под башни тянется тонкая струйка серого дыма. */
function drawDamageSmoke(ctx, tank, time) {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const phase = (time * 0.6 + i / 3) % 1;
    const x = toPx(tank.x) - 3 + Math.round(Math.sin(phase * 5 + i) * 2 + phase * 4);
    const y = toPx(tank.y) - TANK_SPRITE_HEIGHT - Math.round(phase * 16);
    ctx.globalAlpha = 0.7 * (1 - phase);
    pixelCircle(ctx, x, y, 1 + phase * 3, '#7f8b85');
  }
  ctx.restore();
}

/** Пунктир от ствола: показывает направление; во время набора силы растёт вместе с ней. */
function drawAimGuide(ctx, tank, charging, ink) {
  const tip = tank.barrelTip;
  const a = degToRad(tank.angle);
  const length = charging ? 6 + tank.power * 0.28 : 18;
  const x = toPx(tip.x);
  const y = toPx(tip.y);

  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = ink;
  for (let d = 3; d <= length; d += 3) {
    ctx.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y - Math.sin(a) * d), 1, 1);
  }
  ctx.restore();
}

/** Шкала силы над танком, пока игрок держит кнопку. */
function drawChargeBar(ctx, tank, powerMark) {
  const width = 26;
  const height = 4;
  const x = toPx(tank.x) - width / 2;
  const y = toPx(tank.y) - TANK_SPRITE_HEIGHT - 10;
  const share = tank.power / CHARGE.maxPower;

  pixelRect(ctx, x - 1, y - 1, width + 2, height + 2, OUTLINE_COLOR);
  pixelRect(ctx, x, y, width, height, CREAM);
  const fill = share < 0.5 ? '#f2c46d' : share < 0.8 ? '#ef9a5c' : '#e8625a';
  pixelRect(ctx, x, y, Math.max(1, Math.round(width * share)), height, fill);

  // Метка силы прошлого выстрела.
  if (powerMark && tank.lastPower !== null) {
    const mx = x + Math.round((width * tank.lastPower) / CHARGE.maxPower);
    pixelRect(ctx, mx, y - 2, 1, height + 4, OUTLINE_COLOR);
  }

  drawPixelText(ctx, String(Math.round(tank.power)), toPx(tank.x), y - 6, {
    color: CREAM,
    outline: OUTLINE_COLOR,
  });
}

/** Стрелка вниз над танком, который сейчас ходит; покачивается вверх-вниз. */
function drawTurnMarker(ctx, tank, time) {
  const x = toPx(tank.x);
  const y = toPx(tank.y) - TANK_SPRITE_HEIGHT - 12 - Math.round(Math.abs(Math.sin(time * 4)) * 3);

  // Контур (на пиксель шире), потом заливка цветом игрока.
  for (let row = 0; row < 4; row++) {
    pixelRect(ctx, x - (4 - row), y + row - 1, (4 - row) * 2 + 1, 2, OUTLINE_COLOR);
  }
  for (let row = 0; row < 3; row++) {
    pixelRect(ctx, x - (3 - row), y + row, (3 - row) * 2 + 1, 1, tank.color);
  }
}

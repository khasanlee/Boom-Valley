// Отрисовка танка в мультяшном стиле: толстый контур, яркий корпус, блик.

import { CHARGE, OUTLINE_COLOR, TANK } from '../config.js';
import { degToRad } from '../core/math.js';

const TRACK_COLOR = '#3a3a48';
const WHEEL_COLOR = '#9a9ab0';

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('../entities/tank.js').Tank} tank
 * @param {{active:boolean, charging:boolean, time:number}} options
 *   active — этот танк сейчас ходит; charging — игрок набирает силу
 */
export function drawTank(ctx, tank, { active, charging, time }) {
  drawBarrel(ctx, tank);
  drawBody(ctx, tank);
  if (!active) return;

  drawAimGuide(ctx, tank, charging);
  if (charging) drawChargeBar(ctx, tank);
  else drawTurnMarker(ctx, tank, time);
}

function drawBarrel(ctx, tank) {
  const pivot = tank.pivot;
  const tip = tank.barrelTip;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(pivot.x, pivot.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 9;
  ctx.stroke();

  ctx.strokeStyle = tank.dark;
  ctx.lineWidth = 5;
  ctx.stroke();
}

function drawBody(ctx, tank) {
  const w = TANK.width;
  const h = TANK.height;

  ctx.save();
  ctx.translate(tank.x, tank.y);
  ctx.rotate(tank.tilt);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineJoin = 'round';

  // Гусеницы
  ctx.beginPath();
  ctx.roundRect(-w / 2, -8, w, 8, 4);
  ctx.fillStyle = TRACK_COLOR;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = WHEEL_COLOR;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(-w / 2 + 6 + (i * (w - 12)) / 3, -4, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Корпус (трапеция)
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 2, -7);
  ctx.lineTo(-w / 2 + 7, -h);
  ctx.lineTo(w / 2 - 7, -h);
  ctx.lineTo(w / 2 - 2, -7);
  ctx.closePath();
  ctx.fillStyle = tank.color;
  ctx.fill();
  ctx.stroke();

  // Башня (полукруг)
  ctx.beginPath();
  ctx.arc(0, -h, 9, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Блик
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 9, -h + 2.5, w - 24, 2.5, 1.5);
  ctx.fill();

  ctx.restore();
}

/** Пунктир от ствола: показывает направление; во время набора силы растёт вместе с ней. */
function drawAimGuide(ctx, tank, charging) {
  const tip = tank.barrelTip;
  const a = degToRad(tank.angle);
  const length = charging ? 14 + tank.power * 0.55 : 40;

  ctx.save();
  ctx.setLineDash([4, 6]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(tip.x + Math.cos(a) * length, tip.y - Math.sin(a) * length);
  ctx.stroke();
  ctx.restore();
}

/** Шкала силы над танком, пока игрок держит кнопку. */
function drawChargeBar(ctx, tank) {
  const width = 54;
  const height = 10;
  const x = tank.x - width / 2;
  const y = tank.y - TANK.height - 52;
  const share = tank.power / CHARGE.maxPower;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 5);
  ctx.fillStyle = '#fff6dc';
  ctx.fill();

  // Цвет заливки: от жёлтого к красному по мере роста силы.
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(4, width * share), height, 5);
  ctx.fillStyle = `hsl(${50 - share * 50}, 100%, 55%)`;
  ctx.fill();

  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 5);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.stroke();

  // Метка силы прошлого выстрела.
  if (tank.lastPower !== null) {
    const mx = x + (width * tank.lastPower) / CHARGE.maxPower;
    ctx.beginPath();
    ctx.moveTo(mx, y - 3);
    ctx.lineTo(mx, y + height + 3);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.font = '900 13px ui-rounded, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeText(Math.round(tank.power), tank.x, y - 5);
  ctx.fillStyle = '#fff';
  ctx.fillText(Math.round(tank.power), tank.x, y - 5);
  ctx.restore();
}

/** Подпрыгивающая стрелка над танком, который сейчас ходит. */
function drawTurnMarker(ctx, tank, time) {
  const x = tank.x;
  const y = tank.y - TANK.height - 40 - Math.abs(Math.sin(time * 4)) * 6;

  ctx.beginPath();
  ctx.moveTo(x - 9, y - 10);
  ctx.lineTo(x + 9, y - 10);
  ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = '#ffe066';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// Отрисовка танка в мультяшном стиле: толстый контур, яркий корпус, блик.

import { OUTLINE_COLOR, TANK } from '../config.js';
import { degToRad } from '../core/math.js';

const TRACK_COLOR = '#3a3a48';
const WHEEL_COLOR = '#9a9ab0';

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('../entities/tank.js').Tank} tank
 * @param {{active:boolean, time:number}} options active — этот танк сейчас ходит
 */
export function drawTank(ctx, tank, { active, time }) {
  drawBarrel(ctx, tank);
  drawBody(ctx, tank);
  if (active) {
    drawAimGuide(ctx, tank);
    drawTurnMarker(ctx, tank, time);
  }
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

/** Пунктир от ствола: показывает направление, длина зависит от силы. */
function drawAimGuide(ctx, tank) {
  const tip = tank.barrelTip;
  const a = degToRad(tank.angle);
  const length = 14 + tank.power * 0.55;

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

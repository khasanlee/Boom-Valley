// Танк: позиция, прицел (угол и сила), падение, если под ним пропала земля.
//
// Система координат: x — вправо, y — вниз (как в canvas).
// Угол ствола: 0° — вправо, 90° — вверх, 180° — влево.

import { TANK } from '../config.js';
import { clamp, degToRad } from '../core/math.js';

const MAX_TILT = 0.45; // максимальный наклон корпуса на склоне, радианы

export class Tank {
  constructor({ id, nameKey, color, dark, x, angle, power }) {
    this.id = id;
    this.nameKey = nameKey;
    this.color = color;
    this.dark = dark;

    this.x = x;
    this.y = 0; // нижняя точка гусениц
    this.vy = 0; // скорость падения
    this.tilt = 0; // наклон корпуса по склону, радианы
    this.falling = false;

    this.angle = angle;
    this.power = power;
    this.lastPower = null; // сила прошлого выстрела — метка на шкале, чтобы было от чего отталкиваться
  }

  /** Центр башни — отсюда растёт ствол. Учитывает наклон корпуса. */
  get pivot() {
    return {
      x: this.x + Math.sin(this.tilt) * TANK.height,
      y: this.y - Math.cos(this.tilt) * TANK.height,
    };
  }

  /** Конец ствола — отсюда вылетает снаряд. */
  get barrelTip() {
    const { x, y } = this.pivot;
    const a = degToRad(this.angle);
    return {
      x: x + Math.cos(a) * TANK.barrelLength,
      y: y - Math.sin(a) * TANK.barrelLength,
    };
  }

  get center() {
    return { x: this.x, y: this.y - TANK.height / 2 };
  }

  containsPoint(px, py) {
    const { x, y } = this.center;
    return (px - x) ** 2 + (py - y) ** 2 <= TANK.hitRadius ** 2;
  }

  setAngle(value) {
    this.angle = clamp(value, TANK.minAngle, TANK.maxAngle);
  }

  /** Навести ствол на точку (курсор мыши). Ниже горизонта ствол не опускается. */
  aimAt(x, y) {
    const pivot = this.pivot;
    const dx = x - pivot.x;
    const dy = pivot.y - y; // в canvas y растёт вниз, поэтому разворачиваем
    let degrees = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (degrees < 0) degrees = dx >= 0 ? TANK.minAngle : TANK.maxAngle;
    this.setAngle(degrees);
  }

  setPower(value) {
    this.power = clamp(value, TANK.minPower, TANK.maxPower);
  }

  /** Поставить танк на поверхность земли. */
  placeOnGround(terrain) {
    this.y = terrain.surfaceY(this.x, 0);
    this.vy = 0;
    this.falling = false;
    this.updateTilt(terrain);
  }

  /** Стоит ли танк хоть на какой-то земле (проверяем полосу под гусеницами). */
  isSupported(terrain) {
    const half = TANK.width / 2 - 6;
    for (let dx = -half; dx <= half; dx += 2) {
      if (terrain.isSolid(this.x + dx, this.y)) return true;
    }
    return false;
  }

  update(dt, terrain) {
    if (this.isSupported(terrain)) {
      this.vy = 0;
      this.falling = false;
    } else {
      // Падаем по одному пикселю, чтобы не провалиться сквозь тонкий слой земли.
      this.falling = true;
      this.vy += TANK.fallGravity * dt;
      let distance = this.vy * dt;
      while (distance > 0) {
        const step = Math.min(1, distance);
        this.y += step;
        distance -= step;
        if (this.isSupported(terrain)) {
          this.vy = 0;
          this.falling = false;
          break;
        }
      }
    }
    this.updateTilt(terrain);
  }

  /** Наклон корпуса по склону: сравниваем высоту земли слева и справа. */
  updateTilt(terrain) {
    const span = TANK.width / 2 - 6;
    const left = terrain.surfaceY(this.x - span, this.y - 24);
    const right = terrain.surfaceY(this.x + span, this.y - 24);
    this.tilt = clamp(Math.atan2(right - left, span * 2), -MAX_TILT, MAX_TILT);
  }
}

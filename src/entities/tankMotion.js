// Движение танка, которое запускает оружие: прыжок («Прыгун») и толчок взрывной волной.
// Это «актёры» игры: у них есть update(dt) и флаг done, ход ждёт, пока они закончат.

import { PHYSICS, TANK } from '../config.js';

const MAX_UNSTICK = 24; // насколько танк можно вытолкнуть вверх из земли при приземлении, px

/** Прыжок танка по дуге: летит, упирается в стены и потолки, приземляется на землю. */
export class TankJump {
  constructor({ tank, terrain, vx, vy }) {
    this.tank = tank;
    this.terrain = terrain;
    this.vx = vx;
    this.vy = vy;
    this.done = false;
    this.time = 0;
    tank.jumping = true;
    tank.falling = false;
  }

  update(dt) {
    if (this.done) return;
    const { tank, terrain } = this;
    this.time += dt;
    this.vy += PHYSICS.gravity * dt;

    // Двигаемся по 1 px, чтобы не проскочить сквозь тонкую стенку.
    const dx = this.vx * dt;
    const dy = this.vy * dt;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
    const half = TANK.width / 2;

    for (let i = 0; i < steps; i++) {
      // По горизонтали: край карты или стена — горизонтальная скорость гасится.
      const nx = tank.x + dx / steps;
      const side = nx + Math.sign(dx) * (half - 4);
      if (nx < half || nx > terrain.width - half || terrain.isSolid(side, tank.y - TANK.height / 2)) {
        this.vx = 0;
      } else {
        tank.x = nx;
      }

      const ny = tank.y + dy / steps;
      // Вверх: ударились «головой» — начинаем падать.
      if (dy < 0 && terrain.isSolid(tank.x, ny - TANK.height)) {
        this.vy = Math.max(0, this.vy);
        break;
      }
      tank.y = ny;
      // Вниз: коснулись земли — приземлились.
      if (dy > 0 && (tank.isSupported(terrain) || tank.y >= terrain.height)) {
        this.land();
        return;
      }
    }

    if (this.time > 8) this.land(); // страховка
  }

  land() {
    const { tank, terrain } = this;
    tank.y = Math.min(Math.round(tank.y), terrain.height);
    // Если врезались в склон — выталкиваем вверх, чтобы танк стоял на земле, а не в ней.
    for (let i = 0; i < MAX_UNSTICK && terrain.isSolid(tank.x, tank.y - 1); i++) tank.y -= 1;
    tank.vy = 0;
    tank.jumping = false;
    tank.updateTilt(terrain);
    this.done = true;
  }
}

/** Толчок: взрывная волна откатывает танк в сторону. С обрыва танк упадёт сам. */
export class TankPush {
  constructor({ tank, terrain, dir, distance, speed = 260 }) {
    this.tank = tank;
    this.terrain = terrain;
    this.dir = dir;
    this.remaining = Math.round(distance);
    this.speed = speed;
    this.progress = 0;
    this.done = this.remaining <= 0;
  }

  update(dt) {
    if (this.done) return;
    this.progress += this.speed * dt;
    while (this.progress >= 1 && this.remaining > 0) {
      this.progress -= 1;
      this.remaining -= 1;
      // Толчок сильнее езды: забирается на ступеньку выше, чем танк заезжает сам.
      if (!this.tank.stepHorizontally(this.dir, this.terrain) && !this.climb()) {
        this.remaining = 0;
      }
    }
    if (this.remaining <= 0) this.done = true;
  }

  /** Подбросить танк на пару пикселей и попробовать ещё раз — чтобы не застревать на мелких кочках. */
  climb() {
    const { tank, terrain } = this;
    const nextX = tank.x + this.dir;
    for (let lift = 1; lift <= 6; lift++) {
      if (!terrain.isSolid(nextX, tank.y - lift) && !terrain.isSolid(nextX, tank.y - TANK.height - lift)) {
        tank.y -= lift;
        return tank.stepHorizontally(this.dir, terrain);
      }
    }
    return false;
  }
}

/**
 * Зыбучий песок: танк медленно погружается — песок под ним уходит, и танк оказывается в яме.
 * В конце вызывается onDone (там игра наносит урон).
 */
export class TankSink {
  constructor({ tank, terrain, depth = 30, duration = 1.6, onDone }) {
    this.tank = tank;
    this.terrain = terrain;
    this.speed = depth / duration;
    this.remaining = depth;
    this.onDone = onDone;
    this.done = false;
    this.time = 0;
    tank.jumping = true; // падением управляем сами
  }

  update(dt) {
    if (this.done) return;
    const { tank, terrain } = this;
    this.time += dt;
    const step = Math.min(this.remaining, this.speed * dt);
    // Песок под гусеницами уходит вниз вместе с танком.
    const half = TANK.width / 2 + 2;
    terrain.carveRect(tank.x - half, tank.y - TANK.height - 4, half * 2, TANK.height + 4 + Math.ceil(step) + 1);
    if (terrain.isHard(tank.x, tank.y + step)) this.remaining = 0; // упёрлись в камень
    else {
      tank.y += step;
      this.remaining -= step;
    }
    tank.tilt = Math.sin(this.time * 18) * 0.05; // танк покачивается, пока тонет

    if (this.remaining <= 0) {
      tank.jumping = false;
      tank.updateTilt(terrain);
      this.done = true;
      this.onDone?.();
    }
  }
}

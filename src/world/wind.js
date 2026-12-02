// Ветер: постоянное горизонтальное ускорение снаряда. Есть всегда, меняется каждый ход.

import { WIND } from '../config.js';

export class Wind {
  constructor(rng) {
    this.rng = rng;
    this.accel = 0; // > 0 — дует вправо, < 0 — влево
  }

  /** Новый ветер на следующий ход. Слабый ветер выпадает чаще сильного. */
  randomize() {
    const strength = this.rng.next() ** 1.4;
    const direction = this.rng.next() < 0.5 ? -1 : 1;
    this.accel = direction * strength * WIND.maxAccel;
  }

  /** Сила ветра для панели: целое число от -10 до 10. */
  get display() {
    return Math.round((this.accel / WIND.maxAccel) * WIND.displayScale);
  }
}

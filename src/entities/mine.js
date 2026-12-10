// Мина на земле (оружие «Мины»). Лежит, пока на неё не наедут или рядом не будет взрыва.
// Если под ней выбило землю — падает вместе с ней; упала в воду или за край — пропала.

import { TANK } from '../config.js';

export const MINE = {
  damage: 10,
  radius: 22, // радиус взрыва, px
  chainDelay: 0.15, // соседний взрыв подрывает мину через столько секунд
};

const FALL_GRAVITY = 600;
const TOUCH_X = TANK.width / 2 + 2; // танк задел мину: по горизонтали ближе этого к центру
const TOUCH_Y = 10; // и гусеницы не выше мины больше чем на столько px

export class Mine {
  constructor({ x, y, owner }) {
    this.x = x;
    this.y = y; // точка на земле, где лежит
    this.vy = 0;
    this.owner = owner;
    this.fuse = null; // через сколько секунд взорвётся (null — лежит спокойно)
    this.phase = Math.random(); // мигание огонька — чтобы мины мигали не хором
    this.gone = false; // упала в воду или за край
  }

  /** Танк касается мины (стоит на ней или наехал). */
  touchedBy(tank) {
    return !tank.destroyed && Math.abs(tank.x - this.x) < TOUCH_X && Math.abs(tank.y - this.y) < TOUCH_Y;
  }

  /** Земля под миной пропала — падает. */
  update(dt, terrain) {
    this.phase += dt;
    if (this.fuse !== null) this.fuse -= dt;
    if (terrain.isSolid(this.x, this.y + 1)) {
      this.vy = 0;
      return;
    }
    this.vy += FALL_GRAVITY * dt;
    let distance = this.vy * dt;
    while (distance > 0) {
      this.y += Math.min(1, distance);
      distance -= 1;
      if (terrain.isSolid(this.x, this.y + 1)) {
        this.vy = 0;
        break;
      }
    }
    if (this.y >= terrain.height) this.gone = true;
  }
}

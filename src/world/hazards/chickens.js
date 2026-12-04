// Курицы (Ночные руины): летают над полем и мешают стрелять навесом.
// Попал в курицу — летят перья, а курица роняет яйцо-бомбу. Через несколько секунд прилетает новая.

import { CATEGORY, defineWeapon } from '../../weapons/defineWeapon.js';

const COUNT = 3;
const HIT_RADIUS = 13;
const RESPAWN_TIME = 5; // через сколько секунд прилетает новая курица, сек
const MARGIN = 40;

/** Яйцо-бомба. */
const EGG = defineWeapon({
  id: 'egg',
  category: CATEGORY.HAZARD,
  look: 'egg',
  explosionRadius: 24,
  damage: 12,
});

export class Chickens {
  constructor(game, rng) {
    this.type = 'chickens';
    this.layer = 'sky';
    this.moving = true; // препятствие двигается — бот не может его учесть заранее
    this.rng = rng;
    this.width = game.terrain.width;
    this.chickens = Array.from({ length: COUNT }, () => this.createChicken(true));
    this.respawns = [];
  }

  /** Новая курица; scatter — сразу где-то на экране (в начале), иначе влетает из-за края. */
  createChicken(scatter = false) {
    const { rng } = this;
    const dir = rng.next() < 0.5 ? -1 : 1;
    const baseY = rng.range(70, 230);
    return {
      x: scatter ? rng.range(60, this.width - 60) : dir > 0 ? -MARGIN : this.width + MARGIN,
      baseY,
      y: baseY,
      dir,
      speed: rng.range(40, 85),
      phase: rng.range(0, 10),
    };
  }

  update(dt) {
    for (const c of this.chickens) {
      c.phase += dt;
      c.x += c.dir * c.speed * dt;
      c.y = c.baseY + Math.sin(c.phase * 2.2) * 10; // летит волной
      // Улетела за край — разворачивается и летит обратно.
      if ((c.dir > 0 && c.x > this.width + MARGIN) || (c.dir < 0 && c.x < -MARGIN)) c.dir *= -1;
    }
    for (const r of this.respawns) r.time -= dt;
    while (this.respawns.length && this.respawns[0].time <= 0) {
      this.respawns.shift();
      this.chickens.push(this.createChicken());
    }
  }

  hitTest(x, y) {
    return this.chickens.find((c) => Math.hypot(c.x - x, c.y - y) <= HIT_RADIUS) ?? null;
  }

  onProjectileHit(game, projectile, hit) {
    const chicken = hit.target;
    this.chickens = this.chickens.filter((c) => c !== chicken);
    this.respawns.push({ time: RESPAWN_TIME });
    game.spawnEffect(chicken.x, chicken.y, 18, 'feathers');
    game.spawnProjectile({
      x: chicken.x,
      y: chicken.y + 6,
      vx: chicken.dir * chicken.speed * 0.5,
      vy: 0,
      owner: projectile.owner,
      weapon: EGG,
    });
  }
}

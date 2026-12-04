// Сосульки (Снежные пики): свисают с ледяного карниза сверху и ловят высокие выстрелы.
// Попал в сосульку — она обламывается и падает вниз, нанося урон там, куда упадёт.

import { CATEGORY, defineWeapon } from '../../weapons/defineWeapon.js';

/** Падающая сосулька: обычный снаряд без ветра. */
const FALLING_ICICLE = defineWeapon({
  id: 'icicle',
  category: CATEGORY.HAZARD,
  look: 'icicle',
  explosionRadius: 20,
  damage: 14,
  windScale: 0,
});

export const ICE_LEDGE = 10; // толщина ледяного карниза сверху, px

export class Icicles {
  constructor(game, rng) {
    this.type = 'icicles';
    this.layer = 'sky';
    this.icicles = [];
    // Сосульки разной длины, неравномерно по ширине.
    let x = rng.range(30, 90);
    while (x < game.terrain.width - 30) {
      this.icicles.push({ x, length: rng.range(50, 125), width: rng.range(12, 20) });
      x += rng.range(70, 150);
    }
  }

  /** Попадает ли точка в какую-нибудь сосульку (треугольник остриём вниз). */
  hitTest(x, y) {
    if (y < 0) return null;
    for (const icicle of this.icicles) {
      if (y > ICE_LEDGE + icicle.length) continue;
      const along = Math.max(0, y - ICE_LEDGE) / icicle.length; // 0 у основания, 1 у острия
      const half = (icicle.width / 2) * (1 - along);
      if (Math.abs(x - icicle.x) <= half) return icicle;
    }
    return null;
  }

  onProjectileHit(game, projectile, hit) {
    const icicle = hit.target;
    this.icicles = this.icicles.filter((i) => i !== icicle);
    game.spawnEffect(hit.x, hit.y, 16, 'ice');
    // Сосулька падает: снаряд, вершина — у острия.
    game.spawnProjectile({
      x: icicle.x,
      y: ICE_LEDGE + icicle.length,
      vx: 0,
      vy: 20,
      owner: projectile.owner,
      weapon: FALLING_ICICLE,
      data: { length: icicle.length, width: icicle.width },
    });
  }
}

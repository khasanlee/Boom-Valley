// «Кассета» — в верхней точке полёта рассыпается на 6 бомбочек.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const BOMBLETS = 6;
const BOMBLET = { radius: 18, damage: 10, look: 'bomblet' };

export const cluster = defineWeapon({
  id: 'cluster',
  category: CATEGORY.TRICKY,
  draftWeight: 4,
  explosionRadius: 26, // если попала раньше, чем рассыпалась
  damage: 18,
  update(game, projectile, dt) {
    if (projectile.data.bomblet || projectile.vy < 0 || projectile.age < 0.2) return false;
    // Верхняя точка пройдена — рассыпаемся.
    for (let i = 0; i < BOMBLETS; i++) {
      game.spawnProjectile({
        x: projectile.x,
        y: projectile.y,
        vx: projectile.vx + (i - (BOMBLETS - 1) / 2) * 45,
        vy: game.rng.range(-60, 10),
        owner: projectile.owner,
        weapon: this,
        ...BOMBLET,
        data: { bomblet: true },
      });
    }
    projectile.alive = false;
    return true;
  },
  icon: [
    '..kkkk..',
    '.kgwggk.',
    '.kggggk.',
    '..kkkk..',
    '........',
    'kk.kk.kk',
    'gk.gk.gk',
    '........',
  ],
});

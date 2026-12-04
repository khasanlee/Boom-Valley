// «Ударная волна» — слабый взрыв, но отбрасывает танки в стороны.
// Можно столкнуть соперника с холма — тогда он ещё получит урон от падения.
import { TankPush } from '../entities/tankMotion.js';
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const PUSH_RADIUS = 150; // кого достаёт волна, px
const MAX_PUSH = 110; // на сколько отбрасывает танк в самом центре, px

export const shockwave = defineWeapon({
  id: 'shockwave',
  category: CATEGORY.TRICKY,
  explosionRadius: 26,
  damage: 12,
  look: 'heavy',
  impact(game, projectile, hit) {
    game.explodeProjectile(projectile, hit.tank);
    game.spawnEffect(hit.x, hit.y, PUSH_RADIUS * 0.6, 'wave');
    for (const tank of game.tanks) {
      if (tank.destroyed) continue;
      const distance = Math.hypot(tank.x - hit.x, tank.center.y - hit.y);
      if (distance >= PUSH_RADIUS) continue;
      const dir = tank.x === hit.x ? (tank.x < game.terrain.width / 2 ? 1 : -1) : Math.sign(tank.x - hit.x);
      const strength = 1 - distance / PUSH_RADIUS;
      game.addActor(new TankPush({ tank, terrain: game.terrain, dir, distance: 30 + MAX_PUSH * strength }));
    }
    return false;
  },
  icon: [
    '..cccc..',
    '.c....c.',
    'c..kk..c',
    'c.kgwk.c',
    'c.kggk.c',
    'c..kk..c',
    '.c....c.',
    '..cccc..',
  ],
});

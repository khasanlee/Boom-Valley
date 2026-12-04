// «Провал» — выбивает глубокую узкую шахту. Танк рядом проваливается вниз и получает урон от падения.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const DEPTH = 150; // глубина шахты, px
const SHAFT_RADIUS = 24;

export const sinkhole = defineWeapon({
  id: 'sinkhole',
  category: CATEGORY.TERRAIN,
  explosionRadius: 22,
  damage: 10,
  look: 'heavy',
  impact(game, projectile, hit) {
    const x = hit.tank ? hit.tank.x : hit.x;
    game.explodeProjectile(projectile, hit.tank);
    for (let d = 0; d <= DEPTH; d += 8) game.terrain.carveCircle(x, hit.y + d, SHAFT_RADIUS);
    game.spawnEffect(x, hit.y + DEPTH / 2, 40, 'dust');
    return false;
  },
  icon: [
    'bb....bb',
    'bBb..bBb',
    'bbb..bbb',
    'bBb..bbb',
    'bbb..bBb',
    'bbbkkbbb',
    'bBbbbbbb',
    'bbbbBbbb',
  ],
});

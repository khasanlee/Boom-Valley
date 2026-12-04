// «Насыпь» — насыпает холм земли в точке попадания. Можно засыпать соперника.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const MOUND_RADIUS = 84; // большой холм: можно спрятаться или засыпать соперника

export const mound = defineWeapon({
  id: 'mound',
  category: CATEGORY.TERRAIN,
  explosionRadius: MOUND_RADIUS,
  damage: 0,
  look: 'dirt',
  impact(game, projectile, hit) {
    // Центр чуть ниже точки удара: холм получается широким, а не круглым шаром в воздухе.
    const y = (hit.tank ? hit.tank.y : hit.y) + MOUND_RADIUS * 0.25;
    game.terrain.addCircle(hit.x, y, MOUND_RADIUS);
    game.spawnEffect(hit.x, y, MOUND_RADIUS * 0.7, 'dust');
    return false;
  },
  icon: [
    '........',
    '........',
    '...ll...',
    '..bbbb..',
    '.bBbbbb.',
    '.bbbbBb.',
    'bbbbbbbb',
    'bBbbbbBb',
  ],
});

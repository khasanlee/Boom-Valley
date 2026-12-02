// «Насыпь» — насыпает холм земли в точке попадания. Можно засыпать соперника.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const MOUND_RADIUS = 52;

export const mound = defineWeapon({
  id: 'mound',
  category: CATEGORY.TERRAIN,
  draftWeight: 3,
  explosionRadius: MOUND_RADIUS,
  damage: 0,
  look: 'dirt',
  impact(game, projectile, hit) {
    const y = hit.tank ? hit.tank.y - 10 : hit.y;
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

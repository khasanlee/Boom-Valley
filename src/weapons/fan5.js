// «Веер ×5» — пять снарядов, каждый слабее.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const SPREAD = [-10, -5, 0, 5, 10]; // отклонение от угла ствола, градусы

export const fan5 = defineWeapon({
  id: 'fan5',
  category: CATEGORY.BASIC,
  draftWeight: 5,
  explosionRadius: 18,
  damage: 11,
  look: 'small',
  fire(game, tank) {
    for (const angleOffset of SPREAD) game.launchProjectile(tank, this, { angleOffset });
  },
  icon: [
    'gg.gg.gg',
    '.gg..gg.',
    '.k.kk.k.',
    '..k..k..',
    '..kkkk..',
    '...kk...',
    '...kk...',
    '........',
  ],
});

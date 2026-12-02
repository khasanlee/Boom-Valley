// «Веер ×3» — три снаряда веером.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const SPREAD = [-6, 0, 6]; // отклонение от угла ствола, градусы

export const fan3 = defineWeapon({
  id: 'fan3',
  category: CATEGORY.BASIC,
  draftWeight: 6,
  explosionRadius: 22,
  damage: 16,
  look: 'small',
  fire(game, tank) {
    for (const angleOffset of SPREAD) game.launchProjectile(tank, this, { angleOffset });
  },
  icon: [
    'gg.gg.gg',
    'gg.gg.gg',
    '.k.kk.k.',
    '..k..k..',
    '..kkkk..',
    '...kk...',
    '...kk...',
    '........',
  ],
});

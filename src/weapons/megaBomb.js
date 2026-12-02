// «Мега-бомба» — огромный взрыв.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

export const megaBomb = defineWeapon({
  id: 'megaBomb',
  category: CATEGORY.POWER,
  draftWeight: 2,
  explosionRadius: 80,
  damage: 60,
  look: 'big',
  icon: [
    '.....yk.',
    '....k...',
    '..kkkk..',
    '.kgwggk.',
    'kggggggk',
    'kggggggk',
    '.kggggk.',
    '..kkkk..',
  ],
});

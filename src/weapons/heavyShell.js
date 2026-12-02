// «Тяжёлый снаряд» — большой взрыв.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

export const heavyShell = defineWeapon({
  id: 'heavyShell',
  category: CATEGORY.BASIC,
  draftWeight: 6,
  explosionRadius: 46,
  damage: 40,
  look: 'heavy',
  icon: [
    '.kkkkkk.',
    'kgwggggk',
    'kwgggggk',
    'krrrrrrk',
    'kggggggk',
    'kggggggk',
    'kggggggk',
    '.kkkkkk.',
  ],
});

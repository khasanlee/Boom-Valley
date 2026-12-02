// «Снаряд» — обычный выстрел, базовое оружие.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

export const shell = defineWeapon({
  id: 'shell',
  category: CATEGORY.BASIC,
  draftWeight: 10,
  explosionRadius: 30,
  damage: 30,
  icon: [
    '........',
    '..kkkk..',
    '.kgwggk.',
    '.kwgggk.',
    '.kggggk.',
    '.kggggk.',
    '..kkkk..',
    '........',
  ],
});

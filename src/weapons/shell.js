// «Снаряд» — обычный выстрел, базовое оружие.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

export const shell = defineWeapon({
  id: 'shell',
  category: CATEGORY.BASIC,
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

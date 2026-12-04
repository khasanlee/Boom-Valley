// «Щит» — умение: вокруг танка встаёт купол, который поглощает следующий урон целиком.
// Неважно, откуда урон: снаряд соперника, свой взрыв, вулкан, сосулька, яйцо или песок.
// Урон от падения щит не останавливает. Купол держится, пока его не пробьют. Тратит ход.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

export const shield = defineWeapon({
  id: 'shield',
  category: CATEGORY.SKILL,
  explosionRadius: 0,
  damage: 0,
  instant: true,
  fire(game, tank) {
    tank.shield = true;
    game.spawnEffect(tank.x, tank.center.y, 30, 'teleport');
  },
  icon: [
    '.kkkkkk.',
    'kccccwck',
    'kcwcccck',
    'kccccwck',
    'kcwcccck',
    '.kccccck',
    '..kccck.',
    '...kkk..',
  ],
});

// «Пулемёт» — очередь из 8 пуль.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const BULLETS = 8;
const INTERVAL = 0.07; // пауза между пулями, сек

export const machineGun = defineWeapon({
  id: 'machineGun',
  category: CATEGORY.TRICKY,
  draftWeight: 4,
  explosionRadius: 10,
  damage: 5,
  look: 'bullet',
  fire(game, tank) {
    for (let i = 0; i < BULLETS; i++) {
      game.schedule(i * INTERVAL, () => {
        game.launchProjectile(tank, this, { angleOffset: game.rng.range(-1.5, 1.5), speedFactor: 1.1 });
      });
    }
  },
  icon: [
    '........',
    'yy..yy..',
    'yyk.yyk.',
    'yy..yy..',
    '........',
    '..yy..yy',
    '..yyk.yy',
    '..yy..yy',
  ],
});

// «Стена» — вырастает высокая земляная стена. Прячься за ней или запри соперника в яме.
// Попал прямо в танк — стена встаёт вплотную к нему, со стороны стрелявшего.
import { TANK } from '../config.js';
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const WIDTH = 26;
const HEIGHT = 120;

export const wall = defineWeapon({
  id: 'wall',
  category: CATEGORY.TERRAIN,
  explosionRadius: 0,
  damage: 0,
  look: 'dirt',
  impact(game, projectile, hit) {
    let x = hit.x;
    let base = hit.y;
    if (hit.tank) {
      const away = Math.sign(hit.tank.x - projectile.owner.x) || 1;
      x = hit.tank.x - away * (TANK.width / 2 + WIDTH / 2 + 4);
      base = hit.tank.y;
    }
    const ground = game.terrain.surfaceY(x, base - HEIGHT); // стена стоит на земле, а не висит
    game.terrain.addRect(x - WIDTH / 2, ground - HEIGHT, WIDTH, HEIGHT + 12);
    game.spawnEffect(x, ground - HEIGHT / 2, 34, 'dust');
    return false;
  },
  icon: [
    '..bbbb..',
    '..bBbb..',
    '..bbbb..',
    '..bbBb..',
    '..bbbb..',
    '..bBbb..',
    '.lbbbbl.',
    'bbbbbbbb',
  ],
});

// «Метеоритный дождь» — вокруг точки попадания с неба падают 6 метеоритов.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const METEORS = 6;
const SPREAD = 100; // разброс вокруг точки попадания, px
const METEOR = { radius: 26, damage: 15, look: 'meteor' };

export const meteors = defineWeapon({
  id: 'meteors',
  category: CATEGORY.POWER,
  draftWeight: 2,
  explosionRadius: 16, // первый, «сигнальный» взрыв
  damage: 8,
  look: 'meteor',
  impact(game, projectile, hit) {
    game.explodeProjectile(projectile, hit.tank);
    if (projectile.data.meteor) return false;

    for (let i = 0; i < METEORS; i++) {
      game.schedule(0.3 + i * 0.2, () => {
        game.spawnProjectile({
          x: hit.x + game.rng.range(-SPREAD, SPREAD),
          y: -30,
          vx: 0,
          vy: 260,
          owner: projectile.owner,
          weapon: this,
          ...METEOR,
          data: { meteor: true },
        });
      });
    }
    return false;
  },
  icon: [
    'y.......',
    '.yo.....',
    '..oo....',
    '...okk..',
    '...kbBk.',
    '...kbbbk',
    '....kbbk',
    '.....kk.',
  ],
});

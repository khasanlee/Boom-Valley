// «Атомная бомба» — самолёт пролетает над полем и сбрасывает бомбу в точку, куда кликнул игрок.
// Ветер сносит бомбу, пока она падает, — точку надо выбирать с поправкой.
import { Plane } from '../entities/plane.js';
import { CATEGORY, defineWeapon } from './defineWeapon.js';

export const airstrike = defineWeapon({
  id: 'airstrike',
  category: CATEGORY.POWER,
  explosionRadius: 90,
  damage: 42,
  look: 'nuke',
  instant: true,
  targeting: 'point',
  fire(game, tank, { targetX }) {
    game.addActor(
      new Plane({
        drops: [targetX],
        worldWidth: game.terrain.width,
        onDrop: (x, y) => {
          game.spawnProjectile({ x, y, vx: 0, vy: 30, owner: tank, weapon: this });
        },
      }),
    );
  },
  icon: [
    '...kk...',
    '...gg...',
    'kkkggkkk',
    'kggggggk',
    '...gg...',
    '...gg...',
    '..kggk..',
    '...rr...',
  ],
});

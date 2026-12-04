// «Ковровая бомбардировка» — самолёт сбрасывает 5 бомб цепочкой вокруг точки, куда кликнул игрок.
// Каждая бомба слабая, но накрывает широкую полосу. Ветер сносит бомбы.
import { Plane } from '../entities/plane.js';
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const BOMBS = 5;
const GAP = 46; // расстояние между бомбами, px

export const carpetBomb = defineWeapon({
  id: 'carpetBomb',
  category: CATEGORY.POWER,
  explosionRadius: 30,
  damage: 16,
  look: 'bomb',
  instant: true,
  targeting: 'point',
  fire(game, tank, { targetX }) {
    const drops = Array.from({ length: BOMBS }, (_, i) => targetX + (i - (BOMBS - 1) / 2) * GAP);
    game.addActor(
      new Plane({
        drops,
        worldWidth: game.terrain.width,
        onDrop: (x, y) => {
          game.spawnProjectile({ x, y, vx: 0, vy: 30, owner: tank, weapon: this });
        },
      }),
    );
  },
  icon: [
    '.kk.kk..',
    'krrkrrk.',
    '.kk.kk..',
    '........',
    '..kk.kk.',
    '.kggkggk',
    '..kk.kk.',
    '........',
  ],
});

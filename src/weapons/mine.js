// «Мины» — снаряд лопается при попадании, и три мины разлетаются в стороны.
// Мина ложится на землю и ждёт: танк наехал на неё (сам, от взрывной волны, упал или прыгнул) — взрыв.
// Мина, упавшая прямо на танк, взрывается сразу. Взрыв рядом подрывает мины цепочкой.
// Сами мины живут в игре (game.mines, entities/mine.js) — здесь только выстрел и разлёт.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const SPREAD = [-1, 0, 1]; // влево, вверх, вправо
const SIDE_SPEED = 170; // скорость разлёта в стороны, px/s
const UP_SPEED = 260; // и вверх, px/s

export const mine = defineWeapon({
  id: 'mine',
  category: CATEGORY.TERRAIN,
  explosionRadius: 0, // сам снаряд не взрывается — только мины
  damage: 0,
  look: 'mineShell',
  impact(game, projectile, hit) {
    if (projectile.data.piece) {
      if (hit.tank) game.blowMine({ x: hit.x, y: hit.y, owner: projectile.owner }, hit.tank);
      else game.placeMine(hit.x, hit.y, projectile.owner);
      return false;
    }
    game.spawnEffect(hit.x, hit.y, 14, 'dust');
    for (const dir of SPREAD) {
      game.spawnProjectile({
        x: hit.x,
        y: hit.y - 6,
        vx: dir * SIDE_SPEED * (0.8 + Math.random() * 0.4) + (dir === 0 ? (Math.random() - 0.5) * 40 : 0),
        vy: -UP_SPEED * (0.85 + Math.random() * 0.3),
        owner: projectile.owner,
        weapon: this,
        look: 'mine',
        data: { piece: true },
      });
    }
    return false;
  },
  icon: [
    '........',
    '...rr...',
    '..kkkk..',
    '.kggwgk.',
    'kggggggk',
    'kkkkkkkk',
    '.k.kk.k.',
    'bbbbbbbb',
  ],
});

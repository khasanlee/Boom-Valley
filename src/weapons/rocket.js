// «Ракета» — летит строго по прямой, куда смотрит ствол. Ни гравитация, ни ветер на неё не действуют.
// Сила не важна: ракета всегда летит быстро.
import { degToRad } from '../core/math.js';
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const SPEED = 720; // px/s

export const rocket = defineWeapon({
  id: 'rocket',
  category: CATEGORY.TRICKY,
  explosionRadius: 26,
  damage: 30,
  look: 'rocket',
  gravityScale: 0,
  windScale: 0,
  fire(game, tank) {
    const tip = tank.barrelTip;
    const a = degToRad(tank.angle);
    game.spawnProjectile({ x: tip.x, y: tip.y, vx: Math.cos(a) * SPEED, vy: -Math.sin(a) * SPEED, owner: tank, weapon: this });
  },
  icon: [
    '......kk',
    '.....kwk',
    '....kggk',
    '...kggk.',
    '.kkggk..',
    'kooko...',
    '.yko....',
    'y.y.....',
  ],
});

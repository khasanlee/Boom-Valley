// «Прыгун» — умение: танк сам прыгает туда, куда смотрит ствол, с набранной силой.
// Прыжок тратит ход. Ветер на танк не действует.
import { JUMP, TANK } from '../config.js';
import { degToRad } from '../core/math.js';
import { TankJump } from '../entities/tankMotion.js';
import { CATEGORY, defineWeapon } from './defineWeapon.js';

export const jump = defineWeapon({
  id: 'jump',
  category: CATEGORY.SKILL,
  explosionRadius: 0,
  damage: 0,
  fire(game, tank) {
    const speed = (tank.power / TANK.maxPower) * JUMP.maxSpeed;
    const a = degToRad(tank.angle);
    game.addActor(new TankJump({ tank, terrain: game.terrain, vx: Math.cos(a) * speed, vy: -Math.sin(a) * speed }));
  },
  icon: [
    '...yy...',
    '..y..y..',
    '.y....y.',
    '........',
    '..kkkk..',
    '.krrrrk.',
    'kkkkkkkk',
    '.kgkgkk.',
  ],
});

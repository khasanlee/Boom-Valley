// «Самонаводка» — на спуске слегка доворачивает к ближайшему сопернику.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const STEER = 260; // максимальное боковое ускорение, px/s²
const MAX_SPEED_X = 420;

export const homing = defineWeapon({
  id: 'homing',
  category: CATEGORY.TRICKY,
  draftWeight: 4,
  explosionRadius: 26,
  damage: 26,
  look: 'homing',
  update(game, projectile, dt) {
    if (projectile.vy <= 0) return false; // пока летит вверх — как обычный снаряд
    const targets = game.tanks.filter((t) => t !== projectile.owner && !t.destroyed);
    if (targets.length === 0) return false;
    const target = targets.reduce((a, b) => (Math.abs(a.x - projectile.x) < Math.abs(b.x - projectile.x) ? a : b));
    const dx = target.x - projectile.x;
    projectile.vx += Math.max(-STEER, Math.min(STEER, dx * 2)) * dt;
    projectile.vx = Math.max(-MAX_SPEED_X, Math.min(MAX_SPEED_X, projectile.vx));
    return false; // дальше — обычный полёт
  },
  icon: [
    '..rrrr..',
    '.r....r.',
    'r..kk..r',
    'r.kgwk.r',
    'r.kggk.r',
    'r..kk..r',
    '.r....r.',
    '..rrrr..',
  ],
});

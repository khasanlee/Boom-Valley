// «Прыгун» — отскакивает от земли 3 раза, взрываясь на каждом отскоке.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const BOUNCES = 3;
const SMALL_BLAST = { radius: 18, damage: 10 };

export const bouncer = defineWeapon({
  id: 'bouncer',
  category: CATEGORY.TRICKY,
  draftWeight: 5,
  explosionRadius: 28, // последний, самый сильный взрыв
  damage: 24,
  impact(game, projectile, hit) {
    const bounces = projectile.data.bounces ?? 0;
    if (hit.tank || bounces >= BOUNCES) {
      game.explodeProjectile(projectile, hit.tank);
      return false;
    }
    game.explodeProjectile(projectile, null, SMALL_BLAST);
    // Отскок вверх, теряя часть скорости.
    projectile.data.bounces = bounces + 1;
    projectile.vy = -Math.max(140, Math.abs(projectile.vy) * 0.65);
    projectile.vx *= 0.85;
    projectile.y = hit.y - 3;
    return true;
  },
  icon: [
    '.....kk.',
    '....kgwk',
    '....kggk',
    '.k...kk.',
    'k.k.....',
    'k..k..k.',
    '....k.k.',
    'bbbbbbbb',
  ],
});

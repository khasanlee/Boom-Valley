// «Катушка» — после падения катится вниз по склону и взрывается.
import { CATEGORY, defineWeapon } from './defineWeapon.js';
import { rollStep, startRolling } from './helpers/rolling.js';

export const roller = defineWeapon({
  id: 'roller',
  category: CATEGORY.TRICKY,
  draftWeight: 5,
  explosionRadius: 34,
  damage: 32,
  impact(game, projectile, hit) {
    if (hit.tank) {
      game.explodeProjectile(projectile, hit.tank);
      return false;
    }
    startRolling(game, projectile);
    return true;
  },
  update(game, projectile, dt) {
    if (projectile.mode !== 'roll') return false; // ещё летит — обычная физика
    const status = rollStep(game, projectile, dt, { speed: 110, maxTime: 3 });
    if (status === 'gone') projectile.alive = false;
    else if (status === 'stopped' || status === 'tank') {
      game.explodeProjectile(projectile, projectile.data.touchedTank ?? null);
      projectile.alive = false;
    }
    return status !== 'falling';
  },
  icon: [
    '..kkkk..',
    '.kgggwk.',
    'kgg..ggk',
    'kg.kk.gk',
    'kg.kk.gk',
    'kgg..ggk',
    '.kggggk.',
    'bbkkkkbb',
  ],
});

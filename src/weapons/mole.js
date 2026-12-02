// «Крот» — уходит под землю и взрывается там, под целью.
import { CATEGORY, defineWeapon } from './defineWeapon.js';
import { startTunnel, tunnelStep } from './helpers/tunneling.js';

export const mole = defineWeapon({
  id: 'mole',
  category: CATEGORY.TRICKY,
  draftWeight: 4,
  explosionRadius: 40,
  damage: 36,
  impact(game, projectile, hit) {
    if (hit.tank) {
      game.explodeProjectile(projectile, hit.tank);
      return false;
    }
    startTunnel(projectile);
    return true;
  },
  update(game, projectile, dt) {
    if (projectile.mode !== 'tunnel') return false;
    const status = tunnelStep(game, projectile, dt, {
      speed: 160,
      carveRadius: 4,
      carveEvery: 4,
      maxDistance: 70,
    });
    if (status === 'gone') projectile.alive = false;
    else if (status === 'tank' || projectile.data.dug >= 70) {
      game.explodeProjectile(projectile, projectile.data.touchedTank ?? null);
      projectile.alive = false;
    }
    return true;
  },
  icon: [
    '..kk....',
    '.kgwk...',
    '.kggk...',
    'bbkkbbbb',
    'bBbbbBbb',
    'bbbb.kbb',
    'bBbbkrkb',
    'bbbbbkbb',
  ],
});

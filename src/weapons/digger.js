// «Землекоп» — роет длинный туннель. Урона не наносит.
import { CATEGORY, defineWeapon } from './defineWeapon.js';
import { startTunnel, tunnelStep } from './helpers/tunneling.js';

const LENGTH = 160;

export const digger = defineWeapon({
  id: 'digger',
  category: CATEGORY.TERRAIN,
  draftWeight: 3,
  explosionRadius: 10,
  damage: 0,
  impact(game, projectile, hit) {
    if (hit.tank) return false; // в танк — просто исчезает
    startTunnel(projectile);
    return true;
  },
  update(game, projectile, dt) {
    if (projectile.mode !== 'tunnel') return false;
    const status = tunnelStep(game, projectile, dt, {
      speed: 240,
      carveRadius: 11,
      carveEvery: 3,
      maxDistance: LENGTH,
    });
    if (status !== 'digging' || projectile.data.dug >= LENGTH) projectile.alive = false;
    return true;
  },
  icon: [
    '.kkkkkk.',
    '.kgwggk.',
    '..kggk..',
    '..kggk..',
    '...kk...',
    'bbbkkbbb',
    'bBb..bBb',
    'bbb..bbb',
  ],
});

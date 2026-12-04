// «Крот» — зарывается в землю почти горизонтально и роет до конца: насквозь через холм.
// Вылез с другой стороны — летит дальше и взрывается при следующем касании.
// Упёрся в танк под землёй — взрывается сразу. Не вылез за 420 px или дошёл до края карты — взрывается там.
import { CATEGORY, defineWeapon } from './defineWeapon.js';
import { startTunnel, tunnelStep } from './helpers/tunneling.js';

const MAX_TUNNEL = 420; // самый длинный туннель, px
const MAX_DIVE = (8 * Math.PI) / 180; // роет почти горизонтально — так проходит холмы насквозь
const EXIT_SPEED = 0.75; // доля скорости, с которой вылетает наружу

export const mole = defineWeapon({
  id: 'mole',
  category: CATEGORY.TRICKY,
  explosionRadius: 38,
  damage: 36,
  impact(game, projectile, hit) {
    // В танк или уже прорыл холм — взрыв.
    if (hit.tank || projectile.data.surfaced) {
      game.explodeProjectile(projectile, hit.tank);
      return false;
    }
    startTunnel(projectile, { maxDive: MAX_DIVE });
    return true;
  },
  update(game, projectile, dt) {
    if (projectile.mode !== 'tunnel') return false;
    const status = tunnelStep(game, projectile, dt, {
      speed: 260,
      carveRadius: 7,
      carveEvery: 3,
      maxDistance: MAX_TUNNEL,
      stopAtExit: true,
    });

    if (status === 'gone') {
      // Дошёл до края карты под землёй — взрывается у края.
      projectile.x = Math.min(Math.max(projectile.x, 0), game.terrain.width - 1);
      projectile.y = Math.min(projectile.y, game.terrain.height - 1);
      game.explodeProjectile(projectile, null);
      projectile.alive = false;
    } else if (status === 'exited') {
      // Вынырнули: дальше обычный полёт в ту же сторону.
      const { dirX, dirY, speed } = projectile.data;
      projectile.mode = 'fly';
      projectile.data.surfaced = true;
      projectile.vx = dirX * speed * EXIT_SPEED;
      projectile.vy = dirY * speed * EXIT_SPEED;
      projectile.trail = [];
    } else if (status === 'tank' || projectile.data.dug >= MAX_TUNNEL) {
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

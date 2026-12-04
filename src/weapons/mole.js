// «Крот» — проходит сквозь землю по той же дуге, по которой летел: та же сторона, тот же угол,
// гравитация тянет его вниз и под землёй — только движется он там медленнее и роет туннель.
// Вылез из земли — летит дальше и взрывается при следующем касании.
// Под землёй взрывается, если упёрся в танк или камень, прорыл 420 px или дошёл до края карты.
import { PHYSICS } from '../config.js';
import { CATEGORY, defineWeapon } from './defineWeapon.js';
import { startTunnel, tunnelStep } from './helpers/tunneling.js';

const MAX_TUNNEL = 420; // самый длинный туннель, px
const UNDERGROUND_PACE = 0.45; // под землёй время для крота идёт медленнее — дуга та же, но видно, как он роет

export const mole = defineWeapon({
  id: 'mole',
  category: CATEGORY.TRICKY,
  explosionRadius: 38,
  damage: 36,
  impact(game, projectile, hit) {
    // В танк или уже прорыл землю насквозь — взрыв.
    if (hit.tank || projectile.data.surfaced) {
      game.explodeProjectile(projectile, hit.tank);
      return false;
    }
    startTunnel(projectile);
    return true;
  },
  update(game, projectile, dt) {
    if (projectile.mode !== 'tunnel') return false;

    // Продолжаем полёт по дуге: гравитация меняет скорость, направление рытья — вдоль скорости.
    const pacedDt = dt * UNDERGROUND_PACE;
    projectile.vy += PHYSICS.gravity * pacedDt;
    const speed = Math.hypot(projectile.vx, projectile.vy) || 1;
    projectile.data.dirX = projectile.vx / speed;
    projectile.data.dirY = projectile.vy / speed;

    const status = tunnelStep(game, projectile, dt, {
      speed: speed * UNDERGROUND_PACE,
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
      // Вынырнул: дальше обычный полёт с той же скоростью.
      projectile.mode = 'fly';
      projectile.data.surfaced = true;
      projectile.trail = [];
    } else if (status === 'tank' || status === 'rock' || projectile.data.dug >= MAX_TUNNEL) {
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

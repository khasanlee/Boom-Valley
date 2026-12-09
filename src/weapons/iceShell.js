// «Ледяной снаряд» — слабый взрыв, зато замораживает танки рядом: иней достаёт дальше, чем взрыв.
// Замороженный танк весь свой следующий ход не может ездить и набирает силу вдвое медленнее.
// Щит забирает удар целиком — и заморозку тоже.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const FREEZE_REACH = 60; // замерзает танк, чей центр ближе этого к точке удара, px

export const iceShell = defineWeapon({
  id: 'iceShell',
  category: CATEGORY.TRICKY,
  explosionRadius: 26,
  damage: 16,
  look: 'ice',
  impact(game, projectile, hit) {
    const { x, y, radius } = projectile;
    // Кого заморозит — решаем до взрыва: взрыв снимет щит, а щит должен уберечь и от льда.
    const frozen = game.tanks.filter(
      (tank) =>
        !tank.destroyed &&
        !tank.shield &&
        (tank === hit.tank || Math.hypot(tank.center.x - x, tank.center.y - y) < FREEZE_REACH),
    );
    game.explodeProjectile(projectile, hit.tank, { style: 'iceBlast' });
    game.spawnEffect(x, y, FREEZE_REACH, 'frost');
    for (const tank of frozen) game.freezeTank(tank);
    return false;
  },
  icon: [
    '...kk...',
    '..kcck..',
    '.kcwcck.',
    'kcwwccck',
    'kccccwck',
    '.kcccck.',
    '..kcck..',
    '...kk...',
  ],
});

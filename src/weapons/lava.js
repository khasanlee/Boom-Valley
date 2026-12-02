// «Лава» — растекается по ложбинам и обжигает танки, которых коснётся.
import { CATEGORY, defineWeapon } from './defineWeapon.js';
import { rollStep, startRolling } from './helpers/rolling.js';

const BLOBS = 6;
const BLOB_DAMAGE = 7;
const BLOB_LIFETIME = 3; // сколько секунд лава живёт, сек

export const lava = defineWeapon({
  id: 'lava',
  category: CATEGORY.TERRAIN,
  draftWeight: 3,
  explosionRadius: 16,
  damage: 6,
  look: 'lava',
  impact(game, projectile, hit) {
    if (projectile.data.blob) return false; // капля упала с обрыва — просто гаснет
    game.explodeProjectile(projectile, hit.tank);
    // Капли растекаются в обе стороны.
    for (let i = 0; i < BLOBS; i++) {
      const dir = i % 2 === 0 ? -1 : 1;
      const blob = game.spawnProjectile({
        x: hit.x + dir * (2 + i * 2),
        y: hit.y,
        vx: dir,
        vy: 0,
        owner: projectile.owner,
        weapon: this,
        look: 'lava',
        data: { blob: true },
      });
      startRolling(game, blob, dir);
    }
    return false;
  },
  update(game, projectile, dt) {
    if (projectile.mode !== 'roll') return false;
    const data = projectile.data;
    let status = 'stopped';
    if (!data.pooled) {
      status = rollStep(game, projectile, dt, { speed: 55, maxTime: BLOB_LIFETIME });
      if (status === 'stopped') data.pooled = true; // застыла лужей — ещё немного горит
    } else {
      data.rollTime += dt;
      const tank = game.tanks.find((t) => !t.destroyed && t.containsPoint(projectile.x, projectile.y - 4));
      if (tank) {
        data.touchedTank = tank;
        status = 'tank';
      }
    }

    if (status === 'tank') {
      game.applyDamage(data.touchedTank, BLOB_DAMAGE, projectile.owner);
      game.spawnEffect(projectile.x, projectile.y, 6, 'blast');
      projectile.alive = false;
    } else if (status === 'gone' || data.rollTime > BLOB_LIFETIME) {
      projectile.alive = false;
    }
    return status !== 'falling';
  },
  icon: [
    '...r....',
    '..ror...',
    '.royor..',
    'royyyor.',
    'royyyor.',
    '.rooor..',
    '..rrr...',
    '........',
  ],
});

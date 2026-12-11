// Маленькие вулканы (Вулканический остров). Если взрыв накроет вулкан, он трижды извергается:
// каждый раз лавовый шар летит в соперника стрелявшего — 7 урона (или 7 очков стрелявшему).
// После извержения вулкан гаснет и исчезает.

import { CATEGORY, defineWeapon } from '../../weapons/defineWeapon.js';

const BURSTS = 3;
const BURST_DAMAGE = 7;
const BURST_GAP = 0.45; // пауза между извержениями, сек
const BOLT_TIME = 1.1; // сколько летит лавовый шар, сек
const SPAWN_CLEARANCE = 140;

/** Лавовый шар из вулкана: летит по дуге точно в цель, урон без воронки. */
const VENT_BOLT = defineWeapon({
  id: 'ventBolt',
  category: CATEGORY.HAZARD,
  look: 'lava',
  explosionRadius: 0,
  damage: BURST_DAMAGE,
  update(game, projectile, dt) {
    const d = projectile.data;
    d.t = Math.min(1, d.t + dt / BOLT_TIME);
    // Цель могла сдвинуться — летим к её текущему положению.
    const to = d.target.center;
    const x = d.fromX + (to.x - d.fromX) * d.t;
    const arc = Math.sin(d.t * Math.PI) * d.height;
    const y = d.fromY + (to.y - d.fromY) * d.t - arc;
    projectile.vx = (x - projectile.x) / dt;
    projectile.vy = (y - projectile.y) / dt;
    projectile.x = x;
    projectile.y = y;
    projectile.age += dt;
    projectile.trail.push({ x, y });
    if (projectile.trail.length > 30) projectile.trail.shift();

    if (d.t >= 1) {
      if (!d.target.destroyed) game.applyDamage(d.target, BURST_DAMAGE, projectile.owner, { cause: 'ventBolt' });
      game.spawnEffect(x, y, 16, 'blast');
      projectile.alive = false;
    }
    return true;
  },
});

export class Vents {
  constructor(game, rng, spawnXs) {
    this.type = 'vents';
    this.layer = 'ground';
    this.vents = [];
    const count = rng.int(3, 4);
    for (let tries = 0; tries < 80 && this.vents.length < count; tries++) {
      const x = rng.range(90, game.terrain.width - 90);
      if (spawnXs.some((sx) => Math.abs(sx - x) < SPAWN_CLEARANCE)) continue;
      if (this.vents.some((v) => Math.abs(v.x - x) < 130)) continue;
      if (game.terrain.surfaceY(x) >= game.terrain.height) continue; // над пропастью
      this.vents.push({ x, active: true, phase: rng.range(0, 10) });
    }
  }

  update(dt) {
    for (const vent of this.vents) vent.phase += dt;
  }

  /** Взрыв рядом с вулканом будит его. */
  onExplosion(game, x, y, radius, attacker) {
    for (const vent of this.vents) {
      if (!vent.active) continue;
      const ventY = game.terrain.surfaceY(vent.x) - 10; // середина конуса
      if (Math.hypot(vent.x - x, ventY - y) > radius + 16) continue;
      vent.active = false;
      const target = game.opponentOf(attacker);
      for (let i = 0; i < BURSTS; i++) {
        game.schedule(0.2 + i * BURST_GAP, () => {
          const fromY = game.terrain.surfaceY(vent.x) - 22;
          game.spawnEffect(vent.x, fromY, 18, 'blast');
          game.spawnProjectile({
            x: vent.x,
            y: fromY,
            vx: 0,
            vy: 0,
            owner: attacker,
            weapon: VENT_BOLT,
            data: { fromX: vent.x, fromY, target, t: 0, height: 160 + i * 30 },
          });
        });
      }
    }
  }
}

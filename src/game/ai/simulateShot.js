// «Выстрел в уме»: бот прогоняет полёт снаряда по тем же формулам, что и игра,
// но ничего не меняет в мире — только узнаёт, куда снаряд упадёт.

import { PHYSICS, TANK, WORLD } from '../../config.js';
import { degToRad } from '../../core/math.js';
import { ALTITUDE as PLANE_ALTITUDE } from '../../entities/plane.js';
import { isOutOfWorld, traceSegment } from '../collision.js';

const MAX_TIME = 12; // дольше снаряды почти не летают, сек

/** Препятствия, которые стоят на месте (сосульки). Курицы летают — их бот не предугадывает. */
function staticObstacles(game) {
  return game.obstacles.filter((obstacle) => !obstacle.moving);
}

/** Откуда вылетит снаряд при таком угле: конец ствола. */
export function muzzle(tank, angle) {
  const pivot = tank.pivot;
  const a = degToRad(angle);
  return { x: pivot.x + Math.cos(a) * TANK.barrelLength, y: pivot.y - Math.sin(a) * TANK.barrelLength };
}

/**
 * Куда упадёт снаряд.
 * @returns {{x:number, y:number, tank:object|null, obstacle:object|null, out:boolean, time:number}}
 *   out — улетел за край карты
 */
export function simulateShot(game, tank, weapon, angle, power) {
  const start = muzzle(tank, angle);
  const speed = (power / TANK.maxPower) * PHYSICS.maxShotSpeed;
  const a = degToRad(angle);
  return simulateFlight(game, {
    x: start.x,
    y: start.y,
    vx: Math.cos(a) * speed,
    vy: -Math.sin(a) * speed,
    weapon,
    owner: tank,
  });
}

/** Куда упадёт бомба, сброшенная самолётом над точкой x (ветер её сносит). */
export function simulateDrop(game, x, weapon) {
  return simulateFlight(game, { x, y: PLANE_ALTITUDE + 14, vx: 0, vy: 30, weapon, owner: null });
}

function simulateFlight(game, { x, y, vx, vy, weapon, owner }) {
  const dt = PHYSICS.fixedDt;
  const gravity = PHYSICS.gravity * weapon.gravityScale;
  const wind = game.wind.accel * weapon.windScale;
  const options = { terrain: game.terrain, tanks: game.tanks, ignoreTank: owner, obstacles: staticObstacles(game) };
  const p = { x, y };

  for (let time = 0; time < MAX_TIME; time += dt) {
    // Тот же порядок, что в Projectile.step: сначала скорость, потом позиция.
    vx += wind * dt;
    vy += gravity * dt;
    const from = { x: p.x, y: p.y };
    p.x += vx * dt;
    p.y += vy * dt;
    options.ignoreTank = time + dt < PHYSICS.ownerSafeTime ? owner : null; // как projectile.age после шага
    const hit = traceSegment(from, p, options);
    if (hit) return { x: hit.x, y: hit.y, tank: hit.tank, obstacle: hit.obstacle ?? null, out: false, time };
    if (isOutOfWorld(p, WORLD)) return { x: p.x, y: p.y, tank: null, obstacle: null, out: true, time };
  }
  return { x: p.x, y: p.y, tank: null, obstacle: null, out: true, time: MAX_TIME };
}

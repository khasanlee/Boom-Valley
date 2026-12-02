// Качение по земле (Катушка, Лава): снаряд едет по поверхности вниз по склону.

const MAX_UPHILL_STEPS = 6; // сколько пикселей подряд может катиться в горку, потом останавливается
const MAX_DROP = 40; // с обрыва выше этого — падает по обычной физике

/** Перейти в режим качения: выбираем направление вниз по склону. */
export function startRolling(game, projectile, forcedDir = 0) {
  const { terrain } = game;
  const left = terrain.surfaceY(projectile.x - 6, projectile.y - 20);
  const right = terrain.surfaceY(projectile.x + 6, projectile.y - 20);
  const downhill = right > left ? 1 : left > right ? -1 : Math.sign(projectile.vx) || 1;

  projectile.mode = 'roll';
  projectile.trail = [];
  projectile.vx = 0;
  projectile.vy = 0;
  projectile.y = terrain.surfaceY(projectile.x, projectile.y - 12);
  projectile.data.rollDir = forcedDir || downhill;
  projectile.data.rollTime = 0;
  projectile.data.uphill = 0;
  projectile.data.progress = 0;
}

/**
 * Один шаг качения.
 * @returns {'rolling'|'stopped'|'tank'|'falling'|'gone'}
 *   tank — коснулся танка (projectile.data.touchedTank); falling — сорвался с обрыва
 */
export function rollStep(game, projectile, dt, { speed, maxTime }) {
  const { terrain, tanks } = game;
  const data = projectile.data;
  data.rollTime += dt;
  projectile.age += dt;
  if (data.rollTime > maxTime) return 'stopped';

  data.progress += speed * dt;
  while (data.progress >= 1) {
    data.progress -= 1;
    const nextX = projectile.x + data.rollDir;
    if (nextX < 0 || nextX >= terrain.width) return 'gone';

    const ground = terrain.surfaceY(nextX, projectile.y - 4);
    if (ground < projectile.y - 3) return 'stopped'; // стенка

    if (ground > projectile.y + MAX_DROP) {
      // Обрыв: дальше летим по обычной физике, при падении снова покатимся.
      projectile.x = nextX;
      projectile.mode = 'fly';
      projectile.vx = data.rollDir * speed;
      projectile.vy = 0;
      return 'falling';
    }

    data.uphill = ground < projectile.y ? data.uphill + 1 : 0;
    if (data.uphill > MAX_UPHILL_STEPS) return 'stopped';

    projectile.x = nextX;
    projectile.y = ground;

    const tank = tanks.find((t) => !t.destroyed && t.containsPoint(projectile.x, projectile.y - 4));
    if (tank) {
      data.touchedTank = tank;
      return 'tank';
    }
  }
  return 'rolling';
}

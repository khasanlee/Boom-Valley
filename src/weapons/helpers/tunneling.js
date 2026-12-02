// Движение сквозь землю (Крот, Землекоп): снаряд идёт по прямой и роет туннель.

/** Перейти в режим рытья в направлении полёта. */
export function startTunnel(projectile) {
  const speed = Math.hypot(projectile.vx, projectile.vy) || 1;
  projectile.mode = 'tunnel';
  projectile.data.dirX = projectile.vx / speed;
  projectile.data.dirY = projectile.vy / speed;
  projectile.data.dug = 0; // сколько пикселей уже прорыто
  projectile.data.progress = 0;
}

/**
 * Один шаг рытья.
 * @returns {'digging'|'tank'|'gone'} tank — упёрся в танк (projectile.data.touchedTank)
 */
export function tunnelStep(game, projectile, dt, { speed, carveRadius, carveEvery, maxDistance }) {
  const { terrain, tanks } = game;
  const data = projectile.data;
  projectile.age += dt;
  data.progress += speed * dt;

  while (data.progress >= 1 && data.dug < maxDistance) {
    data.progress -= 1;
    projectile.x += data.dirX;
    projectile.y += data.dirY;
    data.dug += 1;

    if (projectile.x < 0 || projectile.x >= terrain.width || projectile.y >= terrain.height) return 'gone';
    if (carveRadius > 0 && data.dug % carveEvery === 0) {
      terrain.carveCircle(projectile.x, projectile.y, carveRadius);
    }
    const tank = tanks.find((t) => !t.destroyed && t !== projectile.owner && t.containsPoint(projectile.x, projectile.y));
    if (tank) {
      data.touchedTank = tank;
      return 'tank';
    }
  }
  return 'digging';
}

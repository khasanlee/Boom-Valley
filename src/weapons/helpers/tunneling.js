// Движение сквозь землю (Крот, Бур): снаряд идёт по прямой и роет туннель.

/**
 * Перейти в режим рытья.
 * @param {number} maxDive насколько круто вниз можно рыть, радианы от горизонта (по умолчанию — как летел)
 */
export function startTunnel(projectile, { maxDive = Math.PI / 2 } = {}) {
  const speed = Math.hypot(projectile.vx, projectile.vy) || 1;
  let angle = Math.atan2(projectile.vy, projectile.vx); // > 0 — вниз
  const below = Math.abs(angle) <= Math.PI / 2 ? angle : Math.PI - angle; // наклон вниз от горизонта
  if (below > maxDive) angle = Math.abs(angle) <= Math.PI / 2 ? maxDive : Math.PI - maxDive;

  projectile.mode = 'tunnel';
  projectile.data.speed = speed; // скорость в момент удара — пригодится, если снаряд вылетит наружу
  projectile.data.dirX = Math.cos(angle);
  projectile.data.dirY = Math.sin(angle);
  projectile.data.dug = 0; // сколько пикселей уже прорыто
  projectile.data.progress = 0;
  projectile.data.exitIn = null; // через сколько пикселей земля кончится
}

/**
 * Один шаг рытья.
 * @param {boolean} stopAtExit сообщить 'exited', когда земля впереди кончилась (вышли с другой стороны)
 * @returns {'digging'|'tank'|'gone'|'exited'|'rock'} tank — упёрся в танк (projectile.data.touchedTank),
 *   rock — упёрся в неразрушимый камень
 */
export function tunnelStep(game, projectile, dt, { speed, carveRadius, carveEvery, maxDistance, stopAtExit = false }) {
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
    if (terrain.isHard(projectile.x, projectile.y)) return 'rock';

    const tank = tanks.find((t) => !t.destroyed && t !== projectile.owner && t.containsPoint(projectile.x, projectile.y));
    if (tank) {
      data.touchedTank = tank;
      return 'tank';
    }

    // Землю проверяем впереди, за краем будущей ямы: сам туннель позади уже пустой.
    if (stopAtExit) {
      if (data.exitIn === null) {
        const look = carveRadius + 2;
        const ahead = terrain.isSolid(projectile.x + data.dirX * look, projectile.y + data.dirY * look);
        if (!ahead && data.dug > 3) data.exitIn = look;
      } else if (--data.exitIn <= 0) {
        return 'exited';
      }
    }

    if (carveRadius > 0 && data.dug % carveEvery === 0) {
      terrain.carveCircle(projectile.x, projectile.y, carveRadius);
    }
  }
  return 'digging';
}

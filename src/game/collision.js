// Проверка столкновений снаряда.
// За один шаг снаряд может пролететь несколько пикселей, поэтому проверяем
// весь отрезок «откуда → куда» с шагом в 1 пиксель — так он не «проскочит» тонкую стенку.

/**
 * @param {Array} obstacles препятствия в воздухе (опасности карты с hitTest): сосульки, курицы
 * @returns {{x:number, y:number, tank:object|null, obstacle?:object, target?:object} | null}
 *   точка попадания или null; obstacle — опасность карты, target — во что именно попали
 */
export function traceSegment(from, to, { terrain, tanks, ignoreTank = null, obstacles = [] }) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));

  for (let i = 1; i <= steps; i++) {
    const x = from.x + (dx * i) / steps;
    const y = from.y + (dy * i) / steps;

    for (const tank of tanks) {
      if (tank !== ignoreTank && tank.containsPoint(x, y)) return { x, y, tank };
    }
    for (const obstacle of obstacles) {
      const target = obstacle.hitTest(x, y);
      if (target) return { x, y, tank: null, obstacle, target };
    }
    if (terrain.isSolid(x, y)) return { x, y, tank: null };
  }
  return null;
}

/** Улетел ли снаряд за пределы карты. Сверху — можно (он ещё упадёт), но не бесконечно высоко. */
export function isOutOfWorld(projectile, world) {
  const margin = 60;
  return (
    projectile.x < -margin ||
    projectile.x > world.width + margin ||
    projectile.y > world.height + margin ||
    projectile.y < -world.height * 1.6 // так высоко обычный снаряд не взлетает — значит, ракета ушла в небо
  );
}

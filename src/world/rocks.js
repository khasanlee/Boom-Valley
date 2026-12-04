// Неразрушимые камни внутри холмов (Зелёные холмы). Одни спрятаны в земле,
// другие торчат наружу. Под самими танками камней нет — там ровная площадка.

const SPAWN_CLEARANCE = 70; // не ближе к месту танка, px

/**
 * @param {import('./terrain.js').Terrain} terrain
 * @param {{count:[number, number], radius:[number, number]}} config из файла карты (поле rocks)
 * @param {number[]} spawnXs где стоят танки, px
 */
export function placeRocks(terrain, config, spawnXs, rng) {
  if (!config) return;
  const count = rng.int(config.count[0], config.count[1]);
  const placed = [];
  for (let attempt = 0; attempt < 60 && placed.length < count; attempt++) {
    const radius = rng.range(config.radius[0], config.radius[1]);
    const x = rng.range(60, terrain.width - 60);
    if (spawnXs.some((sx) => Math.abs(sx - x) < SPAWN_CLEARANCE + radius)) continue;
    if (placed.some((p) => Math.abs(p.x - x) < p.radius + radius + 30)) continue;
    // Центр — от «торчит наполовину» до «спрятан целиком».
    const surface = terrain.surfaceY(x);
    const y = surface + rng.range(radius * 0.1, radius * 1.8);
    if (y > terrain.height - radius) continue;
    const bumps = Array.from({ length: 9 }, () => rng.range(0.82, 1.12));
    terrain.addRock(x, y, radius, bumps);
    placed.push({ x, radius });
  }
}

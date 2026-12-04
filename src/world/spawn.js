// Где появляются танки. Каждую партию — в разных местах: у карты есть диапазоны для каждого игрока
// (доли ширины). Если диапазонов нет — берём ±0.08 вокруг spawn.

const DEFAULT_SPREAD = 0.08;

/** @returns {number[]} доля ширины для каждого игрока */
export function pickSpawns(map, rng) {
  const ranges = map.spawnRanges ?? map.spawn.map((share) => [share - DEFAULT_SPREAD, share + DEFAULT_SPREAD]);
  return ranges.map(([min, max]) => rng.range(min, max));
}

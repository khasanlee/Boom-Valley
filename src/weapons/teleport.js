// «Телепорт» — умение: переносит танк в случайное безопасное место. Тратит ход.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const EDGE_MARGIN = 60; // не ближе к краю карты, px
const MIN_DISTANCE = 150; // не ближе к другим танкам, px
const MAX_SLOPE = 16; // насколько неровной может быть земля под танком, px
const ATTEMPTS = 80;

export const teleport = defineWeapon({
  id: 'teleport',
  category: CATEGORY.SKILL,
  explosionRadius: 0,
  damage: 0,
  instant: true,
  fire(game, tank) {
    const spot = findSafeSpot(game, tank);
    if (!spot) return; // некуда — ход просто тратится
    game.spawnEffect(tank.x, tank.center.y, 22, 'teleport');
    tank.x = spot;
    tank.placeOnGround(game.terrain);
    game.spawnEffect(tank.x, tank.center.y, 22, 'teleport');
  },
  icon: [
    '..cccc..',
    '.c....c.',
    'c..pp..c',
    'c.p..p.c',
    'c.p.cp.c',
    'c..pp..c',
    '.c....c.',
    '..cccc..',
  ],
});

function findSafeSpot(game, tank) {
  const { terrain, tanks, rng } = game;
  // Опасности карты могут подсунуть своё место (зыбучий песок).
  for (const hazard of game.hazards) {
    const spot = hazard.teleportSpot?.(game, tank);
    if (spot != null) return spot;
  }
  for (let i = 0; i < ATTEMPTS; i++) {
    const x = Math.round(rng.range(EDGE_MARGIN, terrain.width - EDGE_MARGIN));
    if (tanks.some((other) => other !== tank && Math.abs(other.x - x) < MIN_DISTANCE)) continue;
    const y = terrain.surfaceY(x);
    if (y > terrain.height - 60) continue; // слишком низко, у самой воды
    const slope = Math.abs(terrain.surfaceY(x - 14) - terrain.surfaceY(x + 14));
    if (slope > MAX_SLOPE) continue;
    return x;
  }
  return null;
}

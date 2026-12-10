// Опасности и препятствия карт. Карта перечисляет свои в поле hazards.
//
// Опасность — объект, у которого могут быть:
//   type, layer ('ground' — рисуется на земле, 'sky' — поверх снарядов);
//   update(dt)                              — анимация, движение;
//   hitTest(x, y) → объект | null           — препятствие в воздухе, в него врезаются снаряды;
//   onProjectileHit(game, projectile, hit)  — снаряд врезался (hit.target — во что именно);
//   onExplosion(game, x, y, radius, attacker) — рядом был взрыв;
//   onTankSettled(game, tank) → boolean     — танк стоит на месте; true — что-то началось;
//   teleportSpot(game, tank) → x | null     — куда телепорт может выбросить танк;
//   onTurnStart(game)                       — начался новый ход (ящики с припасами, world/crates.js).

import { Chickens } from './chickens.js';
import { Icicles } from './icicles.js';
import { Quicksand } from './quicksand.js';
import { Vents } from './vents.js';

const HAZARDS = {
  quicksand: Quicksand,
  vents: Vents,
  icicles: Icicles,
  chickens: Chickens,
};

/** @param {number[]} spawnXs где стоят танки, px */
export function createHazards(map, game, rng, spawnXs) {
  return (map.hazards ?? []).map((name) => new HAZARDS[name](game, rng, spawnXs));
}

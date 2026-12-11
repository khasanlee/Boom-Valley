// Зыбучие пески (Пустынный каньон). Танк, оказавшийся на песке, засасывает в яму,
// он теряет здоровье (или сопернику — очки), а песок после этого исчезает.
// Танки нередко появляются прямо на песке — в начале партии и после телепорта.

import { TANK } from '../../config.js';
import { TankSink } from '../../entities/tankMotion.js';

const DAMAGE = 12;
const SINK_DEPTH = 30; // на сколько танк уходит вниз, px
const SPAWN_CHANCE = 0.5; // шанс, что под танком в начале партии окажется песок
const TELEPORT_CHANCE = 0.5; // шанс, что телепорт выбросит прямо на песок
const EXTRA_PATCHES = [2, 3]; // сколько ещё пятен в случайных местах

export class Quicksand {
  constructor(game, rng, spawnXs) {
    this.type = 'quicksand';
    this.layer = 'ground';
    this.rng = rng;
    this.patches = [];

    // Под танками — с большим шансом.
    for (const x of spawnXs) if (rng.next() < SPAWN_CHANCE) this.addPatch(x);
    // И ещё несколько где угодно.
    const extra = rng.int(EXTRA_PATCHES[0], EXTRA_PATCHES[1]);
    for (let i = 0, tries = 0; i < extra && tries < 50; tries++) {
      const x = rng.range(70, game.terrain.width - 70);
      if (this.patches.some((p) => Math.abs(p.x - x) < 120)) continue;
      if (game.terrain.surfaceY(x) > game.terrain.height - 80) continue; // не на дне каньона у воды
      this.addPatch(x);
      i++;
    }
  }

  addPatch(x) {
    this.patches.push({ x, half: this.rng.range(34, 44), active: true });
  }

  /** Танк стоит на активном песке? — засасываем. */
  onTankSettled(game, tank) {
    const patch = this.patches.find((p) => p.active && Math.abs(p.x - tank.x) < p.half + 4);
    if (!patch) return false;
    // Танк должен стоять на поверхности возле песка, а не над ним в воздухе или глубоко под ним.
    if (Math.abs(game.terrain.surfaceY(tank.x, tank.y - TANK.height) - tank.y) > 6) return false;

    patch.active = false;
    game.addActor(
      new TankSink({
        tank,
        terrain: game.terrain,
        depth: SINK_DEPTH,
        onDone: () => game.applyDamage(tank, DAMAGE, game.opponentOf(tank), { fromMap: true, cause: 'quicksand' }),
      }),
    );
    game.spawnEffect(tank.x, tank.y, 30, 'dust');
    return true;
  }

  /** Телепорт иногда выбрасывает прямо на песок (если он далеко от соперника). */
  teleportSpot(game, tank) {
    if (this.rng.next() >= TELEPORT_CHANCE) return null;
    const enemy = game.opponentOf(tank);
    const options = this.patches.filter((p) => p.active && Math.abs(p.x - enemy.x) > 150 && Math.abs(p.x - tank.x) > 40);
    return options.length ? this.rng.pick(options).x : null;
  }
}

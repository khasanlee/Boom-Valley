// Ящики с припасами: время от времени спускаются на парашюте посреди поля.
// Забирает тот, кто попал в ящик снарядом, накрыл его взрывом или подъехал вплотную.
// Внутри — оружие (+1 выстрел), топливо, щит или ремонт. Устроены как опасность карты:
// препятствие в воздухе (hitTest), реагирует на взрывы, живёт своей жизнью (update).

import { MOVE, TANK, WORLD } from '../config.js';
import { WIN_MODE } from '../game/rules.js';
import { CATEGORY } from '../weapons/defineWeapon.js';
import { WEAPONS, WEAPON_LIST, sortWeapons } from '../weapons/index.js';

export const CRATE = {
  firstTurn: 3, // ящики появляются начиная с этого хода
  chance: 0.4, // шанс в начале хода, если на поле нет ящика
  pause: 2, // после ящика — столько ходов без нового
  lifeTurns: 6, // ящик, который никто не забрал, исчезает через столько ходов
  half: 8, // полуразмер ящика, px
  fuel: 60, // сколько топлива в ящике
  heal: 20, // сколько HP чинит
};

// Что внутри: вес (чем больше, тем чаще). Ремонт — только в «Выживании».
const CONTENTS = [
  { kind: 'weapon', weight: 45 },
  { kind: 'fuel', weight: 25 },
  { kind: 'shield', weight: 15 },
  { kind: 'repair', weight: 15 },
];
const POWER_CHANCE = 0.15; // оружие из ящика — мощное с таким шансом

const CHUTE_SPEED = 85; // скорость спуска на парашюте, px/s
const WIND_DRIFT = 0.4; // насколько ветер сносит парашют
const FALL_GRAVITY = 600;
const WATER_LINE = WORLD.height - 20; // ниже — утонул
const AWAY_FROM_TANKS = 140; // ящик падает не ближе этого к танкам, px

export class Crates {
  /**
   * @param {object} [rules] поправки к CRATE для этой партии (уровни аркады: firstTurn, chance, pause, lifeTurns), а ещё:
   *   contents — только эти виды припасов, например ['weapon', 'fuel'];
   *   weapons — оружие только из этого списка (id);
   *   dropNear — [мин, макс]: ящик падает на таком расстоянии от того, чей ход, px (а не вдали от танков);
   *   atStart — первый ящик сразу в начале партии (это делает arcade/arcade.js)
   */
  constructor(game, rng, rules = {}) {
    this.rules = { ...CRATE, ...rules };
    this.type = 'crates';
    this.layer = 'ground';
    this.moving = true; // бот не считает ящик препятствием
    this.game = game;
    this.rng = rng;
    this.list = []; // { x, y, vy, chute, turnsLeft }
    this.sinceLast = this.rules.pause; // ходов с прошлого ящика
  }

  /** Начало хода: может спуститься новый ящик; старый, который никто не взял, исчезает. */
  onTurnStart(game) {
    for (const crate of this.list) crate.turnsLeft -= 1;
    for (const crate of this.list.filter((c) => c.turnsLeft <= 0)) this.remove(crate, 'dust');
    if (this.list.length > 0) return;
    this.sinceLast += 1;
    const { firstTurn, pause, chance } = this.rules;
    if (game.turn < firstTurn || this.sinceLast <= pause || this.rng.next() >= chance) return;
    const x = this.pickDropX(game);
    if (x === null) return;
    this.list.push({ x, y: -CRATE.half * 2, vy: CHUTE_SPEED, chute: true, turnsLeft: this.rules.lifeTurns });
    this.sinceLast = 0;
  }

  /** Куда сбросить: не рядом с танками и не туда, где под ящиком сразу вода или лава. */
  pickDropX(game) {
    const { terrain, tanks } = game;
    if (this.rules.dropNear) return this.pickNearX(game);
    for (let i = 0; i < 30; i++) {
      const x = this.rng.range(80, terrain.width - 80);
      if (tanks.some((t) => Math.abs(t.x - x) < AWAY_FROM_TANKS)) continue;
      if (terrain.surfaceY(x) > WATER_LINE - 20) continue;
      return x;
    }
    return null;
  }

  /** Рядом с тем, чей ход: подъехать и забрать (уровни аркады). */
  pickNearX(game) {
    const { terrain, currentTank: tank } = game;
    const [min, max] = this.rules.dropNear;
    for (let i = 0; i < 30; i++) {
      const x = tank.x + (this.rng.next() < 0.5 ? -1 : 1) * this.rng.range(min, max);
      if (x < 40 || x > terrain.width - 40) continue;
      if (terrain.surfaceY(x) > WATER_LINE - 20 || Math.abs(terrain.surfaceY(x) - tank.y) > 60) continue;
      return x;
    }
    return null;
  }

  update(dt) {
    const { game } = this;
    const { terrain } = game;
    for (const crate of [...this.list]) {
      if (crate.chute) {
        crate.x = Math.min(terrain.width - 20, Math.max(20, crate.x + game.wind.accel * WIND_DRIFT * dt));
        crate.y += CHUTE_SPEED * dt;
      } else if (!terrain.isSolid(crate.x, crate.y + 1)) {
        crate.vy += FALL_GRAVITY * dt; // под ящиком выбили землю — падает
        crate.y += crate.vy * dt;
      } else {
        crate.vy = 0;
      }
      // Коснулся земли — парашют сложился, ящик стоит на поверхности.
      if (crate.chute && crate.y >= 0 && terrain.isSolid(crate.x, crate.y + 1)) {
        crate.chute = false;
        crate.vy = 0;
        crate.y = terrain.surfaceY(crate.x, crate.y - CRATE.half * 2);
      }
      if (crate.y >= WATER_LINE) {
        this.remove(crate, null);
        continue;
      }
      const tank = game.tanks.find((t) => this.touches(t, crate));
      if (tank) this.collect(crate, tank);
    }
  }

  touches(tank, crate) {
    if (tank.destroyed) return false;
    const nearX = Math.abs(tank.x - crate.x) < TANK.width / 2 + CRATE.half;
    const nearY = crate.y > tank.y - TANK.height - CRATE.half && crate.y - CRATE.half * 2 < tank.y;
    return nearX && nearY;
  }

  /** Точка внутри ящика (ящик стоит низом на y). */
  hitTest(x, y) {
    return this.list.find((c) => Math.abs(x - c.x) <= CRATE.half && y <= c.y && y >= c.y - CRATE.half * 2) ?? null;
  }

  /** Снаряд попал в ящик: ящик — стрелявшему, а снаряд срабатывает, как при обычном попадании. */
  onProjectileHit(game, projectile, hit) {
    this.collect(hit.target, projectile.owner);
    projectile.weapon.impact(game, projectile, { x: hit.x, y: hit.y, tank: null });
  }

  /** Взрыв накрыл ящик — он достаётся тому, чей это взрыв (взрыв карты ящик просто разбивает). */
  onExplosion(game, x, y, radius, attacker) {
    for (const crate of [...this.list]) {
      if (Math.hypot(crate.x - x, crate.y - CRATE.half - y) > radius * 1.3 + CRATE.half) continue;
      if (attacker) this.collect(crate, attacker);
      else this.remove(crate, 'dust');
    }
  }

  remove(crate, effect) {
    this.list = this.list.filter((c) => c !== crate);
    if (effect) this.game.spawnEffect(crate.x, crate.y - CRATE.half, 18, effect);
  }

  /** Открыть ящик для танка: что-нибудь полезное ему прямо сейчас. */
  collect(crate, tank) {
    if (!this.list.includes(crate)) return;
    this.remove(crate, 'teleport'); // вспышка на месте открытого ящика
    if (tank.destroyed) return;
    const { game } = this;
    const allowed = CONTENTS.filter(({ kind }) => !this.rules.contents || this.rules.contents.includes(kind));
    const useful = allowed.filter(({ kind }) => {
      if (kind === 'fuel') return tank.fuel < MOVE.fuel;
      if (kind === 'shield') return !tank.shield;
      if (kind === 'repair') return game.mode === WIN_MODE.HP && tank.hp < tank.maxHp;
      return true;
    });
    const { kind } = weightedPick(useful.length ? useful : allowed, this.rng);
    let weapon = null;
    if (kind === 'weapon') {
      weapon = this.pickWeapon(game);
      tank.arsenal = sortWeapons([...tank.arsenal, weapon]);
      tank.selectedWeapon ??= weapon;
      game.showText(tank, '+1', '#f6d58e');
    } else if (kind === 'fuel') {
      tank.fuel = Math.min(MOVE.fuel, tank.fuel + CRATE.fuel);
      game.showText(tank, `+${CRATE.fuel}`, '#ef9a5c');
    } else if (kind === 'shield') {
      tank.shield = true;
      game.spawnEffect(tank.x, tank.center.y, 30, 'teleport');
    } else {
      const healed = Math.min(CRATE.heal, tank.maxHp - tank.hp);
      tank.hp += healed;
      game.showText(tank, `+${healed}`, '#9be39b');
    }
    game.pickups.push({ tank, kind, weapon });
    game.emit('crate', { tank, kind, inAir: crate.chute });
  }

  /** Оружие из ящика: обычное, изредка мощное; умений (щит, телепорт…) не бывает. */
  pickWeapon(game) {
    const { weapons } = this.rules;
    if (weapons) return WEAPONS[this.rng.pick(weapons)];
    const available = WEAPON_LIST.filter(
      (w) => w.category !== CATEGORY.SKILL && (!w.modes || w.modes.includes(game.mode)),
    );
    const power = this.rng.next() < POWER_CHANCE;
    return this.rng.pick(available.filter((w) => (w.category === CATEGORY.POWER) === power));
  }
}

function weightedPick(items, rng) {
  let roll = rng.next() * items.reduce((sum, item) => sum + item.weight, 0);
  for (const item of items) {
    roll -= item.weight;
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}

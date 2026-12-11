// План хода бота: какое оружие взять, куда целиться и не отъехать ли сначала.
// Результат — «что сделать», а как это показать на экране (крутить ствол, набирать силу) решает bot.js.
//
// Функции здесь — генераторы (function*): перебор выстрелов долгий, поэтому он время от времени
// отдаёт управление (yield), и бот досчитывает план за несколько кадров, пока «думает».
// План — то, что генератор возвращает в конце (return).

import { JUMP, MOVE, PHYSICS, TANK, WATER_TOP } from '../../config.js';
import { CATEGORY } from '../../weapons/defineWeapon.js';
import { CRATE } from '../../world/crates.js';
import { WIN_MODE } from '../rules.js';
import { planDrop, planShot } from './aimPlanner.js';
import { isAttack, isUselessNow, roleOf } from './weaponRoles.js';

const OPEN_MISS = 16; // промах меньше этого — цель «открыта», можно бить хорошим оружием
const VENT_MISS = 10; // по вулкану надо попасть почти точно
const VENT_VALUE = 21; // вулкан наносит 3 × 7
const EDGE_MARGIN = 50; // не подъезжать к краю карты ближе, px
const REPAIR_BELOW = 60; // чиниться, когда HP меньше этого
const SHIELD_CHANCE = 0.6; // как часто ставить щит, когда есть угроза
const BLIND_CHANCE = 0.35; // как часто пускать дым в открытого соперника
const CRATE_REACH = 130; // к ящику подъезжает, если до него не дальше, px
const CRATE_STOP = 6; // доезжает до ящика почти вплотную, px
const CRATE_MISS = 10; // выстрел по ящику годится, если ложится ближе, px
const JUMP_POWER = 42; // сила прыжка бота

/**
 * @returns {{weapon:object, angle?:number, power?:number, targetX?:number, drive?:number, distance?:number}}
 *   drive — сначала отъехать в эту сторону (-1 / 1) на distance px, потом бот спросит план заново
 */
export function* planTurn(game, tank, level, rng, { mayDrive }) {
  const all = [...new Set(tank.arsenal)];
  // Бесполезное сейчас (Ремонт при полном HP) откладываем, если есть что-то другое.
  const useful = all.filter((w) => !isUselessNow(w, tank));
  const weapons = level.weapons === 'random' || useful.length === 0 ? all : useful;
  const enemy = game.opponentOf(tank);
  const target = { x: enemy.center.x, y: enemy.center.y, tank: enemy };

  // Ящик с припасами рядом — подъехать и забрать (это бесплатно: выстрел остаётся).
  if (mayDrive && level.crateDrive) {
    const drive = planCrateDrive(game, tank);
    if (drive) return drive;
  }
  // Иногда — сбить ящик выстрелом вместо выстрела по сопернику («Сложный» решает сам, см. planSmart).
  if (level.weapons !== 'smart' && rng.next() < level.crateShot) {
    const crateShot = yield* planCrateShot(game, tank, weapons, level);
    if (crateShot) return crateShot;
  }

  if (level.weapons === 'random') return yield* aimWith(game, tank, rng.pick(weapons), target, level);
  if (level.weapons === 'simple') return yield* aimWith(game, tank, weightedPick(weapons, rng), target, level);
  return yield* planSmart(game, tank, weapons, enemy, target, level, rng, mayDrive);
}

/** «Сложный»: смотрит, открыт ли соперник, и выбирает оружие по ситуации. */
function* planSmart(game, tank, weapons, enemy, target, level, rng, mayDrive) {
  const attacks = weapons.filter(isAttack).sort((a, b) => roleOf(b).value - roleOf(a).value);
  const shooter = attacks.find((w) => roleOf(w).aim === 'enemy') ?? weapons.find((w) => roleOf(w).aim === 'enemy');
  const probe = shooter ? yield* planShot(game, tank, shooter, target, level) : null;
  const open = probe !== null && probe.miss < OPEN_MISS;

  const skill = (use) => weapons.find((w) => roleOf(w).use === use);

  // «Выживание»: если соперника можно добить — слабым оружием, мощное сберечь.
  if (open && game.mode === WIN_MODE.HP && !enemy.shield) {
    const finisher = [...attacks].reverse().find((w) => roleOf(w).value >= enemy.hp + 4);
    if (finisher) return yield* aimWith(game, tank, finisher, target, level);
  }
  // Мало здоровья — чиниться.
  if (skill('heal') && tank.hp < REPAIR_BELOW && tank.hp <= tank.maxHp - 20) return { weapon: skill('heal') };
  // У соперника осталось мощное оружие или здоровья мало — поставить щит.
  const threat = enemy.arsenal.some((w) => w.category === CATEGORY.POWER) || (game.mode === WIN_MODE.HP && tank.hp <= 40);
  if (skill('defend') && !tank.shield && threat && rng.next() < SHIELD_CHANCE) return { weapon: skill('defend') };

  // Ящик с припасами: по закрытому сопернику всё равно не попасть — лучше сбить ящик; по открытому — иногда.
  if (!open || rng.next() < level.crateShot) {
    const crateShot = yield* planCrateShot(game, tank, weapons, level);
    if (crateShot) return crateShot;
  }

  if (open) {
    // Дым на соперника — на его ход он «ослепнет».
    if (skill('blind') && rng.next() < BLIND_CHANCE) return yield* aimWith(game, tank, skill('blind'), target, level);
    // На сопернике щит — сбить его самым дешёвым выстрелом, мощное не тратить.
    if (enemy.shield) {
      const cheap = [...attacks].reverse().find((w) => roleOf(w).aim === 'enemy');
      if (cheap) return yield* aimWith(game, tank, cheap, target, level);
    }
    // Иначе — самое сильное из двух лучших (немного разнообразия).
    const pick = attacks.length > 1 && rng.next() < 0.3 ? attacks[1] : attacks[0];
    if (pick) return yield* aimWith(game, tank, pick, target, level);
  }

  // Соперник закрыт. Вулкан рядом с открытой дорожкой — 21 урона без попадания по танку.
  if (level.usesHazards) {
    const ventPlan = yield* planVentShot(game, tank, attacks, level);
    if (ventPlan && (!open || roleOf(ventPlan.weapon).value < VENT_VALUE)) return ventPlan;
  }

  // Оружие, которому гора не мешает: самолёты, метеориты, самонавод, крот.
  const overWall = attacks.find((w) => roleOf(w).blocked);
  if (overWall) return yield* aimWith(game, tank, overWall, target, level);

  // Отъехать, чтобы открыть линию огня.
  if (level.drives && mayDrive && tank.fuel >= MOVE.botDistance / 2) {
    const dir = pickDriveDirection(game, tank);
    if (dir) return { drive: dir };
  }

  // Сменить место телепортом или стрелять тем, что не жалко.
  const teleport = skill('escape');
  if (teleport && rng.next() < 0.5) return { weapon: teleport };
  const cheapest = attacks[attacks.length - 1] ?? weapons[0];
  return yield* aimWith(game, tank, cheapest, target, level);
}

/** Прицелиться выбранным оружием. */
export function* aimWith(game, tank, weapon, target, level) {
  const role = roleOf(weapon);
  if (role.aim === 'none') return { weapon };
  if (role.aim === 'point') return { weapon, ...planDrop(game, weapon, target.x) };
  if (role.aim === 'jump') return { weapon, ...planJump(game, tank) };
  return { weapon, ...(yield* planShot(game, tank, weapon, target, level)) };
}

/** Выстрел по ближайшему удобному вулкану самым дешёвым оружием со взрывом. */
function* planVentShot(game, tank, attacks, level) {
  const vents = game.hazards.find((h) => h.type === 'vents');
  const weapon = [...attacks].reverse().find((w) => w.explosionRadius > 0 && roleOf(w).aim === 'enemy');
  if (!vents || !weapon) return null;
  let best = null;
  for (const vent of vents.vents) {
    if (!vent.active) continue;
    const target = { x: vent.x, y: game.terrain.surfaceY(vent.x) - 10, tank: null };
    const plan = yield* planShot(game, tank, weapon, target, level);
    if (plan.miss < VENT_MISS && (!best || plan.miss < best.miss)) best = { weapon, ...plan };
  }
  return best;
}

/** Прыжок: невысоко, в сторону середины карты. */
function planJump(game, tank) {
  const toCenter = Math.sign(game.terrain.width / 2 - tank.x) || 1;
  // К середине, а если там пропасть до самой воды — в другую сторону или на месте.
  for (const angle of toCenter > 0 ? [70, 110, 90] : [110, 70, 90]) {
    if (jumpLandingY(game, tank, angle, JUMP_POWER) < WATER_TOP - 2) return { angle, power: JUMP_POWER };
  }
  return { angle: 90, power: JUMP_POWER };
}

/** Где примерно приземлится прыжок (как entities/tankMotion.js TankJump, без стен). */
function jumpLandingY(game, tank, angle, power) {
  const speed = (power / TANK.maxPower) * JUMP.maxSpeed;
  const a = (angle * Math.PI) / 180;
  let [x, y, vy] = [tank.x, tank.y, -Math.sin(a) * speed];
  const vx = Math.cos(a) * speed;
  const dt = 1 / 60;
  for (let t = 0; t < 6; t += dt) {
    vy += PHYSICS.gravity * dt;
    x = Math.max(TANK.width / 2, Math.min(game.terrain.width - TANK.width / 2, x + vx * dt));
    y += vy * dt;
    if (vy > 0 && y >= game.terrain.surfaceY(x)) return game.terrain.surfaceY(x);
  }
  return game.terrain.height;
}

/** Куда отъехать: туда, где земля выше (оттуда лучше видно), не в зыбучий песок и не через мины. */
function pickDriveDirection(game, tank) {
  const distance = Math.min(MOVE.botDistance, tank.fuel);
  const options = [-1, 1]
    .map((dir) => ({ dir, x: tank.x + dir * distance }))
    .filter(({ x }) => x > EDGE_MARGIN && x < game.terrain.width - EDGE_MARGIN)
    .filter(({ x }) => isSafeDrive(game, tank, x));
  if (options.length === 0) return 0;
  options.sort((a, b) => game.terrain.surfaceY(a.x) - game.terrain.surfaceY(b.x));
  return options[0].dir;
}

/** Можно ли доехать до x: в конце пути нет зыбучего песка, по дороге — мин и пропасти до самой воды. */
function isSafeDrive(game, tank, x) {
  const step = Math.sign(x - tank.x);
  for (let px = Math.round(tank.x); step && px !== Math.round(x) + step; px += step) {
    if (game.terrain.surfaceY(px) >= WATER_TOP - 2) return false;
  }
  const sand = game.hazards.find((h) => h.type === 'quicksand');
  if (sand?.patches.some((p) => p.active && Math.abs(p.x - x) < p.half + TANK.width / 2)) return false;
  const reach = TANK.width / 2 + 4;
  const [from, to] = [Math.min(tank.x, x) - reach, Math.max(tank.x, x) + reach];
  return !game.mines.some((m) => m.x > from && m.x < to);
}

/** Ящики, которые уже стоят на земле (в падающий на парашюте целиться сложно — подождём). */
function landedCrates(game) {
  return game.hazards.find((h) => h.type === 'crates')?.list.filter((crate) => !crate.chute) ?? [];
}

/** Подъехать к ближайшему ящику, если хватит топлива, склон не слишком крутой и дорога безопасна. */
function planCrateDrive(game, tank) {
  let best = null;
  for (const crate of landedCrates(game)) {
    // Едем почти до самого ящика: на склоне он может оказаться ниже танка, и сбоку его не зацепить.
    const distance = Math.ceil(Math.abs(crate.x - tank.x) - CRATE_STOP);
    if (distance <= 0 || distance > Math.min(CRATE_REACH, tank.fuel)) continue;
    const dir = Math.sign(crate.x - tank.x);
    if (!canClimbTo(game, tank, tank.x + dir * distance) || !isSafeDrive(game, tank, crate.x)) continue;
    if (!best || distance < best.distance) best = { drive: dir, distance };
  }
  return best;
}

/** Хватит ли танку сил заехать до x: ни одной ступеньки круче, чем он берёт (как Tank.stepHorizontally). */
function canClimbTo(game, tank, x) {
  const dir = Math.sign(x - tank.x);
  let y = tank.y;
  for (let px = Math.round(tank.x) + dir; px !== Math.round(x) + dir; px += dir) {
    const ground = game.terrain.surfaceY(px, y - MOVE.maxClimb);
    if (ground <= y - MOVE.maxClimb) return false;
    y = Math.min(ground, y + 40); // спуск: дальше проверяем от земли (с обрыва танк просто упадёт)
  }
  return true;
}

/** Сбить ящик дешёвым оружием со взрывом (пробует два самых дешёвых). Последний выстрел на ящик не тратит. */
function* planCrateShot(game, tank, weapons, level) {
  const crates = landedCrates(game);
  if (crates.length === 0 || tank.arsenal.length < 2) return null;
  const cheap = weapons
    .filter((w) => isAttack(w) && w.explosionRadius > 0 && roleOf(w).aim === 'enemy')
    .sort((a, b) => roleOf(a).value - roleOf(b).value)
    .slice(0, 2);
  let best = null;
  for (const weapon of cheap) {
    // Взрыв забирает ящик и при промахе на полрадиуса (см. Crates.onExplosion).
    const allowed = Math.max(CRATE_MISS, weapon.explosionRadius * 0.6);
    for (const crate of crates) {
      const target = { x: crate.x, y: crate.y - CRATE.half, tank: null };
      const plan = yield* planShot(game, tank, weapon, target, level);
      if (plan.miss < allowed && (!best || plan.miss < best.miss)) best = { weapon, ...plan };
    }
    if (best) return best;
  }
  return best;
}

/** Случайное оружие, но сильное — чаще. */
function weightedPick(weapons, rng) {
  const weights = weapons.map((w) => Math.max(4, roleOf(w).value) ** 1.5);
  let roll = rng.next() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weapons.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return weapons[i];
  }
  return weapons[weapons.length - 1];
}

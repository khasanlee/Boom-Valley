// Наборы оружия: пул для драфта и случайный сбалансированный набор.

import { RULES } from '../config.js';
import { CATEGORY } from '../weapons/defineWeapon.js';
import { WEAPON_LIST, sortWeapons } from '../weapons/index.js';

const POWER_IN_POOL = 2; // мощного оружия в пуле драфта — ровно столько, все разные: за них идёт борьба
const MIN_BASIC_IN_POOL = 8; // базового — не меньше
const MIN_BASIC_IN_RANDOM = 4; // в случайном наборе базового — не меньше

/** Случайное оружие с учётом draftWeight (чем больше вес, тем чаще выпадает). */
function weightedPick(rng, list) {
  const total = list.reduce((sum, weapon) => sum + weapon.draftWeight, 0);
  let roll = rng.next() * total;
  for (const weapon of list) {
    roll -= weapon.draftWeight;
    if (roll <= 0) return weapon;
  }
  return list[list.length - 1];
}

const isPower = (weapon) => weapon.category === CATEGORY.POWER;
const isBasic = (weapon) => weapon.category === CATEGORY.BASIC;

/** Несколько разных мощных видов оружия, каждый — с равным шансом. */
function pickDistinctPower(rng, count) {
  const left = WEAPON_LIST.filter(isPower);
  const picked = [];
  while (picked.length < count && left.length > 0) picked.push(left.splice(rng.int(0, left.length - 1), 1)[0]);
  return picked;
}

/** Всё, кроме мощного, — им добирается набор по весам. */
const ordinary = () => WEAPON_LIST.filter((w) => !isPower(w));

/** Пул карточек для драфта: ровно два разных мощных, базового достаточно, повторы возможны. */
export function createDraftPool(rng, size = RULES.draftPoolSize) {
  const basic = WEAPON_LIST.filter(isBasic);
  const pool = pickDistinctPower(rng, POWER_IN_POOL);
  for (let i = 0; i < MIN_BASIC_IN_POOL; i++) pool.push(weightedPick(rng, basic));
  while (pool.length < size) pool.push(weightedPick(rng, ordinary()));
  return sortWeapons(pool);
}

/** Случайный набор одному игроку: несколько базовых, ровно одно мощное (поровну у обоих), остальное любое. */
export function createRandomArsenal(rng, size = RULES.weaponsPerPlayer) {
  const basic = WEAPON_LIST.filter(isBasic);
  const arsenal = pickDistinctPower(rng, RULES.maxPowerPerPlayer);
  for (let i = 0; i < MIN_BASIC_IN_RANDOM; i++) arsenal.push(weightedPick(rng, basic));
  while (arsenal.length < size) arsenal.push(weightedPick(rng, ordinary()));
  return sortWeapons(arsenal);
}

/** Сгруппировать одинаковое оружие: [{ weapon, count }] — для списков в интерфейсе. */
export function groupWeapons(list) {
  const groups = new Map();
  for (const weapon of list) groups.set(weapon, (groups.get(weapon) ?? 0) + 1);
  return [...groups].map(([weapon, count]) => ({ weapon, count }));
}

export const canHaveMorePower = (list) => list.filter(isPower).length < RULES.maxPowerPerPlayer;

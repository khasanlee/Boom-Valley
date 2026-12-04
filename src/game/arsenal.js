// Наборы оружия. Видов оружия ровно на двоих (2 × 12 = 24), и в каждой партии каждое
// встречается один раз — поэтому каждый ход стреляешь чем-то новым.
//   Драфт: все 24 карточки лежат в общем пуле, игроки разбирают их по очереди.
//   Случайно: 24 вида делятся пополам, по категориям поровну.

import { RULES } from '../config.js';
import { CATEGORY, CATEGORY_ORDER } from '../weapons/defineWeapon.js';
import { WEAPON_LIST, sortWeapons } from '../weapons/index.js';

const isPower = (weapon) => weapon.category === CATEGORY.POWER;

/** Пул карточек для драфта: всё оружие, каждое по одному разу. */
export function createDraftPool() {
  return sortWeapons(WEAPON_LIST);
}

/** Перемешать список (Фишер — Йетс), не меняя исходный. */
function shuffle(rng, list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Случайно разделить всё оружие между игроками.
 * Каждую карту получает тот, у кого сейчас меньше оружия (при равенстве — у кого меньше
 * этой категории, затем случайно). Так у обоих по 12 и категории поделены почти поровну.
 * @returns {Array<Array<object>>} набор для каждого игрока
 */
export function dealRandomArsenals(rng, players = 2) {
  const hands = Array.from({ length: players }, () => []);
  for (const category of CATEGORY_ORDER) {
    const weapons = shuffle(rng, WEAPON_LIST.filter((w) => w.category === category));
    const ofCategory = hands.map(() => 0);
    for (const weapon of weapons) {
      const order = shuffle(rng, hands.map((_, i) => i)).sort(
        (a, b) => hands[a].length - hands[b].length || ofCategory[a] - ofCategory[b],
      );
      const target = order[0];
      hands[target].push(weapon);
      ofCategory[target] += 1;
    }
  }
  return hands.map((hand) => sortWeapons(hand));
}

/** Сгруппировать одинаковое оружие: [{ weapon, count }] — для списков в интерфейсе. */
export function groupWeapons(list) {
  const groups = new Map();
  for (const weapon of list) groups.set(weapon, (groups.get(weapon) ?? 0) + 1);
  return [...groups].map(([weapon, count]) => ({ weapon, count }));
}

export const canHaveMorePower = (list) => list.filter(isPower).length < RULES.maxPowerPerPlayer;

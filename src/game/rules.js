// Правила: режимы победы, формулы урона, итог партии.
// Здесь только расчёты — никакого состояния, поэтому правила легко менять и проверять.

import { FALL, TANK } from '../config.js';

export const WIN_MODE = {
  SCORE: 'score', // «На очки»: урон по сопернику превращается в очки
  HP: 'hp', // «Выживание»: у танков есть здоровье
};

/** Как игроки получают оружие перед боем. */
export const WEAPON_MODE = {
  DRAFT: 'draft', // по очереди из общего пула; кто первый — решает жребий
  RANDOM: 'random', // каждому — случайный сбалансированный набор
};

/**
 * Урон от взрыва по танку.
 * Прямое попадание — полный урон; иначе урон падает с расстоянием от центра взрыва.
 */
export function explosionDamage({ tank, x, y, radius, damage, direct }) {
  if (damage <= 0) return 0;
  if (direct) return damage;
  const center = tank.center;
  const distance = Math.hypot(center.x - x, center.y - y);
  const reach = radius + TANK.hitRadius * 0.6; // взрыв задевает танк краем
  if (distance >= reach) return 0;
  return Math.round(damage * (1 - distance / reach));
}

/** Урон от падения с высоты (в пикселях). */
export function fallDamage(distance) {
  if (distance <= FALL.safeHeight) return 0;
  return Math.min(FALL.maxDamage, Math.round((distance - FALL.safeHeight) * FALL.damagePerPixel));
}

/**
 * Итог партии.
 * @returns {{winner: object|null, draw: boolean}}
 */
export function decideResult(tanks, mode) {
  // В «Выживании» уничтоженный танк получает -1, чтобы при гибели обоих вышла ничья.
  const value = (tank) => (mode === WIN_MODE.HP ? (tank.destroyed ? -1 : tank.hp) : tank.score);
  const [a, b] = tanks;
  if (value(a) === value(b)) return { winner: null, draw: true };
  return { winner: value(a) > value(b) ? a : b, draw: false };
}

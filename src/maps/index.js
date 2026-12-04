// Список всех карт. Новая карта = новый файл в этой папке + строка здесь + название в i18n.
import { desertCanyon } from './desertCanyon.js';
import { greenHills } from './greenHills.js';
import { nightRuins } from './nightRuins.js';
import { snowPeaks } from './snowPeaks.js';
import { volcanoIsland } from './volcanoIsland.js';

export const MAPS = [greenHills, desertCanyon, snowPeaks, volcanoIsland, nightRuins];

/** Особый выбор в меню: каждая партия — на случайной карте. */
export const RANDOM_MAP = 'random';

export function getMap(id) {
  return MAPS.find((map) => map.id === id) ?? MAPS[0];
}

/** Карта по выбору из меню; для RANDOM_MAP — случайная. */
export function resolveMap(id, rng) {
  return id === RANDOM_MAP ? rng.pick(MAPS) : getMap(id);
}

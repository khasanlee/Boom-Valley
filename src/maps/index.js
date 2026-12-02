// Список всех карт. Новая карта = новый файл в этой папке + строка здесь.
import { greenHills } from './greenHills.js';

export const MAPS = [greenHills];

export function getMap(id) {
  return MAPS.find((map) => map.id === id) ?? MAPS[0];
}

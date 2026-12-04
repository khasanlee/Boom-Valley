// Фоны карт: по одной функции на вид пейзажа. Карта выбирает свой через поле scenery.
import { drawDesertScenery } from './desert.js';
import { drawPinesScenery } from './pines.js';
import { drawRuinsScenery } from './ruins.js';
import { drawSnowScenery } from './snow.js';
import { drawVolcanoScenery } from './volcano.js';

export const SCENERY = {
  pines: drawPinesScenery,
  desert: drawDesertScenery,
  snow: drawSnowScenery,
  volcano: drawVolcanoScenery,
  ruins: drawRuinsScenery,
};

// Карта «Зелёные холмы» — первая и самая простая карта.
// Карта = параметры генерации рельефа + палитра оформления (спокойный пиксель-арт).

export const greenHills = {
  id: 'greenHills',
  nameKey: 'map.greenHills',

  scenery: 'pines', // что нарисовано на фоне (см. render/scenery/)
  weather: null, // погода поверх фона: 'snow', 'embers' или null
  hazards: [], // опасности карты: 'quicksand', 'vents', 'icicles', 'chickens' (см. world/hazards/)

  // Где стоят танки (доля ширины карты): spawn — середина, spawnRanges — откуда выбирается каждую партию.
  spawn: [0.14, 0.86],
  spawnRanges: [
    [0.06, 0.3],
    [0.7, 0.94],
  ],

  // Неразрушимые камни в холмах: сколько и какого радиуса, px.
  rocks: { count: [3, 5], radius: [14, 32] },

  terrain: {
    baseLevel: 0.62, // средняя высота поверхности (доля высоты экрана, сверху вниз)
    minTop: 0.25, // выше этой линии земля не поднимается
    spawnFlatRadius: 34, // радиус ровной площадки под танком, px
    // Рельеф = сумма синусоид. frequency — сколько «волн» на всю ширину, amplitude — их высота.
    layers: [
      { frequency: 1.2, amplitude: 0.12 },
      { frequency: 2.7, amplitude: 0.06 },
      { frequency: 6.3, amplitude: 0.015 },
    ],
  },

  palette: {
    // Небо и облака
    skyTop: '#c4ddd2',
    skyBottom: '#e2efe9',
    cloud: '#f8f8f1',
    cloudShade: '#dbe7e0',

    // Дальний лес — бледный силуэт
    farTrees: '#b9d3c6',

    // Ближний лес
    midGround: '#a9c8b7',
    pineFoliage: '#94b9a4',
    pineShade: '#7da790',
    pineLight: '#afcdbb',
    pineOutline: '#6a937e',
    trunk: '#9b7567',
    trunkDark: '#7e5c51',

    // Земля
    terrainOutline: '#3f5e50',
    grassLight: '#a3cba5',
    grass: '#82b089',
    dirt: '#b8937b',
    dirtDark: '#a5806a',
    speck: '#8a6a55',
    rock: '#a3aaa6',
    rockLight: '#c3c9c5',
    rockDark: '#808985',

    // Вода внизу экрана
    water: '#9ec8c1',
    waterLight: '#c9e2dd',
    waterDark: '#82b3ac',
  },
};

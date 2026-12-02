// Карта «Зелёные холмы» — первая и самая простая карта.
// Карта = параметры генерации рельефа + палитра оформления.

export const greenHills = {
  id: 'greenHills',
  nameKey: 'map.greenHills',

  // Где стоят танки (доля ширины карты) — по одному числу на игрока.
  spawn: [0.14, 0.86],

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
    skyTop: '#5ec4ff',
    skyBottom: '#d9f3ff',
    sun: '#ffe066',
    farHills: '#a6dd8f',
    farHillsShade: '#8fcf78',
    cloud: '#ffffff',
    terrainOutline: '#2f4a1f',
    grassLight: '#86e35f',
    grass: '#5cc93b',
    dirt: '#c98a4b',
    dirtDark: '#b3773c',
    speck: '#8f5a2a',
  },
};

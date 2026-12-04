// Карта «Снежные пики» — высокая гора между танками. Напрямую не попасть: только высокой дугой.

export const snowPeaks = {
  id: 'snowPeaks',
  nameKey: 'map.snowPeaks',
  scenery: 'snow',
  hazards: ['icicles'], // опасности карты (см. world/hazards/)
  weather: 'snow',

  spawn: [0.13, 0.87],
  spawnRanges: [
    [0.06, 0.3],
    [0.7, 0.94],
  ],

  terrain: {
    baseLevel: 0.66,
    minTop: 0.13,
    spawnFlatRadius: 34,
    layers: [
      { frequency: 1.3, amplitude: 0.045 },
      { frequency: 3.4, amplitude: 0.03 },
      { frequency: 7.5, amplitude: 0.012 },
    ],
    features: [{ center: 0.5, width: 0.1, depth: -0.42 }], // гора
  },

  palette: {
    skyTop: '#b5cadd',
    skyBottom: '#e3ecf3',
    cloud: '#ffffff',
    cloudShade: '#dce5ee',
    cloudCount: 5,

    farTrees: '#cad8e5', // дальние горы
    farSnow: '#f4f8fb', // снежные шапки на дальних горах
    midGround: '#b8cada',
    pineFoliage: '#86a6aa',
    pineShade: '#6e8f95',
    pineLight: '#eef4f8', // снег на ветках
    pineOutline: '#5d7d84',
    trunk: '#8f7a72',
    trunkDark: '#76635c',

    terrainOutline: '#4c6170',
    grassLight: '#ffffff', // снег
    grass: '#e4edf4',
    dirt: '#a9a4ab', // камень
    dirtDark: '#97919a',
    speck: '#7c7680',

    water: '#c0dbe6', // лёд
    waterLight: '#eaf5f9',
    waterDark: '#a2c5d4',
  },
};

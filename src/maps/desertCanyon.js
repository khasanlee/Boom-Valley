// Карта «Пустынный каньон» — два высоких плато и глубокий каньон посередине.
// Прямой выстрел не долетит — нужно стрелять навесом.

export const desertCanyon = {
  id: 'desertCanyon',
  nameKey: 'map.desertCanyon',
  scenery: 'desert',
  hazards: ['quicksand'], // опасности карты (см. world/hazards/)
  weather: null,

  spawn: [0.12, 0.88],
  spawnRanges: [
    [0.05, 0.24],
    [0.76, 0.95],
  ],

  terrain: {
    baseLevel: 0.5,
    minTop: 0.28,
    spawnFlatRadius: 34,
    layers: [
      { frequency: 1.5, amplitude: 0.035 },
      { frequency: 4.2, amplitude: 0.02 },
      { frequency: 9.5, amplitude: 0.008 },
    ],
    features: [{ center: 0.5, width: 0.15, depth: 0.37 }], // каньон
  },

  palette: {
    skyTop: '#f0cfa2',
    skyBottom: '#fbe8cc',
    sun: '#fff3d1',
    cloud: '#fff7ea',
    cloudShade: '#f3dfc3',
    cloudCount: 3,

    farTrees: '#ecc89f', // дальние столовые горы
    midGround: '#e2b98d',
    pineFoliage: '#8fb27c', // кактусы
    pineShade: '#77996a',
    pineLight: '#a9c695',
    pineOutline: '#5f7f55',
    trunk: '#b98a62',
    trunkDark: '#9c7150',

    terrainOutline: '#7a4b32',
    grassLight: '#f3d39c', // светлый песок сверху
    grass: '#e6bb7f',
    dirt: '#d39b6a',
    dirtDark: '#c1885a',
    speck: '#a06a45',
    quicksand: '#b27a4c', // зыбучий песок — темнее и «мокрее» обычного
    quicksandDark: '#7d5232',

    water: '#9cc9c0', // речка на дне каньона
    waterLight: '#cfe6df',
    waterDark: '#7fb2a8',
  },
};

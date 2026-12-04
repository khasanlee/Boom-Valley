// Карта «Ночные руины» — разрушенный город ночью: ступенчатый рельеф, звёзды, луна.

export const nightRuins = {
  id: 'nightRuins',
  nameKey: 'map.nightRuins',
  scenery: 'ruins',
  hazards: ['chickens'], // опасности карты (см. world/hazards/)
  weather: null,

  spawn: [0.14, 0.86],
  spawnRanges: [
    [0.06, 0.3],
    [0.7, 0.94],
  ],

  terrain: {
    baseLevel: 0.62,
    minTop: 0.3,
    spawnFlatRadius: 34,
    layers: [
      { frequency: 1.1, amplitude: 0.1 },
      { frequency: 2.6, amplitude: 0.05 },
    ],
    steps: { width: 58, height: 22 }, // ступени-руины
  },

  palette: {
    skyTop: '#1d2742',
    skyBottom: '#3d4a6c',
    moon: '#f4efd8',
    stars: true,
    cloud: '#4a587a',
    cloudShade: '#424f6f',
    cloudCount: 2,
    ink: '#e4e8f0', // пунктир прицела — светлый, на тёмном небе

    farTrees: '#2a3554', // дальние дома
    midGround: '#323e5e', // ближние руины
    windows: '#f6d58e',
    pineFoliage: '#323e5e',
    pineShade: '#2a3554',
    pineLight: '#3d4a6c',
    pineOutline: '#1d2742',
    trunk: '#2a3554',
    trunkDark: '#1d2742',

    terrainOutline: '#131a2a',
    grassLight: '#8e97aa', // плиты мостовой
    grass: '#707a92',
    dirt: '#535c75',
    dirtDark: '#475069',
    speck: '#7c859b',

    water: '#2f4a66',
    waterLight: '#5f7fa0',
    waterDark: '#253a52',
  },
};

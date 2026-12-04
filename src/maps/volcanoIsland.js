// Карта «Вулканический остров» — неровные скалы, по краям острова обрывы в лаву.
// Столкнёшь соперника с края — он упадёт в пропасть.

export const volcanoIsland = {
  id: 'volcanoIsland',
  nameKey: 'map.volcanoIsland',
  scenery: 'volcano',
  hazards: ['vents'], // опасности карты (см. world/hazards/)
  weather: 'embers',

  spawn: [0.17, 0.83],
  spawnRanges: [
    [0.11, 0.33],
    [0.67, 0.89],
  ],

  terrain: {
    baseLevel: 0.6,
    minTop: 0.24,
    spawnFlatRadius: 32,
    layers: [
      { frequency: 1.7, amplitude: 0.085 },
      { frequency: 4.1, amplitude: 0.05 },
      { frequency: 9, amplitude: 0.022 },
    ],
    edgeDrop: 0.05, // пропасть у краёв
  },

  palette: {
    skyTop: '#e7b39d',
    skyBottom: '#f6d6c0',
    cloud: '#d8c1b9', // дым
    cloudShade: '#c2aaa2',
    cloudCount: 4,

    farTrees: '#cf9f92', // силуэт вулкана
    lavaGlow: '#f08a5d',
    midGround: '#bb8b80',
    pineFoliage: '#8c6f6b', // скалы
    pineShade: '#755b58',
    pineLight: '#a3847f',
    pineOutline: '#5c4644',
    trunk: '#5c4644',
    trunkDark: '#4a3836',

    terrainOutline: '#3a272a',
    grassLight: '#8f8079', // пепел
    grass: '#766860',
    dirt: '#5e4c4a',
    dirtDark: '#4e3e3d',
    speck: '#ef8a5c', // угольки

    water: '#e8625a', // лава
    waterLight: '#f6d58e',
    waterDark: '#c9473f',
  },
};

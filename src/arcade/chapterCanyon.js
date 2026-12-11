// Аркада, глава 2 — «Пустынный каньон». Открывается, когда пройден последний уровень главы 1.
// Формат уровня — как в chapterHills.js, плюс:
//   terrain — поправки к рельефу карты (например, gorge — ущелье с отвесными стенами до самой реки);
//   jitter  — насколько сдвигаются места танков (по умолчанию 0.03 ширины; у края ущелья — почти не сдвигаются);
//   sand    — false: зыбучего песка нет; иначе он есть, но не под танками в начале;
//   crates  — ящики с припасами и их правила (см. world/crates.js).
// Танк, упавший в реку на дне, тонет — в «Выживании» (а аркада — это оно) это сразу конец.

const VETERAN = { aimNoise: 2.4, powerNoise: 4.8, zeroIn: [1.5, 1.2, 1] };

// Ущелье посередине: плато с обеих сторон почти ровные, между ними отвесные стены и река.
const GORGE = {
  features: [],
  layers: [
    { frequency: 1.5, amplitude: 0.02 },
    { frequency: 4.2, amplitude: 0.012 },
  ],
  gorge: { center: 0.5, width: 0.1 },
};

export const CHAPTER_CANYON = {
  id: 'canyon',
  nameKey: 'arcade.chapter.canyon',
  map: 'desertCanyon',
  levels: [
    {
      id: 'canyon-1',
      nameKey: 'arcade.canyon.1',
      goalKey: 'arcade.canyon.1.goal',
      spawn: [0.14, 0.84],
      wind: { min: 0, max: 0.25 },
      sand: false,
      player: { arsenal: ['shell', 'shell', 'shell', 'shell', 'shell', 'heavyShell'] },
      enemy: { kind: 'dummy', hp: 30 },
      stars: { by: 'shots', three: 2, two: 4 },
    },
    {
      id: 'canyon-2',
      nameKey: 'arcade.canyon.2',
      goalKey: 'arcade.canyon.2.goal',
      spawn: [0.16, 0.5],
      wind: { min: 0, max: 0.4 },
      sand: false,
      player: { arsenal: ['shell', 'shell', 'shell', 'roller', 'roller', 'bouncer', 'mole'] },
      enemy: { kind: 'dummy', hp: 40 },
      stars: { by: 'shots', three: 2, two: 4 },
    },
    {
      id: 'canyon-3',
      nameKey: 'arcade.canyon.3',
      goalKey: 'arcade.canyon.3.goal',
      terrain: GORGE,
      spawn: [0.16, 0.583],
      jitter: 0.004,
      wind: { fixed: 0 },
      sand: false,
      player: { arsenal: ['shell', 'shell', 'heavyShell', 'shockwave', 'shockwave', 'shockwave'] },
      enemy: { kind: 'dummy', hp: 250 },
      stars: { by: 'shots', three: 1, two: 3 },
    },
    {
      id: 'canyon-4',
      nameKey: 'arcade.canyon.4',
      goalKey: 'arcade.canyon.4.goal',
      layout: { hill: [-30, 30] },
      spawn: [0.14, 0.86],
      wind: { min: 0, max: 0.5 },
      player: { arsenal: ['shell', 'shell', 'heavyShell', 'fan3', 'bouncer', 'roller', 'cluster', 'teleport'] },
      enemy: {
        kind: 'bot',
        level: 'medium',
        hp: 80,
        arsenal: ['shell', 'shell', 'heavyShell', 'fan3', 'roller', 'cluster', 'shockwave', 'bouncer'],
      },
      stars: { by: 'hp', three: 70, two: 40 },
    },
    {
      id: 'canyon-5',
      nameKey: 'arcade.canyon.5',
      goalKey: 'arcade.canyon.5.goal',
      spawn: [0.14, 0.68],
      wind: { min: 0, max: 0.3 },
      sand: false,
      player: { arsenal: ['shell', 'shell', 'shell'] },
      enemy: { kind: 'dummy', hp: 90 },
      crates: {
        firstTurn: 1,
        chance: 1,
        pause: 0,
        lifeTurns: 1, // каждый ход — новый ящик; старый, если не забрал, пропадает
        dropNear: [45, 100],
        contents: ['weapon', 'fuel'],
        weapons: ['heavyShell', 'heavyShell', 'fan3', 'homing', 'homing', 'roller', 'cluster'],
        atStart: true,
      },
      stars: { by: 'shots', three: 4, two: 6 },
    },
    {
      id: 'canyon-6',
      nameKey: 'arcade.canyon.6',
      goalKey: 'arcade.canyon.6.goal',
      spawn: [0.14, 0.86],
      wind: { min: 0.6, max: 0.9 },
      player: {
        arsenal: ['shell', 'heavyShell', 'fan3', 'fan5', 'homing', 'homing', 'roller', 'cluster', 'smoke', 'shield'],
      },
      enemy: {
        kind: 'bot',
        level: 'hard',
        tune: VETERAN,
        nameKey: 'arcade.veteran',
        hp: 70,
        arsenal: ['shell', 'shell', 'heavyShell', 'fan3', 'fan5', 'cluster', 'roller', 'bouncer', 'smoke', 'shield'],
      },
      stars: { by: 'hp', three: 60, two: 30 },
    },
    {
      id: 'canyon-7',
      nameKey: 'arcade.canyon.7',
      goalKey: 'arcade.canyon.7.goal',
      terrain: GORGE,
      spawn: [0.415, 0.585],
      jitter: 0.006,
      wind: { min: 0, max: 0.5 },
      sand: false,
      player: {
        arsenal: ['shell', 'shell', 'heavyShell', 'fan3', 'shockwave', 'shockwave', 'sinkhole', 'mound', 'shield'],
      },
      enemy: {
        kind: 'bot',
        level: 'medium',
        hp: 100,
        arsenal: ['shell', 'shell', 'heavyShell', 'fan3', 'shockwave', 'sinkhole', 'cluster', 'shield', 'bouncer'],
      },
      stars: { by: 'hp', three: 60, two: 30 },
    },
    {
      id: 'canyon-8',
      nameKey: 'arcade.canyon.8',
      goalKey: 'arcade.canyon.8.goal',
      layout: { hill: [-30, 40] },
      spawn: [0.12, 0.88],
      wind: { min: 0, max: 0.7 },
      player: {
        arsenal: [
          'shell', 'shell', 'heavyShell', 'heavyShell', 'fan3', 'fan5',
          'homing', 'cluster', 'roller', 'megaBomb', 'shield', 'repair', 'teleport',
        ],
      },
      enemy: {
        kind: 'bot',
        level: 'hard',
        hp: 130,
        nameKey: 'arcade.canyonBoss',
        colors: { color: '#c9824f', dark: '#9a5d35', light: '#e8a978' },
        arsenal: [
          'shell', 'heavyShell', 'heavyShell', 'fan5', 'cluster', 'roller',
          'carpetBomb', 'airstrike', 'shockwave', 'shield', 'repair', 'teleport',
        ],
      },
      stars: { by: 'hp', three: 60, two: 30 },
    },
  ],
};

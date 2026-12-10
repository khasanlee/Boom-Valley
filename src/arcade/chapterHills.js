// Аркада, глава 1 — «Зелёные холмы». Уровни идут по порядку: следующий открывается, когда пройден предыдущий.
//
// Уровень:
//   id, nameKey, goalKey     — название и задача (i18n);
//   spawn                    — где стоят танки, доли ширины карты: [ты, соперник]. Каждый запуск рельеф новый,
//                              места чуть сдвигаются, а стороны могут поменяться (ты справа — соперник слева);
//   layout                   — каким должен быть рельеф, чтобы уровень имел смысл (подбирается при запуске):
//                              hill: [мин, макс] — насколько высшая точка между танками выше более высокого из них, px
//                              (меньше 0 — между танками низина); flat — у соперника ровно: на ±70 px земля
//                              отклоняется не больше чем на столько px; peakFromTop — вершина не выше столько px от верха;
//   wind                     — ветер: { fixed: 0..1, against?: true } — постоянный (против тебя — дует в лицо),
//                              { min, max } — каждый ход новый, сила в этих пределах, сторона случайная;
//   player                   — твоё оружие (id из weapons/) и, если нужно, hp и fuel;
//   enemy                    — { kind: 'dummy', hp } — учебная мишень: стоит и не стреляет;
//                              { kind: 'bot', level, tune?, hp?, fuel?, arsenal, nameKey?, colors? } — бот
//                              (tune — поправки к «ручкам» уровня бота, см. game/ai/levels.js).
//                              Соперника — любого — надо уничтожить: кончилось оружие, а он цел — уровень не пройден;
//   mines                    — твои мины вокруг соперника: сдвиги от него по горизонтали, px;
//   stars                    — за что звёзды: { by: 'shots', three, two } — потрачено выстрелов не больше;
//                              { by: 'hp', three, two } — осталось здоровья не меньше. Одна звезда — просто пройти.

// «Ветеран» — между средним и сложным ботом: хитрый, как сложный, а мажет чуть чаще.
const VETERAN = { aimNoise: 2.4, powerNoise: 4.8, zeroIn: [1.5, 1.2, 1] };

export const CHAPTER_HILLS = {
  id: 'hills',
  nameKey: 'arcade.chapter.hills',
  map: 'greenHills',
  levels: [
    {
      id: 'hills-1',
      nameKey: 'arcade.hills.1',
      goalKey: 'arcade.hills.1.goal',
      layout: { hill: [-15, 15], flat: 10 },
      spawn: [0.16, 0.5],
      wind: { fixed: 0 },
      player: { arsenal: ['shell', 'shell', 'shell', 'shell', 'shell', 'shell'] },
      enemy: { kind: 'dummy', hp: 30 },
      stars: { by: 'shots', three: 1, two: 3 },
    },
    {
      id: 'hills-2',
      nameKey: 'arcade.hills.2',
      goalKey: 'arcade.hills.2.goal',
      layout: { hill: [-15, 30] },
      spawn: [0.12, 0.62],
      wind: { fixed: 0.7, against: true },
      player: { arsenal: ['shell', 'shell', 'shell', 'shell', 'shell', 'heavyShell'] },
      enemy: { kind: 'dummy', hp: 30 },
      stars: { by: 'shots', three: 2, two: 4 },
    },
    {
      id: 'hills-3',
      nameKey: 'arcade.hills.3',
      goalKey: 'arcade.hills.3.goal',
      layout: { hill: [130, 260], peakFromTop: 150 },
      spawn: [0.18, 0.72],
      wind: { min: 0, max: 0.3 },
      player: { arsenal: ['shell', 'shell', 'shell', 'shell', 'bouncer', 'homing', 'cluster'] },
      enemy: { kind: 'dummy', hp: 30 },
      stars: { by: 'shots', three: 2, two: 4 },
    },
    {
      id: 'hills-4',
      nameKey: 'arcade.hills.4',
      goalKey: 'arcade.hills.4.goal',
      layout: { hill: [40, 110] },
      spawn: [0.14, 0.86],
      wind: { min: 0, max: 0.6 },
      player: { arsenal: ['shell', 'shell', 'heavyShell', 'fan3', 'fan5', 'bouncer', 'cluster', 'shield'] },
      enemy: {
        kind: 'bot',
        level: 'medium',
        hp: 70,
        arsenal: ['shell', 'shell', 'shell', 'heavyShell', 'fan3', 'bouncer', 'roller', 'cluster'],
      },
      stars: { by: 'hp', three: 70, two: 40 },
    },
    {
      id: 'hills-5',
      nameKey: 'arcade.hills.5',
      goalKey: 'arcade.hills.5.goal',
      layout: { hill: [-15, 35], flat: 12 },
      spawn: [0.2, 0.62],
      wind: { fixed: 0 },
      player: { arsenal: ['shell', 'shell', 'shell', 'shell', 'shell', 'shockwave'] },
      enemy: { kind: 'dummy', hp: 45 },
      mines: [-34, -60, 34, 60],
      stars: { by: 'shots', three: 1, two: 3 },
    },
    {
      id: 'hills-6',
      nameKey: 'arcade.hills.6',
      goalKey: 'arcade.hills.6.goal',
      layout: { hill: [50, 120] },
      spawn: [0.14, 0.84],
      wind: { min: 0, max: 0.6 },
      player: {
        arsenal: ['shell', 'heavyShell', 'fan5', 'mole', 'homing', 'sinkhole', 'mound', 'smoke', 'cluster', 'bouncer'],
        fuel: 0,
      },
      enemy: {
        kind: 'bot',
        level: 'hard',
        tune: VETERAN,
        nameKey: 'arcade.veteran',
        hp: 80,
        fuel: 0,
        arsenal: ['shell', 'shell', 'heavyShell', 'fan3', 'fan5', 'cluster', 'wall', 'shield', 'bouncer', 'roller'],
      },
      stars: { by: 'hp', three: 60, two: 30 },
    },
    {
      id: 'hills-7',
      nameKey: 'arcade.hills.7',
      goalKey: 'arcade.hills.7.goal',
      layout: { hill: [40, 100] },
      spawn: [0.14, 0.86],
      wind: { min: 0.75, max: 1 },
      player: {
        arsenal: ['shell', 'heavyShell', 'fan3', 'fan5', 'machineGun', 'mine', 'homing', 'bouncer', 'cluster', 'shield'],
      },
      enemy: {
        kind: 'bot',
        level: 'hard',
        tune: VETERAN,
        nameKey: 'arcade.veteran',
        hp: 80,
        arsenal: ['shell', 'shell', 'heavyShell', 'fan3', 'fan5', 'machineGun', 'bouncer', 'cluster', 'roller', 'smoke'],
      },
      stars: { by: 'hp', three: 60, two: 30 },
    },
    {
      id: 'hills-8',
      nameKey: 'arcade.hills.8',
      goalKey: 'arcade.hills.8.goal',
      layout: { hill: [60, 130] },
      spawn: [0.12, 0.88],
      wind: { min: 0, max: 0.7 },
      player: {
        arsenal: [
          'shell', 'shell', 'heavyShell', 'heavyShell', 'fan3', 'fan5',
          'bouncer', 'cluster', 'mole', 'airstrike', 'shield', 'repair',
        ],
      },
      enemy: {
        kind: 'bot',
        level: 'hard',
        hp: 120,
        nameKey: 'arcade.boss',
        colors: { color: '#6f8f4e', dark: '#4f6b36', light: '#9ab979' },
        arsenal: [
          'shell', 'heavyShell', 'heavyShell', 'fan5', 'cluster', 'bouncer',
          'fan3', 'meteors', 'shield', 'shield', 'repair', 'fireworks',
        ],
      },
      stars: { by: 'hp', three: 60, two: 30 },
    },
  ],
};

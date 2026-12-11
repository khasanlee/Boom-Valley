// Аркада: партия по уровню из главы (расклад, оружие, соперник, ветер) и её итог — пройден ли, сколько звёзд.
// Сама игра та же (game/game.js), уровень только подбирает рельеф и расставляет всё перед первым ходом.

import { MOVE, TANK, WIND, WORLD } from '../config.js';
import { createRandom } from '../core/random.js';
import { Bot } from '../game/ai/bot.js';
import { getBotLevel } from '../game/ai/levels.js';
import { Game } from '../game/game.js';
import { WEAPON_MODE, WIN_MODE } from '../game/rules.js';
import { getMap } from '../maps/index.js';
import { WEAPONS, sortWeapons } from '../weapons/index.js';
import { pickSpawns } from '../world/spawn.js';
import { Crates } from '../world/crates.js';
import { generateHeights } from '../world/terrainGenerator.js';
import { CHAPTER_CANYON } from './chapterCanyon.js';
import { CHAPTER_HILLS } from './chapterHills.js';
import { isUnlocked, recordStars } from './progress.js';

export const CHAPTERS = [CHAPTER_HILLS, CHAPTER_CANYON];

/** Все уровни подряд: глава открывается, когда пройден последний уровень предыдущей. */
const ALL_LEVELS = CHAPTERS.flatMap((chapter) => chapter.levels);

/** Уровень открыт: первый — всегда, остальные — когда пройден предыдущий (и через границу главы). */
export function isLevelOpen(level) {
  return isUnlocked(ALL_LEVELS, ALL_LEVELS.indexOf(level));
}

/** Глава открыта, когда открыт её первый уровень. */
export function isChapterOpen(chapter) {
  return isLevelOpen(chapter.levels[0]);
}

const DUMMY_COLORS = { color: '#c9b48a', dark: '#9c8660', light: '#e6d6b0' }; // учебная мишень — «деревянная»

/** Глава уровня и его номер в ней (с 0). */
export function findLevel(levelId) {
  for (const chapter of CHAPTERS) {
    const index = chapter.levels.findIndex((level) => level.id === levelId);
    if (index >= 0) return { chapter, index, level: chapter.levels[index] };
  }
  return null;
}

/** Следующий уровень (после последнего в главе — первый уровень следующей главы) или null. */
export function nextLevel(level) {
  return ALL_LEVELS[ALL_LEVELS.indexOf(level) + 1] ?? null;
}

const LAYOUT_TRIES = 80; // сколько случайных раскладов перебрать в поисках подходящего уровню
const SPAWN_JITTER = 0.03; // места танков каждый запуск сдвигаются на столько (доля ширины)
const FLAT_REACH = 70; // «ровно у соперника» проверяется на столько px в обе стороны

/**
 * Партия по уровню аркады. Каждый запуск — новый рельеф, и стороны могут поменяться местами,
 * но расклад всегда подходит уровню (см. layout в главе): перебираем случайные, пока не найдём.
 * @returns {{game: Game, bot: Bot|null}}
 */
export function createArcadeGame(level, { input, pointer, rng = createRandom() }) {
  // Сначала грубо — по одной линии рельефа (быстро), полную партию строим только для подходящих.
  let best = null;
  for (let i = 0; i < LAYOUT_TRIES; i++) {
    const spread = level.jitter ?? SPAWN_JITTER;
    const plan = { seed: rng.int(1, 2 ** 30), flip: rng.next() < 0.5, jitter: level.spawn.map(() => rng.range(-spread, spread)) };
    const map = levelMap(level, plan);
    const heights = previewHeights(map, plan.seed);
    const [youX, enemyX] = map.spawnRanges.map(([share]) => Math.round(share * WORLD.width));
    const miss = layoutMiss((x) => heights[Math.max(0, Math.min(WORLD.width - 1, Math.round(x)))], youX, enemyX, level.layout);
    if (!best || miss < best.miss) best = { plan, miss };
    if (miss > 0) continue;
    const game = buildGame(map, plan.seed, { input, pointer });
    if (gameLayoutMiss(game, level.layout) === 0) return setupLevel(game, level);
  }
  return setupLevel(buildGame(levelMap(level, best.plan), best.plan.seed, { input, pointer }), level);
}

/** Карта уровня с местами танков для этого запуска. */
function levelMap(level, { flip, jitter }) {
  const { chapter } = findLevel(level.id);
  const spawn = level.spawn.map((share, i) => {
    const shifted = Math.min(0.95, Math.max(0.05, share + jitter[i]));
    return flip ? 1 - shifted : shifted;
  });
  const map = getMap(chapter.map);
  return { ...map, terrain: { ...map.terrain, ...level.terrain }, spawnRanges: spawn.map((share) => [share, share]) };
}

/** Та же линия рельефа, что получит партия с этим зерном (тот же порядок случайных чисел, что в Game). */
function previewHeights(map, seed) {
  const rng = createRandom(seed);
  const spawn = pickSpawns(map, rng);
  return generateHeights(WORLD.width, WORLD.height, map.terrain, spawn, rng);
}

function buildGame(map, seed, { input, pointer }) {
  return new Game({ map, mode: WIN_MODE.HP, weaponMode: WEAPON_MODE.RANDOM, input, pointer, rng: createRandom(seed) });
}

/** То же по настоящей партии — с камнями и площадками под танками. */
function gameLayoutMiss(game, layout) {
  const [you, enemy] = game.tanks;
  return layoutMiss((x) => game.terrain.surfaceY(x), you.x, enemy.x, layout);
}

/**
 * Насколько рельеф не подходит уровню: 0 — подходит, больше — хуже.
 * @param {(x: number) => number} surface высота земли в точке x
 */
function layoutMiss(surface, youX, enemyX, layout = {}) {
  const youY = surface(youX);
  const enemyY = surface(enemyX);
  let peakY = Infinity;
  for (let x = Math.min(youX, enemyX) + 40; x < Math.max(youX, enemyX) - 40; x += 2) peakY = Math.min(peakY, surface(x));
  const hill = Math.min(youY, enemyY) - peakY;
  let flat = 0;
  for (let d = -FLAT_REACH; d <= FLAT_REACH; d += 2) flat = Math.max(flat, Math.abs(surface(enemyX + d) - enemyY));

  const outside = (value, [min, max]) => Math.max(0, min - value, value - max);
  let miss = 0;
  if (layout.hill) miss += outside(hill, layout.hill);
  if (layout.flat !== undefined) miss += Math.max(0, flat - layout.flat);
  if (layout.peakFromTop !== undefined) miss += Math.max(0, layout.peakFromTop - peakY);
  return miss;
}

/** Расставить всё по уровню: оружие, соперник, ветер, мины. */
function setupLevel(game, level) {
  const { index } = findLevel(level.id);
  game.arcade = { level, number: index + 1, outcome: null };

  const [you, enemy] = game.tanks;
  setupTank(you, { ...level.player, nameKey: 'arcade.you' });
  game.currentIndex = 0; // первым всегда ходишь ты
  const toEnemy = Math.sign(enemy.x - you.x);
  you.setAngle(toEnemy > 0 ? 45 : 135);
  enemy.setAngle(toEnemy > 0 ? 135 : 45);

  let bot = null;
  if (level.enemy.kind === 'dummy') {
    setupTank(enemy, { hp: level.enemy.hp, arsenal: [], fuel: 0, nameKey: 'arcade.dummy', colors: DUMMY_COLORS });
  } else {
    bot = new Bot({ game, tank: enemy, level: { ...getBotLevel(level.enemy.level), ...level.enemy.tune } });
    setupTank(enemy, { nameKey: 'player.bot', ...level.enemy });
  }

  game.windRule = windRule(level.wind, toEnemy);
  game.rollWind();
  setupSand(game, level);
  if (level.crates) {
    const crates = new Crates(game, game.rng, level.crates);
    game.hazards.push(crates);
    game.obstacles = game.hazards.filter((hazard) => hazard.hitTest);
    if (level.crates.atStart) crates.onTurnStart(game); // первый ящик — сразу, ещё до первого выстрела
  }
  for (const dx of level.mines ?? []) {
    const x = enemy.x + dx;
    game.placeMine(x, game.terrain.surfaceY(x), you);
  }
  return { game, bot };
}

/**
 * Зыбучий песок (Пустынный каньон): под танками в начале его не бывает — уровень не должен
 * отнимать здоровье до первого выстрела. sand: false — песка нет совсем.
 */
function setupSand(game, level) {
  const sand = game.hazards.find((hazard) => hazard.type === 'quicksand');
  if (!sand) return;
  if (level.sand === false) sand.patches = [];
  sand.patches = sand.patches.filter((patch) => game.tanks.every((t) => Math.abs(patch.x - t.x) > patch.half + TANK.width));
}

function setupTank(tank, { arsenal, hp, fuel, nameKey, colors }) {
  if (arsenal) tank.setArsenal(sortWeapons(arsenal.map((id) => WEAPONS[id])));
  if (hp) tank.hp = tank.maxHp = hp;
  tank.fuel = fuel ?? MOVE.fuel;
  if (nameKey) tank.nameKey = nameKey;
  if (colors) Object.assign(tank, colors);
}

/** Правило ветра уровня → функция (rng) => ускорение. toEnemy — в какую сторону от тебя соперник. */
function windRule(wind, toEnemy) {
  if (wind.fixed !== undefined) {
    const accel = wind.fixed * WIND.maxAccel * (wind.against ? -toEnemy : 1);
    return () => accel;
  }
  return (rng) => {
    const strength = wind.min + rng.next() * (wind.max - wind.min);
    return (rng.next() < 0.5 ? -1 : 1) * strength * WIND.maxAccel;
  };
}

/**
 * Итог уровня (считается один раз, когда партия закончилась, и сразу запоминается).
 * @returns {{won: boolean, reason: 'destroyed'|'survived'|null, stars: number}}
 *   reason — почему не пройден: тебя подбили / соперник уцелел
 */
export function arcadeOutcome(game) {
  const arcade = game.arcade;
  if (!arcade || !game.isGameOver) return null;
  if (arcade.outcome) return arcade.outcome;

  const { level } = arcade;
  const [you, enemy] = game.tanks;
  // И мишень, и бота надо уничтожить — и уцелеть самому. Кончилось оружие, а соперник цел — не пройден.
  const won = enemy.destroyed && !you.destroyed;
  const reason = won ? null : you.destroyed ? 'destroyed' : 'survived';
  arcade.outcome = { won, reason, stars: won ? countStars(level.stars, you) : 0 };
  recordStars(level.id, arcade.outcome.stars);
  return arcade.outcome;
}

function countStars(rule, you) {
  if (rule.by === 'shots') {
    const used = you.stats.shots;
    return used <= rule.three ? 3 : used <= rule.two ? 2 : 1;
  }
  const hp = Math.max(0, you.hp);
  return hp >= rule.three ? 3 : hp >= rule.two ? 2 : 1;
}

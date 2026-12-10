// Аркада: партия по уровню из главы (расклад, оружие, соперник, ветер) и её итог — пройден ли, сколько звёзд.
// Сама игра та же (game/game.js), уровень только расставляет всё перед первым ходом.

import { MOVE, WIND } from '../config.js';
import { createRandom } from '../core/random.js';
import { Bot } from '../game/ai/bot.js';
import { getBotLevel } from '../game/ai/levels.js';
import { Game } from '../game/game.js';
import { WEAPON_MODE, WIN_MODE } from '../game/rules.js';
import { getMap } from '../maps/index.js';
import { WEAPONS, sortWeapons } from '../weapons/index.js';
import { CHAPTER_HILLS } from './chapterHills.js';
import { recordStars } from './progress.js';

export const CHAPTERS = [CHAPTER_HILLS];

const DUMMY_COLORS = { color: '#c9b48a', dark: '#9c8660', light: '#e6d6b0' }; // учебная мишень — «деревянная»

/** Глава уровня и его номер в ней (с 0). */
export function findLevel(levelId) {
  for (const chapter of CHAPTERS) {
    const index = chapter.levels.findIndex((level) => level.id === levelId);
    if (index >= 0) return { chapter, index, level: chapter.levels[index] };
  }
  return null;
}

/** Следующий уровень главы или null. */
export function nextLevel(level) {
  const { chapter, index } = findLevel(level.id);
  return chapter.levels[index + 1] ?? null;
}

/**
 * Партия по уровню аркады.
 * @returns {{game: Game, bot: Bot|null}}
 */
export function createArcadeGame(level, { input, pointer }) {
  const { chapter, index } = findLevel(level.id);
  const base = getMap(chapter.map);
  const map = { ...base, spawnRanges: level.spawn.map((share) => [share, share]) };
  const game = new Game({
    map,
    mode: WIN_MODE.HP,
    weaponMode: WEAPON_MODE.RANDOM,
    input,
    pointer,
    rng: createRandom(level.seed),
  });
  game.arcade = { level, number: index + 1, outcome: null };

  const [you, enemy] = game.tanks;
  setupTank(you, { ...level.player, nameKey: 'arcade.you' });
  game.currentIndex = 0; // первым всегда ходишь ты

  let bot = null;
  if (level.enemy.kind === 'dummy') {
    setupTank(enemy, { hp: level.enemy.hp, arsenal: [], fuel: 0, nameKey: 'arcade.dummy', colors: DUMMY_COLORS });
  } else {
    bot = new Bot({ game, tank: enemy, level: { ...getBotLevel(level.enemy.level), ...level.enemy.tune } });
    setupTank(enemy, { nameKey: 'player.bot', ...level.enemy });
  }

  game.windRule = windRule(level.wind, Math.sign(enemy.x - you.x));
  game.rollWind();
  for (const dx of level.mines ?? []) {
    const x = enemy.x + dx;
    game.placeMine(x, game.terrain.surfaceY(x), you);
  }
  return { game, bot };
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

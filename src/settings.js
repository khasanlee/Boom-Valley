// Настройки: партия (главное меню) и игра (экран «Настройки»). Запоминаются между запусками (localStorage).
// Язык хранится отдельно — в i18n/i18n.js.

import { WEAPON_MODE, WIN_MODE } from './game/rules.js';
import { MAPS, RANDOM_MAP } from './maps/index.js';

export const OPPONENT = {
  PLAYER: 'player', // 1 на 1 за одним компьютером
  BOT: 'bot', // против компьютера (этап 6)
};

export const BOT_LEVEL = { EASY: 'easy', MEDIUM: 'medium', HARD: 'hard' };

/** Тряска экрана при взрывах. */
export const SHAKE = { ON: 'on', OFF: 'off' };

/** След прошлого выстрела — пунктир, куда улетел твой прошлый снаряд. */
export const TRAIL = { ON: 'on', OFF: 'off' };

/** Ящики с припасами в обычной партии (в аркаде их нет). Действует со следующей партии. */
export const CRATES = { ON: 'on', OFF: 'off' };

/** Темп бота: «быстрый» меньше думает и быстрее крутит ствол. */
export const BOT_PACE = { NORMAL: 'normal', FAST: 'fast' };

const STORAGE_KEY = 'boomValley.settings';

const DEFAULTS = {
  opponent: OPPONENT.PLAYER,
  botLevel: BOT_LEVEL.MEDIUM,
  mode: WIN_MODE.SCORE,
  weaponMode: WEAPON_MODE.DRAFT,
  mapId: MAPS[0].id,
  shake: SHAKE.ON,
  trail: TRAIL.ON,
  crates: CRATES.ON,
  botPace: BOT_PACE.NORMAL,
};

/** Допустимые значения каждой настройки — чтобы не подхватить мусор из старой версии. */
const ALLOWED = {
  opponent: Object.values(OPPONENT),
  botLevel: Object.values(BOT_LEVEL),
  mode: Object.values(WIN_MODE),
  weaponMode: Object.values(WEAPON_MODE),
  mapId: [...MAPS.map((map) => map.id), RANDOM_MAP],
  shake: Object.values(SHAKE),
  trail: Object.values(TRAIL),
  crates: Object.values(CRATES),
  botPace: Object.values(BOT_PACE),
};

export function loadSettings() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    saved = {};
  }
  const settings = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS)) {
    if (ALLOWED[key].includes(saved[key])) settings[key] = saved[key];
  }
  return settings;
}

export function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

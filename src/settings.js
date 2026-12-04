// Настройки партии, которые выбираются в главном меню. Запоминаются между запусками (localStorage).

import { WEAPON_MODE, WIN_MODE } from './game/rules.js';
import { MAPS, RANDOM_MAP } from './maps/index.js';

export const OPPONENT = {
  PLAYER: 'player', // 1 на 1 за одним компьютером
  BOT: 'bot', // против компьютера (этап 6)
};

export const BOT_LEVEL = { EASY: 'easy', MEDIUM: 'medium', HARD: 'hard' };

const STORAGE_KEY = 'boomValley.settings';

const DEFAULTS = {
  opponent: OPPONENT.PLAYER,
  botLevel: BOT_LEVEL.MEDIUM,
  mode: WIN_MODE.SCORE,
  weaponMode: WEAPON_MODE.DRAFT,
  mapId: MAPS[0].id,
};

/** Допустимые значения каждой настройки — чтобы не подхватить мусор из старой версии. */
const ALLOWED = {
  opponent: Object.values(OPPONENT),
  botLevel: Object.values(BOT_LEVEL),
  mode: Object.values(WIN_MODE),
  weaponMode: Object.values(WEAPON_MODE),
  mapId: [...MAPS.map((map) => map.id), RANDOM_MAP],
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

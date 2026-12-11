// Открытые достижения и долгий прогресс (какое оружие уже было в деле, на каких картах доиграны партии).
// Хранятся в браузере (localStorage) между запусками.

const STORAGE_KEY = 'boomValley.achievements';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return {
      unlocked: saved?.unlocked && typeof saved.unlocked === 'object' ? saved.unlocked : {},
      weapons: Array.isArray(saved?.weapons) ? saved.weapons : [],
      maps: Array.isArray(saved?.maps) ? saved.maps : [],
    };
  } catch {
    return { unlocked: {}, weapons: [], maps: [] };
  }
}

const state = load();
const listeners = [];

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function isUnlocked(id) {
  return Boolean(state.unlocked[id]);
}

export function unlockedCount() {
  return Object.keys(state.unlocked).length;
}

/** Открыть достижение. @returns {boolean} true — открыто только что (раньше не было) */
export function unlock(id) {
  if (state.unlocked[id]) return false;
  state.unlocked[id] = Date.now();
  save();
  for (const listener of listeners) listener(id);
  return true;
}

/** Подписка на новые достижения (всплывающая табличка). */
export function onUnlock(listener) {
  listeners.push(listener);
}

/**
 * Добавить в долгий прогресс (list: 'weapons' или 'maps').
 * @returns {number} сколько разных значений набрано
 */
export function addProgress(list, value) {
  if (!state[list].includes(value)) {
    state[list].push(value);
    save();
  }
  return state[list].length;
}

export function progressOf(list) {
  return state[list]?.length ?? 0;
}

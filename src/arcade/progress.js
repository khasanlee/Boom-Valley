// Прогресс аркады: сколько звёзд получено на каждом уровне. Хранится между запусками (localStorage).

const STORAGE_KEY = 'boomValley.arcade';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved && typeof saved.stars === 'object' ? saved : { stars: {} };
  } catch {
    return { stars: {} };
  }
}

const progress = load();

/** Звёзды уровня: 0 — ещё не пройден. */
export function starsOf(levelId) {
  return progress.stars[levelId] ?? 0;
}

/** Запомнить результат: лучший из прошлого и нового. */
export function recordStars(levelId, stars) {
  if (stars <= starsOf(levelId)) return;
  progress.stars[levelId] = stars;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

/** Уровень открыт: первый — всегда, остальные — когда пройден предыдущий. */
export function isUnlocked(levels, index) {
  return index === 0 || starsOf(levels[index - 1].id) > 0;
}

// Переводы интерфейса (русский / английский).
// Тексты лежат в ru.json и en.json; в HTML элементам ставится атрибут data-i18n="ключ".

import en from './en.json';
import ru from './ru.json';

const DICTIONARIES = { ru, en };
const STORAGE_KEY = 'boomValley.language';
const listeners = new Set();

let current = loadLanguage();

function loadLanguage() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved in DICTIONARIES ? saved : 'ru';
}

/** Текст по ключу на текущем языке. Если перевода нет — русский, затем сам ключ. */
export function t(key) {
  return DICTIONARIES[current][key] ?? DICTIONARIES.ru[key] ?? key;
}

export function getLanguage() {
  return current;
}

export function setLanguage(language) {
  if (!(language in DICTIONARIES)) return;
  current = language;
  localStorage.setItem(STORAGE_KEY, language);
  applyTranslations();
  for (const listener of listeners) listener(language);
}

export function onLanguageChange(listener) {
  listeners.add(listener);
}

/** Подставить переводы во все элементы с атрибутом data-i18n. */
export function applyTranslations(root = document) {
  document.documentElement.lang = current;
  document.title = t('app.title');
  for (const element of root.querySelectorAll('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n);
  }
}

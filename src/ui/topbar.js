// Верхняя строка: название карты, режим партии, способ получить оружие, «Новая карта», язык.
// Режимы здесь временно — на этапе 7 его выбор переедет в меню перед партией.

import { getLanguage, onLanguageChange, setLanguage, t } from '../i18n/i18n.js';
import { SyncCache } from './syncCache.js';

export class Topbar {
  /**
   * @param {ParentNode} root
   * @param {{getGame: () => object, onNewGame: (changes?: {mode?: string, weaponMode?: string}) => void}} handlers
   */
  constructor(root, { getGame, onNewGame }) {
    this.getGame = getGame;
    this.cache = new SyncCache();

    const find = (name) => root.querySelector(`[data-topbar="${name}"]`);
    this.el = {
      mapName: find('map-name'),
      modeButtons: root.querySelectorAll('[data-mode]'),
      weaponModeButtons: root.querySelectorAll('[data-weapon-mode]'),
      newMap: find('new-map'),
      language: find('language'),
    };

    // После клика убираем фокус с кнопки, чтобы Пробел (выстрел) не «нажал» её ещё раз.
    for (const button of this.el.modeButtons) {
      button.addEventListener('click', () => {
        onNewGame({ mode: button.dataset.mode });
        button.blur();
      });
    }
    for (const button of this.el.weaponModeButtons) {
      button.addEventListener('click', () => {
        onNewGame({ weaponMode: button.dataset.weaponMode });
        button.blur();
      });
    }
    this.el.newMap.addEventListener('click', () => {
      onNewGame();
      this.el.newMap.blur();
    });
    this.el.language.addEventListener('click', () => {
      setLanguage(getLanguage() === 'ru' ? 'en' : 'ru');
      this.el.language.blur();
    });

    onLanguageChange(() => this.cache.reset());
  }

  update() {
    const game = this.getGame();
    const { el } = this;

    this.cache.sync('map', game.map.id, () => {
      el.mapName.textContent = t(game.map.nameKey);
    });
    this.cache.sync('mode', game.mode, (mode) => {
      for (const button of el.modeButtons) {
        button.classList.toggle('is-selected', button.dataset.mode === mode);
      }
    });
    this.cache.sync('weaponMode', game.weaponMode, (weaponMode) => {
      for (const button of el.weaponModeButtons) {
        button.classList.toggle('is-selected', button.dataset.weaponMode === weaponMode);
      }
    });
    this.cache.sync('language', getLanguage(), (language) => {
      el.language.textContent = language === 'ru' ? 'EN' : 'RU';
    });
  }
}

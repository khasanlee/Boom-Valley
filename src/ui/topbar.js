// Верхняя строка: название карты, «Меню», язык, «Новая карта» (та же партия заново на новом поле).
// Режимы партии выбираются в главном меню (ui/mainMenu.js).

import { getLanguage, onLanguageChange, setLanguage, t } from '../i18n/i18n.js';
import { SyncCache } from './syncCache.js';

export class Topbar {
  /**
   * @param {ParentNode} root
   * @param {{getGame: () => object, onNewGame: () => void, onMenu: () => void}} handlers
   */
  constructor(root, { getGame, onNewGame, onMenu }) {
    this.getGame = getGame;
    this.cache = new SyncCache();

    const find = (name) => root.querySelector(`[data-topbar="${name}"]`);
    this.el = {
      mapName: find('map-name'),
      menu: find('menu'),
      newMap: find('new-map'),
      language: find('language'),
    };

    // После клика убираем фокус с кнопки, чтобы Пробел (выстрел) не «нажал» её ещё раз.
    const onClick = (button, action) =>
      button.addEventListener('click', () => {
        button.blur();
        action();
      });
    onClick(this.el.menu, onMenu);
    onClick(this.el.newMap, onNewGame);
    onClick(this.el.language, () => setLanguage(getLanguage() === 'ru' ? 'en' : 'ru'));

    onLanguageChange(() => this.cache.reset());
  }

  update() {
    const game = this.getGame();
    const { el } = this;

    this.cache.sync('map', game.map.id, () => {
      el.mapName.textContent = t(game.map.nameKey);
    });
    this.cache.sync('language', getLanguage(), (language) => {
      el.language.textContent = language === 'ru' ? 'EN' : 'RU';
    });
  }
}

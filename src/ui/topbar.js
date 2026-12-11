// Верхняя строка: название карты, «Меню», язык, «Новая карта» (та же партия заново на новом поле).
// В аркаде вместо карты — номер и название уровня, а «Новая карта» становится «Заново».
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

    const arcade = game.arcade;
    this.cache.sync('map', arcade ? arcade.level.id : game.map.id, () => {
      el.mapName.textContent = arcade
        ? t('arcade.topbar', { n: arcade.number, name: t(arcade.level.nameKey) })
        : t(game.map.nameKey);
      el.newMap.textContent = t(arcade || game.map.custom ? 'arcade.restart' : 'hud.newMap'); // своё поле — то же самое
    });
    this.cache.sync('language', getLanguage(), (language) => {
      el.language.textContent = language === 'ru' ? 'EN' : 'RU';
    });
  }
}

// Панель под игровым полем: игрок, угол, шкала силы, оружие, ветер.
// Каждый кадр сверяет значения с игрой и меняет DOM только там, где что-то изменилось.

import { getLanguage, onLanguageChange, setLanguage, t } from '../i18n/i18n.js';

export class Hud {
  /**
   * @param {ParentNode} root где искать элементы с атрибутом data-hud
   * @param {{getGame: () => import('../game/game.js').Game, onNewMap: () => void}} handlers
   */
  constructor(root, { getGame, onNewMap }) {
    this.getGame = getGame;
    this.cache = {};

    const find = (name) => root.querySelector(`[data-hud="${name}"]`);
    this.el = {
      playerDot: find('player-dot'),
      playerName: find('player-name'),
      turn: find('turn'),
      mapName: find('map-name'),
      angleValue: find('angle-value'),
      powerBlock: find('power-block'),
      powerFill: find('power-fill'),
      powerLast: find('power-last'),
      powerValue: find('power-value'),
      weapon: find('weapon'),
      windArrow: find('wind-arrow'),
      windValue: find('wind-value'),
      newMap: find('new-map'),
      language: find('language'),
    };

    // После клика убираем фокус с кнопки, чтобы Пробел (выстрел) не «нажал» её второй раз.
    this.el.newMap.addEventListener('click', () => {
      onNewMap();
      this.el.newMap.blur();
    });
    this.el.language.addEventListener('click', () => {
      setLanguage(getLanguage() === 'ru' ? 'en' : 'ru');
      this.el.language.blur();
    });

    // При смене языка перерисовываем все тексты панели.
    onLanguageChange(() => {
      this.cache = {};
    });
  }

  /** Обновить значение, только если оно поменялось. */
  sync(key, value, apply) {
    if (this.cache[key] === value) return;
    this.cache[key] = value;
    apply(value);
  }

  update() {
    const game = this.getGame();
    const tank = game.currentTank;
    const { el } = this;

    this.sync('game', game, () => {
      this.cache = { game };
    });

    this.sync('player', tank.id, () => {
      el.playerName.textContent = t(tank.nameKey);
      document.documentElement.style.setProperty('--player-color', tank.color);
    });
    this.sync('turn', game.turn, (turn) => {
      el.turn.textContent = `${t('hud.turn')} ${turn}`;
    });
    this.sync('map', game.map.id, () => {
      el.mapName.textContent = t(game.map.nameKey);
    });
    this.sync('angle', Math.round(tank.angle), (angle) => {
      el.angleValue.textContent = `${angle}°`;
    });

    // Пока сила не набирается, шкала показывает силу прошлого выстрела этого игрока.
    const shownPower = game.charging ? tank.power : (tank.lastPower ?? 0);
    this.sync('power', Math.round(shownPower), (power) => {
      el.powerFill.style.width = `${power}%`;
      el.powerValue.textContent = power || '—';
    });
    this.sync('lastPower', tank.lastPower, (last) => {
      el.powerLast.hidden = last === null;
      if (last !== null) el.powerLast.style.left = `${last}%`;
    });
    this.sync('charging', game.charging, (charging) => {
      el.powerBlock.classList.toggle('is-charging', charging);
    });
    this.sync('weapon', game.weapon.nameKey, (key) => {
      el.weapon.textContent = t(key);
    });
    this.sync('wind', game.wind.display, (wind) => {
      el.windArrow.textContent = wind > 0 ? '→' : wind < 0 ? '←' : '·';
      el.windValue.textContent = wind === 0 ? t('hud.windCalm') : Math.abs(wind);
    });
    this.sync('aiming', game.isAiming, (aiming) => {
      document.body.classList.toggle('is-aiming', aiming);
    });
    this.sync('language', getLanguage(), (language) => {
      el.language.textContent = language === 'ru' ? 'EN' : 'RU';
    });
  }
}

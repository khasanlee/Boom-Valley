// Панель под игровым полем: чей ход, угол, шкала силы, движение, оружие, ветер.

import { RULES } from '../config.js';
import { onLanguageChange, t } from '../i18n/i18n.js';
import { SyncCache } from './syncCache.js';

export class Hud {
  /**
   * @param {ParentNode} root где искать элементы с атрибутом data-hud
   * @param {{getGame: () => import('../game/game.js').Game}} handlers
   */
  constructor(root, { getGame }) {
    this.getGame = getGame;
    this.cache = new SyncCache();
    this.lastGame = null;

    const find = (name) => root.querySelector(`[data-hud="${name}"]`);
    this.el = {
      playerName: find('player-name'),
      turn: find('turn'),
      angleValue: find('angle-value'),
      powerBlock: find('power-block'),
      powerFill: find('power-fill'),
      powerLast: find('power-last'),
      powerValue: find('power-value'),
      moves: find('moves'),
      weapon: find('weapon'),
      windArrow: find('wind-arrow'),
      windValue: find('wind-value'),
    };

    onLanguageChange(() => this.cache.reset());
  }

  update() {
    const game = this.getGame();
    const tank = game.currentTank;
    const { el, cache } = this;

    // Новая партия — перерисовать всё.
    if (this.lastGame !== game) {
      this.lastGame = game;
      cache.reset();
    }

    cache.sync('player', tank, () => {
      el.playerName.textContent = t(tank.nameKey);
      document.documentElement.style.setProperty('--player-color', tank.color);
    });
    cache.sync('turn', game.turn, (turn) => {
      el.turn.textContent = `${t('hud.turn')} ${turn}`;
    });
    cache.sync('angle', Math.round(tank.angle), (angle) => {
      el.angleValue.textContent = `${angle}°`;
    });

    // Пока сила не набирается, шкала показывает силу прошлого выстрела этого игрока.
    const shownPower = game.charging ? tank.power : (tank.lastPower ?? 0);
    cache.sync('power', Math.round(shownPower), (power) => {
      el.powerFill.style.width = `${power}%`;
      el.powerValue.textContent = power || '—';
    });
    cache.sync('lastPower', tank.lastPower, (last) => {
      el.powerLast.hidden = last === null;
      if (last !== null) el.powerLast.style.left = `${last}%`;
    });
    cache.sync('charging', game.charging, (charging) => {
      el.powerBlock.classList.toggle('is-charging', charging);
    });

    // Движение: ● — осталось, ○ — потрачено.
    cache.sync('moves', tank.movesLeft, (left) => {
      el.moves.textContent = '●'.repeat(left) + '○'.repeat(RULES.movesPerPlayer - left);
    });

    cache.sync('weapon', game.weapon.nameKey, (key) => {
      el.weapon.textContent = t(key);
    });
    cache.sync('wind', game.wind.display, (wind) => {
      el.windArrow.textContent = wind > 0 ? '→' : wind < 0 ? '←' : '·';
      el.windValue.textContent = wind === 0 ? t('hud.windCalm') : Math.abs(wind);
    });
    cache.sync('aiming', game.isAiming, (aiming) => {
      document.body.classList.toggle('is-aiming', aiming);
    });
  }
}

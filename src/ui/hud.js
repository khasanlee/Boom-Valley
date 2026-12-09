// Панель справа от поля: ветер и сколько движений осталось. Оружие — в ui/arsenalPanel.js.
// Чей ход, видно по табло на поле и стрелке над танком; угол и сила — по прицелу и шкале над танком.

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
      moves: find('moves'),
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

    // Цвет текущего игрока — для значков движения.
    cache.sync('player', tank, () => {
      document.documentElement.style.setProperty('--player-color', tank.color);
    });

    // Движение: ■ — осталось, □ — потрачено. Замороженный танк ехать не может — значки ледяные.
    cache.sync('moves', `${tank.id}:${tank.movesLeft}:${tank.frozen}`, () => {
      el.moves.textContent = '■'.repeat(tank.movesLeft) + '□'.repeat(RULES.movesPerPlayer - tank.movesLeft);
      el.moves.classList.toggle('is-frozen', tank.frozen);
      el.moves.title = tank.frozen ? t('hud.frozen') : '';
    });

    cache.sync('wind', game.wind.display, (wind) => {
      el.windArrow.textContent = wind > 0 ? '→' : wind < 0 ? '←' : '';
      el.windValue.textContent = wind === 0 ? t('hud.windCalm') : Math.abs(wind);
    });
    cache.sync('aiming', game.isAiming, (aiming) => {
      document.body.classList.toggle('is-aiming', aiming);
    });
  }
}

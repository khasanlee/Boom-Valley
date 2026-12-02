// Табло поверх поля: карточка каждого игрока в своём углу.
// «На очки» — большое число очков; «Выживание» — полоска здоровья. Плюс сколько выстрелов осталось.

import { RULES } from '../config.js';
import { onLanguageChange, t } from '../i18n/i18n.js';
import { WIN_MODE } from '../game/rules.js';
import { SyncCache } from './syncCache.js';

export class Scoreboard {
  /**
   * @param {HTMLElement} container элемент, в который вставляются карточки
   * @param {{getGame: () => import('../game/game.js').Game}} handlers
   */
  constructor(container, { getGame }) {
    this.container = container;
    this.getGame = getGame;
    this.cache = new SyncCache();
    this.lastGame = null;
    this.cards = [];

    onLanguageChange(() => {
      this.lastGame = null; // пересобрать карточки с новыми текстами
    });
  }

  /** Собрать карточки заново (новая партия или смена языка). */
  build(game) {
    this.container.innerHTML = '';
    this.cache.reset();
    this.cards = game.tanks.map((tank) => {
      const card = document.createElement('div');
      card.className = `score-card score-card-${tank.id === 0 ? 'left' : 'right'}`;
      card.style.setProperty('--card-color', tank.color);
      card.innerHTML = `
        <div class="score-head">
          <span class="player-dot"></span>
          <span class="score-name"></span>
        </div>
        <div class="score-points"><span class="score-number"></span> <span class="score-unit"></span></div>
        <div class="hp-bar"><div class="hp-fill"></div><span class="hp-text"></span></div>
        <div class="score-shots"></div>
      `;
      card.querySelector('.score-name').textContent = t(tank.nameKey);
      card.querySelector('.score-unit').textContent = t('score.points');
      card.classList.toggle('mode-hp', game.mode === WIN_MODE.HP);
      this.container.append(card);
      return {
        tank,
        root: card,
        number: card.querySelector('.score-number'),
        hpFill: card.querySelector('.hp-fill'),
        hpText: card.querySelector('.hp-text'),
        shots: card.querySelector('.score-shots'),
      };
    });
  }

  update() {
    const game = this.getGame();
    if (this.lastGame !== game) {
      this.lastGame = game;
      this.build(game);
    }

    for (const card of this.cards) {
      const { tank } = card;
      const key = (name) => `${tank.id}.${name}`;
      const isTurn = tank === game.currentTank && !game.isGameOver;

      this.cache.sync(key('active'), isTurn, (active) => {
        card.root.classList.toggle('is-active', active);
      });
      this.cache.sync(key('score'), tank.score, (score) => {
        card.number.textContent = score;
        bump(card.number);
      });
      this.cache.sync(key('hp'), tank.hp, (hp) => {
        const share = Math.max(0, hp) / RULES.startHp;
        card.hpFill.style.width = `${share * 100}%`;
        card.hpFill.style.background = share > 0.5 ? '#5cc93b' : share > 0.25 ? '#ffb703' : '#ff3b30';
        card.hpText.textContent = `${Math.max(0, hp)} HP`;
      });
      this.cache.sync(key('shots'), tank.shotsLeft, (shots) => {
        card.shots.textContent = `${t('score.shots')}: ${shots}`;
      });
    }
  }
}

/** Короткая «прыгающая» анимация, когда число меняется. */
function bump(element) {
  element.classList.remove('bump');
  void element.offsetWidth; // перезапуск CSS-анимации
  element.classList.add('bump');
}

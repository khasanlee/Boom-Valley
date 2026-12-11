// Табло поверх поля: карточка каждого игрока в углу на его стороне (стоит слева — табличка слева).
// Крупное число: очки («На очки») или здоровье («Выживание», ещё и полоска). Плюс сколько выстрелов осталось.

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
      card.className = 'wood wood-sm score-card';
      card.style.setProperty('--card-color', tank.color);
      card.innerHTML = `
        <div class="score-head">
          <span class="player-dot"></span>
          <span class="score-name"></span>
        </div>
        <div class="score-points"><span class="score-number"></span> <span class="score-unit"></span></div>
        <div class="hp-bar"><div class="hp-fill"></div></div>
        <div class="score-shots"></div>
      `;
      card.querySelector('.score-name').textContent = t(tank.nameKey);
      card.querySelector('.score-unit').textContent = game.mode === WIN_MODE.HP ? 'HP' : t('score.points');
      card.classList.toggle('mode-hp', game.mode === WIN_MODE.HP);
      this.container.append(card);
      return {
        tank,
        root: card,
        number: card.querySelector('.score-number'),
        hpFill: card.querySelector('.hp-fill'),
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

      // Сторона — по тому, где танк сейчас (места разыгрываются жребием; телепорт может перенести на другой край).
      const enemy = game.opponentOf(tank);
      const side = tank.x < enemy.x || (tank.x === enemy.x && tank.id === 0) ? 'left' : 'right';
      this.cache.sync(key('side'), side, (shown) => {
        card.root.classList.toggle('score-card-left', shown === 'left');
        card.root.classList.toggle('score-card-right', shown === 'right');
        card.root.style.order = shown === 'left' ? 0 : 1;
      });

      this.cache.sync(key('active'), isTurn, (active) => {
        card.root.classList.toggle('is-active', active);
      });
      const hp = Math.max(0, tank.hp);
      const value = game.mode === WIN_MODE.HP ? hp : tank.score;
      this.cache.sync(key('value'), value, (shown) => {
        card.number.textContent = shown;
        bump(card.number);
      });
      this.cache.sync(key('hp'), hp, () => {
        const share = hp / tank.maxHp;
        card.hpFill.style.width = `${share * 100}%`;
        card.hpFill.style.backgroundColor = share > 0.5 ? '#82b089' : share > 0.25 ? '#f2c46d' : '#e8625a';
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

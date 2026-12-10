// Табличка «Ваш ход» / «Ход: Игрок 2» в начале каждого хода: спускается на верёвках сверху поля
// и через секунду уезжает обратно. Ничего не блокирует — целиться можно сразу.

import { onLanguageChange, t } from '../i18n/i18n.js';

export class TurnBanner {
  /**
   * @param {HTMLElement} el элемент таблички поверх поля
   * @param {{getGame: () => import('../game/game.js').Game}} handlers
   */
  constructor(el, { getGame }) {
    this.el = el;
    this.getGame = getGame;
    this.shownGame = null; // для какой партии и какого хода табличка уже была
    this.shownTurn = 0;

    el.addEventListener('animationend', () => {
      el.hidden = true;
    });
    onLanguageChange(() => {
      el.hidden = true;
    });
  }

  update() {
    const game = this.getGame();
    if (game.isGameOver) {
      this.el.hidden = true;
      return;
    }
    // Показываем, когда ход действительно начался (после драфта и показа наборов).
    if (!game.isAiming || (this.shownGame === game && this.shownTurn === game.turn)) return;
    this.shownGame = game;
    this.shownTurn = game.turn;
    // Учебный уровень аркады: мишень не ходит, все ходы твои — табличка не нужна.
    if (game.arcade && !game.tanks.some((tank) => tank.isBot)) return;
    this.show(game);
  }

  show(game) {
    const tank = game.currentTank;
    const vsBot = game.tanks.some((other) => other.isBot);
    const text = vsBot && !tank.isBot ? t('turn.yours') : t('turn.of', { name: t(tank.nameKey) });

    this.el.style.setProperty('--card-color', tank.color);
    this.el.innerHTML = `<span class="player-dot"></span><span></span>`;
    this.el.lastChild.textContent = text;
    // Перезапуск анимации: снять класс, дать браузеру заметить, вернуть.
    this.el.hidden = false;
    this.el.classList.remove('is-showing');
    void this.el.offsetWidth;
    this.el.classList.add('is-showing');
  }
}

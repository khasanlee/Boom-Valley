// Экран итогов: кто победил, статистика обоих игроков, кнопка «Ещё раз».

import { onLanguageChange, t } from '../i18n/i18n.js';
import { WIN_MODE } from '../game/rules.js';

export class GameOverScreen {
  /**
   * @param {HTMLElement} overlay затемнение поверх поля, внутри него рисуется карточка
   * @param {{getGame: () => import('../game/game.js').Game, onPlayAgain: () => void}} handlers
   */
  constructor(overlay, { getGame, onPlayAgain }) {
    this.overlay = overlay;
    this.getGame = getGame;
    this.onPlayAgain = onPlayAgain;
    this.shownFor = null; // для какой партии экран уже показан

    onLanguageChange(() => {
      this.shownFor = null;
    });
  }

  update() {
    const game = this.getGame();
    if (!game.isGameOver) {
      this.overlay.hidden = true;
      this.shownFor = null;
      return;
    }
    if (this.shownFor === game) return;
    this.shownFor = game;
    this.render(game);
    this.overlay.hidden = false;
  }

  render(game) {
    const { winner, draw } = game.result;
    const title = draw ? t('result.draw') : t('result.winner', { name: t(winner.nameKey) });
    const isHp = game.mode === WIN_MODE.HP;

    const rows = [
      [isHp ? t('result.hp') : t('result.score'), (tank) => (isHp ? Math.max(0, tank.hp) : tank.score)],
      [t('result.hits'), (tank) => `${tank.stats.hits} / ${tank.stats.shots}`],
      [t('result.damage'), (tank) => tank.stats.damage],
      [t('result.best'), (tank) => tank.stats.bestShot],
    ];

    const head = game.tanks
      .map((tank) => `<th style="--card-color:${tank.color}"><span class="player-dot"></span>${t(tank.nameKey)}</th>`)
      .join('');
    const body = rows
      .map(([label, value]) => {
        const cells = game.tanks.map((tank) => `<td>${value(tank)}</td>`).join('');
        return `<tr><th scope="row">${label}</th>${cells}</tr>`;
      })
      .join('');

    this.overlay.innerHTML = `
      <div class="result-card" ${winner ? `style="--card-color:${winner.color}"` : ''}>
        <h2 class="result-title">${title}</h2>
        <table class="result-table">
          <thead><tr><th></th>${head}</tr></thead>
          <tbody>${body}</tbody>
        </table>
        <button class="btn btn-pill btn-arrow btn-big" data-action="again">${t('result.again')}</button>
      </div>
    `;
    const again = this.overlay.querySelector('[data-action="again"]');
    again.addEventListener('click', () => {
      again.blur();
      this.onPlayAgain();
    });
  }
}

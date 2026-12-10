// Экран итогов: кто победил, статистика обоих игроков, кнопка «Ещё раз».
// В аркаде — свой вид: пройден ли уровень, звёзды, «Дальше» / «Ещё раз» / «К уровням».

import { arcadeOutcome, nextLevel } from '../arcade/arcade.js';
import { onLanguageChange, t } from '../i18n/i18n.js';
import { WIN_MODE } from '../game/rules.js';
import { starsHtml } from './art/stars.js';

export class GameOverScreen {
  /**
   * @param {HTMLElement} overlay затемнение поверх поля, внутри него рисуется карточка
   * @param {{getGame: () => import('../game/game.js').Game, onPlayAgain: () => void, onMenu: () => void,
   *          onLevels: () => void, onLevel: (level: object) => void}} handlers
   *   onLevels — к списку уровней аркады; onLevel — сыграть уровень аркады
   */
  constructor(overlay, { getGame, onPlayAgain, onMenu, onLevels, onLevel }) {
    this.overlay = overlay;
    this.getGame = getGame;
    this.onPlayAgain = onPlayAgain;
    this.onMenu = onMenu;
    this.onLevels = onLevels;
    this.onLevel = onLevel;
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
    if (game.arcade) {
      this.renderArcade(game);
      return;
    }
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
      <div class="wood result-card" ${winner ? `style="--card-color:${winner.color}"` : ''}>
        <h2 class="result-title">${title}</h2>
        <table class="result-table">
          <thead><tr><th></th>${head}</tr></thead>
          <tbody>${body}</tbody>
        </table>
        <div class="result-actions">
          <button class="wood-btn" data-action="menu">${t('hud.menu')}</button>
          <button class="wood-btn" data-action="again">${t('result.again')}</button>
        </div>
      </div>
    `;
    this.bindActions({ again: this.onPlayAgain, menu: this.onMenu });
  }

  /** Итог уровня аркады. */
  renderArcade(game) {
    const { won, reason, stars } = arcadeOutcome(game);
    const { level } = game.arcade;
    const next = won ? nextLevel(level) : null;
    const [you] = game.tanks;
    const line = won ? t('arcade.result.won', { shots: you.stats.shots, hp: Math.max(0, you.hp) }) : t(`arcade.result.${reason}`);
    this.overlay.innerHTML = `
      <div class="wood result-card arcade-result ${won ? 'is-won' : ''}">
        <h2 class="result-title">${t(won ? 'arcade.cleared' : 'arcade.failed')}</h2>
        ${won ? `<div class="arcade-result-stars">${starsHtml(stars)}</div>` : ''}
        <p class="arcade-result-line">${line}</p>
        <div class="result-actions">
          <button class="wood-btn" data-action="levels">${t('arcade.toLevels')}</button>
          <button class="wood-btn" data-action="again">${t('result.again')}</button>
          ${next ? `<button class="wood-btn" data-action="next">${t('arcade.next')}</button>` : ''}
        </div>
      </div>
    `;
    this.bindActions({
      levels: () => this.onLevels(level),
      again: this.onPlayAgain,
      next: () => this.onLevel(next),
    });
  }

  bindActions(actions) {
    for (const button of this.overlay.querySelectorAll('[data-action]')) {
      button.addEventListener('click', () => {
        button.blur();
        actions[button.dataset.action]();
      });
    }
  }
}

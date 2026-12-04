// Показ случайных наборов перед боем: что досталось каждому игроку и кто стреляет первым.
// Наведи на оружие — увидишь, что оно делает. Кнопка «В бой!» начинает партию.

import { onLanguageChange, t } from '../i18n/i18n.js';
import { weaponIconHtml } from './art/weaponIcons.js';

export class DealScreen {
  /**
   * @param {HTMLElement} overlay затемнение поверх поля
   * @param {{getGame: () => import('../game/game.js').Game}} handlers
   */
  constructor(overlay, { getGame }) {
    this.overlay = overlay;
    this.getGame = getGame;
    this.builtFor = null; // для какой партии собран экран

    overlay.addEventListener('click', (event) => {
      const button = event.target.closest('[data-deal="start"]');
      if (!button) return;
      button.blur();
      this.getGame().confirmDeal();
    });
    // Описание оружия под курсором.
    overlay.addEventListener('pointerover', (event) => {
      const item = event.target.closest('[data-weapon-index]');
      if (!item || !this.weapons) return;
      const weapon = this.weapons[Number(item.dataset.weaponIndex)];
      this.desc.innerHTML = `<b>${t(weapon.nameKey)}</b> · ${t(`category.${weapon.category}`)} — ${t(weapon.descKey)}`;
    });
    overlay.addEventListener('pointerleave', () => {
      if (this.desc) this.desc.textContent = t('deal.hint');
    });

    onLanguageChange(() => {
      this.builtFor = null;
    });
  }

  update() {
    const game = this.getGame();
    if (!game.isShowingDeal) {
      this.overlay.hidden = true;
      this.builtFor = null;
      return;
    }
    if (this.builtFor === game) return;
    this.builtFor = game;
    this.build(game);
    this.overlay.hidden = false;
  }

  build(game) {
    this.weapons = [];
    const column = (tank) => {
      const items = tank.arsenal
        .map((weapon) => {
          this.weapons.push(weapon);
          return `
            <div class="draft-card cat-${weapon.category}" data-weapon-index="${this.weapons.length - 1}">
              ${weaponIconHtml(weapon)}
              <span class="draft-card-name">${t(weapon.nameKey)}</span>
            </div>`;
        })
        .join('');
      return `
        <div class="deal-column" style="--card-color:${tank.color}">
          <h3 class="deal-name"><span class="player-dot"></span>${t(tank.nameKey)}</h3>
          <div class="deal-grid">${items}</div>
        </div>`;
    };
    const first = game.currentTank;

    this.overlay.innerHTML = `
      <div class="wood draft-box deal-box">
        <div class="draft-head">
          <h2 class="draft-title">${t('deal.title')}</h2>
          <span class="draft-status" style="color:${first.color}">${t('deal.first', { name: t(first.nameKey) })}</span>
        </div>
        <div class="deal-columns">${game.tanks.map(column).join('')}</div>
        <p class="draft-desc">${t('deal.hint')}</p>
        <div class="result-actions">
          <button class="wood-btn" data-deal="start">${t('deal.start')}</button>
        </div>
      </div>
    `;
    this.desc = this.overlay.querySelector('.draft-desc');
  }
}

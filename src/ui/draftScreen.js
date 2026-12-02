// Экран драфта: жребий, общий пул карточек оружия, игроки по очереди берут по одной.
// Под пулом — что уже набрал каждый игрок. Наведи на карточку — увидишь, что оружие делает.

import { onLanguageChange, t } from '../i18n/i18n.js';
import { DRAFT_PHASE } from '../game/draft.js';
import { sortWeapons } from '../weapons/index.js';
import { weaponIconHtml } from './art/weaponIcons.js';
import { SyncCache } from './syncCache.js';

export class DraftScreen {
  /**
   * @param {HTMLElement} overlay затемнение поверх поля
   * @param {{getGame: () => import('../game/game.js').Game}} handlers
   */
  constructor(overlay, { getGame }) {
    this.overlay = overlay;
    this.getGame = getGame;
    this.cache = new SyncCache();
    this.builtFor = null; // для какой партии собран экран
    this.hovered = null; // карточка под курсором

    overlay.addEventListener('click', (event) => {
      const card = event.target.closest('[data-uid]');
      if (!card) return;
      card.blur();
      this.getGame().pickDraftCard(Number(card.dataset.uid));
    });
    overlay.addEventListener('pointerover', (event) => {
      const card = event.target.closest('[data-uid]');
      this.hovered = card ? Number(card.dataset.uid) : null;
    });
    overlay.addEventListener('pointerleave', () => {
      this.hovered = null;
    });

    onLanguageChange(() => {
      this.builtFor = null;
    });
  }

  update() {
    const game = this.getGame();
    document.body.classList.toggle('is-drafting', game.isDrafting);
    if (!game.isDrafting) {
      this.overlay.hidden = true;
      this.builtFor = null;
      return;
    }
    if (this.builtFor !== game) {
      this.build(game);
      this.builtFor = game;
      this.overlay.hidden = false;
    }
    this.sync(game);
  }

  build(game) {
    const { draft } = game;
    this.cache.reset();
    const cards = draft.pool
      .map(
        ({ uid, weapon }) => `
          <button class="draft-card cat-${weapon.category}" data-uid="${uid}">
            ${weaponIconHtml(weapon)}
            <span class="draft-card-name">${t(weapon.nameKey)}</span>
          </button>`,
      )
      .join('');
    const rows = game.tanks
      .map(
        (tank) => `
          <div class="draft-picks" style="--card-color:${tank.color}" data-picks="${tank.id}">
            <span class="player-dot"></span>
            <span class="draft-picks-name">${t(tank.nameKey)}</span>
            <span class="draft-picks-icons"></span>
          </div>`,
      )
      .join('');

    this.overlay.innerHTML = `
      <div class="wood draft-box">
        <div class="draft-head">
          <h2 class="draft-title">${t('draft.title')}</h2>
          <span class="draft-coin"></span>
          <span class="draft-status"></span>
        </div>
        <div class="draft-grid">${cards}</div>
        <p class="draft-desc"></p>
        <div class="draft-rows">${rows}</div>
      </div>
    `;
    const [p1, p2] = game.tanks;
    const box = this.overlay.querySelector('.draft-box');
    box.style.setProperty('--coin-a', p1.color);
    box.style.setProperty('--coin-b', p2.color);

    this.el = {
      coin: this.overlay.querySelector('.draft-coin'),
      status: this.overlay.querySelector('.draft-status'),
      desc: this.overlay.querySelector('.draft-desc'),
      cards: new Map([...this.overlay.querySelectorAll('[data-uid]')].map((el) => [Number(el.dataset.uid), el])),
      picks: new Map(game.tanks.map((tank) => [tank, this.overlay.querySelector(`[data-picks="${tank.id}"]`)])),
    };
  }

  sync(game) {
    const { draft } = game;
    const { el, cache } = this;
    const current = draft.current;
    const totalPicks = game.tanks.reduce((sum, tank) => sum + draft.picksOf(tank).length, 0);

    // Монетка: крутится, пока бросаем жребий; потом показывает цвет того, кто выбирает.
    cache.sync('coin', `${draft.phase}:${current.id}`, () => {
      el.coin.classList.toggle('is-spinning', draft.phase === DRAFT_PHASE.COIN);
      el.coin.style.setProperty('--coin-color', current.color);
    });

    cache.sync('status', `${draft.phase}:${current.id}:${totalPicks}`, () => {
      if (draft.phase === DRAFT_PHASE.COIN) {
        el.status.textContent = t('draft.coin');
      } else {
        const count = draft.picksOf(current).length + 1;
        el.status.textContent = t('draft.picking', { name: t(current.nameKey), n: count, total: draft.perPlayer });
      }
      el.status.style.color = draft.phase === DRAFT_PHASE.COIN ? '' : current.color;
    });

    // Карточки: взятые помечены цветом игрока, недоступные (лимит мощного) — приглушены.
    cache.sync('cards', `${draft.phase}:${current.id}:${totalPicks}`, () => {
      for (const card of draft.pool) {
        const node = el.cards.get(card.uid);
        node.classList.toggle('is-taken', Boolean(card.takenBy));
        node.style.setProperty('--taker-color', card.takenBy?.color ?? 'transparent');
        node.classList.toggle('is-locked', !card.takenBy && !draft.canPick(card));
        node.disabled = !draft.canPick(card);
      }
      for (const [tank, row] of el.picks) {
        const icons = sortWeapons(draft.picksOf(tank)).map((weapon) => weaponIconHtml(weapon, 'draft-pick-icon'));
        const empty = '<span class="draft-pick-slot"></span>'.repeat(draft.perPlayer - icons.length);
        row.querySelector('.draft-picks-icons').innerHTML = icons.join('') + empty;
        row.classList.toggle('is-current', tank === current && draft.phase === DRAFT_PHASE.PICKING);
      }
    });

    // Описание оружия под курсором.
    cache.sync('hover', this.hovered, (uid) => {
      const card = uid === null ? null : draft.pool.find((c) => c.uid === uid);
      el.desc.innerHTML = card
        ? `<b>${t(card.weapon.nameKey)}</b> · ${t(`category.${card.weapon.category}`)} — ${t(card.weapon.descKey)}`
        : t('draft.hint');
    });
  }
}

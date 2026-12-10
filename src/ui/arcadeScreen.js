// «Аркада»: уровни главы табличками по порядку, у каждого — звёзды. Закрытые уровни затемнены.
// Под табличками — выбранный уровень: задача, соперник, твоё оружие и за что дают звёзды.

import { CHAPTERS } from '../arcade/arcade.js';
import { isUnlocked, starsOf } from '../arcade/progress.js';
import { groupWeapons } from '../game/arsenal.js';
import { onLanguageChange, t } from '../i18n/i18n.js';
import { WEAPONS, sortWeapons } from '../weapons/index.js';
import { weaponIconHtml } from './art/weaponIcons.js';
import { starsHtml } from './art/stars.js';

export class ArcadeScreen {
  /**
   * @param {HTMLElement} root элемент экрана
   * @param {{onPlay: (level: object) => void, onBack: () => void}} handlers
   */
  constructor(root, { onPlay, onBack }) {
    this.root = root;
    this.chapter = CHAPTERS[0];
    this.selected = null;
    this.visible = false;

    root.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      button.blur();
      if (button.dataset.level) {
        this.selected = this.chapter.levels.find((level) => level.id === button.dataset.level);
        this.render();
      } else if (button.dataset.arcade === 'play') {
        onPlay(this.selected);
      } else if (button.dataset.arcade === 'back') {
        onBack();
      }
    });
    // Двойной клик по табличке — сразу играть.
    root.addEventListener('dblclick', (event) => {
      const button = event.target.closest('[data-level]');
      if (button && !button.disabled) onPlay(this.selected);
    });
    onLanguageChange(() => this.render());
  }

  /** @param {object} [focus] уровень, который выбрать (например, только что сыгранный) */
  show(focus) {
    this.visible = true;
    this.root.hidden = false;
    if (focus && this.chapter.levels.includes(focus)) this.selected = focus;
    if (!this.selected || !this.isOpen(this.selected)) this.selected = this.firstToPlay();
    this.render();
  }

  hide() {
    this.visible = false;
    this.root.hidden = true;
  }

  isOpen(level) {
    return isUnlocked(this.chapter.levels, this.chapter.levels.indexOf(level));
  }

  /** Первый непройденный открытый уровень (или последний открытый). */
  firstToPlay() {
    const open = this.chapter.levels.filter((level) => this.isOpen(level));
    return open.find((level) => starsOf(level.id) === 0) ?? open[open.length - 1];
  }

  render() {
    if (!this.visible) return;
    const { chapter } = this;
    const total = chapter.levels.reduce((sum, level) => sum + starsOf(level.id), 0);

    const plaques = chapter.levels
      .map((level, i) => {
        const open = this.isOpen(level);
        const classes = ['menu-choice', 'arcade-level', level === this.selected ? 'is-selected' : ''];
        if (level.enemy.kind === 'bot') classes.push('is-duel');
        return `
          <button class="${classes.join(' ')}" data-level="${level.id}" ${open ? '' : 'disabled'}>
            <span class="arcade-number">${i + 1}</span>
            <span class="arcade-name">${open ? t(level.nameKey) : t('arcade.locked')}</span>
            ${open ? starsHtml(starsOf(level.id)) : '<span class="arcade-lock" aria-hidden="true"></span>'}
          </button>`;
      })
      .join('');

    this.root.innerHTML = `
      <div class="menu-inner">
        <h1 class="menu-logo screen-title">${t('arcade.title')}</h1>
        <div class="wood menu-box arcade-box">
          <div class="arcade-head">
            <h2>${t(chapter.nameKey)}</h2>
            <span class="arcade-total">${starsHtml(1, 1)} ${t('arcade.total', { n: total, max: chapter.levels.length * 3 })}</span>
          </div>
          <div class="arcade-levels">${plaques}</div>
          ${this.infoHtml()}
        </div>
        <div class="menu-actions">
          <button class="wood-btn" data-arcade="back">${t('screen.back')}</button>
          <button class="wood-btn" data-arcade="play">${t('arcade.play')}</button>
        </div>
      </div>
    `;
  }

  /** Карточка выбранного уровня. */
  infoHtml() {
    const level = this.selected;
    const n = this.chapter.levels.indexOf(level) + 1;
    const enemy = level.enemy;
    const enemyText =
      enemy.kind === 'dummy'
        ? t('arcade.enemy.dummy', { hp: enemy.hp })
        : t('arcade.enemy.bot', { name: t(enemy.nameKey ?? `bot.${enemy.level}`), hp: enemy.hp ?? 100 });
    const arsenal = groupWeapons(sortWeapons(level.player.arsenal.map((id) => WEAPONS[id])))
      .map(
        ({ weapon, count }) =>
          `<span class="arcade-weapon" title="${t(weapon.nameKey)}">${weaponIconHtml(weapon)}${count > 1 ? `<small>×${count}</small>` : ''}</span>`,
      )
      .join('');
    const { stars } = level;
    const rule = (value) => t(stars.by === 'shots' ? 'arcade.stars.shots' : 'arcade.stars.hp', { n: value });
    return `
      <div class="arcade-info">
        <div>
          <h3>${t('arcade.level', { n })}: ${t(level.nameKey)}</h3>
          <p>${t(level.goalKey)}</p>
          <p class="arcade-enemy">${enemyText}</p>
        </div>
        <div>
          <span class="menu-label">${t('arcade.yourArsenal')}</span>
          <div class="arcade-arsenal">${arsenal}</div>
          <ul class="arcade-rules">
            <li>${starsHtml(3)} ${rule(stars.three)}</li>
            <li>${starsHtml(2)} ${rule(stars.two)}</li>
            <li>${starsHtml(1)} ${t('arcade.stars.pass')}</li>
          </ul>
        </div>
      </div>`;
  }
}

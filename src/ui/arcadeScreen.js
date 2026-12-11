// «Аркада»: уровни главы табличками по порядку, у каждого — звёзды. Закрытые уровни затемнены.
// Стрелки у названия листают главы; следующая глава открывается, когда пройден последний уровень предыдущей.
// Под табличками — выбранный уровень: задача, соперник, твоё оружие и за что дают звёзды.

import { CHAPTERS, findLevel, isChapterOpen, isLevelOpen } from '../arcade/arcade.js';
import { starsOf } from '../arcade/progress.js';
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
      } else if (button.dataset.chapterStep) {
        this.openChapter(CHAPTERS[CHAPTERS.indexOf(this.chapter) + Number(button.dataset.chapterStep)]);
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
    if (focus && findLevel(focus.id)) {
      this.chapter = findLevel(focus.id).chapter;
      this.selected = focus;
    } else if (!this.selected) {
      // Первый раз — глава, где есть что проходить.
      this.openChapter([...CHAPTERS].reverse().find((chapter) => isChapterOpen(chapter)) ?? CHAPTERS[0]);
    }
    if (!this.selected || !this.isOpen(this.selected)) this.selected = this.firstToPlay();
    this.render();
  }

  /** Перейти к главе: выбран первый непройденный уровень (у закрытой главы — первый). */
  openChapter(chapter) {
    if (!chapter) return;
    this.chapter = chapter;
    this.selected = this.firstToPlay();
  }

  hide() {
    this.visible = false;
    this.root.hidden = true;
  }

  isOpen(level) {
    return isLevelOpen(level);
  }

  /** Первый непройденный открытый уровень главы (или последний открытый; у закрытой главы — первый). */
  firstToPlay() {
    const open = this.chapter.levels.filter((level) => this.isOpen(level));
    return open.find((level) => starsOf(level.id) === 0) ?? open[open.length - 1] ?? this.chapter.levels[0];
  }

  render() {
    if (!this.visible) return;
    const { chapter } = this;
    const total = chapter.levels.reduce((sum, level) => sum + starsOf(level.id), 0);
    const index = CHAPTERS.indexOf(chapter);
    const chapterOpen = isChapterOpen(chapter);
    const arrow = (step, key) => {
      const target = CHAPTERS[index + step];
      return `<button class="arcade-chapter-step" data-chapter-step="${step}" ${target ? '' : 'disabled'}
        title="${t(key)}" aria-label="${t(key)}">${step < 0 ? '‹' : '›'}</button>`;
    };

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
            <div class="arcade-chapter">
              ${CHAPTERS.length > 1 ? arrow(-1, 'arcade.prevChapter') : ''}
              <h2>${t(chapter.nameKey)}</h2>
              ${CHAPTERS.length > 1 ? arrow(1, 'arcade.nextChapter') : ''}
            </div>
            <span class="arcade-total">${starsHtml(1, 1)} ${t('arcade.total', { n: total, max: chapter.levels.length * 3 })}</span>
          </div>
          <div class="arcade-levels">${plaques}</div>
          ${chapterOpen ? this.infoHtml() : `<p class="arcade-chapter-locked">${t('arcade.chapterLocked')}</p>`}
        </div>
        <div class="menu-actions">
          <button class="wood-btn" data-arcade="back">${t('screen.back')}</button>
          <button class="wood-btn" data-arcade="play" ${chapterOpen ? '' : 'disabled'}>${t('arcade.play')}</button>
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

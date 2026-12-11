// Главное меню: соперник, режим победы, как получить оружие, карта.
// Кнопки: «Продолжить», «Начать игру», «Аркада», «Как играть», «Настройки».
// Каждая настройка — строка с вариантами-табличками; под строкой — пояснение к выбранному варианту.

import { onLanguageChange, t } from '../i18n/i18n.js';
import { WEAPON_MODE, WIN_MODE } from '../game/rules.js';
import { MAPS, RANDOM_MAP } from '../maps/index.js';
import { getMapPreviewUrl } from './art/mapPreview.js';
import { BOT_LEVEL, OPPONENT } from '../settings.js';
import { isNewLook } from './look.js';

/** Строки меню. disabled — вариант пока недоступен; showIf — строка видна не всегда. */
const ROWS = [
  {
    key: 'opponent',
    labelKey: 'menu.opponent',
    choices: [
      { value: OPPONENT.PLAYER, textKey: 'menu.opponent.player', hintKey: 'menu.opponent.player.hint' },
      { value: OPPONENT.BOT, textKey: 'menu.opponent.bot', hintKey: 'menu.opponent.bot.hint' },
    ],
  },
  {
    key: 'botLevel',
    labelKey: 'menu.botLevel',
    showIf: (settings) => settings.opponent === OPPONENT.BOT, // только при игре против бота
    compact: true, // три узкие таблички в один ряд
    choices: [
      { value: BOT_LEVEL.EASY, textKey: 'bot.easy', hintKey: 'menu.botLevel.easy.hint' },
      { value: BOT_LEVEL.MEDIUM, textKey: 'bot.medium', hintKey: 'menu.botLevel.medium.hint' },
      { value: BOT_LEVEL.HARD, textKey: 'bot.hard', hintKey: 'menu.botLevel.hard.hint' },
    ],
  },
  {
    key: 'mode',
    labelKey: 'menu.mode',
    choices: [
      { value: WIN_MODE.SCORE, textKey: 'mode.score', hintKey: 'menu.mode.score.hint' },
      { value: WIN_MODE.HP, textKey: 'mode.hp', hintKey: 'menu.mode.hp.hint' },
    ],
  },
  {
    key: 'weaponMode',
    labelKey: 'menu.weapons',
    choices: [
      { value: WEAPON_MODE.DRAFT, textKey: 'weaponMode.draft', hintKey: 'menu.weapons.draft.hint' },
      { value: WEAPON_MODE.RANDOM, textKey: 'weaponMode.random', hintKey: 'menu.weapons.random.hint' },
    ],
  },
  {
    key: 'mapId',
    labelKey: 'menu.map',
    maps: true, // варианты с картинкой-превью
    choices: [
      ...MAPS.map((map) => ({ value: map.id, textKey: map.nameKey, hintKey: `${map.nameKey}.desc`, map })),
      { value: RANDOM_MAP, textKey: 'map.random', hintKey: 'map.random.desc' },
    ],
  },
];

export class MainMenu {
  /**
   * @param {HTMLElement} root элемент меню
   * @param {{settings: object, onStart: () => void, onContinue: () => void, onArcade: () => void, onHelp: () => void,
   *          onSettings: () => void, onAchievements: () => void,
   *          onEditor: () => void, canContinue: () => boolean, onChange: () => void}} handlers
   */
  constructor(root, { settings, onStart, onContinue, onArcade, onHelp, onSettings, onAchievements, onEditor, canContinue, onChange }) {
    this.root = root;
    this.settings = settings;
    this.canContinue = canContinue;
    this.onChange = onChange;
    this.visible = false;
    this.lastKey = 'opponent'; // новая раскладка: пояснение — к последней изменённой настройке

    root.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      button.blur();
      if (button.dataset.setting) {
        settings[button.dataset.setting] = button.dataset.value;
        if (button.dataset.setting !== 'mapId') this.lastKey = button.dataset.setting;
        this.onChange();
        this.render();
      } else if (button.dataset.mapStep) {
        // Стрелки у большой картинки карты: соседняя карта по кругу.
        const choices = ROWS.find((row) => row.maps).choices;
        const index = choices.findIndex((c) => c.value === settings.mapId);
        const next = (index + Number(button.dataset.mapStep) + choices.length) % choices.length;
        settings.mapId = choices[next].value;
        this.onChange();
        this.render();
      } else if (button.dataset.menu === 'start') {
        onStart();
      } else if (button.dataset.menu === 'continue') {
        onContinue();
      } else if (button.dataset.menu === 'arcade') {
        onArcade();
      } else if (button.dataset.menu === 'help') {
        onHelp();
      } else if (button.dataset.menu === 'settings') {
        onSettings();
      } else if (button.dataset.menu === 'achievements') {
        onAchievements();
      } else if (button.dataset.menu === 'editor') {
        onEditor();
      }
    });

    onLanguageChange(() => this.render());
  }

  show() {
    this.visible = true;
    this.root.hidden = false;
    this.render();
  }

  hide() {
    this.visible = false;
    this.root.hidden = true;
  }

  render() {
    if (!this.visible) return;
    if (isNewLook) {
      this.renderStage();
      return;
    }
    const rowHtml = (row) => {
      const selected = row.choices.find((c) => c.value === this.settings[row.key]) ?? row.choices[0];
      const buttons = row.choices
        .map(
          (choice) => `
            <button class="menu-choice ${row.maps ? 'menu-map' : ''} ${choice === selected ? 'is-selected' : ''}"
              data-setting="${row.key}" data-value="${choice.value}" ${choice.disabled ? 'disabled' : ''}>
              ${row.maps ? previewHtml(choice) : ''}
              <span>${t(choice.textKey)}</span>${choice.disabled ? `<span class="menu-soon">${t('menu.soon')}</span>` : ''}
            </button>`,
        )
        .join('');
      return `
        <div class="menu-row">
          <span class="menu-label">${t(row.labelKey)}</span>
          <div class="menu-choices ${row.maps ? 'menu-maps' : ''} ${row.compact ? 'menu-compact' : ''}">${buttons}</div>
          <p class="menu-hint">${t(selected.hintKey)}</p>
        </div>`;
    };
    // Слева — настройки партии, справа — выбор карты.
    const visible = ROWS.filter((row) => !row.showIf || row.showIf(this.settings));
    const settingsHtml = visible.filter((row) => !row.maps).map(rowHtml).join('');
    const mapsHtml = visible.filter((row) => row.maps).map(rowHtml).join('');

    this.root.innerHTML = `
      <div class="menu-inner">
        <h1 class="menu-logo">Boom Valley</h1>
        <div class="menu-columns">
          <div class="wood menu-box">${settingsHtml}</div>
          <div class="wood menu-box menu-box-maps">${mapsHtml}</div>
        </div>
        <div class="menu-actions">
          ${this.canContinue() ? `<button class="wood-btn" data-menu="continue">${t('menu.continue')}</button>` : ''}
          <button class="wood-btn" data-menu="start">${t('menu.start')}</button>
          <button class="wood-btn" data-menu="arcade">${t('menu.arcade')}</button>
          <button class="wood-btn" data-menu="help">${t('menu.help')}</button>
          <button class="wood-btn" data-menu="settings">${t('menu.settings')}</button>
          <button class="wood-btn" data-menu="editor">${t('menu.editor')}</button>
          <button class="wood-btn" data-menu="achievements">${t('menu.achievements')}</button>
        </div>
      </div>
    `;
  }
}

/**
 * Новая раскладка (варианты «Ясный день» и «Закат»): слева — большая картинка выбранной карты
 * с лентой остальных, справа — настройка боя и крупная кнопка «В бой!». Ниже — Аркада, Как играть, Настройки.
 */
MainMenu.prototype.renderStage = function renderStage() {
  const { settings } = this;
  const visible = ROWS.filter((row) => !row.showIf || row.showIf(settings));
  const mapRow = ROWS.find((row) => row.maps);
  const map = mapRow.choices.find((c) => c.value === settings.mapId) ?? mapRow.choices[0];

  const thumbs = mapRow.choices
    .map(
      (choice) => `
        <button class="stage-thumb ${choice === map ? 'is-selected' : ''}" data-setting="mapId" data-value="${choice.value}"
          title="${t(choice.textKey)}" aria-label="${t(choice.textKey)}">${previewHtml(choice)}</button>`,
    )
    .join('');

  const setupRows = visible.filter((row) => !row.maps);
  const rows = setupRows
    .map((row) => {
      const selected = row.choices.find((c) => c.value === settings[row.key]) ?? row.choices[0];
      const buttons = row.choices
        .map(
          (choice) => `
            <button class="stage-seg ${choice === selected ? 'is-selected' : ''}" data-setting="${row.key}"
              data-value="${choice.value}">${t(choice.textKey)}</button>`,
        )
        .join('');
      return `
        <div class="stage-row">
          <span class="stage-label">${t(row.labelKey)}</span>
          <div class="stage-segs">${buttons}</div>
        </div>`;
    })
    .join('');
  const hintRow = setupRows.find((row) => row.key === this.lastKey) ?? setupRows[0];
  const hintChoice = hintRow.choices.find((c) => c.value === settings[hintRow.key]) ?? hintRow.choices[0];

  this.root.innerHTML = `
    <div class="stage">
      <h1 class="stage-logo">Boom Valley</h1>
      <div class="stage-grid">
        <section class="stage-card stage-map">
          <div class="stage-preview">
            <button class="stage-arrow" data-map-step="-1" aria-label="${t('menu.prevMap')}">&lsaquo;</button>
            <div class="stage-picture">${previewHtml(map)}</div>
            <button class="stage-arrow" data-map-step="1" aria-label="${t('menu.nextMap')}">&rsaquo;</button>
          </div>
          <h2 class="stage-map-name">${t(map.textKey)}</h2>
          <p class="stage-map-desc">${t(map.hintKey)}</p>
          <div class="stage-thumbs">${thumbs}</div>
        </section>
        <section class="stage-card stage-setup">
          <h2 class="stage-title">${t('menu.setup')}</h2>
          ${rows}
          <p class="stage-hint">${t(hintChoice.hintKey)}</p>
          <button class="stage-play" data-menu="start">${t('menu.play')}</button>
        </section>
      </div>
      <nav class="stage-more">
        ${this.canContinue() ? `<button class="stage-link" data-menu="continue">${t('menu.continue')}</button>` : ''}
        <button class="stage-link" data-menu="arcade">${t('menu.arcade')}</button>
        <button class="stage-link" data-menu="help">${t('menu.help')}</button>
        <button class="stage-link" data-menu="settings">${t('menu.settings')}</button>
        <button class="stage-link" data-menu="editor">${t('menu.editor')}</button>
        <button class="stage-link" data-menu="achievements">${t('menu.achievements')}</button>
      </nav>
    </div>
  `;
};

/** Картинка карты; у «Случайной» — знак вопроса. */
function previewHtml(choice) {
  if (!choice.map) return '<span class="menu-map-thumb menu-map-random">?</span>';
  return `<img class="menu-map-thumb" src="${getMapPreviewUrl(choice.map)}" alt="" draggable="false" />`;
}

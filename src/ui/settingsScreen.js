// «Настройки»: язык, тряска экрана, след прошлого выстрела, ящики с припасами, темп бота. Сохраняются сразу при выборе.

import { getLanguage, onLanguageChange, setLanguage, t } from '../i18n/i18n.js';
import { BOT_PACE, CRATES, SHAKE, TRAIL } from '../settings.js';

/** Строки настроек: key — поле в settings (кроме языка — он хранится в i18n). */
const ROWS = [
  {
    key: 'language',
    labelKey: 'settings.language',
    choices: [
      { value: 'ru', text: 'Русский', hintKey: 'settings.language.hint' },
      { value: 'en', text: 'English', hintKey: 'settings.language.hint' },
    ],
  },
  {
    key: 'shake',
    labelKey: 'settings.shake',
    choices: [
      { value: SHAKE.ON, textKey: 'settings.on', hintKey: 'settings.shake.on.hint' },
      { value: SHAKE.OFF, textKey: 'settings.off', hintKey: 'settings.shake.off.hint' },
    ],
  },
  {
    key: 'trail',
    labelKey: 'settings.trail',
    choices: [
      { value: TRAIL.ON, textKey: 'settings.on', hintKey: 'settings.trail.on.hint' },
      { value: TRAIL.OFF, textKey: 'settings.off', hintKey: 'settings.trail.off.hint' },
    ],
  },
  {
    key: 'crates',
    labelKey: 'settings.crates',
    choices: [
      { value: CRATES.ON, textKey: 'settings.on', hintKey: 'settings.crates.on.hint' },
      { value: CRATES.OFF, textKey: 'settings.off', hintKey: 'settings.crates.off.hint' },
    ],
  },
  {
    key: 'botPace',
    labelKey: 'settings.botPace',
    choices: [
      { value: BOT_PACE.NORMAL, textKey: 'settings.botPace.normal', hintKey: 'settings.botPace.normal.hint' },
      { value: BOT_PACE.FAST, textKey: 'settings.botPace.fast', hintKey: 'settings.botPace.fast.hint' },
    ],
  },
];

export class SettingsScreen {
  /**
   * @param {HTMLElement} root элемент экрана
   * @param {{settings: object, onChange: () => void, onBack: () => void}} handlers
   */
  constructor(root, { settings, onChange, onBack }) {
    this.root = root;
    this.settings = settings;
    this.visible = false;

    root.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      button.blur();
      if (button.dataset.setting === 'language') {
        setLanguage(button.dataset.value); // экран перерисуется по onLanguageChange
      } else if (button.dataset.setting) {
        settings[button.dataset.setting] = button.dataset.value;
        onChange();
        this.render();
      } else if (button.dataset.settingsAction === 'back') {
        onBack();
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

  valueOf(key) {
    return key === 'language' ? getLanguage() : this.settings[key];
  }

  render() {
    if (!this.visible) return;
    const rows = ROWS.map((row) => {
      const selected = row.choices.find((c) => c.value === this.valueOf(row.key)) ?? row.choices[0];
      const buttons = row.choices
        .map(
          (choice) => `
            <button class="menu-choice ${choice === selected ? 'is-selected' : ''}"
              data-setting="${row.key}" data-value="${choice.value}">${choice.text ?? t(choice.textKey)}</button>`,
        )
        .join('');
      return `
        <div class="menu-row">
          <span class="menu-label">${t(row.labelKey)}</span>
          <div class="menu-choices">${buttons}</div>
          <p class="menu-hint">${t(selected.hintKey)}</p>
        </div>`;
    }).join('');

    this.root.innerHTML = `
      <div class="menu-inner">
        <h1 class="menu-logo screen-title">${t('settings.title')}</h1>
        <div class="wood menu-box settings-box">${rows}</div>
        <div class="menu-actions">
          <button class="wood-btn" data-settings-action="back">${t('screen.back')}</button>
        </div>
      </div>
    `;
  }
}

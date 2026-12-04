// «Как играть»: три вкладки — основы и управление, всё оружие, карты с их опасностями.
// Тексты — в i18n (ключи help.*), оружие и карты берутся из своих списков, поэтому
// новое оружие или карта появятся здесь сами.

import { onLanguageChange, t } from '../i18n/i18n.js';
import { MAPS } from '../maps/index.js';
import { CATEGORY_ORDER } from '../weapons/defineWeapon.js';
import { WEAPON_LIST } from '../weapons/index.js';
import { getMapPreviewUrl } from './art/mapPreview.js';
import { weaponIconHtml } from './art/weaponIcons.js';

const TABS = ['basics', 'weapons', 'maps'];

/** Управление: клавиша → действие (ключи i18n). */
const KEYS = [
  ['help.key.mouse', 'help.key.mouse.action'],
  ['help.key.fire', 'help.key.fire.action'],
  ['help.key.drive', 'help.key.drive.action'],
  ['help.key.switch', 'help.key.switch.action'],
  ['help.key.click', 'help.key.click.action'],
  ['help.key.esc', 'help.key.esc.action'],
];

export class HelpScreen {
  /**
   * @param {HTMLElement} root элемент экрана
   * @param {{onBack: () => void}} handlers
   */
  constructor(root, { onBack }) {
    this.root = root;
    this.tab = TABS[0];
    this.visible = false;

    root.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      button.blur();
      if (button.dataset.tab) {
        this.tab = button.dataset.tab;
        this.render();
      } else if (button.dataset.help === 'back') {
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

  render() {
    if (!this.visible) return;
    const tabs = TABS.map(
      (tab) =>
        `<button class="menu-choice ${tab === this.tab ? 'is-selected' : ''}" data-tab="${tab}">${t(`help.tab.${tab}`)}</button>`,
    ).join('');
    const content = { basics: basicsHtml, weapons: weaponsHtml, maps: mapsHtml }[this.tab]();

    this.root.innerHTML = `
      <div class="menu-inner">
        <h1 class="menu-logo screen-title">${t('help.title')}</h1>
        <div class="menu-choices screen-tabs">${tabs}</div>
        <div class="wood menu-box screen-box help-box">${content}</div>
        <div class="menu-actions">
          <button class="wood-btn" data-help="back">${t('screen.back')}</button>
        </div>
      </div>
    `;
  }
}

/** Основы: цель, ход, ветер и земля, оружие, управление. */
function basicsHtml() {
  const section = (key, body) => `<section class="help-section"><h3>${t(key)}</h3>${body}</section>`;
  const steps = [1, 2, 3, 4].map((n) => `<li>${t(`help.turn.${n}`)}</li>`).join('');
  const keys = KEYS.map(([key, action]) => `<tr><td><span class="help-key">${t(key)}</span></td><td>${t(action)}</td></tr>`).join('');
  return `
    <div class="help-columns">
      <div>
        ${section('help.goal', `<p>${t('help.goal.text')}</p>`)}
        ${section('help.turn', `<ol>${steps}</ol>`)}
      </div>
      <div>
        ${section('help.arsenal', `<p>${t('help.arsenal.text')}</p>`)}
        ${section('help.world', `<p>${t('help.world.text')}</p>`)}
        ${section('help.keys', `<table class="help-keys">${keys}</table>`)}
      </div>
    </div>`;
}

/** Всё оружие по категориям: иконка, название, что делает. */
function weaponsHtml() {
  return CATEGORY_ORDER.map((category) => {
    const items = WEAPON_LIST.filter((w) => w.category === category)
      .map(
        (weapon) => `
          <div class="help-weapon cat-${weapon.category}">
            ${weaponIconHtml(weapon)}
            <div><b>${t(weapon.nameKey)}</b><span>${t(weapon.descKey)}</span></div>
          </div>`,
      )
      .join('');
    return `<section class="help-section"><h3>${t(`category.${category}`)}</h3><div class="help-weapons">${items}</div></section>`;
  }).join('');
}

/** Карты: превью, описание и опасность. */
function mapsHtml() {
  return `<div class="help-maps">${MAPS.map(
    (map) => `
      <div class="help-map">
        <img class="menu-map-thumb" src="${getMapPreviewUrl(map)}" alt="" draggable="false" />
        <div>
          <b>${t(map.nameKey)}</b>
          <span>${t(`${map.nameKey}.desc`)}</span>
          <span class="help-hazard">${t(`${map.nameKey}.hazard`)}</span>
        </div>
      </div>`,
  ).join('')}</div>`;
}

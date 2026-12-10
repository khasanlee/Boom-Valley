// Табличка «что выпало из ящика»: кто забрал и что внутри. Внизу поля, держится пару секунд.

import { t } from '../i18n/i18n.js';
import { WEAPONS } from '../weapons/index.js';
import { weaponIconHtml } from './art/weaponIcons.js';

const SHOW_TIME = 2200; // мс

// Канистра топлива — иконка 8×8 в тех же обозначениях, что у оружия (см. art/weaponIcons.js).
const FUEL_ICON = {
  id: 'pickup-fuel',
  icon: ['..kkk...', '.krrk...', 'krrrrrrk', 'krwwrrrk', 'krwrrrrk', 'krrrrrrk', 'krrrrrrk', '.kkkkkk.'],
};

export class PickupToast {
  /**
   * @param {HTMLElement} el табличка
   * @param {{getGame: () => import('../game/game.js').Game}} handlers
   */
  constructor(el, { getGame }) {
    this.el = el;
    this.getGame = getGame;
    this.timer = null;
  }

  update() {
    const game = this.getGame();
    const pickup = game.pickups.shift();
    if (!pickup) return;
    this.show(pickup);
  }

  show({ tank, kind, weapon }) {
    const icon = { weapon, fuel: FUEL_ICON, shield: WEAPONS.shield, repair: WEAPONS.repair }[kind];
    const what = kind === 'weapon' ? t(weapon.nameKey) : t(`pickup.${kind}`);
    this.el.style.setProperty('--card-color', tank.color);
    this.el.innerHTML = `${weaponIconHtml(icon)}<span></span>`;
    this.el.lastChild.textContent = t('pickup.got', { name: t(tank.nameKey), what });
    this.el.hidden = false;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.el.hidden = true;
    }, SHOW_TIME);
  }
}

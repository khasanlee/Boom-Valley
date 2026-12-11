// Панель оружия справа: что осталось у игрока (сгруппировано, ×N), какое выбрано и что оно делает.
// Выбрать оружие можно кликом по строке, клавишами Q / E или колесом мыши над полем.

import { hasText, onLanguageChange, t } from '../i18n/i18n.js';
import { groupWeapons } from '../game/arsenal.js';
import { sortWeapons } from '../weapons/index.js';
import { weaponIconHtml } from './art/weaponIcons.js';
import { SyncCache } from './syncCache.js';

export class ArsenalPanel {
  /**
   * @param {ParentNode} root где искать элементы с атрибутом data-arsenal
   * @param {{getGame: () => import('../game/game.js').Game}} handlers
   */
  constructor(root, { getGame }) {
    this.getGame = getGame;
    this.cache = new SyncCache();
    this.lastGame = null;
    this.groups = [];

    const find = (name) => root.querySelector(`[data-arsenal="${name}"]`);
    this.el = { list: find('list'), desc: find('desc'), empty: find('empty') };

    // Клик по строке — выбрать оружие. Фокус снимаем, чтобы Пробел не «нажал» кнопку снова.
    this.el.list.addEventListener('click', (event) => {
      const button = event.target.closest('[data-index]');
      if (!button) return;
      const group = this.groups[Number(button.dataset.index)];
      if (group) this.getGame().selectWeapon(group.weapon);
      button.blur();
    });

    onLanguageChange(() => this.cache.reset());
  }

  update() {
    const game = this.getGame();
    const tank = game.currentTank;
    const { el, cache } = this;

    if (this.lastGame !== game) {
      this.lastGame = game;
      cache.reset();
    }

    // Список перестраивается, только когда меняется сам арсенал или чей ход.
    const arsenalKey = `${tank.id}:${tank.arsenal.map((w) => w.id).join(',')}`;
    cache.sync('list', arsenalKey, () => {
      this.groups = groupWeapons(sortWeapons(tank.arsenal));
      el.list.innerHTML = this.groups
        .map(
          ({ weapon, count }, index) => `
            <li>
              <button class="arsenal-item cat-${weapon.category}" data-index="${index}" data-weapon="${weapon.id}">
                ${weaponIconHtml(weapon)}
                <span class="arsenal-name">${t(weapon.nameKey)}</span>
                ${count > 1 ? `<span class="arsenal-count">×${count}</span>` : ''}
              </button>
            </li>`,
        )
        .join('');
      cache.forget('selected');
    });
    // «Оружие кончилось» — только в бою, не во время драфта.
    cache.sync('empty', this.groups.length === 0 && !game.isDrafting, (empty) => {
      el.empty.hidden = !empty;
    });

    const selected = tank.selectedWeapon;
    cache.sync('selected', selected?.id ?? '', (id) => {
      for (const button of el.list.querySelectorAll('[data-weapon]')) {
        button.classList.toggle('is-selected', button.dataset.weapon === id);
      }
      el.desc.textContent = selected ? shortDesc(selected) : '';
    });

    // Пока идёт выстрел, менять оружие нельзя — панель приглушена.
    cache.sync('locked', !game.isAiming, (locked) => {
      el.list.classList.toggle('is-locked', locked);
    });
  }
}

/**
 * Описание под списком оружия. Рамка панели — постоянной высоты (5 строк), поэтому для длинных описаний
 * есть короткий вариант (ключ weapon.*.short); полное — в «Как играть».
 */
function shortDesc(weapon) {
  const shortKey = weapon.descKey.replace(/\.desc$/, '.short');
  return t(hasText(shortKey) ? shortKey : weapon.descKey);
}

// Табличка «Достижение!» сверху экрана: картинка, название и условие. Если открылось сразу несколько —
// показываются по очереди. Видна и в бою, и поверх меню.

import { ACHIEVEMENT_BY_ID } from '../achievements/list.js';
import { onUnlock } from '../achievements/store.js';
import { t } from '../i18n/i18n.js';
import { achievementIconUrl } from './achievementsScreen.js';

const SHOW_TIME = 3400; // мс
const GAP_TIME = 250; // пауза между табличками, мс

export class AchievementToast {
  /** @param {HTMLElement} el табличка */
  constructor(el) {
    this.el = el;
    this.queue = [];
    this.busy = false;
    onUnlock((id) => {
      this.queue.push(ACHIEVEMENT_BY_ID[id]);
      if (!this.busy) this.next();
    });
  }

  next() {
    const achievement = this.queue.shift();
    if (!achievement) {
      this.busy = false;
      return;
    }
    this.busy = true;
    this.el.innerHTML = `
      <img class="ach-icon" src="${achievementIconUrl(achievement)}" alt="" draggable="false" />
      <span class="ach-toast-text">
        <span class="ach-toast-head"></span>
        <span class="ach-name"></span>
        <span class="ach-desc"></span>
      </span>`;
    this.el.querySelector('.ach-toast-head').textContent = t('achievements.toast');
    this.el.querySelector('.ach-name').textContent = t(`achievement.${achievement.id}`);
    this.el.querySelector('.ach-desc').textContent = t(`achievement.${achievement.id}.text`);
    this.el.hidden = false;
    setTimeout(() => {
      this.el.hidden = true;
      setTimeout(() => this.next(), GAP_TIME);
    }, SHOW_TIME);
  }
}

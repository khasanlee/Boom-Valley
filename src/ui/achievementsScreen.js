// «Достижения»: все достижения по группам. Открытые — яркие, закрытые — серые, но с условием:
// видно, к чему стремиться. У долгих («Оружейник», «Турист») — сколько уже набрано.

import { ACHIEVEMENTS, GROUPS } from '../achievements/list.js';
import { isUnlocked, progressOf, unlockedCount } from '../achievements/store.js';
import { onLanguageChange, t } from '../i18n/i18n.js';
import { MAPS } from '../maps/index.js';
import { WEAPON_LIST } from '../weapons/index.js';
import { pixelIconUrl } from './art/weaponIcons.js';

const GOAL_TOTAL = { weapons: () => WEAPON_LIST.length, maps: () => MAPS.length };

export class AchievementsScreen {
  /**
   * @param {HTMLElement} root элемент экрана
   * @param {{onBack: () => void}} handlers
   */
  constructor(root, { onBack }) {
    this.root = root;
    this.visible = false;
    root.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      button.blur();
      if (button.dataset.achievements === 'back') onBack();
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
    const groups = GROUPS.map((group) => {
      const cards = ACHIEVEMENTS.filter((a) => a.group === group).map(cardHtml).join('');
      return `
        <section class="ach-group">
          <h2 class="ach-group-title">${t(`achievements.group.${group}`)}</h2>
          <div class="ach-cards">${cards}</div>
        </section>`;
    }).join('');

    this.root.innerHTML = `
      <div class="menu-inner">
        <h1 class="menu-logo screen-title">${t('achievements.title')}</h1>
        <div class="wood menu-box ach-box">
          <p class="ach-count">${t('achievements.count', { n: unlockedCount(), max: ACHIEVEMENTS.length })}</p>
          <div class="ach-scroll">${groups}</div>
        </div>
        <div class="menu-actions">
          <button class="wood-btn" data-achievements="back">${t('screen.back')}</button>
        </div>
      </div>
    `;
  }
}

function cardHtml(achievement) {
  const open = isUnlocked(achievement.id);
  let progress = '';
  if (achievement.goal && !open) {
    const max = GOAL_TOTAL[achievement.goal]();
    progress = `<span class="ach-progress">${t('achievements.progress', { n: Math.min(max, progressOf(achievement.goal)), max })}</span>`;
  }
  return `
    <div class="ach-card ${open ? 'is-open' : ''}">
      <img class="ach-icon" src="${achievementIconUrl(achievement)}" alt="" draggable="false" />
      <div class="ach-text">
        <span class="ach-name">${t(`achievement.${achievement.id}`)}</span>
        <span class="ach-desc">${t(`achievement.${achievement.id}.text`)} ${progress}</span>
      </div>
    </div>`;
}

export function achievementIconUrl(achievement) {
  return pixelIconUrl(`achievement:${achievement.id}`, achievement.icon);
}

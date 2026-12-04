// «Ремонт» — умение: танк чинится на 25 HP (не больше стартового запаса). Тратит ход.
// Есть только в «Выживании»: в режиме «На очки» здоровья нет.
import { RULES } from '../config.js';
import { WIN_MODE } from '../game/rules.js';
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const HEAL = 25;
const HEAL_COLOR = '#9be39b';

export const repair = defineWeapon({
  id: 'repair',
  category: CATEGORY.SKILL,
  explosionRadius: 0,
  damage: 0,
  instant: true,
  modes: [WIN_MODE.HP],
  fire(game, tank) {
    const healed = Math.min(HEAL, RULES.startHp - tank.hp);
    tank.hp += healed;
    game.spawnEffect(tank.x, tank.center.y, 26, 'repair');
    game.showText(tank, `+${healed}`, HEAL_COLOR);
  },
  icon: [
    '...kk...',
    '..krrk..',
    '.kkrrkk.',
    'krrrrrrk',
    'krrrrrrk',
    '.kkrrkk.',
    '..krrk..',
    '...kk...',
  ],
});

// «Дымовая завеса» — урона нет, на месте падения встаёт облако дыма до конца следующего хода.
// Кто в облаке, тот «слеп»: нет пунктира прицела, следа прошлого выстрела и метки прошлой силы.
// Выехать из дыма можно — тогда всё снова видно. Бот в дыму целится хуже.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const CLOUD_RADIUS = 85; // радиус облака, px
const LIFT = 22; // облако встаёт чуть выше точки падения — так оно накрывает танк целиком

export const smoke = defineWeapon({
  id: 'smoke',
  category: CATEGORY.TRICKY,
  explosionRadius: 0,
  damage: 0,
  look: 'smoke',
  impact(game, projectile, hit) {
    const y = (hit.tank ? hit.tank.center.y : hit.y) - LIFT;
    game.addSmoke(hit.x, y, CLOUD_RADIUS);
    game.spawnEffect(hit.x, hit.y, 24, 'dust');
    return false;
  },
  icon: [
    '..kkk...',
    '.kgggk..',
    'kgwgggkk',
    'kggggkgk',
    '.kkggggk',
    '..kgggk.',
    '...kkk..',
    '........',
  ],
});

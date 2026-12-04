// «Фейерверк» — при попадании выпускает вверх 5 искр, они разлетаются веером и взрываются.
import { CATEGORY, defineWeapon } from './defineWeapon.js';

const SPARKS = 5;
const SPARK = { radius: 20, damage: 12, look: 'spark' };

export const fireworks = defineWeapon({
  id: 'fireworks',
  category: CATEGORY.TRICKY,
  explosionRadius: 18,
  damage: 10,
  look: 'spark',
  impact(game, projectile, hit) {
    game.explodeProjectile(projectile, hit.tank);
    if (projectile.data.spark) return false;

    for (let i = 0; i < SPARKS; i++) {
      const angle = (-90 + (i - (SPARKS - 1) / 2) * 16) * (Math.PI / 180); // веер вверх
      const speed = game.rng.range(250, 330);
      game.spawnProjectile({
        x: hit.x,
        y: hit.y - 6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        owner: projectile.owner,
        weapon: this,
        ...SPARK,
        data: { spark: true, hue: i },
      });
    }
    return false;
  },
  icon: [
    'p..y..c.',
    '.p.y.c..',
    '..pyc...',
    'yyywyyy.',
    '..ryo...',
    '.r.y.o..',
    'r..k..o.',
    '...k....',
  ],
});

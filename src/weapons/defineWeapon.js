// Общие поля оружия и поведение «по умолчанию».
//
// Оружие — это объект с параметрами и (по желанию) «крючками», которые вызывает игра:
//   fire(game, tank, options)   — свой способ выстрела (несколько снарядов, самолёт, телепорт…);
//                                 если нет — вылетает один снаряд из ствола;
//   update(game, projectile, dt) — своё движение снаряда; вернуть true, если снаряд
//                                 сдвинут вручную и обычный полёт не нужен;
//   impact(game, projectile, hit) — что делать при попадании; вернуть true, чтобы снаряд
//                                 продолжил жить (отскок, качение, рытьё). По умолчанию — взрыв.

export const CATEGORY = {
  BASIC: 'basic', // обычные снаряды
  TRICKY: 'tricky', // хитрые
  TERRAIN: 'terrain', // работа с землёй
  POWER: 'power', // мощные — не больше одного у игрока
  SKILL: 'skill', // умения — не стреляют
  HAZARD: 'hazard', // не оружие игрока: снаряды опасностей карты (сосулька, яйцо, лава вулкана)
};

/** Порядок категорий в списках. */
export const CATEGORY_ORDER = [CATEGORY.BASIC, CATEGORY.TRICKY, CATEGORY.TERRAIN, CATEGORY.POWER, CATEGORY.SKILL];

/** Взрыв снаряда в точке попадания — поведение по умолчанию. */
export function defaultImpact(game, projectile, hit) {
  game.explodeProjectile(projectile, hit.tank);
  return false;
}

export function defineWeapon(def) {
  return {
    nameKey: `weapon.${def.id}`, // название в i18n
    descKey: `weapon.${def.id}.desc`, // описание в i18n
    explosionRadius: 30, // радиус воронки, px
    damage: 30, // урон при прямом попадании
    look: 'ball', // как выглядит снаряд (см. render/effectsRenderer.js)
    gravityScale: 1, // доля гравитации (0 — летит по прямой)
    windScale: 1, // доля ветра (0 — ветер не действует)
    instant: false, // true — срабатывает сразу по нажатию, без набора силы
    targeting: 'aim', // 'aim' — ствол и сила; 'point' — клик по точке на карте
    modes: null, // в каких режимах победы есть это оружие (null — во всех)
    impact: defaultImpact,
    ...def,
  };
}

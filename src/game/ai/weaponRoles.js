// Что бот знает про каждое оружие: сколько урона оно обычно приносит и куда им целиться.
// Новое оружие без строки здесь бот тоже сможет использовать — как обычный снаряд.
//
// value — примерный урон при хорошем выстреле (для выбора оружия и драфта);
// aim   — куда целиться:
//   'enemy'  — снаряд должен упасть на соперника;
//   'point'  — самолёт: выбрать точку на карте с поправкой на ветер;
//   'none'   — целиться не нужно (Телепорт);
//   'jump'   — прыжок танка;
// blocked — оружие хорошо работает, даже когда соперник закрыт горой.

const ROLES = {
  shell: { value: 30, aim: 'enemy' },
  heavyShell: { value: 40, aim: 'enemy' },
  fan3: { value: 32, aim: 'enemy' },
  fan5: { value: 34, aim: 'enemy' },
  bouncer: { value: 30, aim: 'enemy' },
  roller: { value: 30, aim: 'enemy' },
  mole: { value: 34, aim: 'enemy', blocked: true },
  homing: { value: 26, aim: 'enemy', blocked: true },
  cluster: { value: 32, aim: 'enemy' },
  machineGun: { value: 24, aim: 'enemy' },
  rocket: { value: 30, aim: 'enemy' },
  fireworks: { value: 30, aim: 'enemy' },
  shockwave: { value: 16, aim: 'enemy' },
  digger: { value: 4, aim: 'enemy' },
  mound: { value: 6, aim: 'enemy' },
  lava: { value: 20, aim: 'enemy' },
  wall: { value: 5, aim: 'enemy' },
  sinkhole: { value: 22, aim: 'enemy' },
  megaBomb: { value: 58, aim: 'enemy' },
  meteors: { value: 44, aim: 'enemy', blocked: true },
  airstrike: { value: 42, aim: 'point', blocked: true },
  carpetBomb: { value: 36, aim: 'point', blocked: true },
  teleport: { value: 8, aim: 'none' },
  jump: { value: 6, aim: 'jump' },
};

const DEFAULT_ROLE = { value: 20, aim: 'enemy' };

export function roleOf(weapon) {
  return ROLES[weapon.id] ?? DEFAULT_ROLE;
}

/** Оружие, которое наносит урон (а не умение и не работа с землёй без урона). */
export function isAttack(weapon) {
  return roleOf(weapon).value >= 16;
}

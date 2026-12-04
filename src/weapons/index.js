// Список всего оружия. Новое оружие = новый файл в этой папке + строка здесь + название в i18n.
// Видов ровно 2 × RULES.weaponsPerPlayer: в каждой партии каждое оружие встречается один раз.
import { airstrike } from './airstrike.js';
import { bouncer } from './bouncer.js';
import { carpetBomb } from './carpetBomb.js';
import { cluster } from './cluster.js';
import { CATEGORY_ORDER } from './defineWeapon.js';
import { digger } from './digger.js';
import { fan3 } from './fan3.js';
import { fan5 } from './fan5.js';
import { fireworks } from './fireworks.js';
import { heavyShell } from './heavyShell.js';
import { homing } from './homing.js';
import { jump } from './jump.js';
import { lava } from './lava.js';
import { machineGun } from './machineGun.js';
import { megaBomb } from './megaBomb.js';
import { meteors } from './meteors.js';
import { mole } from './mole.js';
import { mound } from './mound.js';
import { rocket } from './rocket.js';
import { roller } from './roller.js';
import { shell } from './shell.js';
import { shockwave } from './shockwave.js';
import { sinkhole } from './sinkhole.js';
import { teleport } from './teleport.js';
import { wall } from './wall.js';

export const WEAPON_LIST = [
  // базовые
  shell,
  heavyShell,
  // хитрые
  fan3,
  fan5,
  bouncer,
  roller,
  mole,
  homing,
  cluster,
  machineGun,
  rocket,
  fireworks,
  shockwave,
  // земля
  digger,
  mound,
  lava,
  wall,
  sinkhole,
  // мощные
  megaBomb,
  meteors,
  airstrike,
  carpetBomb,
  // умения
  teleport,
  jump,
];

export const WEAPONS = Object.fromEntries(WEAPON_LIST.map((weapon) => [weapon.id, weapon]));

/** Отсортировать оружие: по категориям, внутри — в порядке WEAPON_LIST. */
export function sortWeapons(list) {
  const rank = (weapon) => CATEGORY_ORDER.indexOf(weapon.category) * 100 + WEAPON_LIST.indexOf(weapon);
  return [...list].sort((a, b) => rank(a) - rank(b));
}

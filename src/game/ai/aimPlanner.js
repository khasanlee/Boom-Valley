// Прицеливание бота: перебирает углы и силу, «стреляет в уме» и берёт вариант,
// при котором снаряд падает ближе всего к цели.

import { CHARGE, TANK } from '../../config.js';
import { simulateDrop, simulateShot } from './simulateShot.js';

const MIN_ELEVATION = -15; // можно стрелять чуть вниз — например, с горы
const MAX_ELEVATION = 88;
const TOP_CANDIDATES = 3; // сколько лучших вариантов уточнять

// Штрафы: такие выстрелы бот выбирает только если других нет.
const PENALTY = {
  self: 10000, // попадёт в себя
  nearSelf: 2000, // взрыв заденет свой танк
  obstacle: 3000, // упрётся в сосульку
  out: 5000, // улетит за край
};

/**
 * Лучший выстрел по цели.
 * @param {{x:number, y:number, tank?:object}} target точка, куда должен упасть снаряд
 * @param {{angleStep:number, powerStep:number, refine:boolean}} level
 * @returns {{angle:number, power:number, miss:number}} miss — промах в px (0 — прямое попадание)
 */
export function planShot(game, tank, weapon, target, level) {
  const pivot = tank.pivot;
  const dir = Math.sign(target.x - pivot.x) || 1;
  const toAngle = (elevation) => (dir > 0 ? elevation : 180 - elevation);
  // Без гравитации (ракета) сила не меняет путь — перебираем только угол.
  const straight = weapon.gravityScale === 0;
  const powers = straight ? [TANK.maxPower] : range(CHARGE.minPower + 5, TANK.maxPower, level.powerStep);

  const tried = [];
  for (const elevation of range(MIN_ELEVATION, MAX_ELEVATION, level.angleStep)) {
    for (const power of powers) {
      const angle = toAngle(elevation);
      tried.push({ angle, power, miss: missOf(game, tank, weapon, target, angle, power) });
    }
  }
  tried.sort((a, b) => a.miss - b.miss);
  let best = tried[0];
  if (!level.refine) return best;

  // Уточняем лучшие варианты мелким шагом вокруг них.
  for (const rough of tried.slice(0, TOP_CANDIDATES)) {
    const angleSpan = level.angleStep;
    const powerSpan = straight ? 0 : level.powerStep;
    for (let da = -angleSpan; da <= angleSpan; da += 0.5) {
      for (let dp = -powerSpan; dp <= powerSpan; dp += 0.5) {
        const angle = rough.angle + da;
        const power = Math.min(TANK.maxPower, Math.max(CHARGE.minPower, rough.power + dp));
        const miss = missOf(game, tank, weapon, target, angle, power);
        if (miss < best.miss) best = { angle, power, miss };
      }
    }
  }
  return best;
}

/** Точка для самолёта (Атомная бомба, Ковровая бомбардировка): с поправкой на снос ветром. */
export function planDrop(game, weapon, targetX) {
  let x = targetX;
  // Пара уточнений: бомба падает на разной высоте, поэтому снос считаем заново.
  for (let i = 0; i < 3; i++) {
    const landing = simulateDrop(game, x, weapon);
    x += targetX - landing.x;
  }
  const landing = simulateDrop(game, x, weapon);
  return { targetX: x, miss: Math.abs(landing.x - targetX) };
}

/** Насколько промажет выстрел (px) с учётом штрафов. */
function missOf(game, tank, weapon, target, angle, power) {
  const landing = simulateShot(game, tank, weapon, angle, power);
  if (landing.tank && landing.tank === target.tank) return 0;
  if (landing.tank === tank) return PENALTY.self;

  let miss = Math.hypot(landing.x - target.x, landing.y - target.y);
  if (landing.out) miss += PENALTY.out;
  if (landing.obstacle) miss += PENALTY.obstacle;
  const center = tank.center;
  const selfReach = Math.max(weapon.explosionRadius, 24) + TANK.hitRadius;
  if (Math.hypot(landing.x - center.x, landing.y - center.y) < selfReach) miss += PENALTY.nearSelf;
  return miss;
}

function range(from, to, step) {
  const values = [];
  for (let v = from; v <= to; v += step) values.push(v);
  return values;
}

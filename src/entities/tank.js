// Танк: позиция, прицел (угол и сила), здоровье и очки, езда, падение, если под ним пропала земля.
//
// Система координат: x — вправо, y — вниз (как в canvas).
// Угол ствола: 0° — вправо, 90° — вверх, 180° — влево.

import { MOVE, TANK } from '../config.js';
import { clamp, degToRad } from '../core/math.js';

const MAX_TILT = 0.45; // максимальный наклон корпуса на склоне, радианы

export class Tank {
  constructor({ id, nameKey, color, dark, light, x, angle, power, hp, moves }) {
    this.id = id;
    this.nameKey = nameKey;
    this.color = color;
    this.dark = dark;
    this.light = light;

    this.x = x;
    this.y = 0; // нижняя точка гусениц
    this.vy = 0; // скорость падения
    this.tilt = 0; // наклон корпуса по склону, радианы
    this.falling = false;
    this.jumping = false; // летит в прыжке — падением управляет прыжок, а не update()

    this.angle = angle;
    this.power = power;
    this.lastPower = null; // сила прошлого выстрела — метка на шкале, чтобы было от чего отталкиваться

    this.hp = hp; // здоровье (режим «Выживание»)
    this.score = 0; // очки (режим «На очки»)
    this.destroyed = false;
    this.arsenal = []; // оставшееся оружие (одно оружие = один ход)
    this.selectedWeapon = null;
    this.movesLeft = moves;
    this.shield = false; // щит: поглотит следующий урон
    this.frozen = false; // заморожен Ледяным снарядом: не ездит, сила набирается медленнее
    this.frozenTurn = 0; // в какой ход заморозили (оттаивает в конце своего следующего хода)
    this.lastTrail = null; // след прошлого выстрела: список путей снарядов [[{x, y}, …], …]
    this.isBot = false; // танком управляет компьютер
    this.markerX = null; // куда бот навёл самолёт — для маркера цели
    this.recoil = 0; // отдача ствола после выстрела: 1 → 0 (только картинка)
    this.hitFlash = 0; // сколько ещё мигать после попадания, сек (только картинка)
    this.fallStartY = 0; // откуда начал падать — для урона от падения

    // Статистика для экрана итогов.
    this.stats = { shots: 0, hits: 0, damage: 0, bestShot: 0 };
  }

  // ─── Оружие ───

  get shotsLeft() {
    return this.arsenal.length;
  }

  setArsenal(list) {
    this.arsenal = [...list];
    this.selectedWeapon = this.arsenal[0] ?? null;
  }

  selectWeapon(weapon) {
    if (this.arsenal.includes(weapon)) this.selectedWeapon = weapon;
  }

  /** Переключить на следующий (delta = 1) или предыдущий (-1) вид оружия. */
  cycleWeapon(delta) {
    const kinds = [...new Set(this.arsenal)];
    if (kinds.length === 0) return;
    const index = kinds.indexOf(this.selectedWeapon);
    this.selectedWeapon = kinds[(index + delta + kinds.length) % kinds.length];
  }

  /** Убрать выбранное оружие из арсенала (выстрел) и вернуть его. */
  takeSelectedWeapon() {
    const weapon = this.selectedWeapon;
    this.arsenal.splice(this.arsenal.indexOf(weapon), 1);
    if (!this.arsenal.includes(weapon)) this.selectedWeapon = this.arsenal[0] ?? null;
    return weapon;
  }

  // ─── Положение ───

  /** Центр башни — отсюда растёт ствол. Учитывает наклон корпуса. */
  get pivot() {
    return {
      x: this.x + Math.sin(this.tilt) * TANK.height,
      y: this.y - Math.cos(this.tilt) * TANK.height,
    };
  }

  /** Конец ствола — отсюда вылетает снаряд. */
  get barrelTip() {
    const { x, y } = this.pivot;
    const a = degToRad(this.angle);
    return {
      x: x + Math.cos(a) * TANK.barrelLength,
      y: y - Math.sin(a) * TANK.barrelLength,
    };
  }

  get center() {
    return { x: this.x, y: this.y - TANK.height / 2 };
  }

  containsPoint(px, py) {
    const { x, y } = this.center;
    return (px - x) ** 2 + (py - y) ** 2 <= TANK.hitRadius ** 2;
  }

  /** Угол в градусах, приводится к 0–360. */
  setAngle(value) {
    this.angle = ((value % 360) + 360) % 360;
  }

  /** Навести ствол на точку (курсор мыши) — в любую сторону, хоть вниз. */
  aimAt(x, y) {
    const pivot = this.pivot;
    const dx = x - pivot.x;
    const dy = pivot.y - y; // в canvas y растёт вниз, поэтому разворачиваем
    this.setAngle((Math.atan2(dy, dx) * 180) / Math.PI);
  }

  setPower(value) {
    this.power = clamp(value, TANK.minPower, TANK.maxPower);
  }

  /** Поставить танк на поверхность земли. */
  placeOnGround(terrain) {
    this.y = terrain.surfaceY(this.x, 0);
    this.vy = 0;
    this.falling = false;
    this.jumping = false; // летит в прыжке — падением управляет прыжок, а не update()
    this.updateTilt(terrain);
  }

  /** Стоит ли танк хоть на какой-то земле (проверяем полосу под гусеницами). */
  isSupported(terrain) {
    const half = TANK.width / 2 - 6;
    for (let dx = -half; dx <= half; dx += 2) {
      if (terrain.isSolid(this.x + dx, this.y)) return true;
    }
    return false;
  }

  /**
   * Падение, если под танком нет земли.
   * @returns {number} высота падения в пикселях в момент приземления, иначе 0
   */
  update(dt, terrain) {
    this.recoil = Math.max(0, this.recoil - dt * 5);
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.jumping) return 0;
    let landedFrom = 0;
    if (this.isSupported(terrain)) {
      this.vy = 0;
      this.falling = false;
    this.jumping = false; // летит в прыжке — падением управляет прыжок, а не update()
    } else {
      if (!this.falling) this.fallStartY = this.y;
      // Падаем по одному пикселю, чтобы не провалиться сквозь тонкий слой земли.
      this.falling = true;
      this.vy += TANK.fallGravity * dt;
      let distance = this.vy * dt;
      while (distance > 0) {
        const step = Math.min(1, distance);
        this.y += step;
        distance -= step;
        if (this.isSupported(terrain)) {
          this.vy = 0;
          this.falling = false;
    this.jumping = false; // летит в прыжке — падением управляет прыжок, а не update()
          landedFrom = this.y - this.fallStartY;
          break;
        }
      }
    }
    this.updateTilt(terrain);
    return landedFrom;
  }

  /**
   * Сдвинуть танк на 1 пиксель влево (dir = -1) или вправо (dir = 1).
   * Танк заезжает на пологие склоны и съезжает с них; крутая стена его останавливает.
   * @param {boolean} dryRun только проверить, можно ли ехать, не двигая танк
   * @returns {boolean} удалось ли сдвинуться
   */
  stepHorizontally(dir, terrain, dryRun = false) {
    const nextX = this.x + dir;
    const half = TANK.width / 2;
    if (nextX < half || nextX > terrain.width - half) return false; // край карты

    const top = this.y - MOVE.maxClimb;
    const ground = terrain.surfaceY(nextX, top);
    if (ground <= top) return false; // стена круче, чем танк может заехать

    if (dryRun) return true;
    this.x = nextX;
    // Подъём или пологий спуск — едем по земле. Если впереди обрыв — танк сам упадёт в update().
    if (ground - this.y <= MOVE.maxClimb) this.y = ground;
    return true;
  }

  /** Наклон корпуса по склону: сравниваем высоту земли слева и справа. */
  updateTilt(terrain) {
    const span = TANK.width / 2 - 6;
    const left = terrain.surfaceY(this.x - span, this.y - 24);
    const right = terrain.surfaceY(this.x + span, this.y - 24);
    this.tilt = clamp(Math.atan2(right - left, span * 2), -MAX_TILT, MAX_TILT);
  }
}

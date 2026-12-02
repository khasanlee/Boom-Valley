// Партия: местность, танки, ветер, снаряды и очерёдность ходов.
//
// Ход проходит через состояния:
//   aiming    — игрок наводит ствол мышью и набирает силу (Пробел / левая кнопка);
//   flying    — снаряд летит;
//   resolving — взрыв отыгрывается, танки падают; затем ход переходит к сопернику.

import { CHARGE, PHYSICS, PLAYERS, TANK, TIMING, WORLD } from '../config.js';
import { degToRad } from '../core/math.js';
import { Explosion } from '../entities/explosion.js';
import { Projectile } from '../entities/projectile.js';
import { Tank } from '../entities/tank.js';
import { WEAPONS } from '../weapons/index.js';
import { Terrain } from '../world/terrain.js';
import { generateHeights } from '../world/terrainGenerator.js';
import { Wind } from '../world/wind.js';
import { isOutOfWorld, traceSegment } from './collision.js';

export const GAME_STATE = {
  AIMING: 'aiming',
  FLYING: 'flying',
  RESOLVING: 'resolving',
};

export class Game {
  constructor({ map, input, pointer, rng }) {
    this.map = map;
    this.input = input; // клавиатура
    this.pointer = pointer; // мышь над полем
    this.rng = rng;

    const heights = generateHeights(WORLD.width, WORLD.height, map.terrain, map.spawn, rng);
    this.terrain = new Terrain(WORLD.width, WORLD.height, map.palette);
    this.terrain.fillFromHeights(heights);

    this.tanks = PLAYERS.map(
      (player) => new Tank({ ...player, x: Math.round(map.spawn[player.id] * WORLD.width) }),
    );
    for (const tank of this.tanks) tank.placeOnGround(this.terrain);

    this.wind = new Wind(rng);
    this.wind.randomize();

    this.weapon = WEAPONS.shell; // пока одно оружие; выбор оружия — этап 4
    this.projectiles = [];
    this.explosions = [];

    this.currentIndex = 0;
    this.turn = 1;
    this.state = GAME_STATE.AIMING;
    this.charging = false; // игрок сейчас набирает силу
    this.resolveTimer = 0;
    this.shake = 0; // сила тряски экрана, px
  }

  get currentTank() {
    return this.tanks[this.currentIndex];
  }

  get isAiming() {
    return this.state === GAME_STATE.AIMING;
  }

  // ─── Выстрел ───

  fire() {
    if (!this.isAiming) return;
    const tank = this.currentTank;
    tank.lastPower = tank.power;
    const tip = tank.barrelTip;
    const speed = (tank.power / TANK.maxPower) * PHYSICS.maxShotSpeed;
    const a = degToRad(tank.angle);

    this.projectiles.push(
      new Projectile({
        x: tip.x,
        y: tip.y,
        vx: Math.cos(a) * speed,
        vy: -Math.sin(a) * speed,
        owner: tank,
        weapon: this.weapon,
      }),
    );
    this.state = GAME_STATE.FLYING;
  }

  // ─── Обновление (вызывается 120 раз в секунду) ───

  update(dt) {
    switch (this.state) {
      case GAME_STATE.AIMING:
        this.handleAimInput(dt);
        break;
      case GAME_STATE.FLYING:
        this.clearPressed();
        this.updateProjectiles(dt);
        if (this.projectiles.length === 0) {
          this.state = GAME_STATE.RESOLVING;
          this.resolveTimer = TIMING.afterImpactDelay;
        }
        break;
      case GAME_STATE.RESOLVING:
        this.clearPressed();
        this.resolveTimer -= dt;
        if (this.resolveTimer <= 0 && this.isSettled()) this.nextTurn();
        break;
    }

    for (const tank of this.tanks) tank.update(dt, this.terrain);
    for (const explosion of this.explosions) explosion.update(dt);
    this.explosions = this.explosions.filter((e) => !e.done);
    this.shake = Math.max(0, this.shake - dt * 30);
  }

  handleAimInput(dt) {
    const { input, pointer } = this;
    const tank = this.currentTank;

    // Угол: ствол смотрит на курсор, пока курсор над полем.
    if (pointer.inside) tank.aimAt(pointer.x, pointer.y);

    // Сила: нажали — начинаем с минимума; держим — растёт; отпустили — выстрел.
    const keyPressed = input.consumePressed('Space');
    const mousePressed = pointer.consumePressed();

    if (!this.charging) {
      if (keyPressed || mousePressed) {
        this.charging = true;
        tank.setPower(CHARGE.minPower);
      }
      return;
    }

    const growth = ((CHARGE.maxPower - CHARGE.minPower) / CHARGE.timeToFull) * dt;
    tank.setPower(Math.min(CHARGE.maxPower, tank.power + growth));

    const held = input.isDown('Space') || pointer.down;
    if (!held) {
      this.charging = false;
      this.fire();
    }
  }

  /** Забыть нажатия, сделанные, пока стрелять нельзя. */
  clearPressed() {
    this.input.clearPressed();
    this.pointer.clearPressed();
  }

  updateProjectiles(dt) {
    for (const projectile of this.projectiles) {
      const from = projectile.step(dt, PHYSICS.gravity, this.wind.accel);
      const ignoreTank = projectile.age < PHYSICS.ownerSafeTime ? projectile.owner : null;
      const hit = traceSegment(from, projectile, {
        terrain: this.terrain,
        tanks: this.tanks,
        ignoreTank,
      });

      if (hit) {
        this.explode(hit.x, hit.y, projectile.weapon.explosionRadius);
        projectile.alive = false;
      } else if (isOutOfWorld(projectile, WORLD) || projectile.age > PHYSICS.maxFlightTime) {
        projectile.alive = false;
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);
  }

  explode(x, y, radius) {
    this.terrain.carveCircle(x, y, radius);
    const { dirt, dirtDark, grass } = this.map.palette;
    this.explosions.push(new Explosion({ x, y, radius, dirtColors: [dirt, dirtDark, grass] }));
    this.shake = Math.min(10, this.shake + radius * 0.2);
    // Очки и урон — этап 3.
  }

  /** Всё успокоилось: взрывы отыграли, танки стоят на земле. */
  isSettled() {
    return this.explosions.length === 0 && this.tanks.every((t) => !t.falling);
  }

  nextTurn() {
    this.currentIndex = (this.currentIndex + 1) % this.tanks.length;
    this.turn += 1;
    this.wind.randomize();
    this.clearPressed();
    this.charging = false;
    this.state = GAME_STATE.AIMING;
  }
}

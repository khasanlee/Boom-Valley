// Партия: местность, танки, ветер, снаряды, очерёдность ходов, урон и конец игры.
//
// Ход проходит через состояния:
//   aiming    — игрок наводит ствол мышью, набирает силу (Пробел / левая кнопка) или едет (A / D);
//   moving    — танк едет;
//   flying    — снаряд летит;
//   resolving — взрыв отыгрывается, танки падают; затем ход переходит к сопернику;
//   gameOver  — партия закончена, показываются итоги.

import { CHARGE, MOVE, PHYSICS, PLAYERS, RULES, TANK, TIMING, WORLD } from '../config.js';
import { degToRad } from '../core/math.js';
import { Explosion } from '../entities/explosion.js';
import { FloatingText } from '../entities/floatingText.js';
import { Projectile } from '../entities/projectile.js';
import { Tank } from '../entities/tank.js';
import { WEAPONS } from '../weapons/index.js';
import { Terrain } from '../world/terrain.js';
import { generateHeights } from '../world/terrainGenerator.js';
import { Wind } from '../world/wind.js';
import { isOutOfWorld, traceSegment } from './collision.js';
import { WIN_MODE, decideResult, explosionDamage, fallDamage } from './rules.js';

export const GAME_STATE = {
  AIMING: 'aiming',
  MOVING: 'moving',
  FLYING: 'flying',
  RESOLVING: 'resolving',
  GAME_OVER: 'gameOver',
};

const DESTROY_EXPLOSION_RADIUS = 46;

export class Game {
  constructor({ map, mode = WIN_MODE.SCORE, input, pointer, rng }) {
    this.map = map;
    this.mode = mode;
    this.input = input; // клавиатура
    this.pointer = pointer; // мышь над полем
    this.rng = rng;

    const heights = generateHeights(WORLD.width, WORLD.height, map.terrain, map.spawn, rng);
    this.terrain = new Terrain(WORLD.width, WORLD.height, map.palette);
    this.terrain.fillFromHeights(heights);

    this.tanks = PLAYERS.map(
      (player) =>
        new Tank({
          ...player,
          x: Math.round(map.spawn[player.id] * WORLD.width),
          hp: RULES.startHp,
          shots: RULES.shotsPerPlayer,
          moves: RULES.movesPerPlayer,
        }),
    );
    for (const tank of this.tanks) tank.placeOnGround(this.terrain);

    this.wind = new Wind(rng);
    this.wind.randomize();

    this.weapon = WEAPONS.shell; // пока одно оружие; выбор оружия — этап 4
    this.projectiles = [];
    this.explosions = [];
    this.floatingTexts = [];

    this.currentIndex = 0;
    this.turn = 1;
    this.state = GAME_STATE.AIMING;
    this.charging = false; // игрок сейчас набирает силу
    this.drive = null; // текущая поездка танка: { dir, remaining, progress }
    this.shot = null; // текущий выстрел: { shooter, damage } — для статистики
    this.result = null; // итог партии: { winner, draw }
    this.resolveTimer = 0;
    this.shake = 0; // сила тряски экрана, px
  }

  get currentTank() {
    return this.tanks[this.currentIndex];
  }

  get isAiming() {
    return this.state === GAME_STATE.AIMING;
  }

  get isGameOver() {
    return this.state === GAME_STATE.GAME_OVER;
  }

  opponentOf(tank) {
    return this.tanks.find((other) => other !== tank);
  }

  // ─── Действия игрока ───

  fire() {
    const tank = this.currentTank;
    if (!this.isAiming || tank.shotsLeft <= 0) return;

    tank.shotsLeft -= 1;
    tank.stats.shots += 1;
    tank.lastPower = tank.power;
    this.shot = { shooter: tank, damage: 0 };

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

  /** Начать поездку влево (-1) или вправо (1). Если ехать некуда — движение не тратится. */
  startDrive(dir) {
    const tank = this.currentTank;
    if (!this.isAiming || this.charging || tank.movesLeft <= 0) return false;
    if (!tank.stepHorizontally(dir, this.terrain, true)) return false;

    tank.movesLeft -= 1;
    this.drive = { dir, remaining: MOVE.distance, progress: 0 };
    this.state = GAME_STATE.MOVING;
    return true;
  }

  // ─── Обновление (вызывается 120 раз в секунду) ───

  update(dt) {
    switch (this.state) {
      case GAME_STATE.AIMING:
        this.handleAimInput(dt);
        break;
      case GAME_STATE.MOVING:
        this.clearPressed();
        this.updateDrive(dt);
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
        if (this.resolveTimer <= 0 && this.isSettled()) this.finishTurn();
        break;
      case GAME_STATE.GAME_OVER:
        this.clearPressed();
        break;
    }

    for (const tank of this.tanks) {
      const fallHeight = tank.update(dt, this.terrain);
      // Урон от падения — только если яму вырыл взрыв, а не сам танк съехал с обрыва.
      if (fallHeight > 0 && this.state !== GAME_STATE.MOVING) this.applyFallDamage(tank, fallHeight);
    }
    for (const explosion of this.explosions) explosion.update(dt);
    this.explosions = this.explosions.filter((e) => !e.done);
    for (const text of this.floatingTexts) text.update(dt);
    this.floatingTexts = this.floatingTexts.filter((t) => !t.done);
    this.shake = Math.max(0, this.shake - dt * 30);
  }

  handleAimInput(dt) {
    const { input, pointer } = this;
    const tank = this.currentTank;

    // Угол: ствол смотрит на курсор, пока курсор над полем.
    if (pointer.inside) tank.aimAt(pointer.x, pointer.y);

    // Движение: A / ← — влево, D / → — вправо. Нажатия считываем всегда, чтобы они не «копились».
    const left = input.consumePressed('KeyA') | input.consumePressed('ArrowLeft');
    const right = input.consumePressed('KeyD') | input.consumePressed('ArrowRight');
    if (!this.charging && (left || right) && this.startDrive(left ? -1 : 1)) return;

    // Сила: нажали — начинаем с минимума; держим — растёт; отпустили — выстрел.
    const keyPressed = input.consumePressed('Space');
    const mousePressed = pointer.consumePressed();

    if (!this.charging) {
      if ((keyPressed || mousePressed) && tank.shotsLeft > 0) {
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

  updateDrive(dt) {
    const tank = this.currentTank;
    const drive = this.drive;

    // Пока танк падает с обрыва — ждём приземления.
    if (!tank.falling && drive.remaining > 0) {
      drive.progress += MOVE.speed * dt;
      while (drive.progress >= 1 && drive.remaining > 0) {
        drive.progress -= 1;
        drive.remaining -= 1;
        if (!tank.stepHorizontally(drive.dir, this.terrain)) {
          drive.remaining = 0; // упёрлись в стену или край карты
        }
        if (!tank.isSupported(this.terrain)) break; // съехали с обрыва — сначала упасть
      }
    }

    if (drive.remaining <= 0 && !tank.falling) {
      this.drive = null;
      this.state = GAME_STATE.AIMING;
    }
  }

  /** Забыть нажатия, сделанные, пока действовать нельзя. */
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
        this.explode(hit.x, hit.y, projectile.weapon, projectile.owner, hit.tank);
        projectile.alive = false;
      } else if (isOutOfWorld(projectile, WORLD) || projectile.age > PHYSICS.maxFlightTime) {
        projectile.alive = false;
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);
  }

  // ─── Взрывы и урон ───

  /**
   * @param {object} weapon оружие, которым выстрелили
   * @param {Tank} attacker кто стрелял
   * @param {Tank|null} directTank в какой танк попали напрямую (если попали)
   */
  explode(x, y, weapon, attacker, directTank) {
    const radius = weapon.explosionRadius;
    this.terrain.carveCircle(x, y, radius);
    this.spawnExplosion(x, y, radius);

    for (const tank of this.tanks) {
      const damage = explosionDamage({ tank, x, y, radius, weapon, direct: tank === directTank });
      if (damage > 0) this.applyDamage(tank, damage, attacker);
    }
  }

  spawnExplosion(x, y, radius) {
    const { dirt, dirtDark, grass } = this.map.palette;
    this.explosions.push(new Explosion({ x, y, radius, dirtColors: [dirt, dirtDark, grass] }));
    this.shake = Math.min(12, this.shake + radius * 0.2);
  }

  applyFallDamage(tank, height) {
    const damage = fallDamage(height);
    // Виноват тот, чей сейчас ход: это его взрыв вырыл яму.
    if (damage > 0) this.applyDamage(tank, damage, this.shot?.shooter ?? this.currentTank);
  }

  /**
   * Нанести урон танку.
   * «На очки»: урон по сопернику — очки стрелявшему; урон по себе — очки сопернику.
   * «Выживание»: урон отнимает здоровье.
   */
  applyDamage(target, amount, attacker) {
    if (target.destroyed) return;

    if (this.mode === WIN_MODE.HP) {
      amount = Math.min(amount, target.hp);
      target.hp -= amount;
    } else {
      const receiver = target === attacker ? this.opponentOf(target) : attacker;
      receiver.score += amount;
    }

    if (target !== attacker) {
      attacker.stats.damage += amount;
      if (this.shot?.shooter === attacker) this.shot.damage += amount;
    }

    this.floatingTexts.push(
      new FloatingText({
        x: target.x,
        y: target.y - TANK.height - 30,
        text: `-${amount}`,
        color: target === attacker ? '#ffffff' : '#ffe066',
      }),
    );

    if (this.mode === WIN_MODE.HP && target.hp <= 0) this.destroyTank(target);
  }

  destroyTank(tank) {
    tank.destroyed = true;
    this.spawnExplosion(tank.x, tank.center.y, DESTROY_EXPLOSION_RADIUS);
  }

  // ─── Смена хода и конец партии ───

  /** Всё успокоилось: взрывы отыграли, танки стоят на земле. */
  isSettled() {
    return this.explosions.length === 0 && this.tanks.every((t) => !t.falling);
  }

  finishTurn() {
    if (this.shot) {
      const { shooter, damage } = this.shot;
      if (damage > 0) {
        shooter.stats.hits += 1;
        shooter.stats.bestShot = Math.max(shooter.stats.bestShot, damage);
      }
      this.shot = null;
    }

    if (this.isMatchOver()) {
      this.state = GAME_STATE.GAME_OVER;
      this.result = decideResult(this.tanks, this.mode);
      return;
    }
    this.nextTurn();
  }

  isMatchOver() {
    if (this.mode === WIN_MODE.HP && this.tanks.some((t) => t.destroyed)) return true;
    return this.tanks.every((t) => t.shotsLeft <= 0);
  }

  nextTurn() {
    // Следующий игрок, у которого остались выстрелы.
    for (let i = 1; i <= this.tanks.length; i++) {
      const index = (this.currentIndex + i) % this.tanks.length;
      if (this.tanks[index].shotsLeft > 0) {
        this.currentIndex = index;
        break;
      }
    }
    this.turn += 1;
    this.wind.randomize();
    this.clearPressed();
    this.charging = false;
    this.state = GAME_STATE.AIMING;
  }
}

// Партия: местность, танки, ветер, оружие, снаряды, очерёдность ходов, урон и конец игры.
//
// Партия проходит через состояния:
//   draft     — игроки по очереди выбирают оружие (если выбран драфт);
//   aiming    — игрок наводит ствол мышью, набирает силу (Пробел / левая кнопка),
//               меняет оружие (Q / E, колесо) или едет (держит A / D);
//   moving    — танк едет и тратит топливо;
//   flying    — оружие работает: летят снаряды, летит самолёт, идут отложенные события;
//   resolving — взрывы отыгрываются, танки падают; затем ход переходит к сопернику;
//   gameOver  — партия закончена, показываются итоги.

import { CHARGE, DROWN_DEPTH, EXPLOSION, MOVE, PHYSICS, PLAYERS, RULES, TANK, TIMING, WATER_TOP, WORLD } from '../config.js';
import { mixHex } from '../core/color.js';
import { degToRad } from '../core/math.js';
import { Explosion } from '../entities/explosion.js';
import { MINE, Mine } from '../entities/mine.js';
import { FloatingText } from '../entities/floatingText.js';
import { Particles } from '../entities/particles.js';
import { Projectile } from '../entities/projectile.js';
import { SmokeCloud } from '../entities/smokeCloud.js';
import { Tank } from '../entities/tank.js';
import { Terrain } from '../world/terrain.js';
import { generateHeights } from '../world/terrainGenerator.js';
import { Wind } from '../world/wind.js';
import { CATEGORY } from '../weapons/defineWeapon.js';
import { createHazards } from '../world/hazards/index.js';
import { applyGrid, standingY } from '../editor/customMap.js';
import { placeRocks } from '../world/rocks.js';
import { Crates } from '../world/crates.js';
import { pickSpawns } from '../world/spawn.js';
import { dealRandomArsenals } from './arsenal.js';
import { isOutOfWorld, traceSegment } from './collision.js';
import { Draft } from './draft.js';
import { WEAPON_MODE, WIN_MODE, decideResult, explosionDamage, fallDamage } from './rules.js';

export const GAME_STATE = {
  DEAL: 'deal', // показываем случайные наборы оружия, ждём «В бой!»
  DRAFT: 'draft',
  AIMING: 'aiming',
  MOVING: 'moving',
  FLYING: 'flying',
  RESOLVING: 'resolving',
  GAME_OVER: 'gameOver',
};

const DESTROY_EXPLOSION_RADIUS = 46;
const DAMAGE_COLOR = '#f6d06b';
const SELF_DAMAGE_COLOR = '#f8f8f1';
const SHIELD_COLOR = '#7fd3e0';
const DUST_EVERY = 6; // пыль из-под гусениц — раз в столько пикселей пути
const HIT_FLASH = 0.35; // сколько секунд мигает подбитый танк, сек
const TRAIL_PATHS = 6; // след прошлого выстрела: сколько снарядов запоминать (у веера и пулемёта их много)
const TRAIL_POINTS = 400; // и сколько точек у каждого
const TRAIL_SPACING = 9; // точки следа — не чаще чем через столько px

export class Game {
  /**
   * showDeal — перед боем показать случайные наборы (экран ui/dealScreen.js); без него бой начинается сразу.
   * crates — время от времени сбрасывать ящики с припасами (world/crates.js).
   * swapSides — поменять игроков местами: первый встанет справа (обычная партия решает это жребием).
   */
  constructor({ map, mode = WIN_MODE.SCORE, weaponMode = WEAPON_MODE.DRAFT, input, pointer, rng, showDeal = false, crates = false, swapSides = false }) {
    this.map = map;
    this.mode = mode;
    this.weaponMode = weaponMode;
    this.input = input; // клавиатура
    this.pointer = pointer; // мышь над полем
    this.rng = rng;

    this.terrain = new Terrain(WORLD.width, WORLD.height, map.palette);
    let spawnXs;
    if (map.custom) {
      // Своя карта из редактора: рельеф и места танков нарисованы заранее.
      spawnXs = map.custom.spawn.map(({ x }) => Math.round(x));
      applyGrid(this.terrain, map.custom.grid);
    } else {
      // Танки каждую партию стоят в разных местах.
      const spawn = pickSpawns(map, rng);
      if (swapSides) spawn.reverse();
      spawnXs = spawn.map((share) => Math.round(share * WORLD.width));
      const heights = generateHeights(WORLD.width, WORLD.height, map.terrain, spawn, rng);
      this.terrain.fillFromHeights(heights);
      placeRocks(this.terrain, map.rocks, spawnXs, rng);
    }

    this.tanks = PLAYERS.map(
      (player) =>
        new Tank({
          ...player,
          x: spawnXs[player.id],
          hp: RULES.startHp,
          fuel: MOVE.fuel,
        }),
    );
    this.tanks.forEach((tank, i) => {
      const at = map.custom?.spawn[i];
      tank.placeOnGround(this.terrain, at ? (standingY(this.terrain, at.x, at.y) ?? 0) : 0);
    });
    // Стволы смотрят друг на друга, кто бы где ни стоял.
    for (const tank of this.tanks) {
      const enemy = this.tanks.find((other) => other !== tank);
      tank.setAngle(enemy.x > tank.x ? 45 : 135);
    }

    // Опасности карты: зыбучие пески, вулканы, сосульки, курицы.
    this.hazards = createHazards(map, this, rng, spawnXs);
    if (crates) this.hazards.push(new Crates(this, rng));
    this.pickups = []; // что танки достали из ящиков — для всплывающей таблички (ui/pickupToast.js)
    this.events = []; // что случилось в партии: выстрелы, урон и его причина, ящики — для достижений (achievements/)
    this.obstacles = this.hazards.filter((hazard) => hazard.hitTest);

    this.wind = new Wind(rng);
    this.windRule = null; // своё правило ветра (уровни аркады): (rng) => ускорение; null — обычный случайный
    this.rollWind();
    this.arcade = null; // уровень аркады: { level, outcome } (см. arcade/arcade.js); null — обычная партия

    this.projectiles = [];
    this.incoming = []; // снаряды, появившиеся во время обновления (добавятся в конце шага)
    this.timers = []; // отложенные события: { delay, action }
    this.actors = []; // самолёты и прочее, что живёт своей жизнью
    this.explosions = [];
    this.floatingTexts = [];
    this.particles = new Particles(); // пыль, дымок из ствола, брызги — только картинка
    const { dirt, dirtDark } = map.palette;
    this.dustColors = [mixHex(dirt, '#ffffff', 0.2), mixHex(dirtDark, '#ffffff', 0.15), mixHex(dirt, '#ffffff', 0.4)];
    this.airborne = new Set(); // танки, которые сейчас падают или летят в прыжке — для пыли при приземлении
    this.smokes = []; // облака Дымовой завесы (entities/smokeCloud.js)
    this.mines = []; // мины на земле (entities/mine.js)

    this.currentIndex = 0;
    this.turn = 1;
    this.charging = false; // игрок сейчас набирает силу
    this.drive = null; // текущая поездка танка: { dir, remaining, progress }
    this.shot = null; // текущий ход: { shooter, damage, trail } — статистика и след выстрела
    this.result = null; // итог партии: { winner, draw }
    this.resolveTimer = 0;
    this.shake = 0; // сила тряски экрана, px

    if (weaponMode === WEAPON_MODE.DRAFT) {
      this.draft = new Draft({ tanks: this.tanks, rng, mode });
      this.state = GAME_STATE.DRAFT;
    } else {
      this.draft = null;
      const hands = dealRandomArsenals(rng, this.tanks.length, mode);
      this.tanks.forEach((tank, i) => tank.setArsenal(hands[i]));
      this.currentIndex = rng.int(0, this.tanks.length - 1);
      this.state = showDeal ? GAME_STATE.DEAL : GAME_STATE.AIMING;
    }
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

  get isDrafting() {
    return this.state === GAME_STATE.DRAFT;
  }

  get isShowingDeal() {
    return this.state === GAME_STATE.DEAL;
  }

  /** Ветер на новый ход. */
  rollWind() {
    if (this.windRule) this.wind.accel = this.windRule(this.rng);
    else this.wind.randomize();
  }

  opponentOf(tank) {
    return this.tanks.find((other) => other !== tank);
  }

  // ─── Драфт ───

  /** Взять карточку. Клик игрока, пока выбирает бот, не считается (byBot — выбор самого бота). */
  pickDraftCard(uid, { byBot = false } = {}) {
    if (!this.isDrafting) return false;
    if (this.draft.current.isBot && !byBot) return false;
    const picked = this.draft.pick(uid);
    if (this.draft.isDone) this.startBattle();
    return picked;
  }

  /** Игроки посмотрели свои наборы — в бой. */
  confirmDeal() {
    if (!this.isShowingDeal) return;
    this.clearPressed();
    this.state = GAME_STATE.AIMING;
  }

  startBattle() {
    for (const tank of this.tanks) tank.setArsenal(this.draft.picksOf(tank));
    // Первым стреляет тот, кто выбирал вторым, — так честнее.
    this.currentIndex = this.tanks.indexOf(this.opponentOf(this.draft.firstPicker));
    this.clearPressed();
    this.state = GAME_STATE.AIMING;
  }

  // ─── Действия игрока ───

  /**
   * Применить выбранное оружие.
   * @param {{targetX?: number}} options targetX — точка на карте для оружия с прицелом по клику
   */
  fire(options = {}) {
    const tank = this.currentTank;
    if (!this.isAiming || !tank.selectedWeapon || tank.destroyed) return;

    const weapon = tank.takeSelectedWeapon();
    tank.stats.shots += 1;
    this.emit('shot', { tank, weapon, last: tank.shotsLeft === 0 });
    if (!weapon.instant) tank.lastPower = tank.power;
    this.shot = { shooter: tank, damage: 0, trail: null };
    // След выстрела запоминаем только у оружия, которое летит из ствола: по нему удобно поправлять прицел.
    // Щит, телепорт, самолёт оставляют прошлый след как был.
    if (!weapon.instant && weapon.targeting === 'aim') {
      tank.lastTrail = [];
      this.shot.trail = tank.lastTrail;
    }
    this.charging = false;
    this.state = GAME_STATE.FLYING;
    if (!weapon.instant) this.muzzleFlash(tank);

    if (weapon.fire) weapon.fire(this, tank, options);
    else this.launchProjectile(tank, weapon);
  }

  /** Отдача ствола и вспышка с дымком у дула — только картинка. */
  muzzleFlash(tank) {
    const a = degToRad(tank.angle);
    const tip = tank.barrelTip;
    tank.recoil = 1;
    this.particles.muzzle(tip.x, tip.y, Math.cos(a), -Math.sin(a));
  }

  selectWeapon(weapon) {
    if (this.currentTank.isBot) return; // за бота оружие выбирает он сам
    if (this.isAiming && !this.charging) this.currentTank.selectWeapon(weapon);
  }

  /**
   * Начать поездку влево (-1) или вправо (1). Топливо тратится по пикселю пути.
   * hold — едет, пока игрок держит клавишу; иначе — ровно distance пикселей (так ездит бот).
   */
  startDrive(dir, { distance = Infinity, hold = false } = {}) {
    const tank = this.currentTank;
    if (!this.isAiming || this.charging || tank.fuel < 1) return false;
    if (!tank.stepHorizontally(dir, this.terrain, true)) return false;

    this.drive = { dir, remaining: distance, progress: 0, hold, travelled: 0 };
    this.state = GAME_STATE.MOVING;
    return true;
  }

  /** Держит ли игрок клавишу езды в эту сторону. */
  isDriveKeyDown(dir) {
    const { input } = this;
    return dir < 0 ? input.isDown('KeyA') || input.isDown('ArrowLeft') : input.isDown('KeyD') || input.isDown('ArrowRight');
  }

  // ─── Инструменты для оружия (вызываются из файлов в папке weapons) ───

  /** Выпустить снаряд из ствола танка. angleOffset — отклонение в градусах, speedFactor — множитель силы. */
  launchProjectile(tank, weapon, { angleOffset = 0, speedFactor = 1, ...extra } = {}) {
    const tip = tank.barrelTip;
    const speed = (tank.power / TANK.maxPower) * PHYSICS.maxShotSpeed * speedFactor;
    const a = degToRad(tank.angle + angleOffset);
    return this.spawnProjectile({
      x: tip.x,
      y: tip.y,
      vx: Math.cos(a) * speed,
      vy: -Math.sin(a) * speed,
      owner: tank,
      weapon,
      ...extra,
    });
  }

  spawnProjectile(options) {
    const projectile = new Projectile(options);
    const trail = this.shot?.trail;
    const own = options.owner === this.shot?.shooter && options.weapon.category !== CATEGORY.HAZARD;
    if (trail && own && trail.length < TRAIL_PATHS) {
      projectile.path = [{ x: projectile.x, y: projectile.y }];
      trail.push(projectile.path);
    }
    this.incoming.push(projectile);
    return projectile;
  }

  /** Запомнить точку пути снаряда для следа прошлого выстрела. last — снаряд закончил полёт. */
  recordPath(projectile, last = false) {
    const path = projectile.path;
    if (!path || path.length >= TRAIL_POINTS) return;
    const prev = path[path.length - 1];
    if (last || Math.hypot(projectile.x - prev.x, projectile.y - prev.y) >= TRAIL_SPACING) {
      path.push({ x: projectile.x, y: projectile.y });
    }
  }

  // ─── Дымовая завеса ───

  /** Облако Дымовой завесы: висит до конца следующего хода. */
  addSmoke(x, y, radius) {
    this.smokes.push(new SmokeCloud({ x, y, radius, turn: this.turn }));
  }

  /** Танк в дыму: не видит пунктира прицела, следа прошлого выстрела и метки силы. */
  isBlinded(tank) {
    const { x, y } = tank.center;
    return this.smokes.some((smoke) => smoke.covers(x, y));
  }

  /** Выполнить action через delay секунд (пока длится ход). */
  schedule(delay, action) {
    this.timers.push({ delay, action });
  }

  /** Добавить «актёра» — объект с update(dt) и флагом done (например, самолёт). */
  addActor(actor) {
    this.actors.push(actor);
  }

  /** Взрыв снаряда там, где он сейчас; overrides — другой радиус или урон (например, малый взрыв Прыгуна). */
  explodeProjectile(projectile, directTank = null, overrides = {}) {
    this.explode(projectile.x, projectile.y, {
      radius: projectile.radius,
      damage: projectile.damage,
      attacker: projectile.owner,
      directTank,
      cause: projectile.weapon?.id,
      ...overrides,
    });
  }

  /** Взрыв: воронка в земле (чуть шире радиуса урона), анимация и урон по танкам. */
  /** cause — чем нанесён урон (id оружия, 'mine'…): только для достижений. */
  explode(x, y, { radius, damage, attacker, directTank = null, cause = null }) {
    if (radius <= 0) return;
    const craterRadius = radius * EXPLOSION.carveScale;
    this.terrain.carveCircle(x, y, craterRadius, { scorch: true });
    this.spawnEffect(x, y, craterRadius, 'blast');

    for (const tank of this.tanks) {
      const amount = explosionDamage({ tank, x, y, radius, damage, direct: tank === directTank });
      if (amount > 0) this.applyDamage(tank, amount, attacker, { cause, direct: tank === directTank });
    }
    for (const hazard of this.hazards) hazard.onExplosion?.(this, x, y, radius, attacker);
    // Мины рядом с взрывом подрываются следом.
    for (const mine of this.mines) {
      if (mine.fuse === null && Math.hypot(mine.x - x, mine.y - y) < craterRadius + 4) mine.fuse = MINE.chainDelay;
    }
  }

  // ─── Мины ───

  /** Положить мину на землю. Упала прямо на танк — взрывается сразу. */
  placeMine(x, y, owner) {
    const mine = new Mine({ x, y: this.terrain.surfaceY(x, y - 8), owner });
    const tank = this.tanks.find((t) => mine.touchedBy(t));
    if (tank) this.blowMine(mine, tank);
    else this.mines.push(mine);
  }

  /** Взрыв мины. directTank — танк, который на неё наехал (получает полный урон). */
  blowMine(mine, directTank = null) {
    this.mines = this.mines.filter((m) => m !== mine);
    this.explode(mine.x, mine.y - 3, { radius: MINE.radius, damage: MINE.damage, attacker: mine.owner, directTank, cause: 'mine' });
  }

  updateMines(dt) {
    if (this.mines.length === 0) return;
    for (const mine of [...this.mines]) {
      mine.update(dt, this.terrain);
      if (mine.gone) {
        this.mines = this.mines.filter((m) => m !== mine);
        continue;
      }
      const tank = this.tanks.find((t) => !t.jumping && mine.touchedBy(t));
      if (tank) this.blowMine(mine, tank);
      else if (mine.fuse !== null && mine.fuse <= 0) this.blowMine(mine);
    }
  }

  /** Только картинка, без урона и воронки: style — см. entities/explosion.js. */
  spawnEffect(x, y, radius, style) {
    const { dirt, dirtDark, grass } = this.map.palette;
    this.explosions.push(new Explosion({ x, y, radius, style, dirtColors: [dirt, dirtDark, grass] }));
    if (style === 'blast') this.shake = Math.min(14, this.shake + radius * 0.2);
  }

  /**
   * Нанести урон танку.
   * «На очки»: урон по сопернику — очки стрелявшему; урон по себе — очки сопернику.
   * «Выживание»: урон отнимает здоровье.
   */
  applyDamage(target, amount, attacker, { fromMap = false, fall = false, cause = null, direct = false } = {}) {
    if (target.destroyed) return;

    // Щит поглощает урон целиком и лопается (кроме урона от падения).
    if (target.shield && !fall) {
      this.emit('shield', { target, attacker, amount, cause });
      target.shield = false;
      this.spawnEffect(target.x, target.center.y, 30, 'shield');
      this.showText(target, '0', SHIELD_COLOR);
      return;
    }

    if (amount > 0) target.hitFlash = HIT_FLASH;
    if (this.mode === WIN_MODE.HP) {
      amount = Math.min(amount, target.hp);
      target.hp -= amount;
    } else {
      const receiver = target === attacker ? this.opponentOf(target) : attacker;
      receiver.score += amount;
    }

    // Урон от карты (зыбучий песок) не идёт в статистику соперника.
    if (target !== attacker && !fromMap) {
      attacker.stats.damage += amount;
      if (this.shot?.shooter === attacker) this.shot.damage += amount;
    }

    this.showText(target, `-${amount}`, target === attacker ? SELF_DAMAGE_COLOR : DAMAGE_COLOR);
    this.emit('damage', { target, attacker, amount, cause, direct });

    if (this.mode === WIN_MODE.HP && target.hp <= 0) {
      this.destroyTank(target);
      this.emit('kill', { target, attacker, cause });
    }
  }

  /** Записать событие партии (их читают достижения). Старые выбрасываются, если никто не читает. */
  emit(type, data) {
    this.events.push({ type, turn: this.turn, ...data });
    if (this.events.length > 200) this.events.shift();
  }

  /** Всплывающий текст над танком: урон, «0» от щита, «+25» от ремонта. */
  showText(tank, text, color) {
    this.floatingTexts.push(new FloatingText({ x: tank.x, y: tank.y - TANK.height - 30, text, color }));
  }

  // ─── Обновление (вызывается 120 раз в секунду) ───

  update(dt) {
    switch (this.state) {
      case GAME_STATE.DRAFT:
        this.clearPressed();
        this.draft.update(dt);
        break;
      case GAME_STATE.DEAL:
        this.clearPressed();
        break;
      case GAME_STATE.AIMING:
        if (this.actors.length > 0) {
          // Пока карта что-то делает с танками (зыбучий песок) — стрелять нельзя.
          this.clearPressed();
          this.charging = false;
          this.updateActors(dt);
          if (this.actors.length === 0 && this.isMatchOver()) this.endMatch();
        } else {
          this.handleAimInput(dt);
        }
        break;
      case GAME_STATE.MOVING:
        this.clearPressed();
        this.updateDrive(dt);
        break;
      case GAME_STATE.FLYING:
        this.clearPressed();
        this.updateTimers(dt);
        this.updateActors(dt);
        this.updateProjectiles(dt);
        if (this.isTurnActionFinished()) {
          this.state = GAME_STATE.RESOLVING;
          this.resolveTimer = TIMING.afterImpactDelay;
        }
        break;
      case GAME_STATE.RESOLVING:
        this.clearPressed();
        this.updateActors(dt);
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
      this.checkLanding(tank, fallHeight);
      this.checkDrowned(tank);
    }
    this.updateMines(dt);
    for (const hazard of this.hazards) hazard.update?.(dt);
    this.checkTanksOnHazards();
    // Танк подорвался на мине в свой ход (не во время выстрела) — партия могла закончиться.
    if (this.state === GAME_STATE.AIMING && this.mode === WIN_MODE.HP && this.isMatchOver() && this.isSettled()) {
      this.endMatch();
    }
    for (const explosion of this.explosions) explosion.update(dt);
    this.explosions = this.explosions.filter((e) => !e.done);
    this.particles.update(dt);
    for (const smoke of this.smokes) smoke.update(dt);
    this.smokes = this.smokes.filter((smoke) => !smoke.done);
    for (const text of this.floatingTexts) text.update(dt);
    this.floatingTexts = this.floatingTexts.filter((t) => !t.done);
    this.shake = Math.max(0, this.shake - dt * 30);
  }

  handleAimInput(dt) {
    const { input, pointer } = this;
    const tank = this.currentTank;
    // Ход бота: он сам крутит ствол и стреляет (game/ai/bot.js), клавиши и мышь не действуют.
    if (tank.isBot) {
      this.clearPressed();
      return;
    }
    const weapon = tank.selectedWeapon;

    // Угол: ствол смотрит на курсор, пока курсор над полем.
    if (pointer.inside) tank.aimAt(pointer.x, pointer.y);

    // Нажатия считываем всегда, чтобы они не «копились» на потом.
    for (const code of ['KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight']) input.consumePressed(code);
    const left = this.isDriveKeyDown(-1);
    const right = this.isDriveKeyDown(1);
    const prev = input.consumePressed('KeyQ');
    const next = input.consumePressed('KeyE');
    const wheel = pointer.consumeWheel();
    const keyPressed = input.consumePressed('Space');
    const mousePressed = pointer.consumePressed();

    if (!this.charging) {
      // Смена оружия: Q / E или колесо мыши.
      if (prev || wheel < 0) tank.cycleWeapon(-1);
      if (next || wheel > 0) tank.cycleWeapon(1);
      // Движение: держи A / ← — влево, D / → — вправо.
      if (left !== right && this.startDrive(left ? -1 : 1, { hold: true })) return;
    }
    if (!weapon) return;

    // Оружие «сразу» (телепорт, авиаудар) срабатывает по нажатию, без набора силы.
    if (weapon.instant) {
      if (!(keyPressed || mousePressed)) return;
      if (weapon.targeting === 'point') {
        if (pointer.inside) this.fire({ targetX: pointer.x }); // авиаудару нужна точка на карте
      } else {
        this.fire();
      }
      return;
    }

    // Сила: нажали — начинаем с минимума; держим — растёт; отпустили — выстрел.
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
    if (!held) this.fire();
  }

  updateDrive(dt) {
    const tank = this.currentTank;
    const drive = this.drive;

    // Отпустил клавишу или кончилось топливо — остановиться.
    if ((drive.hold && !this.isDriveKeyDown(drive.dir)) || tank.fuel < 1 || tank.destroyed) drive.remaining = 0;

    // Пока танк падает с обрыва — ждём приземления.
    if (!tank.falling && drive.remaining > 0) {
      drive.progress += MOVE.speed * dt;
      while (drive.progress >= 1 && drive.remaining > 0 && tank.fuel >= 1) {
        drive.progress -= 1;
        drive.remaining -= 1;
        if (!tank.stepHorizontally(drive.dir, this.terrain)) {
          drive.remaining = 0; // упёрлись в стену или край карты
          break;
        }
        tank.fuel -= 1;
        drive.travelled += 1;
        if (drive.travelled % DUST_EVERY === 0 && !tank.falling) {
          this.particles.trackDust(tank.x, tank.y, drive.dir, this.dustColors);
        }
        if (!tank.isSupported(this.terrain)) break; // съехали с обрыва — сначала упасть
      }
    }

    if (drive.remaining <= 0 && !tank.falling) {
      this.drive = null;
      this.state = GAME_STATE.AIMING;
    }
  }

  /**
   * Танк упал на самое дно — в воду или лаву. В «Выживании» это гибель (щит не спасает),
   * «На очки» — только брызги, а урон уже посчитан как от обычного падения.
   */
  checkDrowned(tank) {
    if (tank.y < WATER_TOP) tank.drowned = false; // выбрался (телепорт) — снова может утонуть
    if (tank.drowned || tank.destroyed || tank.falling || tank.jumping) return;
    if (tank.y < WATER_TOP + DROWN_DEPTH) return;
    tank.drowned = true;
    const { water, waterLight } = this.map.palette;
    this.particles.splash(tank.x, WATER_TOP, [waterLight, water, '#f8f8f1']);
    // Виноват тот, чей сейчас ход: его взрыв вырыл яму (или он сам съехал в пропасть).
    const attacker = this.shot?.shooter ?? this.currentTank;
    this.emit('drown', { target: tank, attacker });
    if (this.mode !== WIN_MODE.HP) return;
    this.applyDamage(tank, tank.hp, attacker, { fall: true, cause: 'drown' });
  }

  /** Танк приземлился после падения или прыжка — облачко пыли. */
  checkLanding(tank, fallHeight) {
    const inAir = tank.falling || tank.jumping;
    if (inAir) {
      this.airborne.add(tank);
      return;
    }
    if (!this.airborne.has(tank)) return;
    this.airborne.delete(tank);
    if (tank.destroyed || tank.y >= this.terrain.height) return;
    const strength = Math.min(1, Math.max(0.3, fallHeight / 80));
    this.particles.landingDust(tank.x, tank.y, this.dustColors, strength);
  }

  /** Танки стоят спокойно (начало хода или после взрывов) — проверяем, не на опасном ли месте. */
  checkTanksOnHazards() {
    if (this.state !== GAME_STATE.AIMING && this.state !== GAME_STATE.RESOLVING) return;
    if (this.actors.length > 0 || this.tanks.some((t) => t.falling || t.jumping)) return;
    for (const tank of this.tanks) {
      if (tank.destroyed) continue;
      for (const hazard of this.hazards) {
        if (hazard.onTankSettled?.(this, tank)) return;
      }
    }
  }

  /** Забыть нажатия, сделанные, пока действовать нельзя. */
  clearPressed() {
    this.input.clearPressed();
    this.pointer.clearPressed();
  }

  updateTimers(dt) {
    const due = [];
    for (const timer of this.timers) {
      timer.delay -= dt;
      if (timer.delay <= 0) due.push(timer);
    }
    this.timers = this.timers.filter((timer) => timer.delay > 0);
    for (const timer of due) timer.action();
    this.flushIncoming();
  }

  updateActors(dt) {
    for (const actor of this.actors) actor.update(dt, this);
    this.actors = this.actors.filter((actor) => !actor.done);
    this.flushIncoming();
  }

  updateProjectiles(dt) {
    for (const projectile of this.projectiles) {
      if (!projectile.alive) continue;

      // Своё движение оружия (качение, рытьё, рассыпание…). true — обычный полёт не нужен.
      if (projectile.weapon.update?.(this, projectile, dt)) continue;

      const { gravityScale, windScale } = projectile.weapon;
      const from = projectile.step(dt, PHYSICS.gravity * gravityScale, this.wind.accel * windScale);
      this.recordPath(projectile);
      const ignoreTank = projectile.age < PHYSICS.ownerSafeTime ? projectile.owner : null;
      const hit = traceSegment(from, projectile, {
        terrain: this.terrain,
        tanks: this.tanks,
        ignoreTank,
        obstacles: this.obstacles,
      });

      if (hit?.obstacle) {
        // Врезался в препятствие карты (сосулька, курица) — дальше решает оно само.
        projectile.x = hit.x;
        projectile.y = hit.y;
        hit.obstacle.onProjectileHit(this, projectile, hit);
        projectile.alive = false;
      } else if (hit) {
        projectile.x = hit.x;
        projectile.y = hit.y;
        this.recordPath(projectile, true);
        // impact вернёт true, если снаряд продолжает жить (отскок, качение, рытьё).
        projectile.alive = projectile.weapon.impact(this, projectile, hit) === true;
      } else if (isOutOfWorld(projectile, WORLD) || projectile.age > PHYSICS.maxFlightTime) {
        projectile.alive = false;
      } else if (from.y < WATER_TOP && projectile.y >= WATER_TOP && projectile.x > 0 && projectile.x < WORLD.width) {
        // Ушёл под воду (или в лаву) внизу экрана — брызги.
        const { water, waterLight } = this.map.palette;
        this.particles.splash(projectile.x, WATER_TOP, [waterLight, water, '#f8f8f1']);
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);
    this.flushIncoming();
  }

  /** Добавить снаряды, появившиеся за этот шаг. */
  flushIncoming() {
    if (this.incoming.length === 0) return;
    this.projectiles.push(...this.incoming);
    this.incoming = [];
  }

  /** Оружие отработало: ничего не летит, самолётов нет, отложенных событий нет. */
  isTurnActionFinished() {
    return this.projectiles.length === 0 && this.timers.length === 0 && this.actors.length === 0;
  }

  // ─── Урон от падения и уничтожение ───

  applyFallDamage(tank, height) {
    const damage = fallDamage(height);
    // Виноват тот, чей сейчас ход: это его взрыв вырыл яму.
    if (damage > 0) this.applyDamage(tank, damage, this.shot?.shooter ?? this.currentTank, { fall: true, cause: 'fall' });
  }

  destroyTank(tank) {
    tank.destroyed = true;
    this.spawnEffect(tank.x, tank.center.y, DESTROY_EXPLOSION_RADIUS, 'blast');
  }

  // ─── Смена хода и конец партии ───

  /** Всё успокоилось: взрывы отыграли, танки стоят на земле. */
  isSettled() {
    return (
      this.explosions.length === 0 &&
      this.actors.length === 0 &&
      this.tanks.every((t) => !t.falling) &&
      this.mines.every((m) => m.fuse === null)
    );
  }

  finishTurn() {
    // Дым держится до конца следующего хода.
    for (const smoke of this.smokes) if (smoke.turn < this.turn) smoke.fadeOut();

    if (this.shot) {
      const { shooter, damage } = this.shot;
      if (damage > 0) {
        shooter.stats.hits += 1;
        shooter.stats.bestShot = Math.max(shooter.stats.bestShot, damage);
      }
      this.shot = null;
    }

    if (this.isMatchOver()) {
      this.endMatch();
      return;
    }
    this.nextTurn();
  }

  endMatch() {
    this.state = GAME_STATE.GAME_OVER;
    this.result = decideResult(this.tanks, this.mode);
  }

  isMatchOver() {
    if (this.mode === WIN_MODE.HP && this.tanks.some((t) => t.destroyed)) return true;
    return this.tanks.every((t) => t.shotsLeft <= 0);
  }

  nextTurn() {
    // Следующий игрок, у которого осталось оружие.
    for (let i = 1; i <= this.tanks.length; i++) {
      const index = (this.currentIndex + i) % this.tanks.length;
      if (this.tanks[index].shotsLeft > 0) {
        this.currentIndex = index;
        break;
      }
    }
    this.turn += 1;
    this.rollWind();
    for (const hazard of this.hazards) hazard.onTurnStart?.(this);
    this.clearPressed();
    this.charging = false;
    this.state = GAME_STATE.AIMING;
  }
}

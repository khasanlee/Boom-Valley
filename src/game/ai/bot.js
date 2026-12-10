// Бот: играет за один танк через те же действия, что и человек.
// Ход бота: «думает» → выбирает оружие → плавно поворачивает ствол → набирает силу → стреляет.
// Что именно сделать, решает turnPlanner.js; здесь — только как это сыграть на экране.

import { CHARGE, MOVE } from '../../config.js';
import { createRandom } from '../../core/random.js';
import { DRAFT_PHASE } from '../draft.js';
import { pickDraftCard } from './draftPicker.js';
import { getBotLevel } from './levels.js';
import { planTurn } from './turnPlanner.js';

const ROTATE_SPEED = 140; // как быстро бот крутит ствол, °/с
const INSTANT_DELAY = 0.45; // пауза перед телепортом или самолётом, сек
const AFTER_DRIVE_THINK = 0.4; // после поездки думает недолго
const DRAFT_DELAY = [0.5, 0.9]; // пауза перед выбором карточки, сек
const FAST_PACE = 2.5; // «быстрый» темп: во столько раз быстрее думает, крутит ствол и набирает силу
const PLAN_BUDGET_MS = 6; // сколько миллисекунд за кадр бот тратит на расчёт выстрела
const SMOKE_NOISE = 2; // в дыму бот мажет во столько раз сильнее
const CRATE_WAIT = 7; // ящик ещё спускается на парашюте — подождать, пока сядет, но не дольше, сек
const SAME_SPOT = 25; // если ни один танк не сдвинулся больше чем на столько px — позиция та же, пристрелка продолжается

const PHASE = {
  CRATE: 'crate', // ждёт, пока сядет ящик с припасами
  THINK: 'think', // думает
  AIM: 'aim', // крутит ствол
  CHARGE: 'charge', // набирает силу
  WAIT: 'wait', // пауза перед оружием «сразу»
  DRIVE: 'drive', // едет
  DONE: 'done', // ход сделан — ждём следующего
};

export class Bot {
  /**
   * @param {{game: object, tank: object, level: string|object, fast?: boolean, rng?: object}} options
   *   level — 'easy' | 'medium' | 'hard' (см. levels.js) или готовый набор «ручек» (боты аркады);
   *   fast — быстрый темп (настройка игрока)
   */
  constructor({ game, tank, level, fast = false, rng = createRandom() }) {
    this.game = game;
    this.tank = tank;
    this.level = typeof level === 'string' ? getBotLevel(level) : level;
    this.rng = rng;
    this.fast = fast;
    tank.isBot = true;
    tank.nameKey = 'player.bot';

    this.turn = null; // номер хода, который бот сейчас играет
    this.phase = PHASE.DONE;
    this.timer = 0;
    this.plan = null;
    this.planning = null; // расчёт плана, который идёт по кусочку за кадр (генератор planTurn)
    this.ready = null; // посчитанный план, ждёт конца «раздумий»
    this.drove = false; // уже ездил в этот ход
    this.zeroIn = { shots: 0, myX: null, enemyX: null }; // пристрелка: сколько выстрелов уже сделано с этой позиции
    this.draftTimer = null;
  }

  update(dt) {
    const { game, tank } = this;
    // Темп влияет только на «руки» бота (паузы, поворот ствола, набор силы), не на физику игры.
    if (this.fast) dt *= FAST_PACE;
    if (game.isDrafting) {
      this.updateDraft(dt);
      return;
    }
    if (game.currentTank !== tank || !game.isAiming || game.actors.length > 0) return;

    // Новый ход — начинаем думать.
    if (game.turn !== this.turn) {
      this.turn = game.turn;
      this.drove = false;
      if (isCrateFalling(game)) {
        this.phase = PHASE.CRATE;
        this.timer = CRATE_WAIT;
      } else {
        this.think(this.rng.range(...this.level.thinkTime));
      }
    } else if (this.phase === PHASE.DRIVE) {
      this.think(AFTER_DRIVE_THINK); // приехали — прицелиться заново
    }

    switch (this.phase) {
      case PHASE.CRATE:
        // Как человек: сначала посмотреть, куда сядет ящик, потом решать — ехать за ним, сбить или стрелять.
        this.timer -= dt;
        if (this.timer <= 0 || !isCrateFalling(game)) this.think(this.rng.range(...this.level.thinkTime));
        break;
      case PHASE.THINK: {
        // Думать «на экране» и считать план — одновременно; действует, когда готово и то и другое.
        this.timer -= dt;
        const plan = this.advancePlanning();
        if (plan && this.timer <= 0) this.decide(plan);
        break;
      }
      case PHASE.AIM:
        if (this.rotateBarrel(dt)) this.startShot();
        break;
      case PHASE.CHARGE:
        this.chargePower(dt);
        break;
      case PHASE.WAIT:
        this.timer -= dt;
        if (this.timer <= 0) this.fire();
        break;
    }
  }

  // ─── Драфт ───

  updateDraft(dt) {
    const { draft } = this.game;
    if (draft.phase !== DRAFT_PHASE.PICKING || draft.current !== this.tank) {
      this.draftTimer = null;
      return;
    }
    this.draftTimer ??= this.rng.range(...DRAFT_DELAY);
    this.draftTimer -= dt;
    if (this.draftTimer > 0) return;
    this.draftTimer = null;
    const uid = pickDraftCard(draft, this.tank, this.level.draft, this.rng);
    if (uid !== null) this.game.pickDraftCard(uid, { byBot: true });
  }

  // ─── Ход ───

  think(seconds) {
    this.phase = PHASE.THINK;
    this.timer = seconds;
    this.plan = null;
    this.tank.markerX = null;
    this.planning = planTurn(this.game, this.tank, this.level, this.rng, { mayDrive: !this.drove });
    this.ready = null;
  }

  /** Посчитать ещё кусочек плана в пределах бюджета кадра. Возвращает план, когда он готов. */
  advancePlanning() {
    if (this.ready) return this.ready;
    const until = performance.now() + PLAN_BUDGET_MS;
    do {
      const step = this.planning.next();
      if (step.done) {
        this.ready = step.value;
        this.planning = null;
        return this.ready;
      }
    } while (performance.now() < until);
    return null;
  }

  /** Начать выполнять готовый план. */
  decide(plan) {
    const { game, tank } = this;
    if (plan.drive) {
      this.drove = true;
      if (game.startDrive(plan.drive, { distance: plan.distance ?? MOVE.botDistance })) {
        this.phase = PHASE.DRIVE;
        return;
      }
      // Ехать некуда — думаем дальше, но уже без поездки.
      this.think(0);
      return;
    }

    this.plan = this.addMistakes(plan);
    tank.selectWeapon(plan.weapon);
    this.phase = PHASE.AIM;
  }

  /** Бот — не робот-снайпер: к идеальному выстрелу добавляется ошибка уровня. */
  addMistakes(plan) {
    // Щит, ремонт, телепорт не целятся — пристрелку не двигают.
    const aims = plan.angle != null || plan.targetX != null;
    const blind = this.game.isBlinded(this.tank) ? SMOKE_NOISE : 1;
    const factor = aims ? this.zeroInFactor() * blind : 1;
    const aimNoise = this.level.aimNoise * factor;
    const powerNoise = this.level.powerNoise * factor;
    const result = { ...plan };
    if (plan.angle != null) result.angle = normalizeAngle(plan.angle + this.gauss() * aimNoise);
    if (plan.power != null) {
      result.power = Math.min(CHARGE.maxPower, Math.max(CHARGE.minPower, plan.power + this.gauss() * powerNoise));
    }
    if (plan.targetX != null) result.targetX = plan.targetX + this.gauss() * aimNoise * 8;
    return result;
  }

  /**
   * Пристрелка, как у человека: с новой позиции первый выстрел мажет сильнее, следующие — точнее.
   * Кто-то из танков заметно сдвинулся (езда, телепорт, взрывная волна) — пристреливаться заново.
   */
  zeroInFactor() {
    const { zeroIn } = this.level;
    const memory = this.zeroIn;
    const myX = this.tank.x;
    const enemyX = this.game.opponentOf(this.tank).x;
    const moved = memory.myX === null || Math.abs(myX - memory.myX) > SAME_SPOT || Math.abs(enemyX - memory.enemyX) > SAME_SPOT;
    if (moved) memory.shots = 0;
    const factor = zeroIn[Math.min(memory.shots, zeroIn.length - 1)];
    memory.shots += 1;
    memory.myX = myX;
    memory.enemyX = enemyX;
    return factor;
  }

  /** Повернуть ствол к нужному углу. true — довернули. */
  rotateBarrel(dt) {
    const { tank, plan } = this;
    if (plan.angle == null) return true;
    const diff = ((plan.angle - tank.angle + 540) % 360) - 180; // кратчайший поворот
    const step = ROTATE_SPEED * dt;
    if (Math.abs(diff) <= step) {
      tank.setAngle(plan.angle);
      return true;
    }
    tank.setAngle(tank.angle + Math.sign(diff) * step);
    return false;
  }

  startShot() {
    const { game, tank, plan } = this;
    if (plan.weapon.instant) {
      tank.markerX = plan.targetX ?? null; // маркер цели самолёта
      this.phase = PHASE.WAIT;
      this.timer = INSTANT_DELAY;
      return;
    }
    game.charging = true; // шкала силы растёт, как у игрока
    tank.setPower(CHARGE.minPower);
    this.phase = PHASE.CHARGE;
  }

  chargePower(dt) {
    const { tank, plan } = this;
    const growth = ((CHARGE.maxPower - CHARGE.minPower) / CHARGE.timeToFull) * dt;
    tank.setPower(Math.min(plan.power, tank.power + growth));
    if (tank.power >= plan.power) this.fire();
  }

  fire() {
    const { game, tank, plan } = this;
    tank.markerX = null;
    this.phase = PHASE.DONE;
    game.fire({ targetX: plan.targetX });
  }

  /** Случайное число с «колоколом» вокруг 0 (примерно от -2 до 2). */
  gauss() {
    const { rng } = this;
    return (rng.next() + rng.next() + rng.next() - 1.5) * 1.4;
  }
}

/** Спускается ли сейчас ящик с припасами на парашюте. */
function isCrateFalling(game) {
  return game.hazards.some((h) => h.type === 'crates' && h.list.some((crate) => crate.chute));
}

function normalizeAngle(angle) {
  return ((angle % 360) + 360) % 360;
}

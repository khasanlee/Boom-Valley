// Драфт: игроки по очереди берут оружие из общего пула карточек.
// Кто выбирает первым, решает жребий. Мощного оружия — не больше двух у игрока.
// Если карточек больше, чем нужно (Ремонт в «Выживании»), последняя остаётся в пуле.

import { RULES } from '../config.js';
import { CATEGORY } from '../weapons/defineWeapon.js';
import { canHaveMorePower, createDraftPool } from './arsenal.js';

export const DRAFT_PHASE = {
  COIN: 'coin', // бросаем жребий
  PICKING: 'picking', // выбираем
  DONE: 'done',
};

const COIN_TIME = 1.6; // сколько секунд крутится монетка

export class Draft {
  constructor({ tanks, rng, mode }) {
    this.tanks = tanks;
    this.perPlayer = RULES.weaponsPerPlayer;
    // Карточка: { uid, weapon, takenBy } — takenBy = танк, который её взял.
    this.pool = createDraftPool(mode).map((weapon, uid) => ({ uid, weapon, takenBy: null }));
    this.picks = new Map(tanks.map((tank) => [tank, []]));

    this.firstPicker = rng.pick(tanks);
    this.current = this.firstPicker;
    this.phase = DRAFT_PHASE.COIN;
    this.coinTimer = COIN_TIME;
  }

  update(dt) {
    if (this.phase !== DRAFT_PHASE.COIN) return;
    this.coinTimer -= dt;
    if (this.coinTimer <= 0) this.phase = DRAFT_PHASE.PICKING;
  }

  get isDone() {
    return this.phase === DRAFT_PHASE.DONE;
  }

  picksOf(tank) {
    return this.picks.get(tank);
  }

  /** Может ли игрок взять эту карточку. */
  canPick(card, tank = this.current) {
    if (this.phase !== DRAFT_PHASE.PICKING || card.takenBy) return false;
    if (card.weapon.category === CATEGORY.POWER && !canHaveMorePower(this.picksOf(tank))) {
      // Лимит мощного снимается, только если больше брать нечего (иначе драфт застрянет).
      return this.pool.every((c) => c.takenBy || c.weapon.category === CATEGORY.POWER);
    }
    return true;
  }

  /** Взять карточку текущим игроком. Возвращает true, если получилось. */
  pick(uid) {
    const card = this.pool.find((c) => c.uid === uid);
    if (!card || !this.canPick(card)) return false;

    card.takenBy = this.current;
    this.picksOf(this.current).push(card.weapon);

    // Ход переходит к сопернику; если у него набор уже полный — выбирает тот же игрок.
    const next = this.tanks.find((tank) => tank !== this.current);
    if (this.picksOf(next).length < this.perPlayer) this.current = next;
    if (this.tanks.every((tank) => this.picksOf(tank).length >= this.perPlayer)) {
      this.phase = DRAFT_PHASE.DONE;
    }
    return true;
  }
}

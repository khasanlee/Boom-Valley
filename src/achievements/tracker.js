// Следит за партией и открывает достижения. Читает события партии (game.events: выстрелы, урон и его причина,
// щит, гибель, ящики), а когда партия закончилась — подводит итог (победы, карты, аркада).
// Достижения получают только люди: бот и учебная мишень — нет.

import { CHAPTERS, arcadeOutcome } from '../arcade/arcade.js';
import { starsOf } from '../arcade/progress.js';
import { WIN_MODE } from '../game/rules.js';
import { MAPS } from '../maps/index.js';
import { WEAPON_LIST } from '../weapons/index.js';
import { RULE } from './list.js';
import { addProgress, unlock } from './store.js';

/** Урон «от карты», а не от выстрела: за него не дают «Снайпера», «С первого раза» и т. п. */
const NOT_A_SHOT = new Set(['quicksand', 'fall', 'drown']);
const MAP_HITS = { egg: 'chicken', ventBolt: 'volcano', icicle: 'icicle', mine: 'mine', quicksand: 'quicksand' };
const CHAPTER_ACHIEVEMENT = { hills: 'chapterHills', canyon: 'chapterCanyon' };

export class AchievementTracker {
  /**
   * @param {{getGame: () => object, getBot: () => object|null, getBotLevel: () => string}} sources
   *   getBotLevel — уровень бота в этой партии ('easy' | 'medium' | 'hard')
   */
  constructor({ getGame, getBot, getBotLevel }) {
    this.getGame = getGame;
    this.getBot = getBot;
    this.getBotLevel = getBotLevel;
    this.game = null;
    checkArcade(); // аркаду могли пройти ещё до того, как появились достижения
  }

  /** Новая партия — всё, что считается «за партию», с нуля. */
  reset(game) {
    this.game = game;
    this.finished = false;
    this.firstShotTurn = new Map(); // танк → ход его первого выстрела
    this.lastShot = new Map(); // танк → { weapon, turn }
    this.turnDamage = new Map(); // `${ход}:${id танка}` → урон по сопернику за этот ход
    this.crates = new Map(); // танк → сколько ящиков забрал
    this.hurt = new Set(); // люди, которые теряли здоровье
    this.drove = new Set(); // люди, которые хоть раз ездили
    this.fuel = new Map(game.tanks.map((tank) => [tank, tank.fuel]));
  }

  update() {
    const game = this.getGame();
    if (!game) return;
    if (game !== this.game) this.reset(game);
    for (const event of game.events.splice(0)) this.handle(game, event);
    for (const tank of game.tanks) {
      if (tank.fuel < this.fuel.get(tank)) this.drove.add(tank);
      this.fuel.set(tank, tank.fuel);
    }
    if (game.isGameOver && !this.finished) {
      this.finished = true;
      this.finish(game);
    }
  }

  /** Люди в этой партии: не бот и не соперник в аркаде (мишень или бот уровня). */
  isHuman(tank) {
    const game = this.game;
    if (!tank || tank === this.getBot()?.tank) return false;
    return !(game.arcade && tank !== game.tanks[0]);
  }

  handle(game, event) {
    switch (event.type) {
      case 'shot':
        return this.onShot(event);
      case 'damage':
        return this.onDamage(event);
      case 'shield':
        if (this.isHuman(event.target) && event.amount >= RULE.shieldHit) unlock('shield');
        return;
      case 'kill':
        return this.onKill(event);
      case 'drown':
        if (this.isHuman(event.attacker) && event.target !== event.attacker) unlock('splash');
        return;
      case 'crate':
        return this.onCrate(event);
    }
  }

  onShot({ tank, weapon, turn }) {
    if (!this.isHuman(tank)) return;
    if (addProgress('weapons', weapon.id) >= WEAPON_LIST.length) unlock('allWeapons');
    if (!this.firstShotTurn.has(tank)) this.firstShotTurn.set(tank, turn);
    this.lastShot.set(tank, { weapon: weapon.id, turn });
  }

  onDamage({ target, attacker, amount, cause, direct, turn }) {
    if (amount <= 0) return;
    if (this.isHuman(target)) this.hurt.add(target);

    // Телепорт выбросил прямо в зыбучий песок.
    if (cause === 'quicksand' && this.isHuman(target)) {
      const shot = this.lastShot.get(target);
      if (shot?.weapon === 'teleport' && shot.turn === turn) unlock('badTeleport');
    }

    if (!this.isHuman(attacker)) return;
    if (target === attacker) {
      if (!NOT_A_SHOT.has(cause)) unlock('selfHit');
      return;
    }
    if (MAP_HITS[cause]) unlock(MAP_HITS[cause]);
    if (NOT_A_SHOT.has(cause)) return;

    if (direct && Math.abs(attacker.x - target.x) >= RULE.sniperDistance) unlock('sniper');
    if (this.firstShotTurn.get(attacker) === turn) unlock('firstTry');
    const key = `${turn}:${attacker.id}`;
    const total = (this.turnDamage.get(key) ?? 0) + amount;
    this.turnDamage.set(key, total);
    if (total >= RULE.bigHit) unlock('bigHit');
  }

  onKill({ target, attacker, cause }) {
    if (!this.isHuman(attacker) || target === attacker || attacker.destroyed) return;
    if (cause === 'airstrike') unlock('nuke');
    if (attacker.shotsLeft === 0 && this.lastShot.get(attacker)?.turn === this.game.turn) unlock('lastShot');
  }

  onCrate({ tank, inAir }) {
    if (!this.isHuman(tank)) return;
    unlock('crate');
    if (inAir) unlock('crateAir');
    const count = (this.crates.get(tank) ?? 0) + 1;
    this.crates.set(tank, count);
    if (count >= RULE.crates) unlock('crate3');
  }

  /** Партия доиграна: победы, карты, аркада. */
  finish(game) {
    // «Турист» — только настоящие карты, своя из редактора не в счёт.
    if (MAPS.some((map) => map.id === game.map.id) && addProgress('maps', game.map.id) >= MAPS.length) unlock('tourist');

    if (game.arcade) {
      arcadeOutcome(game); // запоминает звёзды уровня (повторный вызов ничего не меняет)
      checkArcade();
    }

    const winner = game.result?.winner;
    if (!winner || !this.isHuman(winner)) return;
    // Против учебной мишени, которая не стреляет, победы «не считаются».
    if (game.arcade?.level.enemy.kind === 'dummy') return;

    const bot = this.getBot();
    if (bot) {
      unlock('win');
      if (this.getBotLevel() === 'hard') unlock('winHard');
    }
    if (game.mode === WIN_MODE.HP) {
      if (!this.hurt.has(winner)) unlock('flawless');
      if (winner.hp <= RULE.clutchHp) unlock('clutch');
    } else if (winner.score - game.opponentOf(winner).score >= RULE.routMargin) {
      unlock('rout');
    }
    if (!this.drove.has(winner)) unlock('stayPut');
  }
}

/** Пройденные главы аркады и главы со всеми звёздами. */
function checkArcade() {
  for (const chapter of CHAPTERS) {
    if (chapter.levels.every((level) => starsOf(level.id) > 0)) unlock(CHAPTER_ACHIEVEMENT[chapter.id]);
    if (chapter.levels.every((level) => starsOf(level.id) === 3)) unlock('allStars');
  }
}

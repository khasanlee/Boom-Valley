// Уровни бота: насколько метко он стреляет и насколько хитро выбирает оружие.
// Все «ручки» сложности собраны здесь — баланс бота меняется только в этом файле.

import { BOT_LEVEL } from '../../settings.js';

export const BOT_LEVELS = {
  [BOT_LEVEL.EASY]: {
    thinkTime: [1.1, 1.9], // сколько секунд «думает» перед ходом
    aimNoise: 8, // ошибка угла, градусы (разброс)
    powerNoise: 13, // ошибка силы
    angleStep: 5, // шаг перебора угла при прицеливании
    powerStep: 5, // шаг перебора силы
    refine: false, // уточнять ли лучший вариант
    weapons: 'random', // оружие — наугад
    draft: 'random', // в драфте — наугад
    drives: false, // не ездит
    usesHazards: false, // не пользуется вулканами
    crateDrive: false, // не подъезжает к ящикам с припасами
    crateShot: 0.25, // иногда стреляет по ящику, если до него можно достать
    zeroIn: [1], // пристрелка: множитель ошибки для 1-го, 2-го, … выстрела по той же позиции (не пристреливается)
  },
  [BOT_LEVEL.MEDIUM]: {
    thinkTime: [0.9, 1.5],
    aimNoise: 3.4,
    powerNoise: 6.5,
    angleStep: 3,
    powerStep: 3,
    refine: true,
    weapons: 'simple', // чаще берёт то, что бьёт сильнее
    draft: 'weighted', // чаще берёт сильное
    drives: false,
    usesHazards: false,
    crateDrive: true, // ящик рядом — подъедет и заберёт
    crateShot: 0.45,
    zeroIn: [1.6, 1.25, 1], // первый выстрел — заметно хуже, к третьему пристрелялся
  },
  [BOT_LEVEL.HARD]: {
    thinkTime: [0.7, 1.2],
    aimNoise: 1.5,
    powerNoise: 3,
    angleStep: 2,
    powerStep: 2,
    refine: true,
    weapons: 'smart', // выбирает по ситуации: добить, обойти укрытие, сберечь мощное
    draft: 'best', // берёт лучшее
    drives: true, // отъезжает, если цель закрыта
    usesHazards: true, // стреляет по вулканам, если это выгоднее
    crateDrive: true,
    crateShot: 0.5, // а если соперник закрыт — по ящику всегда, когда достаёт
    zeroIn: [1.45, 1.15, 1],
  },
};

export function getBotLevel(level) {
  return BOT_LEVELS[level] ?? BOT_LEVELS[BOT_LEVEL.MEDIUM];
}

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
  },
  [BOT_LEVEL.MEDIUM]: {
    thinkTime: [0.9, 1.5],
    aimNoise: 2.2,
    powerNoise: 4,
    angleStep: 3,
    powerStep: 3,
    refine: true,
    weapons: 'simple', // чаще берёт то, что бьёт сильнее
    draft: 'weighted', // чаще берёт сильное
    drives: false,
    usesHazards: false,
  },
  [BOT_LEVEL.HARD]: {
    thinkTime: [0.7, 1.2],
    aimNoise: 0.45,
    powerNoise: 0.9,
    angleStep: 2,
    powerStep: 2,
    refine: true,
    weapons: 'smart', // выбирает по ситуации: добить, обойти укрытие, сберечь мощное
    draft: 'best', // берёт лучшее
    drives: true, // отъезжает, если цель закрыта
    usesHazards: true, // стреляет по вулканам, если это выгоднее
  },
};

export function getBotLevel(level) {
  return BOT_LEVELS[level] ?? BOT_LEVELS[BOT_LEVEL.MEDIUM];
}

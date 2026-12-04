// Драфт бота: какую карточку взять из общего пула.

import { draftValueOf } from './weaponRoles.js';

/**
 * @param {'random'|'weighted'|'best'} style из уровня бота
 * @returns {number|null} uid карточки
 */
export function pickDraftCard(draft, tank, style, rng) {
  const cards = draft.pool.filter((card) => draft.canPick(card, tank));
  if (cards.length === 0) return null;
  if (style === 'random') return rng.pick(cards).uid;

  const value = (card) => draftValueOf(card.weapon);
  if (style === 'best') {
    // Лучшее, но с лёгким разбросом, чтобы драфты не были одинаковыми.
    const scored = cards.map((card) => ({ card, score: value(card) + rng.range(0, 6) }));
    scored.sort((a, b) => b.score - a.score);
    return scored[0].card.uid;
  }

  // 'weighted': сильное берёт чаще, но не всегда.
  const weights = cards.map((card) => Math.max(4, value(card)) ** 1.5);
  let roll = rng.next() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cards.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return cards[i].uid;
  }
  return cards[cards.length - 1].uid;
}

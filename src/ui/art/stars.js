// Пиксельная звезда 7×7 (SVG): золотая — получена, тёмная — нет.

const STAR = ['...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'];

const rects = STAR.flatMap((row, y) =>
  [...row].map((cell, x) => (cell === '#' ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : '')),
).join('');

function starSvg(filled) {
  return `<svg class="star ${filled ? 'is-filled' : ''}" viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

/** Ряд звёзд: got из total закрашены. */
export function starsHtml(got, total = 3) {
  const stars = Array.from({ length: total }, (_, i) => starSvg(i < got)).join('');
  return `<span class="stars" role="img" aria-label="${got} / ${total}">${stars}</span>`;
}

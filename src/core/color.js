// Работа с цветами для попиксельной отрисовки земли.

/** '#rrggbb' → [r, g, b] */
export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Осветлить (amount > 0) или затемнить (amount < 0) цвет. */
export function shadeRgb([r, g, b], amount) {
  const c = (v) => Math.max(0, Math.min(255, v + amount));
  return [c(r), c(g), c(b)];
}

/**
 * [r, g, b] → одно 32-битное число для Uint32Array поверх ImageData.
 * Байты в памяти идут как R, G, B, A (little-endian), поэтому число собирается «задом наперёд».
 */
export function rgbToPixel([r, g, b]) {
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

export const hexToPixel = (hex, shade = 0) => rgbToPixel(shadeRgb(hexToRgb(hex), shade));

/** Смешать два цвета: t = 0 → первый, t = 1 → второй. Возвращает CSS-строку. */
export function mixHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

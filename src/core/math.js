// Небольшие математические помощники.

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const lerp = (a, b, t) => a + (b - a) * t;

export const degToRad = (deg) => (deg * Math.PI) / 180;

/** Плавное замедление к концу (0 → 1). */
export const easeOutCubic = (t) => 1 - (1 - t) ** 3;

/** Плавный «S»-переход (0 → 1). */
export const smoothstep = (t) => t * t * (3 - 2 * t);

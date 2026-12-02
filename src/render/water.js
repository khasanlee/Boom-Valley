// Полоска воды у нижнего края экрана: светлая кромка и медленно плывущая рябь. Чисто декоративная.

const WATER_HEIGHT = 9; // в пикселях пиксель-арта
const RIPPLES = 16;

export function drawWater(ctx, palette, width, height, time) {
  const top = height - WATER_HEIGHT;

  ctx.fillStyle = palette.water;
  ctx.fillRect(0, top, width, WATER_HEIGHT);
  ctx.fillStyle = palette.waterLight;
  ctx.fillRect(0, top, width, 1);
  ctx.fillStyle = palette.waterDark;
  ctx.fillRect(0, top + 1, width, 1);

  // Рябь: короткие светлые чёрточки; чётные плывут вправо, нечётные влево.
  ctx.fillStyle = palette.waterLight;
  for (let i = 0; i < RIPPLES; i++) {
    const direction = i % 2 === 0 ? 1 : -1;
    const length = 4 + (i * 7) % 8;
    const x = Math.round((((i * 53 + time * 5 * direction) % width) + width) % width);
    const y = top + 3 + (i % 3) * 2;
    ctx.fillRect(x, y, length, 1);
  }
}

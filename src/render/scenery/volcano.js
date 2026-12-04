// Фон «вулкан»: большой конус вулкана с огнём в жерле, дым над ним и острые скалы (Вулканический остров).
import { pixelCircle } from '../pixel.js';

export function drawVolcanoScenery(ctx, palette, width, height) {
  const baseY = Math.round(height * 0.56);
  ctx.fillStyle = palette.farTrees;
  ctx.fillRect(0, baseY, width, height - baseY);

  // Конус вулкана.
  const cx = Math.round(width * (0.62 + Math.random() * 0.12));
  const top = Math.round(height * 0.22);
  const crater = 16;
  for (let y = top; y < baseY; y++) {
    const half = crater + Math.round((y - top) * 1.35);
    ctx.fillRect(cx - half, y, half * 2, 1);
  }
  // Огонь в жерле и потёки лавы.
  ctx.fillStyle = palette.lavaGlow;
  ctx.fillRect(cx - crater + 3, top, crater * 2 - 6, 2);
  for (const dx of [-8, 3, 10]) {
    const length = 10 + Math.floor(Math.random() * 18);
    for (let i = 0; i < length; i++) ctx.fillRect(cx + dx + Math.round(i * (dx > 0 ? 0.5 : -0.5)), top + 2 + i, 1, 1);
  }
  // Дым — стопка неровных клубов.
  for (let i = 0; i < 5; i++) {
    const r = 7 + i * 3;
    pixelCircle(ctx, cx + i * 6 - 4, top - 8 - i * 11, r, i % 2 ? palette.cloudShade : palette.cloud);
  }

  // Ближние острые скалы.
  const midY = Math.round(height * 0.6);
  ctx.fillStyle = palette.midGround;
  ctx.fillRect(0, midY, width, height - midY);
  for (let x = Math.random() * 30; x < width; x += 40 + Math.random() * 70) {
    drawSpire(ctx, Math.round(x), midY + 1, 12 + Math.floor(Math.random() * 26), palette);
  }
}

/** Острая скала: треугольник с тенью справа и контуром. */
function drawSpire(ctx, x, baseY, height, palette) {
  const half = Math.max(3, Math.round(height * 0.32));
  for (let i = 0; i <= height; i++) {
    const w = Math.round((i / height) * half);
    const y = baseY - height + i;
    ctx.fillStyle = palette.pineOutline;
    ctx.fillRect(x - w - 1, y, w * 2 + 3, 1);
    if (w > 0) {
      ctx.fillStyle = palette.pineFoliage;
      ctx.fillRect(x - w, y, w, 1);
      ctx.fillStyle = palette.pineShade;
      ctx.fillRect(x, y, w + 1, 1);
    }
  }
}

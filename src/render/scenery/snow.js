// Фон «снег»: дальние горы со снежными шапками и заснеженные ели (Снежные пики).
import { drawPineGroups, pineColors } from './pines.js';

export function drawSnowScenery(ctx, palette, width, height) {
  // Дальний хребет: ломаная линия из пиков; верхушки — снег.
  const baseY = Math.round(height * 0.55);
  const ridge = new Float32Array(width);
  const peaks = [];
  for (let x = -40; x < width + 80; x += 50 + Math.random() * 70) {
    peaks.push({ x, h: 30 + Math.random() * 70, w: 40 + Math.random() * 50 });
  }
  for (let x = 0; x < width; x++) {
    let top = 0;
    for (const p of peaks) top = Math.max(top, p.h - (Math.abs(x - p.x) / p.w) * p.h);
    ridge[x] = baseY - top;
  }
  for (let x = 0; x < width; x++) {
    const top = Math.round(ridge[x]);
    ctx.fillStyle = palette.farTrees;
    ctx.fillRect(x, top, 1, height - top);
    const peakHeight = baseY - top;
    if (peakHeight > 34) {
      ctx.fillStyle = palette.farSnow; // снег на высоких местах, с неровным краем
      ctx.fillRect(x, top, 1, Math.round(4 + (peakHeight - 34) * 0.25 + ((x * 7) % 3)));
    }
  }

  const midY = Math.round(height * 0.6);
  ctx.fillStyle = palette.midGround;
  ctx.fillRect(0, midY, width, height - midY);
  drawPineGroups(ctx, pineColors(palette), width, midY, { groups: 4, minHeight: 22, spread: 22 });
}

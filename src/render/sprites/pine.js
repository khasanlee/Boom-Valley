// Пиксельная сосна: ствол + несколько ярусов «ёлочкой».
// Рисуется один раз в слой фона, поэтому может быть сколько угодно детальной.

/**
 * @param {CanvasRenderingContext2D} ctx холст низкого разрешения
 * @param {number} x центр дерева
 * @param {number} baseY где ствол касается земли
 * @param {number} height полная высота в пикселях
 * @param {object} colors { foliage, shade, light, outline, trunk, trunkDark } — для силуэта все цвета одинаковые
 */
export function drawPine(ctx, x, baseY, height, colors) {
  x = Math.round(x);
  baseY = Math.round(baseY);

  const trunkHeight = Math.max(2, Math.round(height * 0.16));
  const trunkWidth = height > 34 ? 3 : 2;
  const top = baseY - height;
  const foliageBottom = baseY - trunkHeight + 1;
  const foliageHeight = foliageBottom - top;

  // Ствол
  ctx.fillStyle = colors.trunk;
  ctx.fillRect(x - Math.floor(trunkWidth / 2), foliageBottom - 1, trunkWidth, trunkHeight + 1);
  ctx.fillStyle = colors.trunkDark;
  ctx.fillRect(x - Math.floor(trunkWidth / 2) + trunkWidth - 1, foliageBottom - 1, 1, trunkHeight + 1);

  // Ярусы: каждый следующий шире; соседние перекрываются — получается «ёлочка».
  const tiers = height > 40 ? 5 : height > 22 ? 4 : 3;
  const step = foliageHeight / (tiers + 0.4);
  const tierHeight = step * 1.4;
  const maxHalf = Math.max(2, Math.round(height * 0.27));

  // Для каждой строки находим самую широкую полуширину и ярус, к которому она относится.
  const rows = [];
  for (let i = 0; i < tiers; i++) {
    const tierTop = top + i * step;
    const half = maxHalf * (0.45 + (0.55 * (i + 1)) / tiers);
    for (let y = Math.round(tierTop); y < Math.min(foliageBottom, tierTop + tierHeight); y++) {
      const t = (y - tierTop) / tierHeight;
      const start = i === 0 ? 0 : half * 0.3;
      const rowHalf = Math.round(start + (half - start) * t);
      const index = y - top;
      if (!rows[index] || rows[index].half <= rowHalf) rows[index] = { half: rowHalf, t, tier: i };
    }
  }

  rows.forEach((row, index) => {
    if (!row) return;
    const y = top + index;
    const next = rows[index + 1];
    const tierEdge = next && next.tier !== row.tier; // нижняя кромка яруса — тень
    for (let dx = -row.half; dx <= row.half; dx++) {
      let color = colors.foliage;
      if (Math.abs(dx) === row.half) color = colors.outline;
      else if (tierEdge) color = colors.shade;
      else if (dx > row.half * 0.3) color = colors.shade;
      else if (dx < -row.half * 0.35 && row.t < 0.6) color = colors.light;
      ctx.fillStyle = color;
      ctx.fillRect(x + dx, y, 1, 1);
    }
  });

  // Макушка
  ctx.fillStyle = colors.outline;
  ctx.fillRect(x, top - 1, 1, 1);
}

// Фон «лес»: дальний ряд бледных сосен-силуэтов и ближние группы детальных сосен (Зелёные холмы).
import { drawPine } from '../sprites/pine.js';

export function drawPinesScenery(ctx, palette, width, height) {
  // Дальний лес — сплошной ряд маленьких сосен одного цвета.
  const farY = Math.round(height * 0.5);
  const silhouette = solidColors(palette.farTrees);
  ctx.fillStyle = palette.farTrees;
  ctx.fillRect(0, farY, width, height - farY);
  for (let x = -4; x < width + 8; x += 5 + Math.floor(Math.random() * 6)) {
    drawPine(ctx, x, farY + Math.floor(Math.random() * 3), 9 + Math.floor(Math.random() * 13), silhouette);
  }

  // Ближний лес — группы детальных сосен на своей полосе земли.
  const midY = Math.round(height * 0.58);
  ctx.fillStyle = palette.midGround;
  ctx.fillRect(0, midY, width, height - midY);
  drawPineGroups(ctx, pineColors(palette), width, midY, { groups: 5, minHeight: 26, spread: 26 });
}

/** Группы сосен вдоль линии baseY. */
export function drawPineGroups(ctx, colors, width, baseY, { groups, minHeight, spread }) {
  for (let g = 0; g < groups; g++) {
    const center = ((g + 0.5) / groups) * width + (Math.random() - 0.5) * 50;
    const count = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const x = center + (i - count / 2) * (10 + Math.random() * 6);
      drawPine(ctx, x, baseY + 1 + Math.floor(Math.random() * 3), minHeight + Math.floor(Math.random() * spread), colors);
    }
  }
}

export function pineColors(palette) {
  return {
    foliage: palette.pineFoliage,
    shade: palette.pineShade,
    light: palette.pineLight,
    outline: palette.pineOutline,
    trunk: palette.trunk,
    trunkDark: palette.trunkDark,
  };
}

/** Все части дерева одного цвета — силуэт. */
export function solidColors(color) {
  return { foliage: color, shade: color, light: color, outline: color, trunk: color, trunkDark: color };
}

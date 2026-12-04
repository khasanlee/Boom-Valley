// Фон «руины»: силуэты домов с горящими окнами, ближние разрушенные стены (Ночные руины).

export function drawRuinsScenery(ctx, palette, width, height) {
  const farY = Math.round(height * 0.54);
  drawSkyline(ctx, palette.farTrees, palette.windows, width, height, farY, { minH: 30, maxH: 110, lit: 0.22 });

  const midY = Math.round(height * 0.6);
  drawSkyline(ctx, palette.midGround, palette.windows, width, height, midY, { minH: 14, maxH: 46, lit: 0.08, broken: true });
}

/** Ряд домов: прямоугольники разной высоты; окна 2×2 через одно; у руин обломанный верх. */
function drawSkyline(ctx, color, windowColor, width, height, baseY, { minH, maxH, lit, broken = false }) {
  ctx.fillStyle = color;
  ctx.fillRect(0, baseY, width, height - baseY);

  let x = -10;
  while (x < width) {
    const w = 18 + Math.floor(Math.random() * 34);
    const h = minH + Math.floor(Math.random() * (maxH - minH));
    const top = baseY - h;
    ctx.fillStyle = color;
    ctx.fillRect(x, top, w, h);

    if (broken) {
      // Обломанный верх: зубцы разной высоты.
      for (let i = 0; i < w; i += 3) {
        const tooth = Math.floor(Math.random() * 6);
        ctx.fillRect(x + i, top - tooth, 3, tooth);
      }
    } else if (Math.random() < 0.4) {
      ctx.fillRect(x + Math.floor(w / 2) - 1, top - 6, 2, 6); // антенна
    }

    // Окна.
    for (let wy = top + 4; wy < baseY - 4; wy += 6) {
      for (let wx = x + 3; wx < x + w - 3; wx += 5) {
        if (Math.random() < lit) {
          ctx.fillStyle = windowColor;
          ctx.fillRect(wx, wy, 2, 2);
        }
      }
    }
    x += w + Math.floor(Math.random() * 6);
  }
}

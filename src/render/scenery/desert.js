// Фон «пустыня»: дальние столовые горы (плоские вершины) и кактусы (Пустынный каньон).

export function drawDesertScenery(ctx, palette, width, height) {
  // Дальние столовые горы: трапеции с плоским верхом и пологими склонами.
  const farY = Math.round(height * 0.52);
  ctx.fillStyle = palette.farTrees;
  ctx.fillRect(0, farY, width, height - farY);
  for (let x = -20; x < width; x += 70 + Math.floor(Math.random() * 90)) {
    const top = farY - 18 - Math.floor(Math.random() * 46);
    const flat = 24 + Math.floor(Math.random() * 60);
    for (let y = top; y < farY; y++) {
      const spread = Math.round((y - top) * 0.6); // склоны расширяются книзу
      ctx.fillRect(x - spread, y, flat + spread * 2, 1);
    }
  }

  // Ближняя полоса и кактусы.
  const midY = Math.round(height * 0.6);
  ctx.fillStyle = palette.midGround;
  ctx.fillRect(0, midY, width, height - midY);
  for (let x = 10 + Math.random() * 30; x < width; x += 34 + Math.random() * 60) {
    drawCactus(ctx, Math.round(x), midY + 2, 16 + Math.floor(Math.random() * 20), palette);
  }
}

/** Кактус-«канделябр»: ствол и одна-две руки. */
function drawCactus(ctx, x, baseY, height, palette) {
  const top = baseY - height;
  const body = (cx, y0, y1) => {
    ctx.fillStyle = palette.pineOutline;
    ctx.fillRect(cx - 2, y0, 5, y1 - y0);
    ctx.fillStyle = palette.pineFoliage;
    ctx.fillRect(cx - 1, y0 + 1, 3, y1 - y0 - 1);
    ctx.fillStyle = palette.pineLight;
    ctx.fillRect(cx - 1, y0 + 2, 1, y1 - y0 - 3);
  };
  body(x, top, baseY);
  // Руки: горизонтальное «колено» и вертикаль вверх.
  const arms = height > 22 ? [-1, 1] : [Math.random() < 0.5 ? -1 : 1];
  for (const side of arms) {
    const elbowY = top + Math.round(height * (0.35 + Math.random() * 0.25));
    const armX = x + side * 5;
    ctx.fillStyle = palette.pineOutline;
    ctx.fillRect(Math.min(x, armX) - 1, elbowY, 7, 4);
    ctx.fillStyle = palette.pineFoliage;
    ctx.fillRect(Math.min(x, armX), elbowY + 1, 5, 2);
    body(armX, elbowY - Math.round(height * 0.3), elbowY + 3);
  }
}

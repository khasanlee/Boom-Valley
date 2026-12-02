// Фон: небо, солнце с лучами, дальние холмы и облака, которые плывут по ветру.
// Фон чисто декоративный и на игру не влияет.

const CLOUD_COUNT = 6;
// Облако — несколько кругов: [смещение x, смещение y, радиус].
const CLOUD_SHAPE = [
  [0, 0, 22],
  [24, -12, 28],
  [54, -4, 24],
  [78, 4, 18],
  [36, 8, 22],
];

export class Background {
  constructor(palette, width, height) {
    this.palette = palette;
    this.width = width;
    this.height = height;
    this.clouds = Array.from({ length: CLOUD_COUNT }, () => ({
      x: Math.random() * width,
      y: 40 + Math.random() * height * 0.28,
      scale: 0.6 + Math.random() * 0.7,
      depth: 0.5 + Math.random() * 0.8, // дальние облака двигаются медленнее
    }));
    this.farHills = createFarHills(width, height);
    this.skyGradient = null;
  }

  /** Облака плывут по ветру. */
  update(dt, windAccel) {
    for (const cloud of this.clouds) {
      // Небольшая базовая скорость, чтобы облака не стояли даже при слабом ветре.
      const speed = windAccel * 0.8 + Math.sign(windAccel || 1) * 6;
      cloud.x += speed * cloud.depth * dt;
      const span = this.width + 200;
      if (cloud.x > this.width + 100) cloud.x -= span;
      if (cloud.x < -100) cloud.x += span;
    }
  }

  draw(ctx, time) {
    const { palette, width, height } = this;

    if (!this.skyGradient) {
      this.skyGradient = ctx.createLinearGradient(0, 0, 0, height);
      this.skyGradient.addColorStop(0, palette.skyTop);
      this.skyGradient.addColorStop(1, palette.skyBottom);
    }
    ctx.fillStyle = this.skyGradient;
    ctx.fillRect(0, 0, width, height);

    drawSun(ctx, width * 0.82, height * 0.17, palette.sun, time);

    // Дальние холмы в два слоя.
    drawHillLayer(ctx, this.farHills.back, palette.farHillsShade, width, height);
    drawHillLayer(ctx, this.farHills.front, palette.farHills, width, height);

    for (const cloud of this.clouds) drawCloud(ctx, cloud, palette.cloud);
  }
}

function drawSun(ctx, x, y, color, time) {
  ctx.save();
  ctx.translate(x, y);

  // Лучи медленно вращаются.
  ctx.rotate(time * 0.15);
  ctx.fillStyle = 'rgba(255, 230, 110, 0.35)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.beginPath();
    ctx.moveTo(-7, -50);
    ctx.lineTo(0, -78);
    ctx.lineTo(7, -50);
    ctx.closePath();
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(240, 160, 40, 0.7)';
  ctx.stroke();
  ctx.restore();
}

function drawCloud(ctx, cloud, color) {
  ctx.save();
  ctx.translate(cloud.x, cloud.y);
  ctx.scale(cloud.scale, cloud.scale);

  // Сначала «тень-обводка», потом белые круги сверху.
  ctx.fillStyle = 'rgba(70, 120, 180, 0.25)';
  for (const [x, y, r] of CLOUD_SHAPE) {
    ctx.beginPath();
    ctx.arc(x, y + 4, r + 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = color;
  for (const [x, y, r] of CLOUD_SHAPE) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function createFarHills(width, height) {
  const layer = (baseY, amp, freq, phase) => {
    const points = [];
    for (let x = 0; x <= width; x += 16) {
      const y =
        baseY +
        Math.sin((x / width) * Math.PI * 2 * freq + phase) * amp +
        Math.sin((x / width) * Math.PI * 2 * freq * 2.3 + phase * 1.7) * amp * 0.35;
      points.push([x, y]);
    }
    return points;
  };
  const r = Math.random() * Math.PI * 2;
  return {
    back: layer(height * 0.46, height * 0.05, 1.6, r),
    front: layer(height * 0.53, height * 0.045, 2.2, r + 2),
  };
}

function drawHillLayer(ctx, points, color, width, height) {
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

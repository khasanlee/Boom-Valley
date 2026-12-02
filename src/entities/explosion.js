// Взрыв: анимация огненного шара и разлетающиеся комья земли/искры.
// На игру не влияет — только картинка. Воронку в земле вырезает игра в момент взрыва.

const PARTICLE_GRAVITY = 500;
const FIRE_COLORS = ['#ffb703', '#ff7b00', '#fff3b0'];

export class Explosion {
  constructor({ x, y, radius, dirtColors }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.age = 0;
    this.duration = 0.55;
    this.particles = createParticles(x, y, radius, dirtColors);
  }

  update(dt) {
    this.age += dt;
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.vy += PARTICLE_GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
  }

  get progress() {
    return Math.min(1, this.age / this.duration);
  }

  get done() {
    return this.age >= this.duration && this.particles.every((p) => p.life <= 0);
  }
}

function createParticles(x, y, radius, dirtColors) {
  const count = Math.round(10 + radius * 0.5);
  const particles = [];
  for (let i = 0; i < count; i++) {
    // Летят в основном вверх и в стороны.
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
    const speed = 120 + Math.random() * radius * 7;
    const isFire = Math.random() < 0.35;
    const colors = isFire ? FIRE_COLORS : dirtColors;
    const life = 0.5 + Math.random() * 0.6;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2 + Math.random() * 3.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      life,
      maxLife: life,
    });
  }
  return particles;
}

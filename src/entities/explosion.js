// Взрыв и похожие эффекты: анимация и разлетающиеся частицы.
// На игру не влияет — только картинка. Воронку в земле вырезает игра в момент взрыва.
//
// style: 'blast' — огненный взрыв; 'iceBlast' — ледяной взрыв (Ледяной снаряд); 'dust' — облако земли (Насыпь); 'teleport' — вспышка телепорта;
//        'wave' — кольцо ударной волны; 'ice' — осколки льда; 'feathers' — перья (курица);
//        'shield' — лопнувший щит; 'repair' — искры ремонта; 'frost' — ледяная звезда (Ледяной снаряд).

const PARTICLE_GRAVITY = 500;
const FIRE_COLORS = ['#f6d58e', '#ef9a5c', '#e8625a'];
const TELEPORT_COLORS = ['#7fd3e0', '#b48ce0', '#f8f8f1'];
const WAVE_COLORS = ['#f8f8f1', '#c5d3cc'];
const ICE_COLORS = ['#ffffff', '#d6ecf5', '#a9d3e6'];
const FEATHER_COLORS = ['#ffffff', '#f3ecdc', '#f6d58e'];
const SHIELD_COLORS = ['#7fd3e0', '#d6f3f7', '#f8f8f1'];
const REPAIR_COLORS = ['#9be39b', '#f6d58e', '#f8f8f1'];

export class Explosion {
  constructor({ x, y, radius, dirtColors, style = 'blast' }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.style = style;
    this.age = 0;
    this.duration = style === 'teleport' ? 0.7 : 0.55;
    // Цвета частиц: [«огонь», «земля»] для каждого стиля.
    const colors = {
      blast: [FIRE_COLORS, dirtColors],
      dust: [dirtColors, dirtColors],
      teleport: [TELEPORT_COLORS, TELEPORT_COLORS],
      wave: [WAVE_COLORS, dirtColors],
      ice: [ICE_COLORS, ICE_COLORS],
      frost: [ICE_COLORS, ICE_COLORS],
      iceBlast: [ICE_COLORS, dirtColors],
      feathers: [FEATHER_COLORS, FEATHER_COLORS],
      shield: [SHIELD_COLORS, SHIELD_COLORS],
      repair: [REPAIR_COLORS, REPAIR_COLORS],
    };
    this.particles = createParticles(x, y, radius, ...colors[style]);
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

function createParticles(x, y, radius, fireColors, dirtColors) {
  const count = Math.round(10 + radius * 0.5);
  const particles = [];
  for (let i = 0; i < count; i++) {
    // Летят в основном вверх и в стороны.
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
    const speed = 120 + Math.random() * radius * 7;
    const isFire = Math.random() < 0.35;
    const colors = isFire ? fireColors : dirtColors;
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

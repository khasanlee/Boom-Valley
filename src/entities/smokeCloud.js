// Облако Дымовой завесы. Висит до конца следующего хода, потом тает.
// Танк, чей центр внутри облака, «ослеп» (см. Game.isBlinded) — пока не выедет наружу.
// Облако собрано из клубков: они медленно колышутся, а по краям видно, где дым кончается.

const GROW_TIME = 0.6; // облако разрастается, сек
const FADE_TIME = 1; // и тает, сек
const PUFFS = 11;

export class SmokeCloud {
  /** @param {{x:number, y:number, radius:number, turn:number}} options turn — ход, в который поставили дым */
  constructor({ x, y, radius, turn }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.turn = turn;
    this.age = 0;
    this.fade = null; // сколько ещё таять, сек (null — не тает)
    // Клубки: центр, по кругу вокруг и чуть ниже — облако «сидит» на земле.
    this.puffs = Array.from({ length: PUFFS }, (_, i) => {
      const angle = (i / PUFFS) * Math.PI * 2 + Math.random() * 0.4;
      const far = i === 0 ? 0 : 0.35 + Math.random() * 0.3;
      return {
        dx: Math.cos(angle) * radius * far,
        dy: Math.sin(angle) * radius * far * 0.7,
        size: radius * (i === 0 ? 0.62 : 0.38 + Math.random() * 0.14),
        phase: Math.random() * Math.PI * 2,
      };
    });
  }

  /** 0..1 — насколько облако «есть»: растёт в начале, тает в конце. */
  get strength() {
    const grow = Math.min(1, this.age / GROW_TIME);
    return this.fade === null ? grow : grow * Math.max(0, this.fade / FADE_TIME);
  }

  get done() {
    return this.fade !== null && this.fade <= 0;
  }

  covers(x, y) {
    return this.fade === null && Math.hypot(x - this.x, y - this.y) < this.radius;
  }

  fadeOut() {
    this.fade ??= FADE_TIME;
  }

  update(dt) {
    this.age += dt;
    if (this.fade !== null) this.fade -= dt;
  }
}

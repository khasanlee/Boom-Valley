// Всплывающий текст над танком (например, «-25» при попадании). Поднимается и тает.

export class FloatingText {
  constructor({ x, y, text, color }) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.age = 0;
    this.duration = 1.2;
  }

  update(dt) {
    this.age += dt;
    this.y -= 28 * dt;
  }

  get progress() {
    return Math.min(1, this.age / this.duration);
  }

  get done() {
    return this.age >= this.duration;
  }
}

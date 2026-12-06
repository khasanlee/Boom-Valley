// Мелкие частицы «для красоты»: пыль из-под гусениц, дымок из ствола, брызги воды.
// На игру не влияют и ход не задерживают — живут сами по себе и тают.
//
// Частица бывает двух видов:
//   dot  — точка (1–2 пикселя), летит и падает под действием тяжести;
//   puff — клубок дыма или пыли: растёт, замедляется и тает.

import { TANK } from '../config.js';

const FIRE = ['#fffaf0', '#f6d58e', '#ef9a5c'];
const HALF = TANK.width / 2;
const SMOKE = ['#c5d3cc', '#a9b5ae'];

export class Particles {
  constructor() {
    this.list = [];
  }

  /**
   * @param {{x:number, y:number, vx?:number, vy?:number, life:number, color:string,
   *   kind?:'dot'|'puff', size?:number, grow?:number, gravity?:number, drag?:number, alpha?:number}} p
   *   size — размер точки или начальный радиус клубка (в пикселях холста); grow — рост радиуса, px/с;
   *   drag — торможение (0 — нет, 3 — быстро останавливается)
   */
  emit(p) {
    this.list.push({ vx: 0, vy: 0, kind: 'dot', size: 1, grow: 0, gravity: 0, drag: 0, alpha: 1, ...p, age: 0 });
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      const slow = Math.max(0, 1 - p.drag * dt);
      p.vx *= slow;
      p.vy = p.vy * slow + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  clear() {
    this.list = [];
  }

  // ─── Готовые эффекты ───

  /** Пыль из-под гусениц: летит назад и чуть вверх. dir — куда едет танк. */
  trackDust(x, y, dir, colors) {
    for (let i = 0; i < 2; i++) {
      this.emit({
        kind: 'puff',
        x: x - dir * (HALF - 2 + Math.random() * 6),
        y: y - 2 - Math.random() * 3,
        vx: -dir * (20 + Math.random() * 30),
        vy: -10 - Math.random() * 20,
        drag: 3,
        size: 1.5,
        grow: 5,
        life: 0.45 + Math.random() * 0.3,
        alpha: 0.95,
        color: pick(colors),
      });
    }
  }

  /** Танк приземлился: пыль расходится в обе стороны. strength 0..1 — насколько сильно ударился. */
  landingDust(x, y, colors, strength = 1) {
    const count = 4 + Math.round(strength * 6);
    for (let i = 0; i < count; i++) {
      const dir = i % 2 === 0 ? -1 : 1;
      this.emit({
        kind: 'puff',
        x: x + dir * (HALF + Math.random() * 10),
        y: y - 2,
        vx: dir * (30 + Math.random() * 70 * strength),
        vy: -8 - Math.random() * 25,
        drag: 3.5,
        size: 1.5 + Math.random(),
        grow: 6,
        life: 0.55 + Math.random() * 0.35,
        alpha: 0.95,
        color: pick(colors),
      });
    }
  }

  /** Выстрел: вспышка у дула и дымок, уходящий по направлению ствола. dx, dy — направление ствола. */
  muzzle(x, y, dx, dy) {
    this.emit({ kind: 'puff', x: x + dx * 6, y: y + dy * 6, life: 0.12, size: 4, grow: 12, color: FIRE[2] });
    this.emit({ kind: 'puff', x: x + dx * 4, y: y + dy * 4, life: 0.1, size: 3, grow: 8, color: FIRE[0] });
    for (let i = 0; i < 4; i++) {
      const speed = 40 + Math.random() * 60;
      this.emit({
        kind: 'puff',
        x: x + dx * 6,
        y: y + dy * 6,
        vx: dx * speed + (Math.random() - 0.5) * 20,
        vy: dy * speed + (Math.random() - 0.5) * 20 - 10,
        drag: 4,
        size: 1.5,
        grow: 6,
        life: 0.5 + Math.random() * 0.4,
        alpha: 0.7,
        color: pick(SMOKE),
      });
    }
    for (let i = 0; i < 3; i++) {
      const speed = 120 + Math.random() * 120;
      const spread = (Math.random() - 0.5) * 0.8;
      this.emit({
        x: x + dx * 4,
        y: y + dy * 4,
        vx: (dx - dy * spread) * speed,
        vy: (dy + dx * spread) * speed,
        gravity: 300,
        life: 0.25 + Math.random() * 0.15,
        color: pick(FIRE),
      });
    }
  }

  /** Снаряд упал в воду (или лаву) внизу экрана: столбик брызг и кольцо пены. */
  splash(x, y, colors) {
    for (let i = 0; i < 20; i++) {
      this.emit({
        x: x + (Math.random() - 0.5) * 12,
        y,
        vx: (Math.random() - 0.5) * 140,
        vy: -140 - Math.random() * 220,
        gravity: 800,
        size: Math.random() < 0.5 ? 2 : 1,
        life: 0.6 + Math.random() * 0.3,
        color: pick(colors),
      });
    }
    for (const dir of [-1, 1]) {
      this.emit({ kind: 'puff', x: x + dir * 6, y: y + 2, vx: dir * 60, drag: 3, size: 2, grow: 6, life: 0.55, alpha: 0.9, color: colors[0] });
    }
  }
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

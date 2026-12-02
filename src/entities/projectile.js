// Снаряд: позиция, скорость, сила взрыва и хвост (след) для отрисовки.
//
// mode — как снаряд сейчас движется: 'fly' (летит), 'roll' (катится), 'tunnel' (роет землю).
// data — место для особых данных оружия (число отскоков, «это бомбочка кассеты» и т.п.).

const TRAIL_LENGTH = 40; // сколько последних точек хранить для следа

export class Projectile {
  constructor({ x, y, vx, vy, owner, weapon, radius, damage, look, data }) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.owner = owner; // танк, который выстрелил
    this.weapon = weapon;
    this.radius = radius ?? weapon.explosionRadius;
    this.damage = damage ?? weapon.damage;
    this.look = look ?? weapon.look;
    this.mode = 'fly';
    this.data = { ...data };
    this.age = 0;
    this.alive = true;
    this.trail = [];
  }

  /**
   * Один шаг физики: ветер толкает по горизонтали, гравитация тянет вниз.
   * Возвращает точку, где снаряд был до шага, — для проверки столкновений на отрезке.
   */
  step(dt, gravity, windAccel) {
    const from = { x: this.x, y: this.y };
    this.vx += windAccel * dt;
    this.vy += gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.age += dt;

    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > TRAIL_LENGTH) this.trail.shift();

    return from;
  }
}

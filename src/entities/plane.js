// Самолёт для авиаударов: пролетает слева направо над полем
// и сбрасывает бомбу над каждой точкой из drops.

const SPEED = 420; // px/s
export const ALTITUDE = 46; // высота полёта от верха экрана, px
const MARGIN = 80; // самолёт появляется и исчезает за краем экрана

export class Plane {
  /**
   * @param {{drops: number[], worldWidth: number, onDrop: (x:number, y:number, index:number) => void}} options
   *   drops — где сбросить бомбы (x); onDrop вызывается над каждой точкой
   */
  constructor({ drops, worldWidth, onDrop }) {
    this.x = -MARGIN;
    this.y = ALTITUDE;
    this.drops = [...drops].sort((a, b) => a - b);
    this.nextDrop = 0;
    this.worldWidth = worldWidth;
    this.onDrop = onDrop;
    this.done = false;
  }

  update(dt) {
    this.x += SPEED * dt;
    while (this.nextDrop < this.drops.length && this.x >= this.drops[this.nextDrop]) {
      this.onDrop(this.drops[this.nextDrop], this.y + 14, this.nextDrop);
      this.nextDrop += 1;
    }
    if (this.x > this.worldWidth + MARGIN) this.done = true;
  }
}

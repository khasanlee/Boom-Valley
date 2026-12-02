// Самолёт для «Атомной бомбы»: пролетает слева направо над полем
// и сбрасывает бомбу, когда оказывается над целью.

const SPEED = 420; // px/s
const ALTITUDE = 46; // высота полёта от верха экрана, px
const MARGIN = 80; // самолёт появляется и исчезает за краем экрана

export class Plane {
  constructor({ targetX, worldWidth, onDrop }) {
    this.x = -MARGIN;
    this.y = ALTITUDE;
    this.targetX = targetX;
    this.worldWidth = worldWidth;
    this.onDrop = onDrop;
    this.dropped = false;
    this.done = false;
  }

  update(dt) {
    this.x += SPEED * dt;
    if (!this.dropped && this.x >= this.targetX) {
      this.dropped = true;
      this.onDrop(this.targetX, this.y + 14);
    }
    if (this.x > this.worldWidth + MARGIN) this.done = true;
  }
}

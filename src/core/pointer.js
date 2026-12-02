// Мышь над игровым полем: позиция в координатах мира и левая кнопка.
// Canvas растянут под размер окна, поэтому экранные координаты пересчитываются в игровые.

export class Pointer {
  /**
   * @param {HTMLElement} element canvas игры
   * @param {{width:number, height:number}} world размер игрового мира
   */
  constructor(element, world) {
    this.element = element;
    this.world = world;
    this.x = 0;
    this.y = 0;
    this.inside = false; // курсор над полем
    this.down = false; // левая кнопка зажата
    this.pressed = false; // нажатие ещё не обработано игрой
    this.wheel = 0; // прокрутка колеса: < 0 — вверх, > 0 — вниз (ещё не обработана)

    element.addEventListener('pointermove', (event) => this.updatePosition(event));
    element.addEventListener('pointerenter', (event) => this.updatePosition(event));
    element.addEventListener('pointerleave', () => {
      this.inside = false;
    });

    element.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      this.updatePosition(event);
      this.down = true;
      this.pressed = true;
      // Кнопку отпустят даже за пределами поля — событие всё равно придёт сюда.
      element.setPointerCapture(event.pointerId);
    });
    element.addEventListener('pointerup', (event) => {
      if (event.button === 0) this.down = false;
    });
    element.addEventListener('pointercancel', () => {
      this.down = false;
    });
    element.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault(); // колесо меняет оружие, страница не прокручивается
        this.wheel += Math.sign(event.deltaY);
      },
      { passive: false },
    );
    window.addEventListener('blur', () => {
      this.down = false;
    });
  }

  updatePosition(event) {
    const rect = this.element.getBoundingClientRect();
    const rx = (event.clientX - rect.left) / rect.width;
    const ry = (event.clientY - rect.top) / rect.height;
    this.x = rx * this.world.width;
    this.y = ry * this.world.height;
    this.inside = rx >= 0 && rx <= 1 && ry >= 0 && ry <= 1;
  }

  /** Было ли нажатие; после проверки нажатие считается обработанным. */
  consumePressed() {
    const was = this.pressed;
    this.pressed = false;
    return was;
  }

  /** Прокрутка колеса с прошлой проверки: -1, 0 или 1. */
  consumeWheel() {
    const value = Math.sign(this.wheel);
    this.wheel = 0;
    return value;
  }

  clearPressed() {
    this.pressed = false;
    this.wheel = 0;
  }
}

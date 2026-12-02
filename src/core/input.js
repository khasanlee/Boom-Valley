// Клавиатура: какие клавиши зажаты сейчас и какие были нажаты (один раз).

// Клавиши, которые игра забирает себе, чтобы страница не прокручивалась
// и ползунки на панели не реагировали на стрелки.
const GAME_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);

export class Input {
  constructor(target = window) {
    this.down = new Set(); // зажатые сейчас
    this.pressed = new Set(); // нажатые и ещё не обработанные

    target.addEventListener('keydown', (event) => {
      if (GAME_KEYS.has(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.down.add(event.code);
    });
    target.addEventListener('keyup', (event) => this.down.delete(event.code));
    // Если окно потеряло фокус, отпускаем все клавиши, иначе ствол «залипнет».
    window.addEventListener('blur', () => this.down.clear());
  }

  isDown(code) {
    return this.down.has(code);
  }

  get isShiftDown() {
    return this.isDown('ShiftLeft') || this.isDown('ShiftRight');
  }

  /** Было ли нажатие; после проверки нажатие считается обработанным. */
  consumePressed(code) {
    const was = this.pressed.has(code);
    this.pressed.delete(code);
    return was;
  }

  /** Забыть нажатия, сделанные, пока игрок не мог действовать (например, во время полёта снаряда). */
  clearPressed() {
    this.pressed.clear();
  }
}

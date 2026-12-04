// Полноэкранные экраны поверх игры: главное меню, «Как играть», «Настройки».
// Одновременно открыт только один. Пока открыт любой — поле скрыто, а партия стоит на паузе.

export class Screens {
  /** @param {Record<string, {show: () => void, hide: () => void}>} screens экраны по именам */
  constructor(screens) {
    this.screens = screens;
    this.current = null; // имя открытого экрана или null
  }

  get isOpen() {
    return this.current !== null;
  }

  show(name) {
    for (const [key, screen] of Object.entries(this.screens)) {
      if (key === name) screen.show();
      else screen.hide();
    }
    this.current = name;
    document.body.classList.add('in-menu');
  }

  close() {
    for (const screen of Object.values(this.screens)) screen.hide();
    this.current = null;
    document.body.classList.remove('in-menu');
  }
}

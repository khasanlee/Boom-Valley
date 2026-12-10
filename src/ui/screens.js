// Полноэкранные экраны поверх игры: главное меню, «Аркада», «Как играть», «Настройки».
// Одновременно открыт только один. Пока открыт любой — поле скрыто, а партия стоит на паузе,
// а за экраном видна ночная долина (scene).

export class Screens {
  /**
   * @param {Record<string, {show: () => void, hide: () => void}>} screens экраны по именам
   * @param {{start: () => void, stop: () => void}} scene фон за экранами
   */
  constructor(screens, scene) {
    this.screens = screens;
    this.scene = scene;
    this.current = null; // имя открытого экрана или null
  }

  get isOpen() {
    return this.current !== null;
  }

  /** Открыть экран; args передаются в его show (например, какой уровень аркады выбрать). */
  show(name, ...args) {
    for (const [key, screen] of Object.entries(this.screens)) {
      if (key === name) screen.show(...args);
      else screen.hide();
    }
    this.current = name;
    document.body.classList.add('in-menu');
    this.scene.start();
  }

  close() {
    for (const screen of Object.values(this.screens)) screen.hide();
    this.current = null;
    document.body.classList.remove('in-menu');
    this.scene.stop();
  }
}

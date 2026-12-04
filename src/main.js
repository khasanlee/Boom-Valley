// Точка входа: собирает игру из модулей и запускает игровой цикл.

import '@fontsource/jetbrains-mono/400.css'; // запасной шрифт, пока нет Hork Beans
import '@fontsource/jetbrains-mono/700.css';
import './styles/fonts.css';
import './styles/main.css';

import { PHYSICS, WORLD } from './config.js';
import { startGameLoop } from './core/gameLoop.js';
import { Input } from './core/input.js';
import { Pointer } from './core/pointer.js';
import { createRandom } from './core/random.js';
import { Bot } from './game/ai/bot.js';
import { Game } from './game/game.js';
import { applyTranslations } from './i18n/i18n.js';
import { resolveMap } from './maps/index.js';
import { Renderer } from './render/renderer.js';
import { ArsenalPanel } from './ui/arsenalPanel.js';
import { DraftScreen } from './ui/draftScreen.js';
import { GameOverScreen } from './ui/gameOverScreen.js';
import { Hud } from './ui/hud.js';
import { Scoreboard } from './ui/scoreboard.js';
import { installWoodArt } from './ui/art/woodArt.js';
import { MainMenu } from './ui/mainMenu.js';
import { Topbar } from './ui/topbar.js';
import { OPPONENT, loadSettings, saveSettings } from './settings.js';

installWoodArt(); // деревянные таблички для кнопок и панелей

const canvas = document.getElementById('game-canvas');
const input = new Input();
const pointer = new Pointer(canvas, WORLD);
const renderer = new Renderer(canvas);

// Настройки партии выбираются в главном меню и запоминаются.
const settings = loadSettings();

let game = null;
let bot = null; // компьютерный соперник (если выбран в меню) — играет за второй танк
newGame();

/** Новая партия с текущими настройками. */
function newGame() {
  const { mode, weaponMode, mapId, opponent, botLevel } = settings;
  const rng = createRandom();
  game = new Game({ map: resolveMap(mapId, rng), mode, weaponMode, input, pointer, rng });
  bot = opponent === OPPONENT.BOT ? new Bot({ game, tank: game.tanks[1], level: botLevel }) : null;
}

// Главное меню. Пока оно открыто, партия стоит на паузе.
let hasStarted = false; // была ли уже начата партия — тогда в меню есть «Продолжить»
const menu = new MainMenu(document.getElementById('menu'), {
  settings,
  onChange: () => saveSettings(settings),
  canContinue: () => hasStarted && !game.isGameOver,
  onStart: () => {
    hasStarted = true;
    newGame();
    menu.hide();
  },
  onContinue: () => menu.hide(),
});
const openMenu = () => {
  input.clearPressed();
  pointer.clearPressed();
  menu.show();
};
window.addEventListener('keydown', (event) => {
  if (event.code !== 'Escape') return;
  if (menu.visible) {
    if (hasStarted && !game.isGameOver) menu.hide();
  } else {
    openMenu();
  }
});

const getGame = () => game;
const ui = [
  new Topbar(document, { getGame, onNewGame: newGame, onMenu: openMenu }),
  new Hud(document, { getGame }),
  new ArsenalPanel(document, { getGame }),
  new DraftScreen(document.getElementById('draft'), { getGame }),
  new Scoreboard(document.getElementById('scoreboard'), { getGame }),
  new GameOverScreen(document.getElementById('game-over'), { getGame, onPlayAgain: newGame, onMenu: openMenu }),
];

applyTranslations();
menu.show();

startGameLoop({
  fixedDt: PHYSICS.fixedDt,
  update: (dt) => {
    if (menu.visible) return;
    bot?.update(dt);
    game.update(dt);
  },
  render: (dt) => {
    if (menu.visible) return; // поле скрыто меню — не тратим время на отрисовку
    renderer.render(game, dt);
    for (const part of ui) part.update();
  },
});

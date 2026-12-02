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
import { Game } from './game/game.js';
import { WIN_MODE } from './game/rules.js';
import { applyTranslations } from './i18n/i18n.js';
import { getMap } from './maps/index.js';
import { Renderer } from './render/renderer.js';
import { GameOverScreen } from './ui/gameOverScreen.js';
import { Hud } from './ui/hud.js';
import { Scoreboard } from './ui/scoreboard.js';
import { installWoodArt } from './ui/art/woodArt.js';
import { Topbar } from './ui/topbar.js';

installWoodArt(); // деревянные таблички для кнопок и панелей

const canvas = document.getElementById('game-canvas');
const input = new Input();
const pointer = new Pointer(canvas, WORLD);
const renderer = new Renderer(canvas);

// Настройки партии. Позже их будет задавать меню перед игрой (этап 7).
const settings = { mode: WIN_MODE.SCORE };

let game = createGame();

function createGame() {
  return new Game({ map: getMap('greenHills'), mode: settings.mode, input, pointer, rng: createRandom() });
}

/** Новая партия; если передан режим — с этим режимом. */
function newGame(mode) {
  if (mode) settings.mode = mode;
  game = createGame();
}

const getGame = () => game;
const ui = [
  new Topbar(document, { getGame, onNewGame: newGame }),
  new Hud(document, { getGame }),
  new Scoreboard(document.getElementById('scoreboard'), { getGame }),
  new GameOverScreen(document.getElementById('game-over'), { getGame, onPlayAgain: () => newGame() }),
];

applyTranslations();

startGameLoop({
  fixedDt: PHYSICS.fixedDt,
  update: (dt) => game.update(dt),
  render: (dt) => {
    renderer.render(game, dt);
    for (const part of ui) part.update();
  },
});

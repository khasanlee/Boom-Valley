// Точка входа: собирает игру из модулей и запускает игровой цикл.

import './styles/main.css';

import { PHYSICS, WORLD } from './config.js';
import { startGameLoop } from './core/gameLoop.js';
import { Input } from './core/input.js';
import { Pointer } from './core/pointer.js';
import { createRandom } from './core/random.js';
import { Game } from './game/game.js';
import { applyTranslations } from './i18n/i18n.js';
import { getMap } from './maps/index.js';
import { Renderer } from './render/renderer.js';
import { Hud } from './ui/hud.js';

const canvas = document.getElementById('game-canvas');
const input = new Input();
const pointer = new Pointer(canvas, WORLD);
const renderer = new Renderer(canvas);

let game = createGame();

function createGame() {
  return new Game({ map: getMap('greenHills'), input, pointer, rng: createRandom() });
}

const hud = new Hud(document, {
  getGame: () => game,
  onNewMap: () => {
    game = createGame();
  },
});

applyTranslations();

startGameLoop({
  fixedDt: PHYSICS.fixedDt,
  update: (dt) => game.update(dt),
  render: (dt) => {
    renderer.render(game, dt);
    hud.update();
  },
});

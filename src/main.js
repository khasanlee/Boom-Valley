// Точка входа: собирает игру из модулей и запускает игровой цикл.

import '@fontsource/jetbrains-mono/400.css'; // запасной шрифт, пока нет Hork Beans
import '@fontsource/jetbrains-mono/700.css';
import './styles/fonts.css';
import './styles/main.css';
import './styles/looks.css'; // новые варианты оформления главного экрана (ui/look.js)

import { createArcadeGame } from './arcade/arcade.js';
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
import { AchievementTracker } from './achievements/tracker.js';
import { toGameMap } from './editor/customMap.js';
import { AchievementToast } from './ui/achievementToast.js';
import { AchievementsScreen } from './ui/achievementsScreen.js';
import { ArcadeScreen } from './ui/arcadeScreen.js';
import { ArsenalPanel } from './ui/arsenalPanel.js';
import { DealScreen } from './ui/dealScreen.js';
import { DraftScreen } from './ui/draftScreen.js';
import { EditorScreen } from './ui/editorScreen.js';
import { GameOverScreen } from './ui/gameOverScreen.js';
import { Hud } from './ui/hud.js';
import { Scoreboard } from './ui/scoreboard.js';
import { TurnBanner } from './ui/turnBanner.js';
import { PickupToast } from './ui/pickupToast.js';
import { installWoodArt } from './ui/art/woodArt.js';
import { HelpScreen } from './ui/helpScreen.js';
import { MainMenu } from './ui/mainMenu.js';
import { MenuScene } from './ui/art/menuScene.js';
import { Screens } from './ui/screens.js';
import { SettingsScreen } from './ui/settingsScreen.js';
import { Topbar } from './ui/topbar.js';
import { BOT_PACE, CRATES, OPPONENT, SHAKE, TRAIL, loadSettings, saveSettings } from './settings.js';

installWoodArt(); // деревянные таблички для кнопок и панелей

const canvas = document.getElementById('game-canvas');
const input = new Input();
const pointer = new Pointer(canvas, WORLD);
const renderer = new Renderer(canvas);

// Настройки партии выбираются в главном меню и запоминаются.
const settings = loadSettings();

let game = null;
let bot = null; // компьютерный соперник (если выбран в меню) — играет за второй танк
let arcadeLevel = null; // уровень аркады, если сейчас идёт он
let customMap = null; // своя карта из редактора, если играем на ней
newGame();

/** Новая партия с текущими настройками. */
function newGame() {
  arcadeLevel = null;
  const { mode, weaponMode, mapId, opponent, botLevel } = settings;
  const rng = createRandom();
  const crates = settings.crates === CRATES.ON;
  const swapSides = rng.next() < 0.5; // кто слева, а кто справа — каждый раз жребий
  // Своя карта: рельеф и места танков — из редактора (стороны не меняются — как нарисовано).
  const map = customMap ? toGameMap(customMap) : resolveMap(mapId, rng);
  game = new Game({ map, mode, weaponMode, input, pointer, rng, showDeal: true, crates, swapSides });
  bot = opponent === OPPONENT.BOT ? new Bot({ game, tank: game.tanks[1], level: botLevel }) : null;
  applyGameSettings();
}

/** Уровень аркады: расклад и соперник берутся из уровня, а не из настроек меню. */
function playArcade(level) {
  arcadeLevel = level;
  customMap = null;
  ({ game, bot } = createArcadeGame(level, { input, pointer }));
  applyGameSettings();
  hasStarted = true;
  screens.close();
}

/** «Ещё раз» / «Новая карта»: уровень аркады — заново, обычная партия — на новом поле. */
function restart() {
  if (arcadeLevel) playArcade(arcadeLevel);
  else newGame();
}

/** Настройки, которые действуют прямо во время партии. */
function applyGameSettings() {
  renderer.shakeEnabled = settings.shake === SHAKE.ON;
  renderer.trailEnabled = settings.trail === TRAIL.ON;
  if (bot) bot.fast = settings.botPace === BOT_PACE.FAST;
}

// Экраны поверх игры: главное меню, «Как играть», «Настройки». Пока открыт любой — партия на паузе.
let hasStarted = false; // была ли уже начата партия — тогда в меню есть «Продолжить»
const canContinue = () => hasStarted && !game.isGameOver;
const save = () => {
  saveSettings(settings);
  applyGameSettings();
};
const screens = new Screens({
  menu: new MainMenu(document.getElementById('menu'), {
    settings,
    onChange: save,
    canContinue,
    onStart: () => {
      hasStarted = true;
      customMap = null;
      newGame();
      screens.close();
    },
    onContinue: () => screens.close(),
    onArcade: () => screens.show('arcade'),
    onHelp: () => screens.show('help'),
    onSettings: () => screens.show('settings'),
    onAchievements: () => screens.show('achievements'),
    onEditor: () => screens.show('editor'),
  }),
  arcade: new ArcadeScreen(document.getElementById('arcade'), {
    onPlay: playArcade,
    onBack: () => screens.show('menu'),
  }),
  help: new HelpScreen(document.getElementById('help'), { onBack: () => screens.show('menu') }),
  achievements: new AchievementsScreen(document.getElementById('achievements'), { onBack: () => screens.show('menu') }),
  editor: new EditorScreen(document.getElementById('editor'), {
    onPlay: (custom) => {
      customMap = custom;
      hasStarted = true;
      newGame();
      screens.close();
    },
    onBack: () => screens.show('menu'),
  }),
  settings: new SettingsScreen(document.getElementById('settings'), {
    settings,
    onChange: save,
    onBack: () => screens.show('menu'),
  }),
}, new MenuScene(document.getElementById('menu-scene')));
const openMenu = () => {
  input.clearPressed();
  pointer.clearPressed();
  screens.show('menu');
};
// Esc: в бою — открыть меню; в меню — вернуться в игру; в «Как играть» и «Настройках» — назад в меню.
window.addEventListener('keydown', (event) => {
  if (event.code !== 'Escape') return;
  if (!screens.isOpen) openMenu();
  else if (screens.current !== 'menu') screens.show('menu');
  else if (canContinue()) screens.close();
});

const getGame = () => game;
// Достижения: следим за партией, новые показываем табличкой сверху.
const achievements = new AchievementTracker({
  getGame,
  getBot: () => bot,
  getBotLevel: () => (arcadeLevel ? arcadeLevel.enemy.level : settings.botLevel),
});
new AchievementToast(document.getElementById('ach-toast'));
const ui = [
  new Topbar(document, { getGame, onNewGame: restart, onMenu: openMenu }),
  new Hud(document, { getGame }),
  new ArsenalPanel(document, { getGame }),
  new DraftScreen(document.getElementById('draft'), { getGame }),
  new DealScreen(document.getElementById('deal'), { getGame }),
  new Scoreboard(document.getElementById('scoreboard'), { getGame }),
  new TurnBanner(document.getElementById('turn-banner'), { getGame }),
  new PickupToast(document.getElementById('pickup-toast'), { getGame }),
  new GameOverScreen(document.getElementById('game-over'), {
    getGame,
    onPlayAgain: restart,
    onMenu: openMenu,
    onLevels: (level) => screens.show('arcade', level),
    onLevel: playArcade,
  }),
];

applyTranslations();
screens.show('menu');

startGameLoop({
  fixedDt: PHYSICS.fixedDt,
  update: (dt) => {
    if (screens.isOpen) return;
    bot?.update(dt);
    game.update(dt);
  },
  render: (dt) => {
    if (screens.isOpen) return; // поле скрыто — не тратим время на отрисовку
    renderer.render(game, dt);
    for (const part of ui) part.update();
    achievements.update();
  },
});

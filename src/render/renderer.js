// Главный рендерер: рисует кадр по слоям — фон, земля, танки, снаряды, взрывы, вода, цифры урона.
//
// Холст имеет уменьшенное разрешение (640×360), а CSS растягивает его без сглаживания
// (image-rendering: pixelated) — так получается чёткий пиксель-арт.

import { RENDER, WORLD } from '../config.js';
import { drawActor, drawTargetMarker } from './actorRenderer.js';
import { Background } from './background.js';
import { drawHazards } from './hazardRenderer.js';
import {
  drawExplosion,
  drawFloatingText,
  drawMines,
  drawParticles,
  drawProjectile,
  drawShotTrail,
  drawSmokeCloud,
} from './effectsRenderer.js';
import { WIN_MODE } from '../game/rules.js';
import { drawTank } from './tankRenderer.js';
import { drawWater } from './water.js';

const WIDTH = WORLD.width / RENDER.pixelScale;
const HEIGHT = WORLD.height / RENDER.pixelScale;
const DAMAGED_HP = 35; // в «Выживании» танк с таким здоровьем и меньше дымит

export class Renderer {
  constructor(canvas) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.time = 0;
    this.background = null;
    this.shakeEnabled = true; // тряска экрана при взрывах (выключается в «Настройках»)
    this.trailEnabled = true; // след прошлого выстрела (выключается в «Настройках»)
    this.backgroundGame = null;
  }

  render(game, dt) {
    const { ctx } = this;
    this.time += dt;

    // Новая партия → новый фон под палитру её карты.
    if (this.backgroundGame !== game) {
      this.background = new Background(game.map, WIDTH, HEIGHT);
      this.backgroundGame = game;
    }
    this.background.update(dt, game.wind.accel);

    ctx.fillStyle = game.map.palette.skyTop;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.save();
    // Тряска экрана — целыми пикселями, чтобы картинка не размывалась.
    if (this.shakeEnabled && game.shake > 0) {
      const amount = game.shake / RENDER.pixelScale;
      ctx.translate(Math.round((Math.random() - 0.5) * amount), Math.round((Math.random() - 0.5) * amount));
    }

    this.background.draw(ctx);
    ctx.drawImage(game.terrain.canvas, 0, 0, WIDTH, HEIGHT);
    drawHazards(ctx, game, 'ground', this.time);
    drawMines(ctx, game.mines);

    const weapon = game.currentTank.selectedWeapon;
    const current = game.currentTank;
    const blind = game.isAiming && game.isBlinded(current); // в дыму подсказок не видно

    // След прошлого выстрела того, кто сейчас целится.
    if (this.trailEnabled && game.isAiming && !blind && current.lastTrail && !current.destroyed) {
      drawShotTrail(ctx, current.lastTrail, current.color, game.map.palette.ink);
    }

    for (const tank of game.tanks) {
      const active = tank === current && game.isAiming;
      drawTank(ctx, tank, {
        active,
        charging: active && game.charging,
        aimGuide: active && !weapon?.instant && !blind, // у телепорта и авиаудара нет прицела
        powerMark: !blind,
        ink: game.map.palette.ink, // цвет пунктира прицела (светлый на тёмной карте)
        damaged: game.mode === WIN_MODE.HP && tank.hp <= DAMAGED_HP, // дымит, когда здоровья мало
        time: this.time,
      });
    }
    for (const projectile of game.projectiles) drawProjectile(ctx, projectile);
    for (const explosion of game.explosions) drawExplosion(ctx, explosion);
    for (const actor of game.actors) drawActor(ctx, actor);
    for (const smoke of game.smokes) drawSmokeCloud(ctx, smoke, this.time);
    drawHazards(ctx, game, 'sky', this.time);

    // Оружие с наведением кликом: показываем, куда упадёт.
    // У бота — точка, которую он выбрал; у игрока — курсор.
    if (game.isAiming && weapon?.targeting === 'point') {
      const tank = game.currentTank;
      const x = tank.isBot ? tank.markerX : game.pointer.inside ? game.pointer.x : null;
      if (x != null) drawTargetMarker(ctx, x, game.terrain.surfaceY(x), tank.color, this.time);
    }

    drawWater(ctx, game.map.palette, WIDTH, HEIGHT, this.time);
    drawParticles(ctx, game.particles);
    this.background.drawWeather(ctx);
    for (const text of game.floatingTexts) drawFloatingText(ctx, text);

    ctx.restore();
  }
}

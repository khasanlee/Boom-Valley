// Главный рендерер: рисует кадр игры по слоям — фон, земля, танки, снаряды, взрывы.

import { WORLD } from '../config.js';
import { Background } from './background.js';
import { drawExplosion, drawFloatingText, drawProjectile } from './effectsRenderer.js';
import { drawTank } from './tankRenderer.js';

export class Renderer {
  constructor(canvas) {
    canvas.width = WORLD.width;
    canvas.height = WORLD.height;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
    this.background = null;
    this.backgroundGame = null;
  }

  render(game, dt) {
    const { ctx } = this;
    this.time += dt;

    // Новая партия → новый фон под палитру её карты.
    if (this.backgroundGame !== game) {
      this.background = new Background(game.map.palette, WORLD.width, WORLD.height);
      this.backgroundGame = game;
    }
    this.background.update(dt, game.wind.accel);

    ctx.fillStyle = '#1b1b2f';
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);

    ctx.save();
    if (game.shake > 0) {
      ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    }

    this.background.draw(ctx, this.time);
    ctx.drawImage(game.terrain.canvas, 0, 0);

    for (const tank of game.tanks) {
      const active = tank === game.currentTank && game.isAiming;
      drawTank(ctx, tank, { active, charging: active && game.charging, time: this.time });
    }
    for (const projectile of game.projectiles) drawProjectile(ctx, projectile);
    for (const explosion of game.explosions) drawExplosion(ctx, explosion);
    for (const text of game.floatingTexts) drawFloatingText(ctx, text);

    ctx.restore();
  }
}

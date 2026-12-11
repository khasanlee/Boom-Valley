// «Редактор карт»: рисуешь землю мышью, кладёшь неразрушимые камни, ставишь оба танка (их можно таскать мышью),
// выбираешь вид (палитра и пейзаж одной из карт) и включаешь опасности этой карты.
// Карта сохраняется сама после каждого изменения. «Играть» — партия с настройками из главного меню.
//
// Мышь: левая кнопка — выбранный инструмент, правая — ластик. Ctrl+Z — отменить.

import { MOVE, PLAYERS, RULES, WORLD } from '../config.js';
import { createRandom } from '../core/random.js';
import {
  AIR,
  CELL,
  GRID_H,
  GRID_W,
  GROUND,
  ROCK,
  applyGrid,
  blankCustomMap,
  customMapProblem,
  fillBelow,
  loadCustomMap,
  saveCustomMap,
  standingY,
} from '../editor/customMap.js';
import { Tank } from '../entities/tank.js';
import { onLanguageChange, t } from '../i18n/i18n.js';
import { MAPS, getMap } from '../maps/index.js';
import { Background } from '../render/background.js';
import { drawTank } from '../render/tankRenderer.js';
import { drawWater } from '../render/water.js';
import { getMapPreviewUrl } from './art/mapPreview.js';
import { Terrain } from '../world/terrain.js';
import { generateHeights } from '../world/terrainGenerator.js';

const TOOLS = ['ground', 'rock', 'erase'];
const TOOL_CELL = { ground: GROUND, rock: ROCK, erase: AIR };
const BRUSHES = [
  { id: 'small', radius: 3 },
  { id: 'medium', radius: 7 },
  { id: 'large', radius: 14 },
];
const PRESETS = ['flat', 'hills', 'empty'];
const UNDO_LIMIT = 40;
const GRAB_RADIUS = 30; // танк можно схватить мышью на таком расстоянии, px мира
const ART_W = GRID_W; // холст редактора — в пикселях пиксель-арта (как поле в игре)
const ART_H = GRID_H;

export class EditorScreen {
  /**
   * @param {HTMLElement} root элемент экрана
   * @param {{onPlay: (custom: object) => void, onBack: () => void}} handlers
   */
  constructor(root, { onPlay, onBack }) {
    this.root = root;
    this.onPlay = onPlay;
    this.onBack = onBack;
    this.visible = false;
    this.custom = loadCustomMap() ?? blankCustomMap();
    this.tool = 'ground';
    this.brush = 'medium';
    this.undo = [];
    this.problem = null;
    this.stroke = null; // рисуем: { cell, last: {x, y} }
    this.dragTank = null; // тащим танк: его номер
    this.cursor = null; // где мышь над картой, px мира
    this.backgrounds = new Map();
    this.buildTerrain();

    root.addEventListener('click', (event) => this.onClick(event));
    root.addEventListener('contextmenu', (event) => {
      if (event.target.closest('.editor-canvas')) event.preventDefault(); // правая кнопка — ластик
    });
    window.addEventListener('keydown', (event) => {
      if (!this.visible || !(event.ctrlKey || event.metaKey) || event.code !== 'KeyZ') return;
      event.preventDefault();
      this.undoLast();
    });
    onLanguageChange(() => this.render());
  }

  show() {
    this.visible = true;
    this.root.hidden = false;
    this.render();
  }

  hide() {
    this.visible = false;
    this.root.hidden = true;
    this.stroke = null;
    this.dragTank = null;
  }

  // ─── Земля и картинка ───

  /** Земля заново целиком: при запуске, смене вида и заготовках. */
  buildTerrain() {
    const map = getMap(this.custom.style);
    this.terrain = new Terrain(WORLD.width, WORLD.height, map.palette);
    applyGrid(this.terrain, this.custom.grid);
    this.tanks = PLAYERS.map((player) => new Tank({ ...player, x: 0, hp: RULES.startHp, fuel: MOVE.fuel }));
    this.placeTanks();
  }

  background() {
    const map = getMap(this.custom.style);
    if (!this.backgrounds.has(map.id)) this.backgrounds.set(map.id, new Background(map, ART_W, ART_H));
    return this.backgrounds.get(map.id);
  }

  /** Танки встают туда, куда встанут в партии, и смотрят друг на друга. */
  placeTanks() {
    this.custom.spawn.forEach((spot, i) => {
      const tank = this.tanks[i];
      tank.x = spot.x;
      const y = standingY(this.terrain, spot.x, spot.y);
      tank.lost = y === null; // под танком нет земли — нарисуем полупрозрачным
      tank.placeOnGround(this.terrain, y ?? spot.y);
      if (tank.lost) tank.y = Math.min(spot.y, this.terrain.height - 2);
    });
    const [a, b] = this.tanks;
    a.setAngle(b.x > a.x ? 45 : 135);
    b.setAngle(a.x > b.x ? 45 : 135);
    this.problem = customMapProblem(this.terrain, this.custom.spawn);
  }

  draw() {
    if (!this.visible || !this.ctx) return;
    const { ctx } = this;
    const palette = getMap(this.custom.style).palette;
    this.background().draw(ctx);
    ctx.drawImage(this.terrain.canvas, 0, 0, ART_W, ART_H);
    drawWater(ctx, palette, ART_W, ART_H, 0);
    for (const tank of this.tanks) {
      ctx.globalAlpha = tank.lost ? 0.45 : 1;
      drawTank(ctx, tank, { active: false, time: 0 });
    }
    ctx.globalAlpha = 1;
    this.drawCursor(ctx);
  }

  /** Кружок кисти под мышью (когда не тащим танк). */
  drawCursor(ctx) {
    if (!this.cursor || this.dragTank !== null || this.nearTank(this.cursor) !== null) return;
    const r = this.brushRadius();
    const cx = Math.floor(this.cursor.x / CELL);
    const cy = Math.floor(this.cursor.y / CELL);
    ctx.fillStyle = this.tool === 'erase' ? '#e8625a' : this.tool === 'rock' ? '#dfe6f5' : '#f8f8f1';
    for (let a = 0; a < 48; a++) {
      const angle = (a / 48) * Math.PI * 2;
      ctx.fillRect(Math.round(cx + Math.cos(angle) * r), Math.round(cy + Math.sin(angle) * r), 1, 1);
    }
  }

  brushRadius() {
    return BRUSHES.find((b) => b.id === this.brush).radius;
  }

  // ─── Рисование ───

  pointerToWorld(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(WORLD.width - 1, ((event.clientX - rect.left) / rect.width) * WORLD.width)),
      y: Math.max(0, Math.min(WORLD.height - 1, ((event.clientY - rect.top) / rect.height) * WORLD.height)),
    };
  }

  /** Номер танка рядом с точкой или null. */
  nearTank(point) {
    const index = this.tanks.findIndex((tank) => Math.hypot(tank.x - point.x, tank.y - 9 - point.y) < GRAB_RADIUS);
    return index >= 0 ? index : null;
  }

  rememberUndo() {
    this.undo.push({ grid: this.custom.grid.slice(), spawn: this.custom.spawn.map((s) => ({ ...s })) });
    if (this.undo.length > UNDO_LIMIT) this.undo.shift();
  }

  undoLast() {
    const last = this.undo.pop();
    if (!last) return;
    this.custom.grid = last.grid;
    this.custom.spawn = last.spawn;
    applyGrid(this.terrain, this.custom.grid);
    this.changed();
  }

  onPointerDown(event) {
    const point = this.pointerToWorld(event);
    this.canvas.setPointerCapture(event.pointerId);
    this.rememberUndo();
    const tank = event.button === 0 ? this.nearTank(point) : null;
    if (tank !== null) {
      this.dragTank = tank;
      this.moveTank(point);
      return;
    }
    const cell = event.button === 2 ? AIR : TOOL_CELL[this.tool];
    this.stroke = { cell, last: point };
    this.paint(point, point, cell);
  }

  onPointerMove(event) {
    const point = this.pointerToWorld(event);
    this.cursor = point;
    this.canvas.style.cursor = this.dragTank !== null || this.nearTank(point) !== null ? 'grab' : 'crosshair';
    if (this.dragTank !== null) this.moveTank(point);
    else if (this.stroke) {
      this.paint(this.stroke.last, point, this.stroke.cell);
      this.stroke.last = point;
    } else this.draw();
  }

  onPointerUp() {
    if (this.stroke || this.dragTank !== null) saveCustomMap(this.custom);
    this.stroke = null;
    this.dragTank = null;
  }

  moveTank(point) {
    this.custom.spawn[this.dragTank] = { x: Math.round(point.x), y: Math.round(point.y) };
    this.placeTanks();
    this.updateStatus();
    this.draw();
  }

  /** Кисть от точки from до точки to (мышь двигалась быстро — заполняем промежуток). */
  paint(from, to, cell) {
    const { grid } = this.custom;
    const r = this.brushRadius();
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / CELL / Math.max(1, r / 2)));
    let minX = GRID_W;
    let maxX = -1;
    for (let s = 0; s <= steps; s++) {
      const cx = Math.floor((from.x + ((to.x - from.x) * s) / steps) / CELL);
      const cy = Math.floor((from.y + ((to.y - from.y) * s) / steps) / CELL);
      for (let y = Math.max(0, cy - r); y <= Math.min(GRID_H - 1, cy + r); y++) {
        for (let x = Math.max(0, cx - r); x <= Math.min(GRID_W - 1, cx + r); x++) {
          if ((x - cx) ** 2 + (y - cy) ** 2 > r * r + r) continue;
          grid[y * GRID_W + x] = cell;
        }
      }
      minX = Math.min(minX, cx - r);
      maxX = Math.max(maxX, cx + r);
    }
    applyGrid(this.terrain, grid, minX - 1, maxX + 1);
    this.placeTanks();
    this.updateStatus();
    this.draw();
  }

  /** Заготовка: ровная земля, холмы как у выбранной карты или пустота. */
  applyPreset(preset) {
    this.rememberUndo();
    const { grid } = this.custom;
    if (preset === 'empty') {
      grid.fill(AIR);
    } else if (preset === 'flat') {
      fillBelow(grid, () => Math.round(GRID_H * 0.6));
    } else {
      const map = getMap(this.custom.style);
      const spawn = this.custom.spawn.map(({ x }) => x / WORLD.width);
      const heights = generateHeights(WORLD.width, WORLD.height, map.terrain, spawn, createRandom());
      fillBelow(grid, (x) => Math.round(heights[x * CELL] / CELL));
    }
    applyGrid(this.terrain, grid);
    this.changed();
  }

  /** После любой правки: танки на место, сохранить, перерисовать. */
  changed() {
    this.placeTanks();
    saveCustomMap(this.custom);
    this.render();
  }

  // ─── Кнопки ───

  onClick(event) {
    const button = event.target.closest('button');
    if (!button) return;
    button.blur();
    const { editor, value } = button.dataset;
    if (editor === 'tool') this.tool = value;
    else if (editor === 'brush') this.brush = value;
    else if (editor === 'style') {
      this.custom.style = value;
      this.buildTerrain();
      saveCustomMap(this.custom);
    } else if (editor === 'hazards') {
      this.custom.hazards = value === 'on';
      saveCustomMap(this.custom);
    } else if (editor === 'preset') {
      this.applyPreset(value);
      return;
    } else if (editor === 'undo') {
      this.undoLast();
      return;
    } else if (editor === 'back') {
      return this.onBackClick();
    } else if (editor === 'play') {
      if (!this.problem) this.onPlay(this.custom);
      return;
    } else {
      return;
    }
    this.renderTools();
  }

  onBackClick() {
    saveCustomMap(this.custom);
    this.onBack();
  }

  // ─── Разметка ───

  render() {
    if (!this.visible) return;
    this.root.innerHTML = `
      <div class="menu-inner editor-inner">
        <h1 class="menu-logo screen-title">${t('editor.title')}</h1>
        <div class="editor-body">
          <div class="wood menu-box editor-tools"></div>
          <div class="wood editor-stage">
            <canvas class="editor-canvas" width="${ART_W}" height="${ART_H}"></canvas>
          </div>
        </div>
        <p class="editor-status" aria-live="polite"></p>
        <div class="menu-actions">
          <button class="wood-btn" data-editor="back">${t('screen.back')}</button>
          <button class="wood-btn" data-editor="undo">${t('editor.undo')}</button>
          <button class="wood-btn" data-editor="play">${t('editor.play')}</button>
        </div>
      </div>`;
    this.canvas = this.root.querySelector('.editor-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    this.canvas.addEventListener('pointermove', (e) => this.onPointerMove(e));
    this.canvas.addEventListener('pointerup', () => this.onPointerUp());
    this.canvas.addEventListener('pointercancel', () => this.onPointerUp());
    this.canvas.addEventListener('pointerleave', () => {
      this.cursor = null;
      this.draw();
    });
    this.renderTools();
  }

  renderTools() {
    const tools = this.root.querySelector('.editor-tools');
    if (!tools) return;
    const choice = (group, value, text, selected) =>
      `<button class="menu-choice ${selected ? 'is-selected' : ''}" data-editor="${group}" data-value="${value}">${text}</button>`;
    const row = (labelKey, buttons) => `
      <div class="editor-row">
        <span class="menu-label">${t(labelKey)}</span>
        <div class="editor-choices">${buttons}</div>
      </div>`;
    tools.innerHTML = [
      row('editor.tool', TOOLS.map((tool) => choice('tool', tool, t(`editor.tool.${tool}`), tool === this.tool)).join('')),
      row('editor.brush', BRUSHES.map((b) => choice('brush', b.id, t(`editor.brush.${b.id}`), b.id === this.brush)).join('')),
      row(
        'editor.style',
        MAPS.map(
          (map) => `
          <button class="editor-style ${map.id === this.custom.style ? 'is-selected' : ''}" data-editor="style"
            data-value="${map.id}" title="${t(map.nameKey)}" aria-label="${t(map.nameKey)}">
            <img src="${getMapPreviewUrl(map)}" alt="" draggable="false" />
          </button>`,
        ).join(''),
      ),
      row(
        'editor.hazards',
        choice('hazards', 'on', t('settings.on'), this.custom.hazards) +
          choice('hazards', 'off', t('settings.off'), !this.custom.hazards),
      ),
      row('editor.preset', PRESETS.map((p) => choice('preset', p, t(`editor.preset.${p}`), false)).join('')),
      `<p class="menu-hint editor-hint">${t('editor.hint')}</p>`,
    ].join('');
    this.updateStatus();
    this.draw();
  }

  /** Строка под картой: что мешает играть, и «Играть» недоступна, пока не исправлено. */
  updateStatus() {
    const status = this.root.querySelector('.editor-status');
    const play = this.root.querySelector('[data-editor="play"]');
    if (!status || !play) return;
    status.textContent = this.problem ? t(this.problem) : t('editor.ready');
    status.classList.toggle('is-problem', Boolean(this.problem));
    play.disabled = Boolean(this.problem);
  }
}

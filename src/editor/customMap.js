// Своя карта из редактора: земля нарисована по клеткам пиксель-арта (640×360, одна клетка = 2×2 px мира).
// Клетка: 0 — воздух, 1 — земля, 2 — неразрушимый камень. Плюс вид (палитра и пейзаж одной из карт),
// включены ли опасности этой карты и где стоят танки. Хранится в браузере (localStorage).

import { RENDER, WATER_TOP, WORLD } from '../config.js';
import { MAPS, getMap } from '../maps/index.js';

export const CELL = RENDER.pixelScale; // клетка — столько px мира
export const GRID_W = WORLD.width / CELL;
export const GRID_H = WORLD.height / CELL;
export const AIR = 0;
export const GROUND = 1;
export const ROCK = 2;
export const CUSTOM_MAP_ID = 'custom';

const STORAGE_KEY = 'boomValley.customMap';
const MIN_TANK_GAP = 120; // танки не ближе друг к другу, px мира

/** Пустая карта: ровная земля на половине высоты, танки по краям. */
export function blankCustomMap() {
  const grid = new Uint8Array(GRID_W * GRID_H);
  fillBelow(grid, () => Math.round(GRID_H * 0.6));
  return { style: MAPS[0].id, hazards: false, grid, spawn: [{ x: 200, y: 300 }, { x: 1080, y: 300 }] };
}

/** Земля ниже линии top(x) (в клетках). */
export function fillBelow(grid, top) {
  grid.fill(AIR);
  for (let x = 0; x < GRID_W; x++) {
    for (let y = Math.max(0, top(x)); y < GRID_H; y++) grid[y * GRID_W + x] = GROUND;
  }
}

// ─── Хранение: клетки сжимаются «сериями» (значение и сколько подряд) ───

function encode(grid) {
  const runs = [];
  let value = grid[0];
  let count = 0;
  for (const cell of grid) {
    if (cell === value) {
      count++;
    } else {
      runs.push(`${value}${count.toString(36)}`);
      value = cell;
      count = 1;
    }
  }
  runs.push(`${value}${count.toString(36)}`);
  return runs.join('.');
}

function decode(text) {
  const grid = new Uint8Array(GRID_W * GRID_H);
  let i = 0;
  for (const run of text.split('.')) {
    const value = Number(run[0]);
    const count = parseInt(run.slice(1), 36);
    if (!(value >= AIR && value <= ROCK) || !(count > 0)) return null;
    grid.fill(value, i, Math.min(grid.length, i + count));
    i += count;
  }
  return i === grid.length ? grid : null;
}

export function loadCustomMap() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const grid = saved && decode(saved.data);
    if (!grid || !Array.isArray(saved.spawn) || saved.spawn.length !== 2) return null;
    return {
      style: MAPS.some((m) => m.id === saved.style) ? saved.style : MAPS[0].id,
      hazards: Boolean(saved.hazards),
      grid,
      spawn: saved.spawn.map(({ x, y }) => ({ x: Number(x) || 0, y: Number(y) || 0 })),
    };
  } catch {
    return null;
  }
}

export function saveCustomMap(custom) {
  const { style, hazards, grid, spawn } = custom;
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ style, hazards, spawn, data: encode(grid) }));
}

/** Карта для партии: вид и опасности взяты у выбранной карты, рельеф и места танков — свои. */
export function toGameMap(custom) {
  const base = getMap(custom.style);
  return {
    ...base,
    id: CUSTOM_MAP_ID,
    nameKey: 'map.custom',
    hazards: custom.hazards ? base.hazards : [],
    rocks: null,
    custom: { grid: custom.grid, spawn: custom.spawn.map((s) => ({ ...s })) },
  };
}

// ─── Земля в партии ───

/** Перенести клетки в землю партии (каждая клетка — блок 2×2). Только столбцы клеток cx0..cx1. */
export function applyGrid(terrain, grid, cx0 = 0, cx1 = GRID_W - 1) {
  const { width, mask, hard, burn, grassLine } = terrain;
  for (let cx = Math.max(0, cx0); cx <= Math.min(GRID_W - 1, cx1); cx++) {
    let top = -1;
    for (let cy = 0; cy < GRID_H; cy++) {
      const cell = grid[cy * GRID_W + cx];
      if (cell !== AIR && top < 0) top = cy * CELL;
      for (let dy = 0; dy < CELL; dy++) {
        for (let dx = 0; dx < CELL; dx++) {
          const i = (cy * CELL + dy) * width + cx * CELL + dx;
          mask[i] = cell === AIR ? 0 : 1;
          hard[i] = cell === ROCK ? 1 : 0;
          burn[i] = 0;
        }
      }
    }
    // Трава растёт у верхней кромки земли в этом столбце.
    for (let dx = 0; dx < CELL; dx++) grassLine[cx * CELL + dx] = top < 0 ? terrain.height : top;
  }
  terrain.redraw(cx0 * CELL - 3, cx1 * CELL + CELL + 3);
}

/**
 * Куда встанет танк, поставленный в точку (x, y) мира: на первую землю под этой точкой
 * (а если точка внутри земли — на её верх). null — под точкой нет земли выше воды.
 */
export function standingY(terrain, x, y) {
  let from = Math.max(0, Math.min(terrain.height - 1, Math.round(y)));
  while (from > 0 && terrain.isSolid(x, from - 1)) from--; // внутри земли — поднимаемся наверх
  const ground = terrain.surfaceY(x, from);
  return ground < WATER_TOP ? ground : null;
}

/** Что мешает начать партию: ключ i18n или null, если всё хорошо. */
export function customMapProblem(terrain, spawn) {
  if (spawn.some(({ x, y }) => standingY(terrain, x, y) === null)) return 'editor.problem.noGround';
  if (Math.abs(spawn[0].x - spawn[1].x) < MIN_TANK_GAP) return 'editor.problem.tooClose';
  return null;
}

// Генерация рельефа: для каждого столбца x вычисляем высоту поверхности y.
//
// Из чего складывается рельеф (всё задаётся в файле карты, поле terrain):
//   layers   — волны-синусоиды: основа холмов;
//   features — крупные формы: впадина (depth > 0, вниз) или гора (depth < 0, вверх);
//   steps    — ступени: рельеф разбивается на ровные площадки (руины);
//   edgeDrop — обрывы по краям: у краёв земли нет совсем (пропасть);
//   gorge    — ущелье с отвесными стенами до самой воды: { center, width } в долях ширины;
//   minBottom — земля не ниже стольких px от низа мира (по умолчанию 40; 0 — впадина доходит до воды).

import { clamp, lerp, smoothstep } from '../core/math.js';

/**
 * @param {number} width ширина мира
 * @param {number} height высота мира
 * @param {object} terrain параметры рельефа из файла карты
 * @param {number[]} spawn позиции танков (доли ширины) — под ними делаем ровные площадки
 * @param {object} rng генератор случайных чисел
 * @returns {Float32Array} высота поверхности для каждого x
 */
export function generateHeights(width, height, terrain, spawn, rng) {
  // Немного случайности в каждой волне — карта каждый раз разная.
  const layers = terrain.layers.map((layer) => ({
    frequency: layer.frequency * rng.range(0.85, 1.15),
    amplitude: layer.amplitude * height * rng.range(0.8, 1.2),
    phase: rng.range(0, Math.PI * 2),
  }));

  const heights = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    let y = terrain.baseLevel * height;
    for (const layer of layers) {
      y += Math.sin((x / width) * Math.PI * 2 * layer.frequency + layer.phase) * layer.amplitude;
    }
    heights[x] = y;
  }

  // Крупные формы: колокол заданной ширины в заданном месте (место слегка гуляет).
  for (const feature of terrain.features ?? []) {
    const center = (feature.center + rng.range(-0.02, 0.02)) * width;
    const spread = feature.width * width;
    const depth = feature.depth * height * rng.range(0.9, 1.1);
    for (let x = 0; x < width; x++) heights[x] += depth * Math.exp(-(((x - center) / spread) ** 2));
  }

  if (terrain.steps) applySteps(heights, terrain.steps, rng);

  for (const share of spawn) {
    flattenAround(heights, Math.round(share * width), terrain.spawnFlatRadius);
  }

  const minY = terrain.minTop * height;
  const maxY = height - (terrain.minBottom ?? 40);
  for (let x = 0; x < width; x++) heights[x] = clamp(heights[x], minY, maxY);

  // Обрывы по краям: земли нет (высота = низ мира).
  if (terrain.edgeDrop) {
    const edge = Math.round(terrain.edgeDrop * width);
    for (let x = 0; x < edge; x++) {
      heights[x] = height;
      heights[width - 1 - x] = height;
    }
  }

  // Ущелье: отвесные стены, внизу река. Вырезается последним, чтобы площадки у танков не засыпали его.
  if (terrain.gorge) {
    const from = Math.round((terrain.gorge.center - terrain.gorge.width / 2) * width);
    const to = Math.round((terrain.gorge.center + terrain.gorge.width / 2) * width);
    for (let x = Math.max(0, from); x < Math.min(width, to); x++) heights[x] = height;
  }

  return heights;
}

/** Ступени: ровные площадки шириной ~steps.width, высота округляется до steps.height. */
function applySteps(heights, { width: stepWidth, height: stepHeight }, rng) {
  let x = 0;
  while (x < heights.length) {
    const w = Math.round(stepWidth * rng.range(0.7, 1.3));
    const end = Math.min(heights.length, x + w);
    let sum = 0;
    for (let i = x; i < end; i++) sum += heights[i];
    const level = Math.round(sum / (end - x) / stepHeight) * stepHeight;
    for (let i = x; i < end; i++) heights[i] = level;
    x = end;
  }
}

/** Выравнивает рельеф вокруг точки cx, плавно переходя в окружающие холмы. */
function flattenAround(heights, cx, radius) {
  let sum = 0;
  let count = 0;
  for (let x = cx - radius; x <= cx + radius; x++) {
    if (x < 0 || x >= heights.length) continue;
    sum += heights[x];
    count++;
  }
  const target = sum / count;

  for (let x = cx - radius * 2; x <= cx + radius * 2; x++) {
    if (x < 0 || x >= heights.length) continue;
    const distance = Math.abs(x - cx);
    const weight = distance <= radius ? 1 : 1 - (distance - radius) / radius;
    heights[x] = lerp(heights[x], target, smoothstep(weight));
  }
}

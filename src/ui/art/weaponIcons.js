// Иконки оружия: карта 8×8 из символов (поле icon у оружия) → картинка (dataURL).
// Картинка маленькая, в CSS её растягивают с image-rendering: pixelated.
//
// Обозначения:  . — пусто   k — контур   g — металл   w — блик   r — красный   o — оранжевый
//               y — жёлтый   b — земля   B — тёмная земля   c — бирюзовый   p — сиреневый   l — зелёный

const ICON_PALETTE = {
  k: '#2a160c',
  g: '#8d9993',
  w: '#f8f8f1',
  r: '#e8625a',
  o: '#ef9a5c',
  y: '#f6d58e',
  b: '#a5806a',
  B: '#6b4a33',
  c: '#7fd3e0',
  p: '#b48ce0',
  l: '#82b089',
};

const cache = new Map();

/** Картинка иконки оружия (кэшируется). */
export function getWeaponIconUrl(weapon) {
  return pixelIconUrl(weapon.id, weapon.icon);
}

/** Картинка по карте символов (той же палитры), кэш по ключу key — для иконок достижений и т. п. */
export function pixelIconUrl(key, icon) {
  if (cache.has(key)) return cache.get(key);

  const rows = icon ?? [];
  const canvas = document.createElement('canvas');
  canvas.width = rows[0]?.length ?? 8;
  canvas.height = rows.length || 8;
  const ctx = canvas.getContext('2d');
  rows.forEach((row, y) => {
    [...row].forEach((symbol, x) => {
      const color = ICON_PALETTE[symbol];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    });
  });

  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}

/** <img> с иконкой оружия. */
export function weaponIconHtml(weapon, className = 'weapon-icon') {
  return `<img class="${className}" src="${getWeaponIconUrl(weapon)}" alt="" draggable="false" />`;
}
